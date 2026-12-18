"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banknote, CalendarDays, ExternalLink, FileSpreadsheet, Loader2, Lock,
  Pencil, Plus, Receipt, Save, ShieldAlert, Trash2, TrendingDown, Users, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  EmptyState, SkeletonRows, compactRp, downloadCSV, formatRp,
  triggerRefresh, useAdminData,
} from "@/components/admin/shared";
import type { AdminRole } from "@/lib/admin-auth";

// ============================================================
// MISSION CONTROL — Tab "ERP · Payroll" (ROADMAP-99 langkah 101, Task 101)
// Modul kedua FASE 13: penggajian + slip gaji, komisi afiliasi &
// bonus tim, biaya operasional internal, arus kas bulanan —
// TERPISAH TEGAS dari metrik revenue klien (langkah 67).
// Siklus periode forward-only DRAFT → APPROVED → PAID; total slip
// dihitung server; akses tulis OWNER/ADMIN/MANAGER (server-side).
// ============================================================

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"];

const PERIOD_STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  APPROVED: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  PAID: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};
const CATEGORY_COLORS: Record<string, string> = {
  OPERASIONAL: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  SEWA: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  UTILITAS: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  PAJAK_INTERNAL: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MARKETING: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  ALAT: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  GAJI: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  LAINNYA: "bg-stone-500/15 text-stone-400 border-stone-500/30",
};
const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

interface PeriodSummary {
  id: string;
  year: number;
  month: number;
  label: string;
  status: string;
  note: string | null;
  slipCount: number;
  totalAll: number;
  paidCount: number;
  approvedBy: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  createdAt: string;
}
interface ExpenseRow {
  id: string;
  occurredOn: string;
  category: string;
  amount: number;
  note: string | null;
  receiptUrl: string | null;
  createdAt: string;
}
interface PayrollData {
  stats: {
    karyawanAktif: number;
    periodeAktif: { id: string; label: string; status: string; slipCount: number; totalAll: number } | null;
    gajiDibayarBulanIni: number;
    biayaBulanIni: number;
    arusKeluarTahunIni: number;
    cashflowYear: number;
  };
  periods: PeriodSummary[];
  expenses: ExpenseRow[];
  cashflow: {
    year: number;
    rows: { month: number; label: string; gajiDibayar: number; biaya: number; total: number }[];
    totalGaji: number;
    totalBiaya: number;
    totalKeluar: number;
  };
  categories: string[];
}
interface SlipRow {
  id: string;
  slipNo: string;
  employeeId: string;
  employeeName: string;
  employeeNo: string;
  division: string;
  position: string;
  baseAmount: number;
  bonusAmount: number;
  commissionAmount: number;
  deductionAmount: number;
  totalAmount: number;
  note: string | null;
  paidAt: string | null;
}
interface PeriodDetail {
  period: { id: string; year: number; month: number; label?: string; status: string; note: string | null; paidAt: string | null };
  payslips: SlipRow[];
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function fmtDate(v: string | null): string {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export function PayrollTab({ role }: { role: AdminRole | null }) {
  const { toast } = useToast();
  const canWrite = role ? WRITE_ROLES.includes(role) : false;

  const { data, loading, error, reload } = useAdminData<PayrollData>("/api/admin/payroll");

  // Detail periode terbuka
  const [openPeriodId, setOpenPeriodId] = useState<string | null>(null);
  const detail = useAdminData<PeriodDetail>(openPeriodId ? `/api/admin/payroll?periode=${openPeriodId}` : null);

  // dialog periode baru
  const [dlgPeriode, setDlgPeriode] = useState(false);
  const [newYear, setNewYear] = useState<string>(String(new Date().getUTCFullYear()));
  const [newMonth, setNewMonth] = useState<string>(String(new Date().getUTCMonth() + 1));
  const [newNote, setNewNote] = useState("");
  const [saving, setSaving] = useState(false);

  // dialog biaya (tambah/edit)
  const [dlgBiaya, setDlgBiaya] = useState<ExpenseRow | null>(null);
  const [biayaDate, setBiayaDate] = useState(todayISO());
  const [biayaCat, setBiayaCat] = useState("OPERASIONAL");
  const [biayaAmount, setBiayaAmount] = useState("");
  const [biayaNote, setBiayaNote] = useState("");
  const [biayaUrl, setBiayaUrl] = useState("");

  // dialog edit slip
  const [slipEdit, setSlipEdit] = useState<SlipRow | null>(null);
  const [slipBase, setSlipBase] = useState("");
  const [slipBonus, setSlipBonus] = useState("");
  const [slipKomisi, setSlipKomisi] = useState("");
  const [slipPotongan, setSlipPotongan] = useState("");
  const [slipNote, setSlipNote] = useState("");

  const loadAll = useCallback(() => {
    reload();
    detail.reload();
    triggerRefresh();
  }, [reload, detail.reload]);

  useEffect(() => {
    setNewYear(String(new Date().getUTCFullYear()));
    setNewMonth(String(new Date().getUTCMonth() + 1));
  }, []);

  async function callApi(url: string, method: string, body?: unknown): Promise<{ ok: boolean; error?: string; json?: { data?: { created?: number; skippedExisting?: number; totalEmployees?: number; slipsPaid?: number } } }> {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.status === 401) {
        window.location.reload();
        return { ok: false };
      }
      const json = await res.json();
      if (!json.success) return { ok: false, error: json.error };
      return { ok: true, json };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Gagal" };
    }
  }

  async function createPeriod() {
    setSaving(true);
    try {
      const r = await callApi("/api/admin/payroll", "POST", {
        jenis: "periode", year: Number(newYear), month: Number(newMonth), note: newNote || null,
      });
      if (!r.ok) throw new Error(r.error);
      toast({ title: "Periode dibuat", description: `${MONTHS_ID[Number(newMonth) - 1]} ${newYear} siap diisi slip (DRAFT).` });
      setDlgPeriode(false);
      setNewNote("");
      loadAll();
    } catch (e) {
      toast({ title: "Gagal membuat periode", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function generateSlips(periodId: string) {
    setSaving(true);
    try {
      const r = await callApi("/api/admin/payroll", "POST", { jenis: "slip-generate", periodId });
      if (!r.ok) throw new Error(r.error);
      const d = r.json?.data;
      toast({ title: `${d?.created ?? 0} slip dibuat`, description: `Karyawan aktif di-snapshot gaji pokoknya; ${d?.skippedExisting ?? 0} slip sudah ada (idempoten).` });
      loadAll();
    } catch (e) {
      toast({ title: "Gagal generate slip", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function decidePeriod(periodId: string, action: "APPROVE" | "PAID") {
    setSaving(true);
    try {
      const r = await callApi("/api/admin/payroll", "PATCH", { jenis: "periode", id: periodId, action });
      if (!r.ok) throw new Error(r.error);
      toast({ title: action === "APPROVE" ? "Periode disetujui" : "Periode ditandai dibayar", description: action === "PAID" ? "Seluruh slip terkunci sebagai arsip pembayaran." : "Slip terkunci dari perubahan (hanya periode DRAFT yang bisa diedit)." });
      loadAll();
    } catch (e) {
      toast({ title: "Gagal", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function deletePeriod(periodId: string) {
    setSaving(true);
    try {
      const r = await callApi(`/api/admin/payroll?jenis=periode&id=${periodId}`, "DELETE");
      if (!r.ok) throw new Error(r.error);
      toast({ title: "Periode DRAFT dihapus", description: "Seluruh slip di dalamnya ikut terhapus." });
      if (openPeriodId === periodId) setOpenPeriodId(null);
      loadAll();
    } catch (e) {
      toast({ title: "Gagal menghapus", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  function openBiayaDialog(row?: ExpenseRow) {
    if (row) {
      setDlgBiaya(row);
      setBiayaDate(row.occurredOn.slice(0, 10));
      setBiayaCat(row.category);
      setBiayaAmount(String(row.amount));
      setBiayaNote(row.note ?? "");
      setBiayaUrl(row.receiptUrl ?? "");
    } else {
      setDlgBiaya({ id: "", occurredOn: todayISO(), category: "OPERASIONAL", amount: 0, note: null, receiptUrl: null, createdAt: "" });
      setBiayaDate(todayISO());
      setBiayaCat("OPERASIONAL");
      setBiayaAmount("");
      setBiayaNote("");
      setBiayaUrl("");
    }
  }

  async function saveBiaya() {
    setSaving(true);
    try {
      const payload = {
        jenis: "biaya", occurredOn: biayaDate, category: biayaCat,
        amount: Number(biayaAmount), note: biayaNote || null, receiptUrl: biayaUrl || null,
      };
      const r = dlgBiaya?.id
        ? await callApi("/api/admin/payroll", "PATCH", { ...payload, id: dlgBiaya.id })
        : await callApi("/api/admin/payroll", "POST", payload);
      if (!r.ok) throw new Error(r.error);
      toast({ title: dlgBiaya?.id ? "Biaya diperbarui" : "Biaya dicatat", description: `${formatRp(Number(biayaAmount) || 0)} — ${biayaCat}` });
      setDlgBiaya(null);
      loadAll();
    } catch (e) {
      toast({ title: "Gagal menyimpan biaya", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function deleteBiaya(id: string) {
    setSaving(true);
    try {
      const r = await callApi(`/api/admin/payroll?jenis=biaya&id=${id}`, "DELETE");
      if (!r.ok) throw new Error(r.error);
      toast({ title: "Biaya dihapus" });
      loadAll();
    } catch (e) {
      toast({ title: "Gagal menghapus", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  function openSlipDialog(s: SlipRow) {
    setSlipEdit(s);
    setSlipBase(String(s.baseAmount));
    setSlipBonus(String(s.bonusAmount));
    setSlipKomisi(String(s.commissionAmount));
    setSlipPotongan(String(s.deductionAmount));
    setSlipNote(s.note ?? "");
  }

  async function saveSlip() {
    if (!slipEdit) return;
    setSaving(true);
    try {
      const r = await callApi("/api/admin/payroll", "PATCH", {
        jenis: "slip", id: slipEdit.id,
        baseAmount: Number(slipBase) || 0,
        bonusAmount: Number(slipBonus) || 0,
        commissionAmount: Number(slipKomisi) || 0,
        deductionAmount: Number(slipPotongan) || 0,
        note: slipNote || null,
      });
      if (!r.ok) throw new Error(r.error);
      toast({ title: "Slip diperbarui", description: `Total baru ${formatRp((Number(slipBase) || 0) + (Number(slipBonus) || 0) + (Number(slipKomisi) || 0) - (Number(slipPotongan) || 0))}.` });
      setSlipEdit(null);
      loadAll();
    } catch (e) {
      toast({ title: "Gagal menyimpan slip", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  function exportSlipCSV() {
    if (!detail.data) return;
    downloadCSV(
      `slip-gaji-${detail.data.period.year}-${String(detail.data.period.month).padStart(2, "0")}.csv`,
      ["No Slip", "No Induk", "Nama", "Divisi", "Gaji Pokok", "Bonus", "Komisi", "Potongan", "Total", "Catatan"],
      detail.data.payslips.map((s) => [
        s.slipNo, s.employeeNo, s.employeeName, s.division,
        s.baseAmount, s.bonusAmount, s.commissionAmount, s.deductionAmount, s.totalAmount, s.note ?? "",
      ]),
    );
  }

  const stats = data?.stats;
  const periodDetailEditable = detail.data ? detail.data.period.status === "DRAFT" : false;

  return (
    <div className="space-y-5">
      {/* notice pemisahan keuangan internal vs revenue klien */}
      <div className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p>
          <strong>ERP Payroll &amp; Keuangan Internal (FASE 13 langkah 101)</strong> — angka di tab ini
          HANYA keuangan internal: gaji, komisi afiliasi &amp; bonus tim, biaya operasional. Terpisah tegas
          dari metrik revenue klien (tab Pesanan/Leads) agar margin operasional terlihat jujur. Total slip
          dihitung server; siklus periode forward-only DRAFT → APPROVED → PAID dan terkunci setelah dibayar.
        </p>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: "Karyawan Aktif", value: stats ? String(stats.karyawanAktif) : "—", icon: Users, tone: "text-emerald-400" },
          {
            label: "Periode Berjalan",
            value: stats?.periodeAktif ? stats.periodeAktif.status : "—",
            sub: stats?.periodeAktif ? `${stats.periodeAktif.label} · ${stats.periodeAktif.slipCount} slip · ${compactRp(stats.periodeAktif.totalAll)}` : "belum dibuat",
            icon: CalendarDays, tone: "text-amber-400",
          },
          { label: "Gaji Dibayar (bulan ini)", value: stats ? compactRp(stats.gajiDibayarBulanIni) : "—", icon: Wallet, tone: "text-teal-400" },
          { label: "Biaya Ops (bulan ini)", value: stats ? compactRp(stats.biayaBulanIni) : "—", icon: Receipt, tone: "text-purple-400" },
          { label: `Arus Keluar ${stats?.cashflowYear ?? ""}`, value: stats ? compactRp(stats.arusKeluarTahunIni) : "—", icon: TrendingDown, tone: "text-rose-400" },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border border-stone-800 bg-stone-900/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-500">
              <c.icon className={`h-3.5 w-3.5 ${c.tone}`} /> {c.label}
            </div>
            <p className={`mt-1.5 text-xl font-bold ${c.tone}`}>{c.value}</p>
            {"sub" in c && c.sub && <p className="mt-0.5 text-[10px] text-stone-500">{c.sub}</p>}
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {canWrite && (
          <>
            <Button size="sm" onClick={() => setDlgPeriode(true)} aria-label="Buat periode payroll"><Plus className="mr-1 h-4 w-4" /> Periode</Button>
            <Button size="sm" variant="outline" onClick={() => openBiayaDialog()} aria-label="Catat biaya operasional"><Receipt className="mr-1 h-4 w-4" /> Biaya</Button>
          </>
        )}
        {openPeriodId && (
          <Button size="sm" variant="ghost" onClick={exportSlipCSV} aria-label="Ekspor slip CSV"><FileSpreadsheet className="mr-1 h-4 w-4" /> CSV Slip</Button>
        )}
      </div>

      {/* Tabel periode */}
      <div className="overflow-hidden rounded-lg border border-stone-800">
        <p className="border-b border-stone-800 bg-stone-900/80 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Periode Penggajian (24 terbaru)</p>
        {loading ? (
          <div className="p-4"><SkeletonRows rows={5} /></div>
        ) : error ? (
          <div className="p-6"><EmptyState title="Gagal memuat" sub={error} /></div>
        ) : !data || data.periods.length === 0 ? (
          <div className="p-6"><EmptyState title="Belum ada periode payroll" sub="Buat periode bulan berjalan, generate slip dari karyawan aktif (HRIS), lalu setujui & tandai dibayar." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-800 bg-stone-900/80 text-left text-xs uppercase tracking-wider text-stone-500">
                  <th className="px-3 py-2.5">Periode</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Slip</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                  <th className="px-3 py-2.5">Disetujui</th>
                  <th className="px-3 py-2.5">Dibayar</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.periods.map((p) => (
                  <tr key={p.id} className={`border-b border-stone-800/60 transition-colors hover:bg-stone-900/60 ${openPeriodId === p.id ? "bg-stone-900" : ""}`}>
                    <td className="px-3 py-2.5 font-medium text-stone-200">{p.label}{p.note ? <span className="block text-[10px] text-stone-500">{p.note}</span> : null}</td>
                    <td className="px-3 py-2.5"><Badge variant="outline" className={PERIOD_STATUS_COLORS[p.status] ?? ""}>{p.status}</Badge></td>
                    <td className="px-3 py-2.5 text-stone-300">{p.slipCount}{p.paidCount > 0 && p.paidCount < p.slipCount ? <span className="text-[10px] text-amber-400"> ({p.paidCount} paid)</span> : null}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs text-stone-300">{formatRp(p.totalAll)}</td>
                    <td className="px-3 py-2.5 text-xs text-stone-500">{p.approvedBy ? `${p.approvedBy.split("@")[0]} · ${fmtDate(p.approvedAt)}` : "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-stone-500">{fmtDate(p.paidAt)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant={openPeriodId === p.id ? "outline" : "ghost"} onClick={() => setOpenPeriodId(openPeriodId === p.id ? null : p.id)} aria-label={`Buka ${p.label}`}>Buka</Button>
                        {canWrite && p.status === "DRAFT" && (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => generateSlips(p.id)} aria-label="Generate slip"><Banknote className="mr-1 h-3.5 w-3.5" /> Slip</Button>
                            <Button size="sm" variant="ghost" className="text-emerald-300" onClick={() => decidePeriod(p.id, "APPROVE")} aria-label="Setujui">Setujui</Button>
                            <Button size="sm" variant="ghost" className="text-rose-300" onClick={() => deletePeriod(p.id)} aria-label="Hapus periode DRAFT"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </>
                        )}
                        {canWrite && p.status === "APPROVED" && (
                          <Button size="sm" variant="ghost" className="text-emerald-300" onClick={() => decidePeriod(p.id, "PAID")} aria-label="Tandai dibayar">Tandai Dibayar</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail periode terbuka */}
      {openPeriodId && (
        <div className="overflow-hidden rounded-lg border border-teal-500/30 bg-stone-900/60">
          <div className="flex items-center justify-between border-b border-stone-800 bg-stone-900/80 px-3 py-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Slip Gaji — {detail.data ? MONTHS_ID[detail.data.period.month - 1] + " " + detail.data.period.year : "…"}
              {detail.data && <Badge variant="outline" className={`ml-2 ${PERIOD_STATUS_COLORS[detail.data.period.status] ?? ""}`}>{detail.data.period.status}</Badge>}
            </p>
            {canWrite && periodDetailEditable && detail.data && (
              <Button size="sm" variant="outline" onClick={() => generateSlips(detail.data!.period.id)}><Banknote className="mr-1 h-3.5 w-3.5" /> Generate Slip Karyawan Aktif</Button>
            )}
          </div>
          {detail.loading ? (
            <div className="p-4"><SkeletonRows rows={5} /></div>
          ) : !detail.data || detail.data.payslips.length === 0 ? (
            <div className="p-6"><EmptyState title="Belum ada slip" sub={periodDetailEditable ? "Generate slip dari karyawan AKTIF — gaji pokok di-snapshot dari HRIS (field salaryBase)." : "Periode ini terkunci tanpa slip."} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-800 text-left text-xs uppercase tracking-wider text-stone-500">
                    <th className="px-3 py-2">No Slip</th>
                    <th className="px-3 py-2">Karyawan</th>
                    <th className="px-3 py-2 text-right">Pokok</th>
                    <th className="px-3 py-2 text-right">Bonus</th>
                    <th className="px-3 py-2 text-right">Komisi</th>
                    <th className="px-3 py-2 text-right">Potongan</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.data.payslips.map((s) => (
                    <tr key={s.id} className="border-b border-stone-800/60 hover:bg-stone-900/60">
                      <td className="px-3 py-2 font-mono text-xs text-stone-400">{s.slipNo}{s.paidAt ? <CheckPaid /> : null}</td>
                      <td className="px-3 py-2">
                        <p className="font-medium text-stone-200">{s.employeeName}</p>
                        <p className="text-[10px] text-stone-500">{s.employeeNo} · {s.division}</p>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-stone-300">{formatRp(s.baseAmount)}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-stone-400">{s.bonusAmount ? formatRp(s.bonusAmount) : "—"}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-stone-400">{s.commissionAmount ? formatRp(s.commissionAmount) : "—"}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-rose-400">{s.deductionAmount ? `−${formatRp(s.deductionAmount)}` : "—"}</td>
                      <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-emerald-300">{formatRp(s.totalAmount)}</td>
                      <td className="px-3 py-2 text-right">
                        {canWrite && periodDetailEditable ? (
                          <Button size="sm" variant="ghost" onClick={() => openSlipDialog(s)} aria-label={`Edit slip ${s.slipNo}`}><Pencil className="h-3.5 w-3.5" /></Button>
                        ) : (
                          <Lock className="ml-auto h-3.5 w-3.5 text-stone-600" aria-label="Terkunci" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Biaya operasional + arus kas */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60">
          <p className="border-b border-stone-800 bg-stone-900/80 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Biaya Operasional Internal (60 terakhir)</p>
          <div className="max-h-80 overflow-y-auto p-3">
            {!data || data.expenses.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">Belum ada biaya dicatat.</p>
            ) : (
              <div className="space-y-1.5">
                {data.expenses.map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-2 rounded border border-stone-800/70 bg-stone-900 px-2.5 py-1.5 text-xs">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-medium text-stone-300">
                        <Badge variant="outline" className={CATEGORY_COLORS[e.category] ?? ""}>{e.category}</Badge>
                        <span className="font-mono">{formatRp(e.amount)}</span>
                      </p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {fmtDate(e.occurredOn)}{e.note ? ` · ${e.note}` : ""}
                        {e.receiptUrl && <> · <a href={e.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center text-teal-400 underline">bukti<ExternalLink className="ml-0.5 h-2.5 w-2.5" /></a></>}
                      </p>
                    </div>
                    {canWrite && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openBiayaDialog(e)} aria-label="Edit biaya"><Pencil className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="text-rose-300" onClick={() => deleteBiaya(e.id)} aria-label="Hapus biaya"><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60">
          <p className="border-b border-stone-800 bg-stone-900/80 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
            Arus Kas Keluar Bulanan — {data?.cashflow.year ?? "…"} (gaji PAID + biaya internal)
          </p>
          <div className="max-h-80 overflow-y-auto">
            {!data ? (
              <div className="p-3"><SkeletonRows rows={6} /></div>
            ) : (
              <table className="w-full text-xs">
                <thead className="sticky top-0">
                  <tr className="border-b border-stone-800 bg-stone-900 text-left text-stone-500">
                    <th className="px-3 py-1.5">Bulan</th>
                    <th className="px-3 py-1.5 text-right">Gaji Dibayar</th>
                    <th className="px-3 py-1.5 text-right">Biaya Ops</th>
                    <th className="px-3 py-1.5 text-right">Total Keluar</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cashflow.rows.map((r) => (
                    <tr key={r.month} className="border-b border-stone-800/40">
                      <td className="px-3 py-1.5 text-stone-400">{r.label}</td>
                      <td className="px-3 py-1.5 text-right font-mono text-stone-300">{r.gajiDibayar ? formatRp(r.gajiDibayar) : "—"}</td>
                      <td className="px-3 py-1.5 text-right font-mono text-stone-300">{r.biaya ? formatRp(r.biaya) : "—"}</td>
                      <td className="px-3 py-1.5 text-right font-mono font-semibold text-stone-200">{r.total ? formatRp(r.total) : "—"}</td>
                    </tr>
                  ))}
                  <tr className="bg-stone-900/80 font-semibold">
                    <td className="px-3 py-1.5 text-emerald-300">Total</td>
                    <td className="px-3 py-1.5 text-right font-mono text-emerald-300">{formatRp(data.cashflow.totalGaji)}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-emerald-300">{formatRp(data.cashflow.totalBiaya)}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-emerald-300">{formatRp(data.cashflow.totalKeluar)}</td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Dialog periode baru */}
      <Dialog open={dlgPeriode} onOpenChange={setDlgPeriode}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-200">
          <DialogHeader>
            <DialogTitle>Buat Periode Penggajian</DialogTitle>
            <DialogDescription>
              Satu periode per bulan. Setelah dibuat (DRAFT): generate slip dari karyawan AKTIF,
              atur bonus/komisi/potongan per slip, lalu setujui dan tandai dibayar.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="pay-bulan">Bulan</Label>
              <Select value={newMonth} onValueChange={setNewMonth}>
                <SelectTrigger id="pay-bulan"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS_ID.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="pay-tahun">Tahun</Label>
              <Input id="pay-tahun" type="number" min={2000} max={2100} value={newYear} onChange={(e) => setNewYear(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pay-note">Catatan (opsional)</Label>
              <Input id="pay-note" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="mis. termasuk THR 50%" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDlgPeriode(false)}>Batal</Button>
              <Button onClick={createPeriod} disabled={saving || !newYear.trim()}>
                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                Buat Periode
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog biaya (tambah/edit) */}
      <Dialog open={dlgBiaya !== null} onOpenChange={(o) => !o && setDlgBiaya(null)}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-200">
          <DialogHeader>
            <DialogTitle>{dlgBiaya?.id ? "Edit Biaya Operasional" : "Catat Biaya Operasional"}</DialogTitle>
            <DialogDescription>
              Biaya INTERNAL perusahaan (sewa, utilitas, pajak internal, marketing, alat) —
              bukan biaya per pesanan klien. Masuk laporan arus kas bulanan.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tanggal</Label>
                <Input type="date" value={biayaDate} onChange={(e) => setBiayaDate(e.target.value)} />
              </div>
              <div>
                <Label>Kategori</Label>
                <Select value={biayaCat} onValueChange={setBiayaCat}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(data?.categories ?? ["OPERASIONAL"]).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="biaya-jumlah">Nilai (Rp) *</Label>
              <Input id="biaya-jumlah" type="number" min={1} value={biayaAmount} onChange={(e) => setBiayaAmount(e.target.value)} placeholder="250000" />
            </div>
            <div>
              <Label htmlFor="biaya-note">Catatan</Label>
              <Input id="biaya-note" value={biayaNote} onChange={(e) => setBiayaNote(e.target.value)} placeholder="mis. sewa kantor Desember" />
            </div>
            <div>
              <Label htmlFor="biaya-url">Tautan bukti (scan/kuitansi)</Label>
              <Input id="biaya-url" value={biayaUrl} onChange={(e) => setBiayaUrl(e.target.value)} placeholder="https://…" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDlgBiaya(null)}>Batal</Button>
              <Button onClick={saveBiaya} disabled={saving || !biayaAmount || Number(biayaAmount) <= 0}>
                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                Simpan
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog edit slip */}
      <Dialog open={slipEdit !== null} onOpenChange={(o) => !o && setSlipEdit(null)}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-200">
          <DialogHeader>
            <DialogTitle>Edit Slip — {slipEdit?.slipNo}</DialogTitle>
            <DialogDescription>
              {slipEdit?.employeeName} ({slipEdit?.employeeNo}). Total dihitung server:
              pokok + bonus + komisi − potongan. Periode DRAFT saja.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="slip-base">Gaji pokok (Rp)</Label>
              <Input id="slip-base" type="number" min={0} value={slipBase} onChange={(e) => setSlipBase(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="slip-bonus">Bonus tim (Rp)</Label>
              <Input id="slip-bonus" type="number" min={0} value={slipBonus} onChange={(e) => setSlipBonus(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="slip-komisi">Komisi afiliasi (Rp — langkah 77)</Label>
              <Input id="slip-komisi" type="number" min={0} value={slipKomisi} onChange={(e) => setSlipKomisi(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="slip-potongan">Potongan (Rp — BPJS karyawan, dsb.)</Label>
              <Input id="slip-potongan" type="number" min={0} value={slipPotongan} onChange={(e) => setSlipPotongan(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="slip-note">Catatan</Label>
              <Textarea id="slip-note" rows={2} value={slipNote} onChange={(e) => setSlipNote(e.target.value)} placeholder="mis. lembur 2 hari, komisi referral PT" />
            </div>
            <p className="sm:col-span-2 text-xs text-stone-500">
              Total server: <span className="font-mono text-emerald-300">
                {formatRp(Math.max(0, (Number(slipBase) || 0) + (Number(slipBonus) || 0) + (Number(slipKomisi) || 0) - (Number(slipPotongan) || 0)))}
              </span>
            </p>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSlipEdit(null)}>Batal</Button>
              <Button onClick={saveSlip} disabled={saving}>
                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                Simpan Slip
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CheckPaid() {
  return <span className="ml-1 rounded bg-emerald-500/15 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">PAID</span>;
}
