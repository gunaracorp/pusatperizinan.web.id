import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import {
  ADMIN_COOKIE, hasRole, hashPassword, verifyToken,
} from "@/lib/admin-auth";
import { writeAudit } from "@/lib/content-cms";
import { ADMIN_ROLE_LIST, parseNewAccount } from "@/lib/admin/tools";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET/POST/PATCH /api/admin/users (Task 75;
// Task 122 v1.6.0: + POST buat akun staf, + PATCH peran)
// Manajemen akun RBAC: OWNER/ADMIN melihat daftar; hanya OWNER yang
// boleh menambah akun, mengganti peran, menonaktifkan/mengaktifkan,
// atau mengganti password. Pemilik TIDAK bisa menurunkan peran atau
// menonaktifkan akunnya sendiri (anti terkunci dari dashboard).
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
    if (body.isActive !== undefined) {
      if (String(user.id) === String(me?.id)) {
        return NextResponse.json({ success: false, error: "Akun Anda sendiri tidak bisa dinonaktifkan." }, { status: 400 });
      }
      data.isActive = Boolean(body.isActive);
    }
    if (body.role !== undefined) {
      if (String(user.id) === String(me?.id)) {
        return NextResponse.json({ success: false, error: "Peran akun Anda sendiri tidak bisa diubah." }, { status: 400 });
      }
      if (!(ADMIN_ROLE_LIST as readonly string[]).includes(String(body.role))) {
        return NextResponse.json({ success: false, error: "Peran tidak dikenal." }, { status: 400 });
      }
      data.role = String(body.role);
    }
    if (typeof body.newPassword === "string" && body.newPassword.length >= 10) {
      data.passwordHash = hashPassword(body.newPassword);
    } else if (body.newPassword !== undefined) {
      return NextResponse.json({ success: false, error: "Password minimal 10 karakter." }, { status: 400 });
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

// ============================================================
// POST /api/admin/users — OWNER membuat akun staf baru (Task 122).
// { email, name, role, password(>=10) } → AuditLog CREATE.
// ============================================================
export async function POST(req: NextRequest) {
  const me = await session();
  if (!hasRole(me, ["OWNER"])) {
    return NextResponse.json({ success: false, error: "Hanya OWNER yang boleh menambah akun." }, { status: 403 });
  }
  try {
    const parsed = parseNewAccount(await req.json().catch(() => null));
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const { email, name, role, password } = parsed.value;
    const existing = await db.adminUser.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ success: false, error: "Email sudah terdaftar." }, { status: 409 });
    }
    const created = await db.adminUser.create({
      data: { email, name, role, passwordHash: hashPassword(password), isActive: true },
    });
    await writeAudit({
      actor: me?.email ?? "owner",
      action: "CREATE",
      entity: "AdminUser",
      entityId: String(created.id),
      summary: `Akun ${email} (${role}) dibuat oleh ${me?.email ?? "?"}`,
    });
    return NextResponse.json({ success: true, data: { id: created.id, email, name, role } }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal membuat akun" },
      { status: 500 }
    );
  }
}
