"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, Download, Loader2, Pencil, Plus, Save, Search, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { EmptyState, SkeletonRows, relativeTime, useAdminData } from "@/components/admin/shared";
import { getMoRegister, MO_REGISTERS, MO_ROLE_WRITE } from "@/lib/mo-registers";
import type { AdminRole } from "@/lib/admin-auth";

// ============================================================
// MISSION CONTROL — Tab "Master Operations" (Task 75, web.id)
// 17 register operasional bisnis dari workbook Master Operations
// → tabel MoEntry (database yang sama dengan situs publik).
// ============================================================

interface MoRow {
  id: string;
  register: string;
  title: string;
  status: string;
  data: string;
  tags: string;
  dueDate: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface MoCountsData {
  counts: Record<string, number>;
  statusBy: Record<string, Record<string, number>>;
}

interface RowListData {
  rows: MoRow[];
  register: string;
}

const STATUS_COLORS: Record<string, string> = {
  AKTIF: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  SELESAI: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  BATAL: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  ARSIP: "bg-stone-500/15 text-stone-400 border-stone-500/30",
};

interface FormState {
  id: string | null;
  title: string;
  status: string;
  dueDate: string;
  data: Record<string, string | number | null>;
}

function emptyForm(): FormState {
  return { id: null, title: "", status: "AKTIF", dueDate: "", data: {} };
}

export function OperationsTab({ role }: { role: AdminRole | null }) {
  const { toast } = useToast();
  const canWrite = role ? MO_ROLE_WRITE.includes(role as any) : false;
  const counts = useAdminData<MoCountsData>("/api/admin/mo");
  const [active, setActive] = useState<string>("klien");
  const def = getMoRegister(active);
  const [rowsData, setRowsData] = useState<RowListData | null>(null);
  const [loadingRows, setLoadingRows] = useState(false);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);

  const loadRows = useCallback(async (register: string) => {
    setLoadingRows(true);
    setRowsError(null);
    try {
      const res = await fetch(`/api/admin/mo?register=${encodeURIComponent(register)}`);
      const json = await res.json();
      if (res.status === 401) { window.location.reload(); return; }
      if (!json.success) { setRowsError(json.error ?? "Gagal memuat"); setRowsData(null); return; }
      setRowsData(json.data as RowListData);
    } catch (e) {
      setRowsError(e instanceof Error ? e.message : "Gagal memuat");
      setRowsData(null);
    } finally {
      setLoadingRows(false);
    }
  }, []);

  useEffect(() => {
    setForm(null);
    void loadRows(active);
  }, [active, loadRows]);

  const parsed = useMemo(() => {
    if (!rowsData) return [];
    const query = q.trim().toLowerCase();
    return rowsData.rows
      .map((r) => ({ ...r, dataParsed: safeParse(r.data) }))
      .filter((r) => {
        if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
        if (!query) return true;
        return `${r.title} ${JSON.stringify(r.dataParsed)}`.toLowerCase().includes(query);
      });
  }, [rowsData, q, statusFilter]);

  async function save() {
    if (!form || !def) return;
    if (!form.title.trim()) {
      toast({ title: "Lengkapi dulu", description: `${def.cols[0]?.label ?? "Judul"} wajib diisi.`, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/mo", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id, register: active, title: form.title, status: form.status,
          data: form.data, dueDate: form.dueDate || undefined,
        }),
      });
      const json = await res.json();
      if (res.status === 401) { window.location.reload(); return; }
      if (!json.success) {
        toast({ title: "Gagal menyimpan", description: json.error, variant: "destructive" });
        return;
      }
      toast({ title: isEdit ? "Entri diperbarui" : "Entri ditambahkan", description: `Register ${def.label} tersimpan ke database.` });
      setForm(null);
      await loadRows(active);
      counts.reload();
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: MoRow) {
    if (!confirm(`Hapus entri "${row.title}" dari register ${def?.label}?`)) return;
    const res = await fetch("/api/admin/mo", {
      method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id }),
    });
    const json = await res.json();
    if (!json.success) { toast({ title: "Gagal menghapus", description: json.error, variant: "destructive" }); return; }
    toast({ title: "Entri dihapus" });
    await loadRows(active);
    counts.reload();
  }

  function exportCsv() {
    if (!def) return;
    const headers = ["title", "status", "dueDate", ...def.cols.map((c) => c.label)];
    const lines = [headers.map(csvEsc).join(",")];
    for (const r of parsed) {
      lines.push([
        r.title, r.status, r.dueDate ?? "",
        ...def.cols.map((c) => String(r.dataParsed[c.key] ?? "")),
      ].map(csvEsc).join(","));
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `master-operations-${active}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- FORM ----------
  if (form && def) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={() => setForm(null)} className="border-stone-700 text-stone-300 hover:bg-stone-800">
            <ArrowLeft aria-hidden className="mr-2 h-4 w-4" /> Kembali ke {def.label}
          </Button>
          <Button onClick={save} disabled={saving} className="bg-emerald-600 text-white hover:bg-emerald-500">
            {saving ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Save aria-hidden className="mr-2 h-4 w-4" />}
            {form.id ? "Simpan Perubahan" : "Tambah Entri"}
          </Button>
        </div>
        <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
          <h3 className="mb-4 text-sm font-bold text-stone-200">{def.label} — {form.id ? "Edit Entri" : "Entri Baru"}</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-stone-300">{def.cols[0]?.label ?? "Judul"} *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="border-stone-700 bg-stone-900/60 text-stone-100"
                placeholder={def.cols[0]?.label}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-stone-300">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger className="border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Status entri">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
                  {["AKTIF", "SELESAI", "BATAL", "ARSIP"].map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-stone-300">Tenggat (opsional)</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="border-stone-700 bg-stone-900/60 text-stone-100" />
            </div>
            {def.cols.slice(1).map((c) => (
              <div key={c.key} className="space-y-1.5">
                <Label className="text-stone-300">
                  {c.label}
                  <span className="ml-2 text-[10px] uppercase text-stone-500">{c.type}</span>
                </Label>
                {c.type === "number" ? (
                  <Input
                    type="number"
                    inputMode="numeric"
                    value={String(form.data[c.key] ?? "")}
                    onChange={(e) => setForm({ ...form, data: { ...form.data, [c.key]: e.target.value === "" ? null : Number(e.target.value) } })}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                ) : c.label.toLowerCase().includes("catatan") || c.label.toLowerCase().includes("deskripsi") ? (
                  <Textarea
                    rows={2}
                    value={String(form.data[c.key] ?? "")}
                    onChange={(e) => setForm({ ...form, data: { ...form.data, [c.key]: e.target.value } })}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                ) : (
                  <Input
                    value={String(form.data[c.key] ?? "")}
                    onChange={(e) => setForm({ ...form, data: { ...form.data, [c.key]: e.target.value } })}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------- LIST ----------
  return (
    <div className="space-y-4">
      {/* Pilih register */}
      <div className="flex flex-wrap gap-2">
        {MO_REGISTERS.map((r) => {
          const n = counts.data?.counts?.[r.key] ?? 0;
          return (
            <button
              key={r.key}
              onClick={() => { setActive(r.key); setQ(""); setStatusFilter("ALL"); }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                active === r.key
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                  : "border-stone-800 bg-stone-900/40 text-stone-400 hover:text-stone-200"
              }`}
            >
              {r.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active === r.key ? "bg-emerald-500/20" : "bg-stone-800"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {def && (
        <div className="flex flex-wrap items-center gap-3">
          {canWrite && (
            <Button onClick={() => setForm(emptyForm())} className="bg-emerald-600 text-white hover:bg-emerald-500">
              <Plus aria-hidden className="mr-2 h-4 w-4" /> Tambah Entri
            </Button>
          )}
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search aria-hidden className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari di register ini…" className="border-stone-700 bg-stone-900/60 pl-8 text-stone-100" aria-label="Cari entri" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Filter status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
              <SelectItem value="ALL">Semua status</SelectItem>
              {["AKTIF", "SELESAI", "BATAL", "ARSIP"].map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCsv} className="border-stone-700 text-stone-300 hover:bg-stone-800">
            <Download aria-hidden className="mr-2 h-4 w-4" /> CSV
          </Button>
          <span className="ml-auto text-xs text-stone-400">{parsed.length} entri{!canWrite && " · akses baca (role Anda)"}</span>
        </div>
      )}

      <p className="text-xs text-stone-500">{def?.desc} — struktur kolom mengikuti workbook Master Operations (sheet {def?.sheet}).</p>

      {loadingRows ? (
        <SkeletonRows rows={5} />
      ) : rowsError ? (
        <EmptyState title="Gagal memuat register" sub={rowsError} />
      ) : parsed.length === 0 ? (
        <EmptyState
          title={def?.label ?? "Register"} sub={
            canWrite ? "Belum ada entri — tambah entri pertama." : "Belum ada entri pada register ini."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-800">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-stone-900/60 text-left text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">{def?.cols[0]?.label ?? "Judul"}</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                {def?.cols.slice(1, 4).map((c) => (
                  <th key={c.key} className="px-3 py-2.5 font-semibold hidden md:table-cell">{c.label}</th>
                ))}
                <th className="px-3 py-2.5 font-semibold hidden lg:table-cell">Tenggat</th>
                <th className="px-3 py-2.5 font-semibold hidden lg:table-cell">Diubah</th>
                <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {parsed.map((r) => (
                <tr key={r.id} className="bg-stone-950/40 hover:bg-stone-900/40">
                  <td className="px-4 py-3 font-medium text-stone-100">{r.title}</td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={STATUS_COLORS[r.status] ?? STATUS_COLORS.ARSIP}>{r.status}</Badge>
                  </td>
                  {def?.cols.slice(1, 4).map((c) => (
                    <td key={c.key} className="px-3 py-3 text-stone-400 hidden md:table-cell">
                      {fmtCell(r.dataParsed[c.key], c.type)}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-stone-500 hidden lg:table-cell">{r.dueDate ? r.dueDate.slice(0, 10) : "—"}</td>
                  <td className="px-3 py-3 text-xs text-stone-500 hidden lg:table-cell">{relativeTime(r.updatedAt)}</td>
                  <td className="px-3 py-3">
                    {canWrite ? (
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost" size="icon"
                          onClick={() => {
                            setForm({
                              id: r.id, title: r.title, status: r.status,
                              dueDate: r.dueDate ? r.dueDate.slice(0, 10) : "",
                              data: r.dataParsed,
                            });
                          }}
                          aria-label={`Edit ${r.title}`}
                          className="h-8 w-8 text-stone-400 hover:text-stone-100"
                        >
                          <Pencil aria-hidden className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" onClick={() => remove(r)}
                          aria-label={`Hapus ${r.title}`}
                          className="h-8 w-8 text-stone-500 hover:text-rose-300"
                        >
                          <Trash2 aria-hidden className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-stone-600">baca</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function safeParse(raw: string): Record<string, string | number | null> {
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function fmtCell(v: string | number | null | undefined, type: string): string {
  if (v === null || v === undefined || v === "") return "—";
  if (type === "number") return Number(v).toLocaleString("id-ID");
  return String(v);
}

function csvEsc(v: string | number): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
