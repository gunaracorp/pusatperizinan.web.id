import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// GET   /api/admin/consultations — daftar permintaan konsultasi
// PATCH /api/admin/consultations — ubah status (PENDING/CONFIRMED/DONE/CANCELLED)
// Task 78 (v1.3.0): tulis kini ber-gate role server-side (RBAC) —
// sesuai NAV UI: OWNER/ADMIN/MANAGER/KARYAWAN (modul Konsultasi).
// ============================================================

const STATUSES = ["PENDING", "CONFIRMED", "DONE", "CANCELLED"];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER", "KARYAWAN"] as const;

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const status = req.nextUrl.searchParams.get("status") || "";
    const rows = await db.consultation.findMany({
      where: status && STATUSES.includes(status) ? { status } : {},
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ success: true, data: { rows } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat konsultasi" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — role lain (mis. EDITOR/SEO) ditolak 403.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah konsultasi.` },
      { status: 403 }
    );
  }
  try {
    const { id, status } = await req.json();
    if (!id || !STATUSES.includes(status)) {
      return NextResponse.json({ success: false, error: "Payload tidak valid" }, { status: 400 });
    }
    const updated = await db.consultation.update({ where: { id }, data: { status } });
    return NextResponse.json({ success: true, data: updated });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui konsultasi" },
      { status: 500 }
    );
  }
}
