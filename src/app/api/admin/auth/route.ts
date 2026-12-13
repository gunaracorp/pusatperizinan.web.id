import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, adminPassword, createToken, verifyToken,
  ensureAdminUsersSeeded, verifyPassword, type AdminSession,
} from "@/lib/admin-auth";

// ============================================================
// PUSATPERIZINAN.WEB.ID — POST /api/admin/auth (Task 75, RBAC)
// Login multi-user (username/email + password, tabel AdminUser,
// scrypt) — 6 akun default di-seed otomatis saat login pertama.
// Fallback transisi: {password} saja memakai ADMIN_PASSWORD lama.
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

    let session: AdminSession | null = null;

    // 1) Jalur RBAC multi-user
    if (username) {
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
    } else {
      // 2) Fallback transisi: password tunggal env (role ADMIN)
      if (adminPassword() && password === adminPassword()) {
        session = { id: "legacy", email: "legacy@admin", name: "Admin (transisi)", role: "ADMIN" };
      }
    }

    if (!session) {
      return NextResponse.json({ success: false, error: "Username atau password salah." }, { status: 401 });
    }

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
