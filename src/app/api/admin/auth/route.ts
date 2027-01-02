import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, createToken, verifyToken,
  ensureAdminUsersSeeded, hashPassword, verifyPassword, isCrossSiteRequest,
  dbFailureKind, dbFailureInfo, type AdminSession,
} from "@/lib/admin-auth";
import { parseOwnAccount } from "@/lib/admin/tools";
import { writeAudit } from "@/lib/content-cms";
import { loginThrottleCheck, loginThrottleFail, loginThrottleSuccess } from "@/lib/login-throttle";

// ============================================================
// PUSATPERIZINAN.WEB.ID — POST /api/admin/auth (Task 75, RBAC)
// Login multi-user (username/email + password, tabel AdminUser,
// scrypt) — 6 akun default di-seed otomatis saat login pertama.
// Task 76 (v1.1.0): + throttle brute-force per IP+username
// (5 kegagalan dalam 10 menit → kunci 10 menit, respons 429).
// Task 78 (v1.3.0): fallback transisi password tunggal
// ADMIN_PASSWORD DIHAPUS — username kini WAJIB, semua login
// lewat akun RBAC (satu akun per orang, aksi ter-audit).
// Task 123 (v1.6.1) "Gembok Hidup": request mutasi lintas-situs
// ditolak (login CSRF), durasi respons setara untuk akun yang tak
// ditemukan (anti enumerasi timing), karakter kontrol dibersihkan,
// kegagalan basis data dilaporkan 503 (bukan 400 menyesatkan), dan
// seluruh respons endpoint ini `Cache-Control: no-store`.
// GET  — info sesi (untuk dashboard menampilkan nama & role)
// DELETE — logout
// ============================================================

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Batas masukan wajar — lebih dari ini ditolak tanpa menyentuh DB. */
const USERNAME_MAX = 120;
const PASSWORD_MAX = 512;

/** Hash umpan (scrypt) untuk jalur "akun tidak ditemukan" agar durasi
 * respons setara dengan jalur "password salah" — username tidak bisa
 * dienumerasi lewat pengukuran waktu (Task 123). */
const DUMMY_PASSWORD_HASH = hashPassword("pp-timing-equalizer");

/** Respons JSON endpoint sesi: tidak boleh disimpan cache mana pun. */
function sessionJson(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function crossSiteRejected() {
  return sessionJson({ success: false, error: "Permintaan lintas situs ditolak." }, 403);
}

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteRejected();

  let body: unknown;
  try {
    body = await req.json();
  } catch (e) {
    // Task 125 (v1.7.1): body tidak terbaca (kosong / bukan JSON — mis. dipotong
    // proxy/redirect). Pesan lama "Request tidak valid" tidak memberi petunjuk apa pun.
    console.warn("[admin-auth] login: body tidak terbaca", e instanceof Error ? e.message : e, {
      contentType: req.headers.get("content-type"),
      contentLength: req.headers.get("content-length"),
    });
    return sessionJson(
      { success: false, code: "BODY_UNREADABLE", error: "Data login tidak terbaca oleh server. Muat ulang halaman lalu coba lagi." },
      400
    );
  }
  const input = (body && typeof body === "object" && !Array.isArray(body) ? body : {}) as Record<string, unknown>;
  // Karakter kontrol (termasuk NUL — ditolak PostgreSQL dengan exception)
  // dibersihkan agar username aneh tidak pernah memicu error basis data.
  const username = typeof input.username === "string"
    ? input.username.replace(/[\u0000-\u001f\u007f]/g, "").trim().toLowerCase()
    : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!password) {
    return sessionJson({ success: false, error: "Password wajib diisi." }, 400);
  }
  // Task 78 (v1.3.0): username WAJIB — jalur password-tunggal legacy
  // (env ADMIN_PASSWORD, sesi id "legacy") sudah dihapus; login hanya
  // lewat akun RBAC agar setiap aksi terikat identitas + audit trail.
  if (!username) {
    return sessionJson(
      { success: false, error: "Username wajib diisi (ceo, admin, manager, editor, seo, atau karyawan)." },
      400
    );
  }
  // Masukan di luar batas wajar: ditolak sebagai kredensial salah (tanpa
  // oracle tambahan, tanpa kueri basis data).
  if (username.length > USERNAME_MAX || password.length > PASSWORD_MAX) {
    return sessionJson({ success: false, error: "Username atau password salah." }, 401);
  }

  // Task 76 (v1.1.0): gerbang anti-brute-force sebelum menyentuh DB
  const throttle = loginThrottleCheck(req, username);
  if (!throttle.allowed) {
    return sessionJson(
      { success: false, error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${throttle.retryAfterSeconds} detik.` },
      429,
      { "Retry-After": String(throttle.retryAfterSeconds) }
    );
  }

  let session: AdminSession | null = null;

  // Jalur RBAC multi-user (satu-satunya jalur login sejak v1.3.0)
  const email = username.includes("@") ? username : `${username}@pusatperizinan.web.id`;
  let user: Awaited<ReturnType<typeof db.adminUser.findUnique>> | null = null;
  try {
    await ensureAdminUsersSeeded();
    user = await db.adminUser.findUnique({ where: { email } });
  } catch (e) {
    // Basis data gagal: jangan disamarkan sebagai "request tidak valid" (400).
    // Task 125 (v1.7.1): sebab dikelaskan (belum dikonfigurasi / tabel belum
    // dibuat / tidak terjangkau) agar pemilik tahu apa yang diperbaiki di server.
    const info = dbFailureInfo(dbFailureKind(e));
    console.error(`[admin-auth] login gagal: ${info.code}`, e instanceof Error ? e.message : e);
    return sessionJson({ success: false, code: info.code, error: info.error }, 503);
  }

  // Selalu jalankan tepat SATU verifikasi scrypt, baik akun ditemukan maupun
  // tidak, agar durasi respons tidak membocorkan keberadaan akun.
  const usable = user !== null && user.isActive !== false;
  const passwordOk = verifyPassword(password, usable ? String(user.passwordHash) : DUMMY_PASSWORD_HASH);
  if (usable && passwordOk && user) {
    session = {
      id: String(user.id),
      email: String(user.email),
      name: String(user.name),
      role: String(user.role) as AdminSession["role"],
    };
    try {
      await db.adminUser.update({ where: { id: String(user.id) }, data: { lastLoginAt: new Date() } as any });
    } catch {
      // pembaruan "login terakhir" bersifat informasional — jangan gagalkan login
    }
  }

  if (!session) {
    loginThrottleFail(req, username); // Task 76: catat kegagalan
    return sessionJson({ success: false, error: "Username atau password salah." }, 401);
  }

  loginThrottleSuccess(req, username); // Task 76: login sukses → reset riwayat
  let token: string;
  let maxAge: number;
  try {
    ({ token, maxAge } = createToken(session));
  } catch (e) {
    // ADMIN_SECRET kosong / < 32 karakter di produksi: sebelumnya exception ini
    // kabur ke handler 500 tanpa penjelasan. Beri pesan yang bisa ditindaklanjuti.
    console.error("[admin-auth] login gagal: ADMIN_SECRET tidak valid", e instanceof Error ? e.message : e);
    return sessionJson(
      { success: false, code: "ADMIN_SECRET_INVALID", error: "Konfigurasi server belum lengkap (ADMIN_SECRET). Hubungi administrator." },
      500
    );
  }
  const res = sessionJson({ success: true, data: { authed: true, name: session.name, role: session.role } });
  res.cookies.set(ADMIN_COOKIE, token, { ...COOKIE_OPTS, maxAge });
  return res;
}

export async function GET() {
  const store = await cookies();
  const session = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  return sessionJson({
    success: true,
    // Task 122: + email — untuk dialog "Profil Saya" (tanpa kueri tambahan).
    data: { authed: Boolean(session), name: session?.name, role: session?.role, email: session?.email },
  });
}

export async function DELETE(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteRejected();
  const res = sessionJson({ success: true, data: { authed: false } });
  res.cookies.set(ADMIN_COOKIE, "", { ...COOKIE_OPTS, maxAge: 0 });
  return res;
}

// ============================================================
// PATCH /api/admin/auth — ubah akun SENDIRI (Task 122, v1.6.0):
// { name? , currentPassword? , newPassword? }
//  • nama          : 2–80 karakter; cookie sesi diterbitkan ulang agar
//                    nama baru langsung tampil di bilah dashboard.
//  • newPassword   : minimal 10 karakter (kebijakan akun admin), wajib
//                    disertai currentPassword yang benar (scrypt).
// Setiap perubahan berjejak di AuditLog (tanpa PII di ringkasan).
// ============================================================
export async function PATCH(req: NextRequest) {
  if (isCrossSiteRequest(req)) return crossSiteRejected();
  const store = await cookies();
  const me = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  if (!me) return sessionJson({ success: false, error: "Tidak terautentikasi" }, 401);

  try {
    const parsed = parseOwnAccount(await req.json().catch(() => null));
    if (!parsed.ok) return sessionJson({ success: false, error: parsed.error }, 400);
    const value = parsed.value;

    const user = await db.adminUser.findUnique({ where: { id: me.id } });
    if (!user || user.isActive === false) {
      return sessionJson({ success: false, error: "Akun tidak aktif." }, 403);
    }

    const data: Record<string, unknown> = {};
    if (value.name !== undefined && value.name !== String(user.name)) data.name = value.name;
    if (value.newPassword !== undefined && value.currentPassword !== undefined) {
      if (!verifyPassword(value.currentPassword, String(user.passwordHash))) {
        return sessionJson({ success: false, error: "Password saat ini salah." }, 403);
      }
      data.passwordHash = hashPassword(value.newPassword);
    }

    if (Object.keys(data).length === 0) {
      return sessionJson({ success: true, data: { name: String(user.name) }, unchanged: true });
    }

    await db.adminUser.update({ where: { id: me.id }, data: data as never });
    await writeAudit({
      actor: me.email,
      action: "UPDATE",
      entity: "AdminUser",
      entityId: me.id,
      summary: data.passwordHash ? "Mengganti password akun sendiri" : "Memperbarui nama akun sendiri",
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: req.headers.get("user-agent")?.slice(0, 200) ?? null,
    });

    const name = String(data.name ?? user.name);
    const res = sessionJson({ success: true, data: { name } });
    if (data.name !== undefined) {
      // Nama tersimpan di dalam token — terbitkan ulang agar sesi & UI konsisten.
      const { token, maxAge } = createToken({ ...me, name });
      res.cookies.set(ADMIN_COOKIE, token, { ...COOKIE_OPTS, maxAge });
    }
    return res;
  } catch {
    return sessionJson({ success: false, error: "Request tidak valid" }, 400);
  }
}
