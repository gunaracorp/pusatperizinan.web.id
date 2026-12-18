"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays, Download, FileText, Loader2, Pencil, PlaneTakeoff, Plus,
  Save, Search, ShieldAlert, UserCheck, Users,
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
  EmptyState, SkeletonRows, apiPatch, downloadCSV, relativeTime,
  triggerRefresh, useAdminData,
} from "@/components/admin/shared";
import type { AdminRole } from "@/lib/admin-auth";

// ============================================================
// MISSION CONTROL — Tab "ERP · HRIS" (ROADMAP-99 langkah 100, Task 100)
// Modul pertama FASE 13: master data karyawan, absensi & cuti,
// arsip dokumen kepegawaian — patuh UU 13/2003 + UU PDP:
// NIK/NPWP selalu tersamar (server-side), akses tulis
// OWNER/ADMIN/MANAGER (server-side hasRole).
// ============================================================

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"];

const STATUS_OPTS = ["AKTIF", "CUTI", "RESIGN", "PENSIONED", "TERMINATED"] as const;
const EMPLOYMENT_OPTS = ["PKWT", "PKWTT", "PERCOBAAN", "MAGANG", "PROYEK"] as const;
const ABSEN_KINDS = ["HADIR", "IZIN", "SAKIT", "CUTI", "DINAS", "ALPHA"] as const;
const LEAVE_KINDS = ["TAHUNAN", "SAKIT", "MELAHIRKAN", "PENTING", "LAINNYA"] as const;
const DOC_KINDS = ["KONTRAK", "SK", "SERTIFIKAT", "IDENTITAS", "PAJAK", "LAINNYA"] as const;

const STATUS_COLORS: Record<string, string> = {
  AKTIF: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  CUTI: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  RESIGN: "bg-stone-500/15 text-stone-400 border-stone-500/30",
  PENSIONED: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  TERMINATED: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};
const EMPLOYMENT_COLORS: Record<string, string> = {
  PKWTT: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  PKWT: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  PERCOBAAN: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MAGANG: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  PROYEK: "bg-orange-500/15 text-orange-300 border-orange-500/30",
};
const CUTI_STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  APPROVED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  REJECTED: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  CANCELLED: "bg-stone-500/15 text-stone-400 border-stone-500/30",
};
const ABSEN_COLORS: Record<string, string> = {
  HADIR: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  IZIN: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  SAKIT: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  CUTI: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  DINAS: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  ALPHA: "bg-red-500/20 text-red-300 border-red-500/30",
};

interface Employee {
  id: string;
  employeeNo: string;
  fullName: string;
  nikMasked: string | null;
  npwpMasked: string | null;
  email: string | null;
  phone: string | null;
  position: string;
  division: string;
  employmentStatus: string;
  contractStart: string | null;
  contractEnd: string | null;
  joinedAt: string | null;
  salaryBase: number | null;
  status: string;
  notes: string | null;
}
interface HrisData {
  rows: Employee[];
  total: number;
  page: number;
  perPage: number;
  pages: number;
  stats: { aktif: number; cutiHariIni: number; kontrakHabis: number; absensiHariIni: number; pendingCuti: number; total: number };
  divisions: string[];
}
interface AbsensiRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNo: string;
  division: string;
  date: string;
  kind: string;
  checkIn: string | null;
  checkOut: string | null;
  note: string | null;
}
interface CutiRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNo: string;
  kind: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: string;
  decidedBy: string | null;
}
interface DokumenRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNo: string;
  title: string;
  kind: string;
  url: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  createdAt: string;
}
interface AktivitasData {
  absensi: AbsensiRow[];
  cuti: CutiRow[];
  dokumen: DokumenRow[];
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
function fmtDate(v: string | null): string {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
function daysUntil(v: string | null): number | null {
  if (!v) return null;
  const d = (new Date(v).getTime() - Date.now()) / 86_400_000;
  return Math.ceil(d);
}

interface EmployeeForm {
  id: string | null;
  fullName: string;
  employeeNo: string;
  position: string;
  division: string;
  employmentStatus: string;
  status: string;
  nik: string;
  npwp: string;
  email: string;
  phone: string;
  contractStart: string;
  contractEnd: string;
  salaryBase: string;
  notes: string;
}

function emptyForm(): EmployeeForm {
  return {
    id: null, fullName: "", employeeNo: "", position: "", division: "Umum",
    employmentStatus: "PKWT", status: "AKTIF", nik: "", npwp: "", email: "",
    phone: "", contractStart: "", contractEnd: "", salaryBase: "", notes: "",
  };
}

export function HrisTab({ role }: { role: AdminRole | null }) {
  const { toast } = useToast();
  const canWrite = role ? WRITE_ROLES.includes(role) : false;

  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("ALL");
  const [divisionF, setDivisionF] = useState("ALL");
  const [page, setPage] = useState(1);
  const url = `/api/admin/hris?query=${encodeURIComponent(q)}&status=${statusF === "ALL" ? "" : statusF}&division=${divisionF === "ALL" ? "" : divisionF}&page=${page}&perPage=20`;
  const { data, loading, error, reload } = useAdminData<HrisData>(url);
  const aktivitas = useAdminData<AktivitasData>("/api/admin/hris/aktivitas?days=7");

  const [form, setForm] = useState<EmployeeForm | null>(null);
  const [saving, setSaving] = useState(false);

  // dialog aktivitas
  const [dlg, setDlg] = useState<"absensi" | "cuti" | "dokumen" | null>(null);
  const [empPick, setEmpPick] = useState<string>("");
  const [absenKind, setAbsenKind] = useState<string>("HADIR");
  const [absenDate, setAbsenDate] = useState<string>(todayISO());
  const [absenNote, setAbsenNote] = useState<string>("");
  const [cutiKind, setCutiKind] = useState<string>("TAHUNAN");
  const [cutiStart, setCutiStart] = useState<string>(todayISO());
  const [cutiEnd, setCutiEnd] = useState<string>(todayISO());
  const [cutiReason, setCutiReason] = useState<string>("");
  const [docTitle, setDocTitle] = useState<string>("");
  const [docKind, setDocKind] = useState<string>("KONTRAK");
  const [docUrl, setDocUrl] = useState<string>("");
  const [docExpiry, setDocExpiry] = useState<string>("");

  const employeesForPick = data?.rows ?? [];

  const loadWithParams = useCallback(() => {
    reload();
    aktivitas.reload();
    triggerRefresh();
  }, [reload, aktivitas.reload]);

  useEffect(() => {
    setPage(1);
  }, [q, statusF, divisionF]);

  async function saveEmployee() {
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        fullName: form.fullName,
        position: form.position,
        division: form.division,
        employmentStatus: form.employmentStatus,
        status: form.status,
        nik: form.nik || null,
        npwp: form.npwp || null,
        email: form.email || null,
        phone: form.phone || null,
        contractStart: form.contractStart || null,
        contractEnd: form.contractEnd || null,
        salaryBase: form.salaryBase || null,
        notes: form.notes || null,
      };
      const res = await fetch("/api/admin/hris", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Gagal menyimpan");
      toast({ title: form.id ? "Karyawan diperbarui" : "Karyawan ditambahkan", description: `${form.fullName} tersimpan.` });
      setForm(null);
      loadWithParams();
    } catch (e) {
      toast({ title: "Gagal menyimpan", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function postAktivitas(jenis: "absensi" | "cuti" | "dokumen") {
    if (!empPick) {
      toast({ title: "Pilih karyawan dulu", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { jenis, employeeId: empPick };
      if (jenis === "absensi") {
        body.kind = absenKind;
        body.date = absenDate;
        body.note = absenNote || null;
      } else if (jenis === "cuti") {
        body.kind = cutiKind;
        body.startDate = cutiStart;
        body.endDate = cutiEnd;
        body.reason = cutiReason || null;
      } else {
        body.title = docTitle;
        body.kind = docKind;
        body.url = docUrl || null;
        body.expiresOn = docExpiry || null;
      }
      const res = await fetch("/api/admin/hris/aktivitas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Gagal menyimpan");
      toast({ title: "Tersimpan", description: jenis === "cuti" ? `Cuti ${json.data.days} hari diajukan (PENDING).` : jenis === "absensi" ? "Absensi dicatat." : "Dokumen diarsipkan." });
      setDlg(null);
      setDocTitle(""); setDocUrl(""); setDocExpiry(""); setAbsenNote(""); setCutiReason("");
      loadWithParams();
    } catch (e) {
      toast({ title: "Gagal", description: e instanceof Error ? e.message : "Coba lagi", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function decideCuti(id: string, status: "APPROVED" | "REJECTED" | "CANCELLED") {
    const r = await apiPatch("/api/admin/hris/aktivitas", { jenis: "cuti", id, status });
    if (r.ok) {
      toast({ title: `Cuti ${status === "APPROVED" ? "disetujui" : status === "REJECTED" ? "ditolak" : "dibatalkan"}` });
      loadWithParams();
    } else {
      toast({ title: "Gagal memutus cuti", description: r.error, variant: "destructive" });
    }
  }

  function exportCSV() {
    if (!data) return;
    downloadCSV(
      `hris-karyawan-${todayISO()}.csv`,
      ["No Induk", "Nama", "Jabatan", "Divisi", "Status Kerja", "Status", "Kontrak Habis", "NIK (tersamar)"],
      data.rows.map((r) => [r.employeeNo, r.fullName, r.position, r.division, r.employmentStatus, r.status, fmtDate(r.contractEnd), r.nikMasked ?? "—"]),
    );
  }

  function openEdit(r: Employee) {
    setForm({
      id: r.id, fullName: r.fullName, employeeNo: r.employeeNo, position: r.position,
      division: r.division, employmentStatus: r.employmentStatus, status: r.status,
      nik: "", npwp: "", email: r.email ?? "", phone: r.phone ?? "",
      contractStart: r.contractStart ? r.contractStart.slice(0, 10) : "",
      contractEnd: r.contractEnd ? r.contractEnd.slice(0, 10) : "",
      salaryBase: r.salaryBase ? String(r.salaryBase) : "",
      notes: r.notes ?? "",
    });
  }

  const stats = data?.stats;

  return (
    <div className="space-y-5">
      {/* PDP notice */}
      <div className="flex items-start gap-2 rounded-lg border border-sky-500/25 bg-sky-500/5 p-3 text-xs text-sky-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
        <p>
          <strong>Patuh UU 13/2003 & UU PDP 27/2022</strong> — NIK & NPWP tersamar di seluruh tampilan
          (hanya 4 karakter pertama); akses tulis terbatas OWNER/ADMIN/MANAGER; setiap perubahan tercatat
          di jejak audit; dokumen hanya disimpan sebagai arsip ber-tautan + tanggal kedaluwarsa.
        </p>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: "Karyawan Aktif", value: stats?.aktif ?? "—", icon: Users, tone: "text-emerald-400" },
          { label: "Cuti Hari Ini", value: stats?.cutiHariIni ?? "—", icon: PlaneTakeoff, tone: "text-amber-400" },
          { label: "Kontrak Habis ≤30 hr", value: stats?.kontrakHabis ?? "—", icon: CalendarDays, tone: "text-rose-400" },
          { label: "Absensi Hari Ini", value: stats?.absensiHariIni ?? "—", icon: UserCheck, tone: "text-teal-400" },
          { label: "Cuti Menunggu", value: stats?.pendingCuti ?? "—", icon: FileText, tone: "text-purple-400" },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border border-stone-800 bg-stone-900/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-500">
              <c.icon className={`h-3.5 w-3.5 ${c.tone}`} /> {c.label}
            </div>
            <p className={`mt-1.5 text-2xl font-bold ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama / no induk / jabatan / divisi…"
            className="pl-8"
            aria-label="Cari karyawan"
          />
        </div>
        <Select value={statusF} onValueChange={setStatusF}>
          <SelectTrigger className="w-36" aria-label="Filter status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Status</SelectItem>
            {STATUS_OPTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={divisionF} onValueChange={setDivisionF}>
          <SelectTrigger className="w-40" aria-label="Filter divisi"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Semua Divisi</SelectItem>
            {(data?.divisions ?? []).map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        {canWrite && (
          <>
            <Button size="sm" onClick={() => setDlg("absensi")} aria-label="Catat absensi"><UserCheck className="mr-1 h-4 w-4" /> Absensi</Button>
            <Button size="sm" variant="outline" onClick={() => setDlg("cuti")} aria-label="Ajukan cuti"><PlaneTakeoff className="mr-1 h-4 w-4" /> Cuti</Button>
            <Button size="sm" variant="outline" onClick={() => setDlg("dokumen")} aria-label="Arsip dokumen"><FileText className="mr-1 h-4 w-4" /> Dokumen</Button>
            <Button size="sm" onClick={() => setForm(emptyForm())} aria-label="Tambah karyawan"><Plus className="mr-1 h-4 w-4" /> Karyawan</Button>
          </>
        )}
        <Button size="sm" variant="ghost" onClick={exportCSV} aria-label="Ekspor CSV"><Download className="mr-1 h-4 w-4" /> CSV</Button>
      </div>

      {/* Tabel karyawan */}
      <div className="overflow-hidden rounded-lg border border-stone-800">
        {loading ? (
          <div className="p-4"><SkeletonRows rows={6} /></div>
        ) : error ? (
          <div className="p-6"><EmptyState title="Gagal memuat" sub={error} /></div>
        ) : !data || data.rows.length === 0 ? (
          <div className="p-6"><EmptyState title="Belum ada karyawan" sub="Tambah karyawan pertama — modul ERP pertama (FASE 13 langkah 100) mulai hidup di sini." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-800 bg-stone-900/80 text-left text-xs uppercase tracking-wider text-stone-500">
                  <th className="px-3 py-2.5">No Induk</th>
                  <th className="px-3 py-2.5">Nama & Jabatan</th>
                  <th className="px-3 py-2.5">Divisi</th>
                  <th className="px-3 py-2.5">Status Kerja</th>
                  <th className="px-3 py-2.5">Kontrak</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => {
                  const sisa = daysUntil(r.contractEnd);
                  const warn = r.status === "AKTIF" && sisa !== null && sisa <= 30;
                  return (
                    <tr key={r.id} className="border-b border-stone-800/60 transition-colors hover:bg-stone-900/60">
                      <td className="px-3 py-2.5 font-mono text-xs text-stone-400">{r.employeeNo}</td>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-stone-200">{r.fullName}</p>
                        <p className="text-xs text-stone-500">{r.position} · NIK {r.nikMasked ?? "—"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-stone-300">{r.division}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={EMPLOYMENT_COLORS[r.employmentStatus] ?? ""}>{r.employmentStatus}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <span className={warn ? "font-semibold text-rose-400" : "text-stone-400"}>{fmtDate(r.contractEnd)}</span>
                        {warn && <span className="block text-[10px] text-rose-400">{sisa! <= 0 ? "HABIS — perlu perpanjangan" : `${sisa} hari lagi`}</span>}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={STATUS_COLORS[r.status] ?? ""}>{r.status}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {canWrite && (
                          <Button size="sm" variant="ghost" onClick={() => openEdit(r)} aria-label={`Edit ${r.fullName}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginasi */}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>Halaman {data.page} dari {data.pages} · {data.total} karyawan</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Sebelumnya</Button>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Berikutnya →</Button>
          </div>
        </div>
      )}

      {/* Aktivitas */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Absensi */}
        <div className="rounded-lg border border-stone-800 bg-stone-900/60">
          <p className="border-b border-stone-800 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Absensi (7 hari)</p>
          <div className="max-h-72 space-y-1.5 overflow-y-auto p-3">
            {aktivitas.loading ? <SkeletonRows rows={4} /> :
             (aktivitas.data?.absensi.length ?? 0) === 0 ? <p className="py-6 text-center text-xs text-stone-500">Belum ada absensi tercatat.</p> :
             aktivitas.data!.absensi.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded border border-stone-800/70 bg-stone-900 px-2.5 py-1.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-medium text-stone-300">{a.employeeName}</p>
                  <p className="text-[10px] text-stone-500">{fmtDate(a.date)}{a.note ? ` · ${a.note}` : ""}</p>
                </div>
                <Badge variant="outline" className={ABSEN_COLORS[a.kind] ?? ""}>{a.kind}</Badge>
              </div>
            ))}
          </div>
        </div>
        {/* Cuti */}
        <div className="rounded-lg border border-stone-800 bg-stone-900/60">
          <p className="border-b border-stone-800 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Cuti (PENDING dulu)</p>
          <div className="max-h-72 space-y-1.5 overflow-y-auto p-3">
            {aktivitas.loading ? <SkeletonRows rows={4} /> :
             (aktivitas.data?.cuti.length ?? 0) === 0 ? <p className="py-6 text-center text-xs text-stone-500">Belum ada pengajuan cuti.</p> :
             aktivitas.data!.cuti.map((c) => (
              <div key={c.id} className="rounded border border-stone-800/70 bg-stone-900 px-2.5 py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium text-stone-300">{c.employeeName} · {c.kind} · {c.days} hari</p>
                  <Badge variant="outline" className={CUTI_STATUS_COLORS[c.status] ?? ""}>{c.status}</Badge>
                </div>
                <p className="mt-0.5 text-[10px] text-stone-500">{fmtDate(c.startDate)} → {fmtDate(c.endDate)}{c.reason ? ` · ${c.reason}` : ""}</p>
                {canWrite && c.status === "PENDING" && (
                  <div className="mt-1.5 flex gap-1.5">
                    <Button size="sm" variant="outline" className="h-6 border-emerald-500/40 px-2 text-[10px] text-emerald-300" onClick={() => decideCuti(c.id, "APPROVED")}>Setujui</Button>
                    <Button size="sm" variant="outline" className="h-6 border-rose-500/40 px-2 text-[10px] text-rose-300" onClick={() => decideCuti(c.id, "REJECTED")}>Tolak</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        {/* Dokumen */}
        <div className="rounded-lg border border-stone-800 bg-stone-900/60">
          <p className="border-b border-stone-800 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400">Arsip Dokumen</p>
          <div className="max-h-72 space-y-1.5 overflow-y-auto p-3">
            {aktivitas.loading ? <SkeletonRows rows={4} /> :
             (aktivitas.data?.dokumen.length ?? 0) === 0 ? <p className="py-6 text-center text-xs text-stone-500">Belum ada dokumen diarsipkan.</p> :
             aktivitas.data!.dokumen.map((d) => {
              const exp = daysUntil(d.expiresOn);
              const warn = d.expiresOn && exp !== null && exp <= 30;
              return (
                <div key={d.id} className="rounded border border-stone-800/70 bg-stone-900 px-2.5 py-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-medium text-stone-300">{d.title}</p>
                    <Badge variant="outline" className="bg-stone-500/15 text-stone-300 border-stone-500/30">{d.kind}</Badge>
                  </div>
                  <p className="mt-0.5 text-[10px] text-stone-500">
                    {d.employeeName} · dibuat {relativeTime(d.createdAt)}
                    {d.expiresOn && <span className={warn ? " font-semibold text-rose-400" : ""}> · kedaluwarsa {fmtDate(d.expiresOn)}{warn ? " (SEGERA!)" : ""}</span>}
                    {d.url && <> · <a href={d.url} target="_blank" rel="noreferrer" className="text-teal-400 underline">berkas</a></>}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dialog karyawan */}
      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-stone-800 bg-stone-950 text-stone-200">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit Karyawan" : "Tambah Karyawan"}</DialogTitle>
            <DialogDescription>
              Master data kepegawaian — UU 13/2003 + UU PDP. NIK/NPWP tersamar di tampilan; utuh hanya tersimpan di DB terlindungi.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="hris-nama">Nama lengkap *</Label>
                <Input id="hris-nama" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="mis. Budi Santoso" />
              </div>
              {!form.id && (
                <div>
                  <Label htmlFor="hris-no">No induk (kosong = otomatis)</Label>
                  <Input id="hris-no" value={form.employeeNo} onChange={(e) => setForm({ ...form, employeeNo: e.target.value })} placeholder="PPZ-2026-001" />
                </div>
              )}
              <div>
                <Label htmlFor="hris-pos">Jabatan *</Label>
                <Input id="hris-pos" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="mis. Admin Operasional" />
              </div>
              <div>
                <Label htmlFor="hris-div">Divisi / Tim</Label>
                <Input id="hris-div" value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} placeholder="Umum" />
              </div>
              <div>
                <Label>Status kerja (UU 13/2003)</Label>
                <Select value={form.employmentStatus} onValueChange={(v) => setForm({ ...form, employmentStatus: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{EMPLOYMENT_OPTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status kepegawaian</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUS_OPTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="hris-nik">NIK (data pribadi — tersamar di UI)</Label>
                <Input id="hris-nik" value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })} placeholder="3204… (utuh tersimpan, tersamar tampil)" />
              </div>
              <div>
                <Label htmlFor="hris-npwp">NPWP (data pribadi — tersamar di UI)</Label>
                <Input id="hris-npwp" value={form.npwp} onChange={(e) => setForm({ ...form, npwp: e.target.value })} placeholder="00.000.000.0-000.000" />
              </div>
              <div>
                <Label htmlFor="hris-email">Email</Label>
                <Input id="hris-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@pusatperizinan.com" />
              </div>
              <div>
                <Label htmlFor="hris-phone">Telepon</Label>
                <Input id="hris-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0812…" />
              </div>
              <div>
                <Label htmlFor="hris-cs">Kontrak mulai</Label>
                <Input id="hris-cs" type="date" value={form.contractStart} onChange={(e) => setForm({ ...form, contractStart: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="hris-ce">Kontrak habis (PKWT)</Label>
                <Input id="hris-ce" type="date" value={form.contractEnd} onChange={(e) => setForm({ ...form, contractEnd: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="hris-gaji">Gaji pokok (Rp — utk Payroll langkah 101)</Label>
                <Input id="hris-gaji" type="number" min={0} value={form.salaryBase} onChange={(e) => setForm({ ...form, salaryBase: e.target.value })} placeholder="4500000" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="hris-notes">Catatan</Label>
                <Textarea id="hris-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="mis. penempatan proyek, catatan sertifikasi…" />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setForm(null)}>Batal</Button>
                <Button onClick={saveEmployee} disabled={saving || !form.fullName.trim() || !form.position.trim()}>
                  {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                  Simpan
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog aktivitas (absensi / cuti / dokumen) */}
      <Dialog open={dlg !== null} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-200">
          <DialogHeader>
            <DialogTitle>
              {dlg === "absensi" ? "Catat Absensi" : dlg === "cuti" ? "Ajukan Cuti" : "Arsip Dokumen Karyawan"}
            </DialogTitle>
            <DialogDescription>
              {dlg === "absensi"
                ? "Satu baris per karyawan per tanggal — mengisi ulang menimpa nilai lama (idempoten)."
                : dlg === "cuti"
                  ? "Pengajuan masuk PENDING; keputusan (setujui) mengisi absensi hari cuti otomatis kind=CUTI."
                  : "Arsip berupa judul + jenis + tautan berkas + kedaluwarsa (berkas fisik tidak disimpan di DB)."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Karyawan</Label>
              <Select value={empPick} onValueChange={setEmpPick}>
                <SelectTrigger aria-label="Pilih karyawan"><SelectValue placeholder="Pilih karyawan…" /></SelectTrigger>
                <SelectContent>
                  {employeesForPick.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.fullName} — {r.employeeNo} ({r.division})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {employeesForPick.length === 0 && <p className="mt-1 text-xs text-amber-400">Tambah karyawan dulu (daftar kosong di filter ini).</p>}
            </div>
            {dlg === "absensi" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Tanggal</Label>
                    <Input type="date" value={absenDate} onChange={(e) => setAbsenDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Jenis</Label>
                    <Select value={absenKind} onValueChange={setAbsenKind}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{ABSEN_KINDS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="absen-note">Catatan</Label>
                  <Input id="absen-note" value={absenNote} onChange={(e) => setAbsenNote(e.target.value)} placeholder="mis. dinas luar kota" />
                </div>
              </>
            )}
            {dlg === "cuti" && (
              <>
                <div>
                  <Label>Jenis cuti (UU 13/2003)</Label>
                  <Select value={cutiKind} onValueChange={setCutiKind}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{LEAVE_KINDS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Mulai</Label>
                    <Input type="date" value={cutiStart} onChange={(e) => setCutiStart(e.target.value)} />
                  </div>
                  <div>
                    <Label>Sampai</Label>
                    <Input type="date" value={cutiEnd} onChange={(e) => setCutiEnd(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="cuti-reason">Alasan</Label>
                  <Input id="cuti-reason" value={cutiReason} onChange={(e) => setCutiReason(e.target.value)} placeholder="mis. acara keluarga" />
                </div>
              </>
            )}
            {dlg === "dokumen" && (
              <>
                <div>
                  <Label htmlFor="doc-title">Judul dokumen *</Label>
                  <Input id="doc-title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="mis. PKWT 2026 — Budi Santoso" />
                </div>
                <div>
                  <Label>Jenis</Label>
                  <Select value={docKind} onValueChange={setDocKind}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{DOC_KINDS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="doc-url">Tautan berkas (GDrive/SharePoint/MediaAsset)</Label>
                  <Input id="doc-url" value={docUrl} onChange={(e) => setDocUrl(e.target.value)} placeholder="https://…" />
                </div>
                <div>
                  <Label htmlFor="doc-exp">Kedaluwarsa (kontrak/sertifikat)</Label>
                  <Input id="doc-exp" type="date" value={docExpiry} onChange={(e) => setDocExpiry(e.target.value)} />
                </div>
              </>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDlg(null)}>Batal</Button>
              <Button
                onClick={() => dlg && postAktivitas(dlg)}
                disabled={saving || !empPick || (dlg === "dokumen" && !docTitle.trim())}
              >
                {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                Simpan
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
