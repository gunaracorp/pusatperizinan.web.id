import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// GET   /api/admin/orders — daftar pesanan (search/filter/paginasi)
// PATCH /api/admin/orders — admin ubah status manual (mis. transfer
//         manual dikonfirmasi, atau kembalikan ke PENDING)
// Task 78 (v1.3.0): tulis kini ber-gate role server-side (RBAC) —
// sesuai NAV UI: OWNER/ADMIN/MANAGER (modul Pesanan).
// ============================================================

const STATUSES = ["PENDING", "PAID", "FAILED", "EXPIRED", "CANCELLED", "CHALLENGE", "REFUNDED"];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("query")?.trim() || "";
    const status = sp.get("status") || "";
    const sort = sp.get("sort") || "newest";
    const page = Math.max(1, Number(sp.get("page") || 1));
    const perPage = 15;

    const where = {
      ...(q && {
        OR: [
          { orderNo: { contains: q } },
          { customerName: { contains: q } },
          { customerPhone: { contains: q } },
          { serviceName: { contains: q } },
        ],
      }),
      ...(status && { status }),
    };

    const [total, orders, agg] = await Promise.all([
      db.order.count({ where }),
      db.order.findMany({
        where,
        orderBy: { createdAt: sort === "oldest" ? "asc" : "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);

    const revenue = await db.order.aggregate({
      _sum: { amount: true },
      where: { status: "PAID" },
    });

    return NextResponse.json({
      success: true,
      data: {
        rows: orders.map((o) => ({
          id: o.id,
          orderNo: o.orderNo,
          serviceName: o.serviceName,
          amount: o.amount,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          provider: o.provider,
          paymentMethod: o.paymentMethod,
          status: o.status,
          notes: o.notes,
          createdAt: o.createdAt,
          paidAt: o.paidAt,
        })),
        total,
        page,
        perPage,
        pages: Math.max(1, Math.ceil(total / perPage)),
        byStatus: agg.map((g) => ({ status: g.status, count: g._count._all })),
        paidTotal: revenue._sum.amount || 0,
      },
    });
  } catch (e) {
    console.error("[admin/orders] GET error:", e);
    return NextResponse.json({ success: false, error: "Kesalahan server" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — perubahan status pesanan = aksi
  // operasional (uang masuk); EDITOR/SEO/KARYAWAN ditolak 403.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah pesanan.` },
      { status: 403 }
    );
  }
  try {
    const body = (await req.json()) as { orderNo?: string; status?: string };
    if (!body.orderNo || !body.status || !STATUSES.includes(body.status)) {
      return NextResponse.json({ success: false, error: "orderNo & status wajib valid" }, { status: 400 });
    }

    const updated = await db.order.update({
      where: { orderNo: body.orderNo },
      data: {
        status: body.status,
        paidAt: body.status === "PAID" ? new Date() : undefined,
      },
    });

    return NextResponse.json({ success: true, data: { orderNo: updated.orderNo, status: updated.status } });
  } catch (e) {
    console.error("[admin/orders] PATCH error:", e);
    return NextResponse.json({ success: false, error: "Gagal update pesanan" }, { status: 500 });
  }
}
