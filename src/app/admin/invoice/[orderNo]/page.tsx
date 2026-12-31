import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, Wallet } from "lucide-react";
import { ADMIN_COOKIE, verifyToken } from "@/lib/admin-auth";
import { db } from "@/lib/db";
import { CONTACT, LEGAL_ENTITY, SITE_NAME } from "@/lib/site";
import { dateKeyWib, daysBetween, deriveOrderProgress, STAGE_LABEL } from "@/lib/admin/tools";
import { InvoicePrintButton } from "./invoice-print-button";

// ============================================================
// PUSATPERIZINAN.WEB.ID — /admin/invoice/[orderNo] (Task 122, v1.6.0)
// INVOICE SIAP CETAK — padanan halaman "Invoice" AdminLTE v4 &
// Gentelella invoice.html, untuk staf yang perlu mencetak bukti
// pesanan atas nama klien. Guard: sesi admin (server-side), noindex.
//  • Nomor dokumen = nomor pesanan resmi (Order.orderNo).
//  • Jujur soal status: belum dibayar → "BELUM DIBAYAR" + terbayar Rp 0.
//  • Dokumen ini BUKAN faktur pajak — dinyatakan di kaki dokumen.
// Saat mencetak seluruh alat dashboard disembunyikan (kelas
// .pp-admin-no-print + @media print di globals.css).
// ============================================================

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invoice Pesanan — Mission Control",
  robots: { index: false, follow: false, nocache: true },
};

const LABEL = "text-[10px] font-bold uppercase tracking-wider text-stone-500";

/** "6281234567890" → "0812-3456-7890" (format lain dibiarkan apa adanya). */
function phoneId(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  const m = /^62(\d{3,4})(\d{4})(\d{3,5})$/.exec(digits);
  return m ? `0${m[1]}-${m[2]}-${m[3]}` : String(raw ?? "");
}

function iso(v: unknown): string | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString();
  if (typeof v === "string" && v) return v;
  return null;
}

export default async function AdminInvoicePage({ params }: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await params;
  const store = await cookies();
  if (!(await verifyToken(store.get(ADMIN_COOKIE)?.value))) redirect("/admin");

  const safeNo = orderNo.trim().slice(0, 64);
  const row = safeNo
    ? ((await db.order.findFirst({ where: { orderNo: safeNo } })) as Record<string, unknown> | null)
    : null;
  if (!row) notFound();

  const status = String(row.status ?? "");
  const amount = Number(row.amount) || 0;
  const paid = status === "PAID";
  const awaiting = status === "PENDING" || status === "CHALLENGE";
  const paidAmount = paid ? amount : 0;
  const createdAt = iso(row.createdAt);
  const paidAt = iso(row.paidAt);
  const events = (await db.orderEvent.findMany({ where: { orderNo: safeNo }, orderBy: { createdAt: "asc" }, take: 200 })) as Array<{ stage: string; createdAt: unknown }>;
  const progress = deriveOrderProgress({ status, paidAt: row.paidAt, events });

  const wib = (v: string | null, withTime = false) =>
    v
      ? new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long", ...(withTime ? { timeStyle: "short" } : {}) }).format(new Date(v))
      : "—";
  const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0);
  const today = dateKeyWib(new Date());
  const age = progress.completed ? null : progress.current >= 0 && paidAt ? daysBetween(dateKeyWib(new Date(paidAt)), today) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8 print:max-w-none print:p-0 print:space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pp-admin-no-print">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Kembali ke Mission Control
        </Link>
        <InvoicePrintButton />
      </div>

      <article className="rounded-2xl bg-white p-6 text-stone-900 shadow-xl sm:p-10 print:rounded-none print:p-0 print:shadow-none" aria-label={`Invoice pesanan ${safeNo}`}>
        {/* ---------- Kepala ---------- */}
        <header className="flex flex-col gap-6 border-b border-stone-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-lg font-extrabold text-white" aria-hidden>
              {SITE_NAME.slice(0, 1)}
            </div>
            <div>
              <p className="text-lg font-extrabold leading-tight">{SITE_NAME}</p>
              <p className="text-sm font-semibold">{LEGAL_ENTITY}</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                {CONTACT.address.street}<br />
                {CONTACT.address.city}, {CONTACT.address.region} {CONTACT.address.postalCode}<br />
                {CONTACT.phoneDisplay} · {CONTACT.email}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-left sm:text-right">
            <p className="text-2xl font-extrabold tracking-widest">INVOICE</p>
            <p className="font-mono text-sm font-bold whitespace-nowrap">{safeNo}</p>
            <p className="mt-1 text-xs text-stone-500">Diterbitkan {wib(createdAt)}</p>
            <p className={`mt-3 inline-block rounded-md border-2 px-3 py-1 text-sm font-extrabold tracking-wide ${
              paid ? "border-emerald-700 text-emerald-700" : awaiting ? "border-amber-500 text-amber-700" : "border-stone-400 text-stone-500"
            }`}>
              {paid ? "LUNAS" : awaiting ? "BELUM DIBAYAR" : status}
            </p>
          </div>
        </header>

        {/* ---------- Pihak ---------- */}
        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <p className={LABEL}>Ditagihkan kepada</p>
            <p className="mt-1 font-bold">{String(row.customerName ?? "")}</p>
            <p className="text-sm text-stone-500">{phoneId(row.customerPhone)}</p>
            {row.customerEmail ? <p className="text-sm text-stone-500">{String(row.customerEmail)}</p> : null}
          </div>
          <dl className="space-y-2 text-sm sm:text-right">
            <div className="flex justify-between gap-3 sm:flex-col sm:items-end"><dt className={LABEL}>Tanggal pesan</dt><dd className="font-semibold">{wib(createdAt, true)} WIB</dd></div>
            {paidAt && <div className="flex justify-between gap-3 sm:flex-col sm:items-end"><dt className={LABEL}>Dibayar</dt><dd className="font-semibold">{wib(paidAt, true)} WIB</dd></div>}
            {row.paymentMethod ? <div className="flex justify-between gap-3 sm:flex-col sm:items-end"><dt className={LABEL}>Metode</dt><dd className="font-semibold uppercase">{String(row.paymentMethod)}</dd></div> : null}
          </dl>
        </section>

        {/* ---------- Rincian ---------- */}
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left">
              <th scope="col" className="py-2 pr-2 font-bold text-stone-500">No</th>
              <th scope="col" className="py-2 pr-2 font-bold text-stone-500">Keterangan</th>
              <th scope="col" className="py-2 pr-2 text-right font-bold text-stone-500">Qty</th>
              <th scope="col" className="py-2 pr-2 text-right font-bold text-stone-500">Harga satuan</th>
              <th scope="col" className="py-2 text-right font-bold text-stone-500">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-stone-200">
              <td className="py-3 pr-2 align-top">1</td>
              <td className="py-3 pr-2 align-top">
                <span className="font-semibold">{String(row.serviceName ?? "")}</span>
                {row.notes ? <span className="block text-xs text-stone-500">Catatan: {String(row.notes)}</span> : null}
              </td>
              <td className="py-3 pr-2 text-right align-top tabular-nums">1</td>
              <td className="py-3 pr-2 text-right align-top tabular-nums">{rupiah(amount)}</td>
              <td className="py-3 text-right align-top font-semibold tabular-nums">{rupiah(amount)}</td>
            </tr>
          </tbody>
        </table>

        <section className="mt-4 ml-auto w-full max-w-sm space-y-1.5 text-sm">
          <div className="flex justify-between gap-3"><span className="text-stone-500">Subtotal</span><span className="font-semibold tabular-nums">{rupiah(amount)}</span></div>
          <div className="flex justify-between gap-3"><span className="text-stone-500">Dibayar</span><span className="font-semibold tabular-nums">{rupiah(paidAmount)}</span></div>
          <div className="flex justify-between gap-3 border-t border-stone-200 pt-2">
            <span className="font-bold">{paid ? "Total" : "Sisa tagihan"}</span>
            <span className="text-lg font-extrabold text-emerald-700 tabular-nums">{rupiah(paid ? amount : Math.max(0, amount - paidAmount))}</span>
          </div>
        </section>

        {/* ---------- Status & progres (untuk staf; disembunyikan saat cetak) ---------- */}
        <section className="mt-6 space-y-3">
          {paid && (
            <p className="text-sm text-stone-500">
              Pembayaran sebesar {rupiah(paidAmount)} telah diterima{paidAt ? ` pada ${wib(paidAt, true)} WIB` : ""}. Terima kasih telah mempercayakan pengurusan kepada kami.
            </p>
          )}
          {awaiting && (
            <p className="rounded-lg border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
              Invoice ini belum dibayar. Selesaikan pembayaran sebelum {row.expiresAt ? `${wib(iso(row.expiresAt), true)} WIB` : "batas waktu"} melalui halaman pembayaran pesanan.
            </p>
          )}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600 pp-admin-no-print">
            <p className="font-bold text-stone-800">Catatan internal (tidak ikut tercetak)</p>
            <p className="mt-1">
              Progres: {progress.stageLabel} · {progress.percent}%
              {age !== null ? ` · lunas ${age} hari lalu` : ""}
              {events.length > 0 ? ` · ${events.length} catatan progres` : ""}
            </p>
            <p className="mt-0.5">
              Tahap terakhir: {progress.steps.filter((s) => s.state === "done").slice(-1).map((s) => s.key === "BAYAR" ? "Pembayaran" : (STAGE_LABEL[s.key] ?? s.label)).join("") || "—"}
            </p>
          </div>
        </section>

        <footer className="mt-8 space-y-2 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">
          <p>
            Dokumen ini adalah bukti pesanan (invoice) dari {SITE_NAME} dan <strong className="text-stone-800">bukan faktur pajak</strong>.
            Pembayaran hanya dilakukan melalui kanal resmi yang tercantum di halaman pembayaran pesanan.
          </p>
          <p>
            Pertanyaan? WhatsApp {CONTACT.phoneDisplay} (respons ≤15 menit pada jam kerja) · SLA layanan & ketentuan refund tersedia di {SITE_NAME}.
          </p>
        </footer>
      </article>

      {awaiting && (
        <div className="flex justify-center pp-admin-no-print">
          <Link href="/admin" className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white hover:bg-emerald-500">
            <Wallet className="h-4 w-4" aria-hidden /> Kelola pesanan ini di Mission Control
          </Link>
        </div>
      )}
    </div>
  );
}
