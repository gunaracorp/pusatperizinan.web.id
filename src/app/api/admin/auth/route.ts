import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, createToken, verifyToken,
  ensureAdminUsersSeeded, verifyPassword, type AdminSession,
} from "@/lib/admin-auth";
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
// GET  — info sesi (untuk dashboard menampilkan nama & role)
// DELETE — logout
// ============================================================

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function POST(req: NextRequest) {
  try {
    await ensureAdminUsersSeeded();
    const body = await req.json();
    const password = typeof body.password === "string" ? body.password : "";
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";

    if (!password) {
      return NextResponse.json({ success: false, error: "Password wajib diisi." }, { status: 400 });
    }
    // Task 78 (v1.3.0): username WAJIB — jalur password-tunggal legacy
    // (env ADMIN_PASSWORD, sesi id "legacy") sudah dihapus; login hanya
    // lewat akun RBAC agar setiap aksi terikat identitas + audit trail.
    if (!username) {
      return NextResponse.json(
        { success: false, error: "Username wajib diisi (ceo, admin, manager, editor, seo, atau karyawan)." },
        { status: 400 }
      );
    }

    // Task 76 (v1.1.0): gerbang anti-brute-force sebelum menyentuh DB
    const throttle = loginThrottleCheck(req, username);
    if (!throttle.allowed) {
      return NextResponse.json(
        { success: false, error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${throttle.retryAfterSeconds} detik.` },
        { status: 429, headers: { "Retry-After": String(throttle.retryAfterSeconds) } }
      );
    }

    let session: AdminSession | null = null;

    // Jalur RBAC multi-user (satu-satunya jalur login sejak v1.3.0)
    const email = username.includes("@") ? username : `${username}@pusatperizinan.web.id`;
    const user = await db.adminUser.findUnique({ where: { email } });
    if (user && user.isActive !== false && verifyPassword(password, String(user.passwordHash))) {
      session = {
        id: String(user.id),
        email: String(user.email),
        name: String(user.name),
        role: String(user.role) as AdminSession["role"],
      };
      await db.adminUser.update({ where: { id: String(user.id) }, data: { lastLoginAt: new Date() } as any });
    }

    if (!session) {
      loginThrottleFail(req, username); // Task 76: catat kegagalan
      return NextResponse.json({ success: false, error: "Username atau password salah." }, { status: 401 });
    }

    loginThrottleSuccess(req, username); // Task 76: login sukses → reset riwayat
    const { token, maxAge } = createToken(session);
    const res = NextResponse.json({ success: true, data: { authed: true, name: session.name, role: session.role } });
    res.cookies.set(ADMIN_COOKIE, token, { ...COOKIE_OPTS, maxAge });
    return res;
  } catch {
    return NextResponse.json({ success: false, error: "Request tidak valid" }, { status: 400 });
  }
}

export async function GET() {
  const store = await cookies();
  const session = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  return NextResponse.json({
    success: true,
    data: { authed: Boolean(session), name: session?.name, role: session?.role },
  });
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, data: { authed: false } });
  res.cookies.set(ADMIN_COOKIE, "", { ...COOKIE_OPTS, maxAge: 0 });
  return res;
}
