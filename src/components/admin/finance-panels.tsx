"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import {
  Banknote, CheckCircle2, Clock3, Hourglass, ShoppingCart, Wallet, ChevronRight, ReceiptText,
} from "lucide-react";
import { SkeletonRows, useAdminData, compactRp, formatRp, relativeTime } from "@/components/admin/shared";
import { SmallBox, Callout, Stepper } from "@/components/admin/widgets";
import { axisRp, niceTicks } from "@/lib/admin/tools";

// ============================================================
// KEUANGAN & OPERASIONAL — panel di Mission Control (Task 122, v1.6.0)
// Padanan "Dashboard v2 (revenue)" + "Projects (progress)" AdminLTE v4.
// Seluruh angka dari /api/admin/finance (Order, OrderEvent,
// RefundTicket, Consultation) — tidak ada angka buatan.
// ============================================================

interface FinanceData {
  kpis: {
    revenue30: number; revenuePrev30: number; orders30: number; revenueTotal: number; paidTotal: number;
    pendingCount: number; pendingValue: number; refundsAwaiting: number; consultsAwaiting: number; inProgress: number;
  };
  series: { d: string; label: string; c: number; v: number }[];
  inProgress: {
    orderNo: string; serviceName: string; customerName: string; amount: number; paidAt: string;
    percent: number; stageLabel: string; daysSincePaid: number | null;
    /** Status tiap langkah dari server (turunan OrderEvent). */
    steps: { key: string; label: string; state: "done" | "current" | "pending" }[];
  }[];
  decisions: {
    refunds: { ticket: string; nama: string; layanan: string; jumlah: number; createdAt: string }[];
    consultations: { id: string; name: string; topic: string; preferredDate: string | null; preferredTime: string | null; createdAt: string }[];
  };
  generatedAt: string;
}

function Tip({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number | string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const v = Number(payload[0]?.value ?? 0);
  return (
    <div className="rounded-lg border border-stone-700 bg-stone-900/95 px-3 py-2 text-xs shadow-xl">
      <p className="mb-0.5 font-semibold text-stone-300">{label}</p>
      <p className="text-stone-200">Pendapatan: <strong>{formatRp(v)}</strong></p>
    </div>
  );
}

export function FinancePanels({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { data, loading, error } = useAdminData<FinanceData>("/api/admin/finance", { intervalMs: 30_000 });

  if (loading && !data) return <SkeletonRows rows={4} />;
  if (error && !data) return <Callout tone="danger" title="Keuangan & operasional gagal dimuat">{error}</Callout>;
  if (!data) return null;

  const { kpis, series, inProgress, decisions } = data;
  const delta = kpis.revenuePrev30 > 0 ? Math.round(((kpis.revenue30 - kpis.revenuePrev30) / kpis.revenuePrev30) * 100) : null;
  const awaitingDecision = kpis.refundsAwaiting + kpis.consultsAwaiting;
  // Sumbu Y "rapi" (langkah 1/2/5×10^n) agar label tidak terpotong salah dibulatkan.
  const yTicks = niceTicks(Math.max(1, ...series.map((p) => p.v)));

  return (
    <section aria-label="Keuangan & operasional" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-300">Keuangan & Operasional</h2>
        <span className="text-[11px] text-stone-500">pesanan lunas · refund · konsultasi — data nyata</span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <SmallBox tone="success" icon={<Banknote className="h-5 w-5" aria-hidden />} label="Pendapatan 30 Hari"
          value={compactRp(kpis.revenue30)}
          sub={delta === null ? `${kpis.orders30} pesanan lunas` : `${delta >= 0 ? "+" : ""}${delta}% vs 30 hari lalu · ${kpis.orders30} pesanan`}
          spark={series.map((p) => p.v)} />
        <SmallBox tone="info" icon={<Wallet className="h-5 w-5" aria-hidden />} label="Total Pendapatan"
          value={compactRp(kpis.revenueTotal)} sub={`${kpis.paidTotal} pesanan lunas sepanjang waktu`} />
        <SmallBox tone="warning" icon={<Clock3 className="h-5 w-5" aria-hidden />} label="Menunggu Pembayaran"
          value={kpis.pendingCount} sub={compactRp(kpis.pendingValue)} />
        <SmallBox tone="danger" icon={<Hourglass className="h-5 w-5" aria-hidden />} label="Menunggu Keputusan"
          value={awaitingDecision} sub={`${kpis.refundsAwaiting} refund · ${kpis.consultsAwaiting} konsultasi`} />
        <SmallBox tone="primary" icon={<ShoppingCart className="h-5 w-5" aria-hidden />} label="Pesanan Dikerjakan"
          value={kpis.inProgress} sub="lunas, belum selesai" />
        <SmallBox tone="muted" icon={<CheckCircle2 className="h-5 w-5" aria-hidden />} label="Selesai"
          value={Math.max(0, kpis.paidTotal - kpis.inProgress)} sub="pesanan lunas yang sudah tuntas" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {/* ---------- Grafik pendapatan ---------- */}
        <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-4 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-stone-300">Pendapatan — 30 Hari Terakhir</p>
            <p className="text-xs text-stone-500">berdasarkan tanggal pembayaran diterima</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 6, right: 6, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" strokeOpacity={0.4} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#78716c", fontSize: 11 }} tickLine={false} axisLine={false} interval={5} />
                <YAxis domain={[0, yTicks[yTicks.length - 1]]} ticks={yTicks} tick={{ fill: "#78716c", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={axisRp} />
                <Tooltip content={<Tip />} cursor={{ stroke: "#57534e", strokeOpacity: 0.4 }} />
                <Area type="monotone" dataKey="v" name="Pendapatan" stroke="#34d399" strokeWidth={2.2} fill="url(#gRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ---------- Perlu keputusan ---------- */}
        <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-stone-300">Perlu Keputusan</p>
            <button type="button" onClick={() => onNavigate?.("orders")} className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline">
              Buka refund <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          {awaitingDecision === 0 ? (
            <Callout tone="success">Tidak ada refund atau konsultasi yang menunggu keputusan.</Callout>
          ) : (
            <ul className="space-y-2.5">
              {decisions.refunds.map((r) => (
                <li key={r.ticket} className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-100"><ReceiptText className="h-3.5 w-3.5" aria-hidden /> Refund {r.ticket}</p>
                  <p className="mt-0.5 truncate text-xs text-stone-300">{r.nama} · {r.layanan}</p>
                  <p className="text-xs text-stone-400">{formatRp(r.jumlah)} diminta · {relativeTime(r.createdAt)}</p>
                </li>
              ))}
              {decisions.consultations.map((c) => (
                <li key={c.id} className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <p className="text-xs font-semibold text-amber-100">Konsultasi: {c.name}</p>
                  <p className="mt-0.5 truncate text-xs text-stone-300">{c.topic}{c.preferredDate ? ` · ${c.preferredDate}` : ""}{c.preferredTime ? ` · ${c.preferredTime}` : ""}</p>
                </li>
              ))}
              {kpis.refundsAwaiting > decisions.refunds.length && (
                <li className="text-xs text-stone-500">+{kpis.refundsAwaiting - decisions.refunds.length} refund lainnya — buka tab Refund</li>
              )}
            </ul>
          )}
        </div>

        {/* ---------- Pesanan berjalan ---------- */}
        <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-stone-300">Pesanan Berjalan</p>
            <button type="button" onClick={() => onNavigate?.("orders")} className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline">
              Kelola pesanan <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          {inProgress.length === 0 ? (
            <Callout tone="info">Tidak ada pesanan lunas yang belum selesai.</Callout>
          ) : (
            <ul className="grid gap-2.5 md:grid-cols-2">
              {inProgress.map((o) => (
                <li key={o.orderNo} className="rounded-lg border border-stone-800 bg-stone-950/40 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-100">{o.serviceName}</p>
                      <p className="truncate text-xs text-stone-500">{o.orderNo} · {o.customerName}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-stone-300">{formatRp(o.amount)}</span>
                  </div>
                  <Stepper steps={o.steps} label={`Progres ${o.orderNo}`} className="mt-3" />
                  <p className="mt-2 text-xs text-stone-400">
                    Tahap: <span className="font-semibold text-stone-200">{o.stageLabel}</span>
                    {o.daysSincePaid !== null && <> · lunas {o.daysSincePaid === 0 ? "hari ini" : `${o.daysSincePaid} hari lalu`}</>}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-stone-600">
            Progres diturunkan dari catatan progres pesanan (OrderEvent) — sama dengan yang dilihat klien di portal.
          </p>
        </div>
      </div>
    </section>
  );
}

