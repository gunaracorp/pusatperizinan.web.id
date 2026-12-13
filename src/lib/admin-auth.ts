import crypto from "crypto";
import { db } from "@/lib/db";

// ============================================================
// PUSATPERIZINAN.WEB.ID — Admin Auth RBAC (Task 75, v1.0.0)
// Dashboard terpisah di pusatperizinan.web.id — SATU DATABASE
// dengan situs publik pusatperizinan.com (saling terhubung).
// Login multi-user: tabel AdminUser (scrypt + salt per-user).
// Token = HMAC-SHA256(payload b64) di cookie httpOnly, payload
// memuat expiry + identitas (id/email/nama/role) — dicek ulang
// ke DB tiap request (isActive) supaya nonaktif langsung gugur.
// Fallback legacy: ADMIN_PASSWORD tunggal → role ADMIN (transisi).
// ============================================================

export const ADMIN_COOKIE = "pp_admin_token";
const TTL_MS = 12 * 60 * 60 * 1000; // sesi 12 jam

export type AdminRole = "OWNER" | "ADMIN" | "MANAGER" | "EDITOR" | "SEO" | "CATALOG" | "KARYAWAN";

export interface AdminSession {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

/** Password diatur lewat env ADMIN_PASSWORD (jalur transisi lama). */
export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "admin2026");
}

function secret(): string {
  return process.env.ADMIN_SECRET || (process.env.NODE_ENV === "production" ? "" : "pusatperizinan-web-id-secret");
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

/** Verifikasi token → sesi (cek isActive ke DB). Token lama (format
 * legacy expiry.hmac) dipetakan ke role ADMIN agar transisi aman. */
export async function verifyToken(token: string | undefined | null): Promise<AdminSession | null> {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  let session: AdminSession | null = null;
  let isLegacy = false;
  if (/^\d+$/.test(body)) {
    // token lama: `${expiry}.${hmac(expiry)}` dari single-password auth
    if (!verifyTokenLegacyHmac(body, sig)) return null;
    isLegacy = true;
  } else {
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
  }
  if (isLegacy) {
    if (process.env.NODE_ENV === "production" && !adminPassword()) return null;
    return { id: "legacy", email: "legacy@admin", name: "Admin (transisi)", role: "ADMIN" };
  }
  // Cek ulang ke DB: user harus masih ada & aktif (gugur saat dinonaktifkan).
  // FIX Task 76 (v1.1.0): sesi legacy transisi (id "legacy" — jalur
  // ADMIN_PASSWORD) TIDAK punya baris AdminUser — re-check lama menolaknya
  // selalu (401 setelah login sukses, ditemukan CI smoke). Jalur legacy
  // diperiksa langsung dari env saat login, jadi dikecualikan dari re-check;
  // memalsukannya membutuhkan ADMIN_SECRET (privilege yang sama dgn token asli).
  try {
    if (session?.id !== "legacy") {
      const row = await db.adminUser.findUnique({ where: { id: session?.id } });
      if (!row || row.isActive === false) return null;
    }
  } catch {
    // DB tidak tersedia — terima sesi token (masa aktif 12 jam tetap berlaku)
  }
  return session;
}

function verifyTokenLegacyHmac(payload: string, sig: string): boolean {
  try {
    const expected = sign(payload);
    if (expected.length !== sig.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  } catch {
    return false;
  }
}

// ---------- Role gate ----------

export function hasRole(session: AdminSession | null, allowed: readonly string[]): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}

// ---------- Seed 6 pengguna default ----------

/** 6 akun default (mandat owner: CEO, admin, manager, editor, SEO, karyawan).
 * Password default WAJIB diganti setelah login pertama (endpoint /api/admin/users). */
export const DEFAULT_ADMIN_USERS: { username: string; email: string; name: string; role: AdminRole; password: string }[] = [
  { username: "ceo", email: "ceo@pusatperizinan.web.id", name: "CEO / Owner", role: "OWNER", password: "PPZ-CEO-2026#x7Km" },
  { username: "admin", email: "admin@pusatperizinan.web.id", name: "Administrator", role: "ADMIN", password: "PPZ-Admin-2026#m4Tq" },
  { username: "manager", email: "manager@pusatperizinan.web.id", name: "Manager Operasional", role: "MANAGER", password: "PPZ-Mgr-2026#v8Rn" },
  { username: "editor", email: "editor@pusatperizinan.web.id", name: "Editor Konten", role: "EDITOR", password: "PPZ-Editor-2026#p2Wz" },
  { username: "seo", email: "seo@pusatperizinan.web.id", name: "SEO Manager", role: "SEO", password: "PPZ-SEO-2026#k5Jd" },
  { username: "karyawan", email: "karyawan@pusatperizinan.web.id", name: "Karyawan Operasional", role: "KARYAWAN", password: "PPZ-Staff-2026#t9Hb" },
];

/** Idempoten: isi 6 akun default bila tabel AdminUser masih kosong.
 * Dipanggil otomatis saat login pertama — bootstrap tanpa akses terminal. */
export async function ensureAdminUsersSeeded(): Promise<void> {
  try {
    const count = await db.adminUser.count({});
    if (count > 0) return;
    for (const u of DEFAULT_ADMIN_USERS) {
      await db.adminUser.upsert({
        where: { email: u.email },
        update: { name: u.name, role: u.role, isActive: true },
        create: { email: u.email, name: u.name, role: u.role, passwordHash: hashPassword(u.password), isActive: true },
      });
    }
  } catch {
    // DB belum siap — login berikutnya mencoba lagi
  }
}
