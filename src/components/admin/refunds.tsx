"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck, Banknote, ChevronDown, Eye, EyeOff, Landmark, Loader2, ReceiptText, Search, ShieldAlert, UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { SkeletonRows, EmptyState, useAdminData, formatRp, timeWIB, triggerRefresh } from "@/components/admin/shared";
import { Callout } from "@/components/admin/widgets";
import { cn } from "@/lib/utils";

// ============================================================
// Tab — REFUND (Task 122, v1.6.0)
// Padanan halaman "orders / order detail" AdminLTE v4 & Gentelella
// e_commerce: daftar pengajuan refund nasabah + keputusan.
// API /api/admin/refunds sudah ada sejak Task 75/78, tetapi BELUM
// pernah punya tab di dashboard — pengajuan tidak bisa diputus dari
// UI selama ini. Tab ini menutup celah tersebut.
// Data rekening & identitas (PDP) disamar sampai sengaja ditampilkan.
// ============================================================

interface RefundRow {
  id: string; ticket: string; jenis: string; nama: string; identitas: string; npwp: string | null;
  email: string; wa: string; layanan: string; grup: string | null; tier: number; mataUang: string;
  spk: string; tglSpk: string | null; nilai: number; dibayar: number; metode: string | null; tglBayar: string | null;
  alasan: string; tahap: string; jumlah: number; jelaskan: string | null;
  bankPemilik: string; bankNama: string; bankJenis: string | null; bankNo: string; bankCabang: string | null;
  biaya: number; tolakAlasan: string | null; status: string; createdAt: string;
  hist: { ts: string; aksi: string; catatan: string }[];
  lampiran: string[];
}

const STATUS: Record<string, { label: string; cls: string }> = {
  AJ: { label: "Diajukan", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  KT: { label: "Putusan terkirim", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  ST: { label: "Disetujui", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  PC: { label: "Dalam pencairan", cls: "bg-teal-500/15 text-teal-300 border-teal-500/30" },
  DB: { label: "Dibayar — selesai", cls: "bg-stone-500/15 text-stone-300 border-stone-500/30" },
  TJ: { label: "Ditolak", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" },
};

/** Langkah berikutnya yang wajar dari status saat ini. */
const NEXT_STEPS: Record<string, string[]> = {
  AJ: ["KT", "ST", "TJ"],
  KT: ["ST", "TJ"],
  ST: ["PC"],
  PC: ["DB"],
  DB: [],
  TJ: [],
};

const FIELD = "mt-1.5 border-stone-700 bg-stone-950/60 text-stone-100 placeholder:text-stone-600";

function mask(value: string, keep = 4): string {
  const digits = value.replace(/\s+/g, "");
  if (digits.length <= keep) return digits;
  return `${digits.slice(0, keep)}••••••${digits.slice(-2)}`;
}

export function RefundsTab({ role }: { role: string | null }) {
  const { toast } = useToast();
  const canDecide = role === "OWNER" || role === "ADMIN" || role === "MANAGER";
  const [status, setStatus] = useState("AJ");
  const [q, setQ] = useState("");
  const { data, loading, error, reload } = useAdminData<{ rows: RefundRow[] }>(`/api/admin/refunds${status ? `?status=${status}` : ""}`, { intervalMs: 30_000 });

  const [open, setOpen] = useState<RefundRow | null>(null);
  const [reveal, setReveal] = useState(false);
  const [note, setNote] = useState("");
  const [biaya, setBiaya] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const rows = useMemo(() => {
    const list = data?.rows ?? [];
    const term = q.trim().toLowerCase();
    return term ? list.filter((r) => `${r.ticket} ${r.nama} ${r.spk} ${r.layanan}`.toLowerCase().includes(term)) : list;
  }, [data, q]);

  async function decide(next: string) {
    if (!open) return;
    if (next === "TJ" && !note.trim()) {
      setFormError("Alasan penolakan wajib diisi.");
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      const res = await fetch(`/api/admin/refunds/${open.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next, note: note.trim(), biaya: biaya === "" ? undefined : biaya }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json?.error ?? "Gagal menyimpan keputusan.");
        return;
      }
      toast({ title: `Refund ${open.ticket} → ${STATUS[next]?.label ?? next}` });
      setNote("");
      setBiaya("");
      triggerRefresh();
      reload();
      setOpen((prev) => (prev ? { ...prev, status: next, biaya: Number(String(biaya).replace(/\D/g, "")) || prev.biaya, hist: json.data?.hist ?? prev.hist } : prev));
    } catch {
      setFormError("Jaringan bermasalah — coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (loading && !data) return <SkeletonRows rows={6} />;

  return (
    <div className="space-y-3">
      <Callout tone="warning" title="Uang kembali ke nasabah">
        Setiap keputusan tercatat di riwayat tiket dan di Jejak Audit. Penolakan wajib menyertakan alasan.
      </Callout>

      {/* ---------- Saringan ---------- */}
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Status refund" className="flex flex-wrap gap-1">
          {[["", "Semua"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label] as [string, string])].map(([k, label]) => (
            <button key={k || "ALL"} role="tab" type="button" aria-selected={status === k} onClick={() => setStatus(k)}
              className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                status === k ? "bg-emerald-500/15 text-emerald-300 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.25)]" : "text-stone-400 hover:bg-stone-800/60 hover:text-stone-200")}>
              {label}
            </button>
          ))}
        </div>
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-500" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nomor tiket, nama, SPK…" aria-label="Cari refund"
            className={cn(FIELD, "mt-0 pl-9")} type="search" />
        </div>
      </div>

      {error && !data ? <EmptyState title="Gagal memuat refund" sub={error} /> : rows.length === 0 ? (
        <EmptyState title="Tidak ada pengajuan" sub="Belum ada pengajuan refund dengan saringan ini." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-800 bg-stone-900/50">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-800 text-left text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th scope="col" className="px-3 py-2.5">Tiket</th>
                <th scope="col" className="px-3 py-2.5">Pemohon</th>
                <th scope="col" className="px-3 py-2.5">Layanan</th>
                <th scope="col" className="px-3 py-2.5 text-right">Diminta</th>
                <th scope="col" className="px-3 py-2.5">Status</th>
                <th scope="col" className="px-3 py-2.5">Masuk</th>
                <th scope="col" className="px-3 py-2.5 text-right"><span className="sr-only">Tindakan</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-stone-800/70 last:border-0 hover:bg-stone-800/30">
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs font-semibold text-stone-200">{r.ticket}</td>
                  <td className="max-w-44 truncate px-3 py-2.5 text-xs text-stone-300" title={r.nama}>{r.nama}</td>
                  <td className="max-w-56 truncate px-3 py-2.5 text-xs text-stone-300" title={r.layanan}>{r.layanan}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-stone-100">{formatRp(r.jumlah)}</td>
                  <td className="px-3 py-2.5"><Badge variant="outline" className={STATUS[r.status]?.cls ?? "bg-stone-500/15 text-stone-300"}>{STATUS[r.status]?.label ?? r.status}</Badge></td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-stone-400">{timeWIB(r.createdAt)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <Button size="sm" variant="outline" onClick={() => { setOpen(r); setReveal(false); setNote(""); setBiaya(""); setFormError(""); }}
                      className="bg-stone-900/60 h-8 border-stone-700 px-2 text-[11px] text-stone-300 hover:bg-stone-800">
                      <Eye className="h-3.5 w-3.5" aria-hidden /> Detail
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ---------- Detail + keputusan ---------- */}
      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-stone-800 bg-stone-950 text-stone-100 sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-stone-100">
                  <ReceiptText className="h-5 w-5 text-amber-300" aria-hidden /> Refund {open.ticket}
                  <Badge variant="outline" className={STATUS[open.status]?.cls}>{STATUS[open.status]?.label ?? open.status}</Badge>
                </DialogTitle>
                <DialogDescription className="text-stone-400">
                  Masuk {timeWIB(open.createdAt)} · {open.jenis} · tingkat {open.tier}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-3 sm:grid-cols-2">
                <Box title="Pemohon" icon={<UserRound className="h-3.5 w-3.5" aria-hidden />}>
                  <Line k="Nama" v={open.nama} />
                  <Line k="Identitas" v={reveal ? open.identitas : mask(open.identitas)} />
                  <Line k="Email" v={open.email} />
                  <Line k="WhatsApp" v={open.wa} />
                  <button type="button" onClick={() => setReveal((v) => !v)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:underline">
                    {reveal ? <EyeOff className="h-3 w-3" aria-hidden /> : <Eye className="h-3 w-3" aria-hidden />}
                    {reveal ? "Sembunyikan data pribadi" : "Tampilkan data pribadi"}
                  </button>
                </Box>
                <Box title="Pesanan & pembayaran" icon={<BadgeCheck className="h-3.5 w-3.5" aria-hidden />}>
                  <Line k="Layanan" v={open.layanan} />
                  <Line k="SPK" v={open.spk} />
                  <Line k="Nilai kontrak" v={`${formatRp(open.nilai)} ${open.mataUang}`} />
                  <Line k="Sudah dibayar" v={formatRp(open.dibayar)} />
                  <Line k="Metode" v={open.metode ?? "—"} />
                </Box>
                <Box title="Pengajuan" icon={<ShieldAlert className="h-3.5 w-3.5" aria-hidden />}>
                  <Line k="Alasan" v={open.alasan} />
                  <Line k="Tahap" v={open.tahap} />
                  <Line k="Jumlah diminta" v={formatRp(open.jumlah)} bold />
                  {open.jelaskan && <Line k="Penjelasan" v={open.jelaskan} />}
                  <Line k="Biaya terpakai" v={formatRp(open.biaya)} />
                </Box>
                <Box title="Rekening tujuan" icon={<Landmark className="h-3.5 w-3.5" aria-hidden />}>
                  <Line k="Pemilik" v={open.bankPemilik} />
                  <Line k="Bank" v={`${open.bankNama}${open.bankJenis ? ` (${open.bankJenis})` : ""}`} />
                  <Line k="Nomor" v={reveal ? open.bankNo : mask(open.bankNo, 6)} />
                  {open.bankCabang && <Line k="Cabang" v={open.bankCabang} />}
                </Box>
              </div>

              {open.hist.length > 0 && (
                <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-3">
                  <p className="text-xs font-semibold text-stone-300">Riwayat tiket</p>
                  <ol className="mt-2 space-y-1.5 border-l border-stone-800 pl-3">
                    {open.hist.map((h, i) => (
                      <li key={i} className="text-xs text-stone-400">
                        <span className="font-semibold text-stone-200">{h.aksi}</span> · {timeWIB(h.ts)}
                        {h.catatan && <span> — {h.catatan}</span>}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {canDecide ? (
                <div className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/40 p-4">
                  <p className="text-sm font-semibold text-stone-200">Keputusan</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="pp-r-biaya" className="flex items-center gap-1 text-xs text-stone-400"><Banknote className="h-3.5 w-3.5" aria-hidden /> Biaya terpakai (Rp)</Label>
                      <Input id="pp-r-biaya" inputMode="numeric" value={biaya} onChange={(e) => setBiaya(e.target.value)} placeholder={String(open.biaya)} className={FIELD} />
                    </div>
                    <div>
                      <Label htmlFor="pp-r-note" className="text-xs text-stone-400">Catatan {NEXT_STEPS[open.status]?.includes("TJ") ? "(wajib bila menolak)" : ""}</Label>
                      <Input id="pp-r-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={FIELD} />
                    </div>
                  </div>
                  {formError && <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200">{formError}</p>}
                  <div className="flex flex-wrap gap-2">
                    {(NEXT_STEPS[open.status] ?? []).map((s) => (
                      <Button key={s} size="sm" disabled={busy} onClick={() => void decide(s)}
                        className={cn("text-white", s === "TJ" ? "bg-rose-600 hover:bg-rose-500" : "bg-emerald-600 hover:bg-emerald-500")}>
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ChevronDown className="h-4 w-4 -rotate-90" aria-hidden />}
                        {STATUS[s]?.label ?? s}
                      </Button>
                    ))}
                    {(NEXT_STEPS[open.status] ?? []).length === 0 && (
                      <p className="text-xs text-stone-500">Tiket ini sudah {open.status === "DB" ? "dibayar dan selesai" : "ditolak"} — tidak ada langkah berikutnya.</p>
                    )}
                    {biaya !== "" && (NEXT_STEPS[open.status] ?? []).length === 0 && (
                      <Button size="sm" disabled={busy} onClick={() => void decide(open.status)} className="bg-stone-700 text-white hover:bg-stone-600">Simpan biaya terpakai</Button>
                    )}
                  </div>
                </div>
              ) : (
                <Callout tone="muted">Peran Anda hanya dapat melihat pengajuan. Keputusan refund diambil oleh OWNER, ADMIN, atau MANAGER.</Callout>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Box({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-300">{icon}{title}</p>
      <dl className="mt-2 space-y-1">{children}</dl>
    </div>
  );
}

function Line({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 text-xs">
      <dt className="shrink-0 text-stone-500">{k}</dt>
      <dd className={cn("min-w-0 text-right break-words", bold ? "font-bold text-stone-100" : "text-stone-300")}>{v}</dd>
    </div>
  );
}
