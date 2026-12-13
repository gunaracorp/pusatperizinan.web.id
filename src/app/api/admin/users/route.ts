import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, hasRole, hashPassword, verifyToken,
} from "@/lib/admin-auth";
import { writeAudit } from "@/lib/content-cms";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET/PATCH /api/admin/users (Task 75)
// Manajemen 6 akun RBAC: OWNER/ADMIN melihat daftar; hanya OWNER
// yang boleh menonaktifkan/mengaktifkan atau mengganti password.
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

export async function GET() {
  const me = await session();
  if (!hasRole(me, ["OWNER", "ADMIN"])) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const rows = await db.adminUser.findMany({
      orderBy: [{ role: "asc" }, { email: "asc" }],
      select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    });
    return NextResponse.json({ success: true, data: { users: rows } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat pengguna" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const me = await session();
  if (!hasRole(me, ["OWNER"])) {
    return NextResponse.json({ success: false, error: "Hanya OWNER yang boleh mengubah akun." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    const user = await db.adminUser.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ success: false, error: "Pengguna tidak ditemukan" }, { status: 404 });
    }
    const data: Record<string, unknown> = {};
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (typeof body.newPassword === "string" && body.newPassword.length >= 10) {
      data.passwordHash = hashPassword(body.newPassword);
    }
    if (!Object.keys(data).length) {
      return NextResponse.json({ success: false, error: "Tidak ada perubahan" }, { status: 400 });
    }
    await db.adminUser.update({ where: { id }, data: data as any });
    await writeAudit({
      action: "UPDATE",
      entity: "AdminUser",
      entityId: id,
      summary: `Akun ${String(user.email)} diperbarui oleh ${me?.email ?? "?"}`,
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui pengguna" },
      { status: 500 }
    );
  }
}
