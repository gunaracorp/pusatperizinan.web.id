"use client";

import { useMemo, useState } from "react";
import {
  Activity, Download, Eye, FilePlus2, FilePenLine, FileX2, History, KeyRound, ListFilter, LogIn,
  RotateCcw, ScrollText, Search, UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SkeletonRows, EmptyState, useAdminData, downloadCSV, timeWIB } from "@/components/admin/shared";
import { Timeline, type TimelineEntry, type WidgetTone } from "@/components/admin/widgets";
import { AUDIT_TONE, describeAudit } from "@/lib/admin/tools";
import { cn } from "@/lib/utils";

// ============================================================
// Tab — JEJAK AUDIT (Task 122, v1.6.0)
// Padanan "Timeline" + "Data Tables" AdminLTE v4: siapa melakukan apa,
// kapan, pada entitas mana, dari IP berapa. Sumber = AuditLog yang
// ditulis setiap aksi admin. Hanya-baca; bisa diekspor CSV.
// ============================================================

interface AuditRow {
  id: string; actor: string; action: string; entity: string; entityId: string | null;
  summary: string | null; diff: string | null; ip: string | null; userAgent: string | null; createdAt: string;
}

interface AuditData {
  rows: AuditRow[]; total: number; limit: number;
  filters: { actions: string[]; entities: string[]; actors: string[] };
  me: { email: string; role: string };
}

const ACTION_ICON: Record<string, { icon: typeof Eye; label: string }> = {
  CREATE: { icon: FilePlus2, label: "Buat" },
  UPDATE: { icon: FilePenLine, label: "Ubah" },
  DELETE: { icon: FileX2, label: "Hapus" },
  PUBLISH: { icon: UploadCloud, label: "Terbitkan" },
  UNPUBLISH: { icon: Download, label: "Tarik" },
  LOGIN: { icon: LogIn, label: "Masuk" },
  SEED: { icon: KeyRound, label: "Data demo" },
  ROLLBACK: { icon: RotateCcw, label: "Kembalikan" },
};

function toneOf(action: string): WidgetTone {
  return AUDIT_TONE[action] ?? "muted";
}

export function AuditTab() {
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [actor, setActor] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(50);
  const [view, setView] = useState<"timeline" | "table">("table");
  const [openDiff, setOpenDiff] = useState<string | null>(null);

  const params = new URLSearchParams();
  if (action) params.set("action", action);
  if (entity) params.set("entity", entity);
  if (actor) params.set("actor", actor);
  if (q) params.set("q", q);
  params.set("limit", String(limit));
  const url = `/api/admin/audit?${params.toString()}`;

  const { data, loading, error } = useAdminData<AuditData>(url, { intervalMs: 60_000 });
  const rows = data?.rows ?? [];

  const timeline: TimelineEntry[] = useMemo(
    () =>
      rows.map((r) => {
        const meta = ACTION_ICON[r.action];
        const Icon = meta?.icon ?? Activity;
        return {
          key: r.id,
          tone: toneOf(r.action),
          icon: <Icon className="h-3 w-3" aria-hidden />,
          time: `${timeWIB(r.createdAt)} · ${r.actor}${r.ip ? ` · ${r.ip}` : ""}`,
          title: `${meta?.label ?? r.action} ${r.entity}${r.entityId ? ` (${r.entityId.slice(0, 8)}…)` : ""}`,
          body: describeAudit(r.action, r.entity, r.summary),
        };
      }),
    [rows],
  );

  function exportCsv() {
    downloadCSV(
      `jejak-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Waktu (WIB)", "Aktor", "Aksi", "Entitas", "ID Entitas", "Ringkasan", "IP"],
      rows.map((r) => [timeWIB(r.createdAt), r.actor, r.action, r.entity, r.entityId ?? "", r.summary ?? "", r.ip ?? ""]),
    );
  }

  const hasFilter = Boolean(action || entity || actor || q);

  return (
    <div className="space-y-3">
      {/* ---------- Alat saring ---------- */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-800 bg-stone-900/50 p-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-500" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari ringkasan, ID, atau pelaku…"
            className="border-stone-700 bg-stone-950/60 pl-9 text-stone-100 placeholder:text-stone-600" aria-label="Cari jejak audit" type="search" />
        </div>
        <ListFilter className="h-4 w-4 text-stone-500" aria-hidden />
        <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Saring aksi"
          className="h-9 rounded-lg border border-stone-700 bg-stone-950/60 px-2 text-sm text-stone-200">
          <option value="">Semua aksi</option>
          {(data?.filters.actions ?? Object.keys(ACTION_ICON)).map((a) => (
            <option key={a} value={a}>{ACTION_ICON[a]?.label ?? a} ({a})</option>
          ))}
        </select>
        <select value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Saring entitas"
          className="h-9 rounded-lg border border-stone-700 bg-stone-950/60 px-2 text-sm text-stone-200">
          <option value="">Semua entitas</option>
          {(data?.filters.entities ?? []).map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <select value={actor} onChange={(e) => setActor(e.target.value)} aria-label="Saring pelaku"
          className="h-9 max-w-56 rounded-lg border border-stone-700 bg-stone-950/60 px-2 text-sm text-stone-200">
          <option value="">Semua pelaku</option>
          {(data?.filters.actors ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} aria-label="Jumlah baris"
          className="h-9 rounded-lg border border-stone-700 bg-stone-950/60 px-2 text-sm text-stone-200">
          {[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n} baris</option>)}
        </select>
        {hasFilter && (
          <Button variant="ghost" size="sm" onClick={() => { setAction(""); setEntity(""); setActor(""); setQ(""); }} className="text-stone-400 hover:text-stone-200">
            Hapus saringan
          </Button>
        )}
      </div>

      {/* ---------- Kepala: tampilan + ekspor ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-400">
          {data ? <><span className="font-semibold text-stone-200">{data.total}</span> catatan{hasFilter ? " (tersaring)" : ""} · terbaru dulu</> : "Memuat…"}
        </p>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Tampilan jejak audit" className="flex rounded-lg border border-stone-700 bg-stone-950/60 p-0.5">
            {(["timeline", "table"] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} type="button" onClick={() => setView(v)}
                className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                  view === v ? "bg-stone-800 text-stone-100" : "text-stone-500 hover:text-stone-300")}>
                {v === "timeline" ? <><History className="h-3.5 w-3.5" aria-hidden /> Linimasa</> : <><ScrollText className="h-3.5 w-3.5" aria-hidden /> Tabel</>}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={rows.length === 0} className="border-stone-700 bg-stone-900/60 text-stone-300 hover:bg-stone-800">
            <Download className="h-4 w-4" aria-hidden /> Ekspor CSV
          </Button>
        </div>
      </div>

      {loading && !data ? <SkeletonRows rows={8} /> : error && !data ? <EmptyState title="Gagal memuat jejak audit" sub={error} /> : !data ? null : rows.length === 0 ? (
        <EmptyState title="Tidak ada catatan" sub="Belum ada aksi yang sesuai saringan." />
      ) : view === "timeline" ? (
        <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-5">
          <Timeline items={timeline} label="Linimasa jejak audit (terbaru dulu)" />
          <p className="mt-4 text-[11px] text-stone-600">Menampilkan {rows.length} dari {data.total} catatan — persempit saringan untuk periode lain.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-800 bg-stone-900/50">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-800 text-left text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th scope="col" className="px-3 py-2.5">Waktu</th>
                <th scope="col" className="px-3 py-2.5">Pelaku</th>
                <th scope="col" className="px-3 py-2.5">Aksi</th>
                <th scope="col" className="px-3 py-2.5">Entitas</th>
                <th scope="col" className="px-3 py-2.5">Ringkasan</th>
                <th scope="col" className="px-3 py-2.5">IP</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const meta = ACTION_ICON[r.action];
                const Icon = meta?.icon ?? Activity;
                const canExpand = Boolean(r.diff);
                return (
                  <tr key={r.id} className="border-b border-stone-800/70 align-top last:border-0 hover:bg-stone-800/30">
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-stone-400">{timeWIB(r.createdAt)}</td>
                    <td className="max-w-48 truncate px-3 py-2.5 text-xs text-stone-300" title={r.actor}>{r.actor}</td>
                    <td className="px-3 py-2.5">
                      <button type="button" disabled={!canExpand} onClick={() => setOpenDiff(openDiff === r.id ? null : r.id)}
                        className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold",
                          "border-stone-700 bg-stone-800/40 text-stone-200", canExpand && "cursor-pointer hover:border-stone-500")}
                        title={canExpand ? "Lihat perubahan rinci" : undefined}
                        aria-expanded={canExpand ? openDiff === r.id : undefined}>
                        <Icon className="h-3.5 w-3.5" aria-hidden /> {meta?.label ?? r.action}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-stone-300">
                      {r.entity}
                      {r.entityId && <span className="ml-1 font-mono text-[11px] text-stone-500">{r.entityId.slice(0, 10)}…</span>}
                    </td>
                    <td className="max-w-md px-3 py-2.5 text-xs leading-relaxed text-stone-300">
                      {describeAudit(r.action, r.entity, r.summary)}
                      {openDiff === r.id && r.diff && (
                        <pre className="mt-2 max-h-48 overflow-auto rounded-lg border border-stone-700 bg-stone-950 p-2 font-mono text-[11px] text-stone-400">{r.diff}</pre>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-stone-500">{r.ip ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
