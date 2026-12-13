import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// POST  /api/admin/orders/events — admin catat progres pesanan
// GET   /api/admin/orders/events?orderNo= — riwayat progres pesanan
// (langkah 15 ROADMAP-99 — progress tracker; tampil publik di /lacak)
// Task 78 (v1.3.0): tulis kini ber-gate role server-side (RBAC) —
// sesuai NAV UI: OWNER/ADMIN/MANAGER (modul Pesanan).
// ============================================================

const STAGES = ["VERIFIKASI", "DIPROSES", "DOKUMEN", "SELESAI", "CATATAN"];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

export async function POST(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — catatan progres tampil di halaman
  // publik /lacak; hanya operasional yang boleh menulis.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mencatat progres pesanan.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json().catch(() => null);
    const orderNo = String(body?.orderNo || "").trim();
    const stage = String(body?.stage || "").trim();
    const message = String(body?.message || "").trim();

    if (!orderNo || !stage || !message) {
      return NextResponse.json({ success: false, error: "orderNo, stage, dan message wajib diisi" }, { status: 400 });
    }
    if (!STAGES.includes(stage)) {
      return NextResponse.json({ success: false, error: `stage harus salah satu dari: ${STAGES.join(", ")}` }, { status: 400 });
    }
    if (message.length < 3 || message.length > 300) {
      return NextResponse.json({ success: false, error: "message 3–300 karakter" }, { status: 400 });
    }

    const order = await db.order.findUnique({ where: { orderNo } });
    if (!order) {
      return NextResponse.json({ success: false, error: "Pesanan tidak ditemukan" }, { status: 404 });
    }

    const event = await db.orderEvent.create({
      data: { orderNo, stage, message, actor: "admin" },
    });

    return NextResponse.json({ success: true, data: { id: event.id, createdAt: event.createdAt } });
  } catch (e) {
    console.error("[admin/orders/events] POST error:", e);
    return NextResponse.json({ success: false, error: "Gagal menyimpan progres" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const orderNo = req.nextUrl.searchParams.get("orderNo")?.trim() || "";
    if (!orderNo) {
      return NextResponse.json({ success: false, error: "orderNo wajib diisi" }, { status: 400 });
    }
    const events = await db.orderEvent.findMany({
      where: { orderNo },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ success: true, data: { events } });
  } catch (e) {
    console.error("[admin/orders/events] GET error:", e);
    return NextResponse.json({ success: false, error: "Gagal memuat progres" }, { status: 500 });
  }
}
