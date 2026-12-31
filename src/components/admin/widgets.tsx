import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStep } from "@/lib/admin/tools";

// ============================================================
// WIDGET DASHBOARD — padanan AdminLTE v4 (Small Box, Info Box,
// Timeline, Callout, kartu dengan alat) & Gentelella (wizard steps,
// sparkline) dalam palet gelap Mission Control. Komponen presentasi
// murni (tanpa state) — dipakai komponen client.
// ============================================================

export type WidgetTone = "success" | "warning" | "danger" | "info" | "muted" | "primary";

const TONE: Record<WidgetTone, { tile: string; bar: string; text: string; fill: string }> = {
  success: { tile: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", bar: "bg-emerald-400", text: "text-emerald-300", fill: "#34d399" },
  warning: { tile: "bg-amber-500/15 text-amber-300 border-amber-500/30", bar: "bg-amber-400", text: "text-amber-300", fill: "#fbbf24" },
  danger: { tile: "bg-rose-500/15 text-rose-300 border-rose-500/30", bar: "bg-rose-400", text: "text-rose-300", fill: "#fb7185" },
  info: { tile: "bg-sky-500/15 text-sky-300 border-sky-500/30", bar: "bg-sky-400", text: "text-sky-300", fill: "#38bdf8" },
  muted: { tile: "bg-stone-500/15 text-stone-300 border-stone-500/30", bar: "bg-stone-400", text: "text-stone-400", fill: "#a8a29e" },
  primary: { tile: "bg-teal-500/15 text-teal-300 border-teal-500/30", bar: "bg-teal-400", text: "text-teal-300", fill: "#2dd4bf" },
};

export function clampPercent(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
}

export function Bar({ value, tone = "success", className }: { value: number; tone?: WidgetTone; className?: string }) {
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-stone-800", className)} aria-hidden>
      <div className={cn("h-full rounded-full transition-[width] duration-500", TONE[tone].bar)} style={{ width: `${clampPercent(value)}%` }} />
    </div>
  );
}

/** Sparkline batang SVG (tanpa library) — semua nilai 0 → garis dasar tipis. */
export function Spark({ values, tone = "success", className }: { values: number[]; tone?: WidgetTone; className?: string }) {
  const data = values.length > 0 ? values : [0];
  const w = 100;
  const h = 28;
  const gap = 2;
  const bw = (w - gap * (data.length - 1)) / data.length;
  const max = Math.max(1, ...data);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-7 w-full", className)} preserveAspectRatio="none" aria-hidden>
      {data.map((v, i) => {
        const bh = v <= 0 ? 1 : Math.max(2, (v / max) * (h - 2));
        return <rect key={i} x={i * (bw + gap)} y={h - bh} width={Math.max(1, bw - 1)} height={bh} rx={1} fill={v <= 0 ? "#44403c" : TONE[tone].fill} />;
      })}
    </svg>
  );
}

/** Small Box AdminLTE: ikon, angka, label, sub, bilah/sparkline. */
export function SmallBox({
  tone = "success", icon, label, value, sub, percent, spark, className,
}: {
  tone?: WidgetTone; icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; percent?: number; spark?: number[]; className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-stone-800 bg-stone-900/50 p-4", className)}>
      <span className={cn("absolute inset-y-0 left-0 w-1", TONE[tone].bar)} aria-hidden />
      <div className="flex items-start gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border", TONE[tone].tile)} aria-hidden>{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase leading-snug tracking-wider text-stone-500 sm:truncate">{label}</p>
          <p className="mt-0.5 break-words text-xl font-bold leading-tight tabular-nums text-stone-100">{value}</p>
          {sub && <p className={cn("mt-1 text-xs", TONE[tone].text)}>{sub}</p>}
        </div>
      </div>
      {spark && <Spark values={spark} tone={tone} className="mt-3" />}
      {percent !== undefined && <Bar value={percent} tone={tone} className="mt-3" />}
    </div>
  );
}

/** Callout AdminLTE: pesan dengan garis aksen kiri. */
export function Callout({ tone = "info", title, children, className }: {
  tone?: WidgetTone; title?: ReactNode; children: ReactNode; className?: string;
}) {
  const border: Record<WidgetTone, string> = {
    success: "border-emerald-500 bg-emerald-500/10 text-emerald-200",
    warning: "border-amber-500 bg-amber-500/10 text-amber-200",
    danger: "border-rose-500 bg-rose-500/10 text-rose-200",
    info: "border-sky-500 bg-sky-500/10 text-sky-200",
    muted: "border-stone-600 bg-stone-700/30 text-stone-300",
    primary: "border-teal-500 bg-teal-500/10 text-teal-200",
  };
  return (
    <div className={cn("rounded-lg border-l-4 px-3.5 py-3 text-sm", border[tone], className)}>
      {title && <p className="font-semibold">{title}</p>}
      <div className={cn("leading-relaxed", title && "mt-0.5")}>{children}</div>
    </div>
  );
}

/** Timeline AdminLTE: rel kiri + penanda ikon + waktu/judul/isi. */
export interface TimelineEntry {
  key: string;
  tone: WidgetTone;
  icon: ReactNode;
  time?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
}

const DOT: Record<WidgetTone, string> = {
  success: "bg-emerald-500 text-stone-950",
  warning: "bg-amber-400 text-stone-950",
  danger: "bg-rose-500 text-white",
  info: "bg-sky-500 text-white",
  muted: "bg-stone-600 text-white",
  primary: "bg-teal-400 text-stone-950",
};

export function Timeline({ items, label, className }: { items: TimelineEntry[]; label?: string; className?: string }) {
  return (
    <ol className={cn("relative space-y-4 border-l-2 border-stone-800 pl-5", className)} aria-label={label}>
      {items.map((it) => (
        <li key={it.key} className="relative">
          <span className={cn("absolute -left-[27px] top-0 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-stone-950", DOT[it.tone])} aria-hidden>
            {it.icon}
          </span>
          {it.time && <p className="text-[11px] text-stone-500">{it.time}</p>}
          <p className="text-sm font-semibold text-stone-100">{it.title}</p>
          {it.body && <div className="mt-0.5 text-xs leading-relaxed text-stone-400">{it.body}</div>}
        </li>
      ))}
    </ol>
  );
}

/** Stepper (Form Wizard Gentelella) — status tiap langkah dari data server. */
export function Stepper({ steps, label, className }: { steps: OrderStep[]; label: string; className?: string }) {
  const stateText = { done: "selesai", current: "sedang berjalan", pending: "belum" } as const;
  return (
    <ol className={cn("flex w-full items-start", className)} aria-label={label}>
      {steps.map((step, i) => (
        <li key={step.key} className="flex min-w-0 flex-1 flex-col items-center text-center" aria-current={step.state === "current" ? "step" : undefined}>
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums",
              step.state === "done" && "bg-emerald-500 text-stone-950",
              step.state === "current" && "bg-amber-400 text-stone-950 ring-4 ring-amber-400/20",
              step.state === "pending" && "border border-stone-700 bg-stone-900 text-stone-500",
            )}
          >
            <span className="sr-only">
              Langkah {i + 1} dari {steps.length}: {step.label} ({stateText[step.state]})
            </span>
            {step.state === "done" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <span aria-hidden>{i + 1}</span>}
          </span>
          <span className={cn("mt-1 hidden truncate text-[10px] font-semibold sm:block", step.state === "pending" ? "text-stone-500" : "text-stone-200")}>
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
