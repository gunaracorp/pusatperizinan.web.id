"use client";

import { useState } from "react";
import {
  ChevronLeft, ChevronRight, CalendarDays, CalendarClock, Hourglass, Banknote, MessageSquare,
} from "lucide-react";
import { SkeletonRows, EmptyState, useAdminData } from "@/components/admin/shared";
import { Callout } from "@/components/admin/widgets";
import { DOW_ID_SHORT, MONTHS_ID, dateKeyWib, daysBetween, monthKey } from "@/lib/admin/tools";
import { cn } from "@/lib/utils";

// ============================================================
// Tab — KALENDER OPERASIONAL (Task 122, v1.6.0)
// Padanan halaman "Calendar" AdminLTE v4 & Gentelella calendar.html.
// Acara = data nyata: konsultasi terjadwal, cuti disetujui, kontrak &
// dokumen kedaluwarsa, awal periode gajian. Bulan berjalan mengikuti WIB.
// ============================================================

type Kind = "konsultasi" | "cuti" | "kedaluwarsa" | "gajian";

interface CalEvent {
  id: string; kind: Kind; date: string; endDate: string; title: string; sub: string; status: string;
}

interface CalData {
  month: string; monthLabel: string; today: string; grid: string[][];
  hrisAllowed: boolean; events: CalEvent[]; upcoming: CalEvent[];
  counts: Record<Kind, number>; untimedConsults: number;
}

const KIND: Record<Kind, { label: string; chip: string; dot: string }> = {
  konsultasi: { label: "Konsultasi", chip: "bg-teal-500/15 text-teal-200 border-teal-500/30", dot: "bg-teal-400" },
  cuti: { label: "Cuti", chip: "bg-sky-500/15 text-sky-200 border-sky-500/30", dot: "bg-sky-400" },
  kedaluwarsa: { label: "Kedaluwarsa", chip: "bg-rose-500/15 text-rose-200 border-rose-500/30", dot: "bg-rose-400" },
  gajian: { label: "Gajian", chip: "bg-amber-500/15 text-amber-200 border-amber-500/30", dot: "bg-amber-400" },
};

const KIND_ORDER: Kind[] = ["konsultasi", "cuti", "kedaluwarsa", "gajian"];

function prettyDate(key: string): string {
  const d = new Date(`${key}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS_ID[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const idx = (m - 1) + delta;
  const yy = y + Math.floor(idx / 12);
  const mm = ((idx % 12) + 12) % 12;
  return monthKey(yy, mm + 1);
}

export function CalendarTab() {
  const [month, setMonth] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, loading, error } = useAdminData<CalData>(`/api/admin/calendar${month ? `?month=${month}` : ""}`, { intervalMs: 60_000 });

  const today = data?.today ?? dateKeyWib(new Date());
  const current = data?.month ?? month ?? "";
  const events = data?.events ?? [];

  const onDay = (key: string) => events.filter((e) => e.date <= key && e.endDate >= key);
  const selectedEvents = selected ? onDay(selected) : [];
  const inWindow = (key: string) => key >= (today) && (!data || key <= data.grid[data.grid.length - 1][6]);

  if (loading && !data) return <SkeletonRows rows={8} />;
  if (error && !data) return <EmptyState title="Gagal memuat kalender" sub={error} />;
  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* ---------- Kepala ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setMonth(shiftMonth(current, -1))} aria-label="Bulan sebelumnya"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-700 bg-stone-900/60 text-stone-300 hover:bg-stone-800">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p className="min-w-40 text-center text-base font-bold text-stone-100" aria-live="polite">{data.monthLabel}</p>
          <button type="button" onClick={() => setMonth(shiftMonth(current, 1))} aria-label="Bulan berikutnya"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-700 bg-stone-900/60 text-stone-300 hover:bg-stone-800">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => { setMonth(null); setSelected(null); }}
            className="ml-2 rounded-lg border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10">
            Hari ini
          </button>
        </div>
        <ul className="flex flex-wrap items-center gap-3 text-xs text-stone-400" aria-label="Legenda">
          {KIND_ORDER.map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", KIND[k].dot)} aria-hidden />
              {KIND[k].label} <span className="tabular-nums text-stone-500">({data.counts[k]})</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* ---------- Kisi bulan ---------- */}
        <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-2 xl:col-span-2">
          <div className="grid grid-cols-7 gap-1 px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
            {DOW_ID_SHORT.map((d) => <span key={d} className="py-1 text-center">{d}</span>)}
          </div>
          <div className="space-y-1" role="grid" aria-label={`Kalender ${data.monthLabel}`}>
            {data.grid.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 gap-1" role="row">
                {week.map((key) => {
                  const inMonth = key.slice(0, 7) === data.month;
                  const dayEvents = onDay(key);
                  const weekend = [5, 6].includes(new Date(`${key}T00:00:00Z`).getUTCDay());
                  const isToday = key === today;
                  return (
                    <div key={key} role="gridcell" aria-selected={selected === key}
                      className={cn(
                        "min-h-24 rounded-lg border p-1.5 text-left transition-colors",
                        selected === key ? "border-emerald-500/60 bg-emerald-500/10" : "border-stone-800/80",
                        !selected && "hover:border-stone-700",
                      )}
                    >
                      <button type="button" onClick={() => setSelected(key)}
                        className={cn("flex h-6 w-full items-center justify-between gap-1 text-left",
                          !inMonth && "opacity-40", weekend && "text-stone-400")}
                        aria-label={`Agenda ${prettyDate(key)}${dayEvents.length ? `, ${dayEvents.length} acara` : ""}`}>
                        <span className={cn(
                          "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold tabular-nums",
                          isToday ? "bg-emerald-500 text-stone-950" : "text-stone-200",
                        )}>{Number(key.slice(8, 10))}</span>
                        {inWindow(key) && dayEvents.length > 0 && (
                          <span className="rounded-full bg-stone-800 px-1.5 text-[10px] font-bold tabular-nums text-stone-300">{dayEvents.length}</span>
                        )}
                      </button>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((e) => (
                          <button key={e.id} type="button" onClick={() => setSelected(key)}
                            className={cn("block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium", KIND[e.kind].chip)}
                            title={`${KIND[e.kind].label}: ${e.title}`}>
                            {e.title}
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="px-1 text-[10px] font-semibold text-stone-400">+{dayEvents.length - 2} lagi</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* ---------- Agenda ---------- */}
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-stone-300">
              <CalendarDays className="h-4 w-4 text-emerald-400" aria-hidden />
              {selected ? `Agenda ${prettyDate(selected)}` : "Pilih tanggal"}
            </p>
            {!selected ? (
              <p className="mt-2 text-xs leading-relaxed text-stone-500">Klik salah satu tanggal untuk melihat acaranya.</p>
            ) : selectedEvents.length === 0 ? (
              <p className="mt-2 text-xs text-stone-500">Tidak ada acara pada tanggal ini.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {selectedEvents.map((e) => (
                  <li key={e.id} className={cn("rounded-lg border px-3 py-2", KIND[e.kind].chip)}>
                    <p className="text-xs font-semibold">{e.title}</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      {e.sub}
                      {e.endDate !== e.date && <> · s.d. {prettyDate(e.endDate)}</>}
                      {e.status && e.kind === "konsultasi" ? ` · ${e.status === "PENDING" ? "menunggu" : e.status === "CONFIRMED" ? "dikonfirmasi" : e.status === "DONE" ? "selesai" : e.status}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-4">
            <p className="text-sm font-semibold text-stone-300">14 Hari ke Depan</p>
            {data.upcoming.length === 0 ? (
              <p className="mt-2 text-xs text-stone-500">Tidak ada acara terjadwal dalam 14 hari ke depan.</p>
            ) : (
              <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto">
                {data.upcoming.map((e) => {
                  const d = daysBetween(today, e.date);
                  return (
                    <li key={`${e.id}-${e.date}`} className="flex items-start gap-2.5 rounded-lg border border-stone-800 bg-stone-950/40 px-3 py-2">
                      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", KIND[e.kind].dot)} aria-hidden />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-stone-100">{e.title}</p>
                        <p className="truncate text-[11px] text-stone-500">
                          {prettyDate(e.date)} · {d === 0 ? "hari ini" : d === 1 ? "besok" : `${d} hari lagi`}
                          {e.endDate !== e.date && ` s.d. ${prettyDate(e.endDate)}`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500"><MessageSquare className="h-3.5 w-3.5" aria-hidden /> Konsultasi</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-stone-100">{data.counts.konsultasi}</p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500"><Hourglass className="h-3.5 w-3.5" aria-hidden /> Kedaluwarsa</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-stone-100">{data.counts.kedaluwarsa}</p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500"><CalendarClock className="h-3.5 w-3.5" aria-hidden /> Cuti</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-stone-100">{data.counts.cuti}</p>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-900/50 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500"><Banknote className="h-3.5 w-3.5" aria-hidden /> Periode gajian</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-stone-100">{data.counts.gajian}</p>
            </div>
          </div>

          {data.untimedConsults > 0 && (
            <Callout tone="warning" title={`${data.untimedConsults} konsultasi belum punya jadwal`}>
              Atur tanggalnya di tab Konsultasi agar muncul di kalender.
            </Callout>
          )}
          {!data.hrisAllowed && (
            <Callout tone="muted">Cuti, kedaluwarsa kontrak, dan periode gajian hanya tampil untuk peran OWNER, ADMIN, dan MANAGER.</Callout>
          )}
        </div>
      </div>
    </div>
  );
}
