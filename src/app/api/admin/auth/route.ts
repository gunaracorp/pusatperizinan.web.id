import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, createToken, verifyToken,
  ensureAdminUsersSeeded, hashPassword, verifyPassword, type AdminSession,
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
    // Task 122: + email — untuk dialog "Profil Saya" (tanpa kueri tambahan).
    data: { authed: Boolean(session), name: session?.name, role: session?.role, email: session?.email },
  });
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, data: { authed: false } });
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
  const store = await cookies();
  const me = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  if (!me) return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });

  try {
    const parsed = parseOwnAccount(await req.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const value = parsed.value;

    const user = await db.adminUser.findUnique({ where: { id: me.id } });
    if (!user || user.isActive === false) {
      return NextResponse.json({ success: false, error: "Akun tidak aktif." }, { status: 403 });
    }

    const data: Record<string, unknown> = {};
    if (value.name !== undefined && value.name !== String(user.name)) data.name = value.name;
    if (value.newPassword !== undefined && value.currentPassword !== undefined) {
      if (!verifyPassword(value.currentPassword, String(user.passwordHash))) {
        return NextResponse.json({ success: false, error: "Password saat ini salah." }, { status: 403 });
      }
      data.passwordHash = hashPassword(value.newPassword);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ success: true, data: { name: String(user.name) }, unchanged: true });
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
    const res = NextResponse.json({ success: true, data: { name } });
    if (data.name !== undefined) {
      // Nama tersimpan di dalam token — terbitkan ulang agar sesi & UI konsisten.
      const { token, maxAge } = createToken({ ...me, name });
      res.cookies.set(ADMIN_COOKIE, token, { ...COOKIE_OPTS, maxAge });
    }
    return res;
  } catch {
    return NextResponse.json({ success: false, error: "Request tidak valid" }, { status: 400 });
  }
}
