import crypto from "crypto";
import { db } from "@/lib/db";
import { ADMIN_ROLE_LIST } from "@/lib/admin/tools";

// ============================================================
// PUSATPERIZINAN.WEB.ID — Admin Auth RBAC (Task 75, v1.0.0)
// Dashboard terpisah di pusatperizinan.web.id — SATU DATABASE
// dengan situs publik pusatperizinan.com (saling terhubung).
// Login multi-user: tabel AdminUser (scrypt + salt per-user).
// Token = HMAC-SHA256(payload b64) di cookie httpOnly, payload
// memuat expiry + identitas (id/email/nama/role) — dicek ulang
// ke DB tiap request (isActive) supaya nonaktif langsung gugur.
// Task 78 (v1.3.0): jalur legacy ADMIN_PASSWORD (password tunggal
// → role ADMIN) DIHAPUS total — login kini WAJIB akun RBAC.
// ============================================================

export const ADMIN_COOKIE = "pp_admin_token";
const TTL_MS = 12 * 60 * 60 * 1000; // sesi 12 jam

export type AdminRole = (typeof ADMIN_ROLE_LIST)[number];

export interface AdminSession {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

function secret(): string {
  return process.env.ADMIN_SECRET || (process.env.NODE_ENV === "production" ? "" : "pusatperizinan-web-id-secret");
}

/** Status konfigurasi ADMIN_SECRET untuk pemeriksaan kesehatan (Task 125):
 *  produksi wajib ≥ 32 karakter; tanpa itu createToken() melempar dan login
 *  gagal. Nilai secret itu sendiri TIDAK pernah dikembalikan. */
export function adminSecretStatus(): "ok" | "missing" | "too_short" {
  if (process.env.NODE_ENV !== "production") return "ok";
  const key = process.env.ADMIN_SECRET ?? "";
  if (!key) return "missing";
  return key.length < 32 ? "too_short" : "ok";
}

export type DbFailureKind = "not_configured" | "schema_missing" | "unreachable";

/** Klasifikasi kegagalan kueri basis data (Task 125, v1.7.1) — dipakai pesan
 *  login 503 dan /api/health agar pemilik tahu APA yang harus diperbaiki di
 *  server (bukan lagi "Request tidak valid" yang menyembunyikan sebabnya):
 *  • not_configured — env DATABASE_URL kosong
 *  • schema_missing  — database terjangkau tetapi tabel belum dibuat
 *                      (npm run db:init belum dijalankan pada database itu)
 *  • unreachable     — koneksi ditolak/timeout (host, kredensial, firewall) */
export function dbFailureKind(e: unknown): DbFailureKind {
  const m = e instanceof Error ? e.message : String(e ?? "");
  if (/DATABASE_URL belum diisi/i.test(m)) return "not_configured";
  if (/does not exist|undefined_table|42P01|has no field|Unknown field/i.test(m)) return "schema_missing";
  return "unreachable";
}

/** Pesan Indonesia singkat + kode mesin untuk respons 503 login & health. */
export function dbFailureInfo(kind: DbFailureKind): { code: string; error: string; hint: string } {
  switch (kind) {
    case "not_configured":
      return {
        code: "DB_NOT_CONFIGURED",
        error: "Sistem belum dikonfigurasi: basis data belum diatur di server. Hubungi administrator.",
        hint: "Isi DATABASE_URL di environment server (Vercel → Project → Settings → Environment Variables).",
      };
    case "schema_missing":
      return {
        code: "DB_SCHEMA_MISSING",
        error: "Sistem belum siap: struktur tabel belum dibuat di basis data. Hubungi administrator.",
        hint: "Jalankan `npm run db:init` lalu `npm run db:sign` terhadap database yang sama (lihat README §12).",
      };
    default:
      return {
        code: "DB_UNREACHABLE",
        error: "Sistem sedang tidak tersedia: basis data tidak terjangkau. Hubungi administrator.",
        hint: "Periksa host, port, user, password DATABASE_URL dan izin akses IP server aplikasi ke basis data.",
      };
  }
}

// ---------- Password hashing (scrypt node:crypto, tanpa dependency) ----------

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  try {
    const [scheme, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;
    const candidate = crypto.scryptSync(plain, salt, 64);
    const expected = Buffer.from(hash, "hex");
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

// ---------- Token ----------

function sign(payload: string): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_SECRET wajib diatur di environment production.");
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

function b64url(json: unknown): string {
  return Buffer.from(JSON.stringify(json), "utf8").toString("base64url");
}

function fromB64url(s: string): unknown {
  return JSON.parse(Buffer.from(s, "base64url").toString("utf8"));
}

export function createToken(session: AdminSession): { token: string; maxAge: number } {
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.ADMIN_SECRET || process.env.ADMIN_SECRET.length < 32)
  ) {
    throw new Error("ADMIN_SECRET (minimal 32 karakter) wajib diatur di production.");
  }
  const expiry = Date.now() + TTL_MS;
  const body = b64url({ e: expiry, s: session });
  return { token: `${body}.${sign(body)}`, maxAge: Math.floor(TTL_MS / 1000) };
}

/** Verifikasi token → sesi (cek isActive ke DB).
 * Task 78 (v1.3.0): jalur token legacy (format `${expiry}.${hmac}` dari
 * auth password-tunggal) DIHAPUS — cookie lama gugur di sini dan pemegangnya
 * diminta login ulang lewat akun RBAC masing-masing. Semua sesi kini wajib
 * punya baris AdminUser yang masih aktif (gugur saat dinonaktifkan). */
export async function verifyToken(token: string | undefined | null): Promise<AdminSession | null> {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  let session: AdminSession | null = null;
  try {
    const expected = sign(body);
    if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
      return null;
    }
    const parsed = fromB64url(body) as { e?: number; s?: AdminSession };
    if (!parsed?.e || !parsed?.s || parsed.e < Date.now()) return null;
    session = parsed.s;
  } catch {
    return null;
  }
  // Cek ulang ke DB: user harus masih ada & aktif (gugur saat dinonaktifkan).
  try {
    const row = await db.adminUser.findUnique({ where: { id: session?.id } });
    if (!row || row.isActive === false) return null;
    // Task 123 (v1.6.1) — BUG "sesi beku": token menyimpan peran & nama pada
    // saat login, dan sebelumnya hanya `isActive` yang dicek ulang. Akibatnya
    // akun yang diturunkan (mis. ADMIN → KARYAWAN) atau dinaikkan oleh OWNER
    // MASIH memakai hak lama di sesi berjalan sampai cookie kedaluwarsa
    // (12 jam). Token kini hanyalah "tiket": identitas (id/email/nama) dan
    // terutama PERAN selalu dibaca dari basis data pada setiap request, sehingga
    // perubahan peran berlaku SEKETIKA di semua sesi aktif. Peran di DB yang
    // tak dikenal (data rusak) → sesi gugur (fail-closed).
    const liveRole = String(row.role) as AdminRole;
    if (!(ADMIN_ROLE_LIST as readonly string[]).includes(liveRole)) return null;
    session = { id: String(row.id), email: String(row.email), name: String(row.name), role: liveRole };
  } catch {
    // DB tidak tersedia — terima sesi token (masa aktif 12 jam tetap berlaku)
  }
  return session;
}

// ---------- Role gate ----------

export function hasRole(session: AdminSession | null, allowed: readonly string[]): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}

// ---------- Anti lintas-situs (login CSRF) — Task 123 (v1.6.1) ----------

/**
 * Deteksi request mutasi yang dikirim dari origin lain (login CSRF: situs
 * penyerang memaksa browser korban masuk ke akun MILIK penyerang lewat
 * `fetch(..., {mode:"no-cors"})` berbody `text/plain` — `req.json()` tetap
 * mem-parsingnya). Cookie sesi `SameSite=Lax` melindungi endpoint lain, tetapi
 * endpoint login memang tidak butuh cookie, sehingga wajib diperiksa eksplisit.
 *
 * Aturan (fail-open HANYA untuk klien non-browser yang tidak mengirim header):
 *  • `sec-fetch-site: cross-site` → tolak (browser modern selalu mengirim ini
 *    pada fetch/XHR/form).
 *  • `origin` ada dan host-nya ≠ host request (`x-forwarded-host` lalu `host`;
 *    Caddy meneruskan `Host {host}` apa adanya) → tolak. `Origin: null`
 *    (iframe sandbox / file://) juga ditolak: browser sah selalu mengirim
 *    origin nyata, klien non-browser tidak mengirim origin sama sekali.
 *  • Tanpa `sec-fetch-site` dan tanpa `origin` (curl, skrip QA, CI) → layani.
 */
export function isCrossSiteRequest(req: { headers: { get(name: string): string | null } }): boolean {
  if (req.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  if (origin === "null") return true;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host !== host.trim();
  } catch {
    return true;
  }
}

// ---------- Seed 6 pengguna default ----------

/** Definisi 6 akun default (mandat owner: CEO, admin, manager, editor,
 * SEO, karyawan) — struktur akun saja (tanpa password per akun).
 * Riwayat aturan password bootstrap:
 *  • v1.0.0–v1.1.0: 6 password default ter-commit di kode + README.
 *  • Task 77 (v1.2.0, temuan audit I-01): password default DIHAPUS dari repo
 *    (hukumnya TERKETAHUI publik) → env `ADMIN_SEED_PASSWORDS` atau acak.
 *  • Task 124 (v1.7.0, mandat owner "kerjakan"): password BAWAAN kembali ada
 *    di kode untuk instalasi baru — `DEFAULT_SEED_PASSWORD` — dengan syarat
 *    env `ADMIN_SEED_PASSWORDS` tetap MENIMPA-nya per akun, dan peringatan
 *    wajib tercetak di log. Repo ini publik: password bawaan WAJIB diganti
 *    setelah login pertama. */
export const DEFAULT_ADMIN_USERS: { username: string; email: string; name: string; role: AdminRole }[] = [
  { username: "ceo", email: "ceo@pusatperizinan.web.id", name: "CEO / Owner", role: "OWNER" },
  { username: "admin", email: "admin@pusatperizinan.web.id", name: "Administrator", role: "ADMIN" },
  { username: "manager", email: "manager@pusatperizinan.web.id", name: "Manager Operasional", role: "MANAGER" },
  { username: "editor", email: "editor@pusatperizinan.web.id", name: "Editor Konten", role: "EDITOR" },
  { username: "seo", email: "seo@pusatperizinan.web.id", name: "SEO Manager", role: "SEO" },
  { username: "karyawan", email: "karyawan@pusatperizinan.web.id", name: "Karyawan Operasional", role: "KARYAWAN" },
];

/** Password BAWAAN akun bootstrap (Task 124, v1.7.0 — mandat owner).
 *  Dipakai HANYA ketika tabel AdminUser kosong DAN akun tersebut tidak punya
 *  entri valid di env `ADMIN_SEED_PASSWORDS`. Karena repo ini publik, nilai
 *  ini harus dianggap TERKETAHUI: ganti setelah login pertama (OWNER → menu
 *  Pengguna, atau Profil Saya). Produksi dianjurkan menetapkan
 *  `ADMIN_SEED_PASSWORDS` agar password bawaan tidak pernah terpakai. */
export const DEFAULT_SEED_PASSWORD = "B3rk@h165165";

/** Password bootstrap per akun: env ADMIN_SEED_PASSWORDS dulu, sisanya
 * password BAWAAN (DEFAULT_SEED_PASSWORD) dengan peringatan di log. */
function resolveSeedPasswords(): Record<string, string> {
  const out: Record<string, string> = {};
  let fromEnv: Record<string, string> = {};
  const raw = process.env.ADMIN_SEED_PASSWORDS;
  if (raw && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const u of DEFAULT_ADMIN_USERS) {
        const v = parsed[u.username];
        if (typeof v === "string" && v.length >= 8) fromEnv[u.username] = v;
        else if (v !== undefined) console.warn(`[admin-auth] ADMIN_SEED_PASSWORDS.${u.username} diabaikan — minimal 8 karakter`);
      }
    } catch {
      console.warn("[admin-auth] ADMIN_SEED_PASSWORDS bukan JSON valid — diabaikan, pakai password BAWAAN");
    }
  }
  const usingDefault: string[] = [];
  for (const u of DEFAULT_ADMIN_USERS) {
    if (fromEnv[u.username]) {
      out[u.username] = fromEnv[u.username];
      continue;
    }
    out[u.username] = DEFAULT_SEED_PASSWORD;
    usingDefault.push(u.username);
  }
  if (usingDefault.length) {
    // Nilai password sengaja TIDAK dicetak — cukup nama akun + perintah ganti.
    console.warn(
      `[ADMIN-SEED] Password BAWAAN dari kode dipakai untuk akun: ${usingDefault.join(", ")}. ` +
        "Repo ini publik — WAJIB ganti password akun tersebut setelah login pertama (menu Pengguna / Profil Saya)."
    );
  }
  return out;
}

/** Idempoten: isi 6 akun default bila tabel AdminUser masih kosong.
 * Dipanggil otomatis saat login pertama — bootstrap tanpa akses terminal.
 * Password berasal dari resolveSeedPasswords(): env ADMIN_SEED_PASSWORDS
 * bila ada, selain itu password BAWAAN DEFAULT_SEED_PASSWORD (Task 124,
 * v1.7.0 — mandat owner; wajib diganti setelah login pertama). */
export async function ensureAdminUsersSeeded(): Promise<void> {
  try {
    const count = await db.adminUser.count({});
    if (count > 0) return;
    const passwords = resolveSeedPasswords();
    for (const u of DEFAULT_ADMIN_USERS) {
      await db.adminUser.upsert({
        where: { email: u.email },
        update: { name: u.name, role: u.role, isActive: true },
        create: { email: u.email, name: u.name, role: u.role, passwordHash: hashPassword(passwords[u.username]), isActive: true },
      });
    }
    console.log(`[admin-auth] Seed ${DEFAULT_ADMIN_USERS.length} akun admin selesai (password: env atau log server).`);
  } catch {
    // DB belum siap — login berikutnya mencoba lagi
  }
}
