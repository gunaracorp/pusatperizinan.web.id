import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, verifyToken } from "@/lib/admin-auth";
import { dateKeyWib, daysBetween, deriveOrderProgress, parseDay, revenueSeries, sumBy, canSeeFinance } from "@/lib/admin/tools";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET /api/admin/finance (Task 122, v1.6.0)
// Ringkasan KEUANGAN & OPERASIONAL untuk Mission Control — padanan
// "Dashboard v2 (revenue)" + "Projects (progress)" AdminLTE v4.
// Semua angka dihitung dari Order, OrderEvent, RefundTicket, dan
// Consultation — tanpa angka buatan.
// Akses: sesi + peran OWNER/ADMIN/MANAGER (data uang).
// ============================================================

const DAY = 86_400_000;

export async function GET() {
  const store = await cookies();
  const me = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  if (!me) return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  if (!canSeeFinance(me.role)) {
    return NextResponse.json({ success: false, error: "Peran Anda tidak berhak melihat data keuangan." }, { status: 403 });
  }

  try {
    const now = new Date();
    const today = dateKeyWib(now);
    const d30 = new Date(now.getTime() - 30 * DAY);
    const d60 = new Date(now.getTime() - 60 * DAY);

    const [paidRecent, pending, paidTotal, refundsPending, consultPending, recentPaid] = await Promise.all([
      db.order.findMany({
        where: { status: "PAID", paidAt: { gte: d60 } },
        select: { paidAt: true, amount: true },
        take: 5000,
      }),
      db.order.findMany({ where: { status: { in: ["PENDING", "CHALLENGE"] } }, select: { amount: true }, take: 5000 }),
      db.order.aggregate({ _sum: { amount: true }, _count: { _all: true }, where: { status: "PAID" } }),
      db.refundTicket.findMany({
        where: { status: "AJ" },
        orderBy: { createdAt: "asc" },
        take: 5,
        select: { ticket: true, nama: true, layanan: true, jumlah: true, createdAt: true },
      }),
      db.consultation.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "asc" },
        take: 5,
        select: { id: true, name: true, topic: true, preferredDate: true, preferredTime: true, createdAt: true },
      }),
      db.order.findMany({ where: { status: "PAID" }, orderBy: { paidAt: "desc" }, take: 40 }),
    ]);

    // Progres pesanan lunas terbaru → yang masih dikerjakan
    const orderNos = recentPaid.map((o) => String(o.orderNo));
    const eventRows = (orderNos.length
      ? await db.orderEvent.findMany({ where: { orderNo: { in: orderNos } }, orderBy: { createdAt: "asc" }, take: 1000 })
      : []) as Array<{ orderNo: string; stage: string; createdAt: unknown }>;
    const inProgress = recentPaid
      .map((o) => {
        const progress = deriveOrderProgress({ status: String(o.status), paidAt: o.paidAt, events: eventRows.filter((e) => String(e.orderNo) === String(o.orderNo)) });
        return {
          orderNo: String(o.orderNo),
          serviceName: String(o.serviceName),
          customerName: String(o.customerName),
          amount: Number(o.amount) || 0,
          paidAt: o.paidAt instanceof Date ? o.paidAt.toISOString() : String(o.paidAt ?? ""),
          percent: progress.percent,
          stageLabel: progress.stageLabel,
          steps: progress.steps,
          completed: progress.completed,
          daysSincePaid: parseDay(o.paidAt) === null ? null : daysBetween(parseDay(o.paidAt) as string, today),
        };
      })
      .filter((o) => !o.completed)
      .slice(0, 8);

    const series = revenueSeries(paidRecent as Array<{ paidAt: unknown; amount: unknown }>, 30, now);
    const revenue30 = sumBy(paidRecent, (r) => (r.paidAt instanceof Date && r.paidAt.getTime() >= d30.getTime() ? Number(r.amount) : null));
    const revenuePrev30 = sumBy(paidRecent, (r) =>
      r.paidAt instanceof Date && r.paidAt.getTime() >= d60.getTime() && r.paidAt.getTime() < d30.getTime() ? Number(r.amount) : null,
    );

    return NextResponse.json({
      success: true,
      data: {
        kpis: {
          revenue30,
          revenuePrev30,
          orders30: series.reduce((s, p) => s + p.c, 0),
          revenueTotal: Number(paidTotal._sum.amount) || 0,
          paidTotal: Number(paidTotal._count?._all) || 0,
          pendingCount: pending.length,
          pendingValue: sumBy(pending, (p) => Number(p.amount)),
          refundsAwaiting: refundsPending.length,
          consultsAwaiting: consultPending.length,
          inProgress: inProgress.length,
        },
        series,
        inProgress,
        decisions: {
          refunds: refundsPending.map((r) => ({
            ticket: String(r.ticket), nama: String(r.nama), layanan: String(r.layanan), jumlah: Number(r.jumlah) || 0,
            createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt ?? ""),
          })),
          consultations: consultPending.map((c) => ({
            id: String(c.id), name: String(c.name), topic: String(c.topic), preferredDate: c.preferredDate ?? null,
            preferredTime: c.preferredTime ?? null, createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt ?? ""),
          })),
        },
        generatedAt: now.toISOString(),
      },
    });
  } catch (e) {
    console.error("[admin/finance] GET error:", e);
    return NextResponse.json({ success: false, error: "Kesalahan server" }, { status: 500 });
  }
}
