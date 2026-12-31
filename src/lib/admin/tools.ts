// ============================================================
// PUSATPERIZINAN.WEB.ID — ALAT BANTU MURNI DASHBOARD (Task 122, v1.6.0)
// ------------------------------------------------------------
// Logika tanpa DB / tanpa jam berjalan (kecuali lewat parameter) untuk
// fitur ala AdminLTE v4 + Gentelella: progres pesanan (stepper), kalender
// operasional, jejak audit, ringkasan keuangan, aturan akun. Murni &
// deterministik — diuji scripts/verify-admin-tools.mjs.
// ============================================================

// ---------- Peran ----------
export const ADMIN_ROLE_LIST = ["OWNER", "ADMIN", "MANAGER", "EDITOR", "SEO", "CATALOG", "KARYAWAN"] as const;
export type AdminRoleLite = (typeof ADMIN_ROLE_LIST)[number];

export const ADMIN_PASSWORD_MIN = 10;
export const ADMIN_PASSWORD_MAX = 128;

/** Peran yang boleh melihat data uang / HRIS / audit (sama dgn NAV ERP). */
const TRUSTED: readonly string[] = ["OWNER", "ADMIN", "MANAGER"];

export function canSeeFinance(role: string | null | undefined): boolean {
  return role != null && TRUSTED.includes(role);
}

// ---------- Tanggal (zona WIB) ----------
export const WIB = "Asia/Jakarta";

const fmtY = new Intl.DateTimeFormat("en-GB", { timeZone: WIB, year: "numeric" });
const fmtM = new Intl.DateTimeFormat("en-GB", { timeZone: WIB, month: "2-digit" });
const fmtD = new Intl.DateTimeFormat("en-GB", { timeZone: WIB, day: "2-digit" });

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** "YYYY-MM-DD" menurut WIB. */
export function dateKeyWib(date: Date): string {
  return `${fmtY.format(date)}-${fmtM.format(date)}-${fmtD.format(date)}`;
}

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Validasi "YYYY-MM-DD" sebagai tanggal nyata (menolak 2026-02-31). */
export function normalizeYmd(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = YMD.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const probe = new Date(Date.UTC(y, mo - 1, d, 12));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  return `${y}-${pad2(mo)}-${pad2(d)}`;
}

function toMs(value: unknown): number | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
  if (typeof value === "string" && value) {
    const ymd = normalizeYmd(value);
    if (ymd) return Date.parse(`${ymd}T00:00:00+07:00`);
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : t;
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

/** Tanggal apa pun (Date / ISO / "YYYY-MM-DD") → kunci hari WIB, atau null. */
export function parseDay(value: unknown): string | null {
  const t = toMs(value);
  return t === null ? null : dateKeyWib(new Date(t));
}

export function addDaysKey(key: string, days: number): string {
  const t = Date.parse(`${key}T00:00:00Z`) + days * 86_400_000;
  return dateKeyWib(new Date(t));
}

/** b − a dalam hari kalender (bisa negatif). */
export function daysBetween(aKey: string, bKey: string): number {
  return Math.round((Date.parse(`${bKey}T00:00:00Z`) - Date.parse(`${aKey}T00:00:00Z`)) / 86_400_000);
}

/** Semua kunci hari dari start s.d. end inklusif (dibatasi `cap`). */
export function expandRange(startKey: string, endKey: string, cap = 62): string[] {
  const out: string[] = [];
  let cur = startKey;
  while (cur <= endKey && out.length < cap) {
    out.push(cur);
    cur = addDaysKey(cur, 1);
  }
  return out;
}

export const MONTHS_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const MONTHS_ID_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const DOW_ID_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]; // Senin dulu

/** "YYYY-MM" valid → { year, month } atau null. */
export function parseMonth(value: string | null | undefined): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec((value ?? "").trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12 || year < 2020 || year > 2100) return null;
  return { year, month };
}

export function monthKey(year: number, month: number): string {
  return `${year}-${pad2(month)}`;
}

/**
 * Kisi bulan (mulai Senin): 6 minggu × 7 hari. Setiap sel = kunci "YYYY-MM-DD".
 * Hari dari bulan lain di awal/akhir kisi disertakan agar minggu utuh.
 */
export function monthGrid(year: number, month: number): string[][] {
  const first = `${year}-${pad2(month)}-01`;
  const firstDow = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Senin = 0
  const start = addDaysKey(first, -firstDow);
  const weeks: string[][] = [];
  let cur = start;
  for (let w = 0; w < 6; w++) {
    const row: string[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(cur);
      cur = addDaysKey(cur, 1);
    }
    weeks.push(row);
  }
  return weeks;
}

// ---------- Progres pesanan (stepper) ----------
export const STAGE_LABEL: Record<string, string> = {
  VERIFIKASI: "Verifikasi dokumen",
  DIPROSES: "Diproses",
  DOKUMEN: "Dokumen terbit",
  SELESAI: "Selesai",
  CATATAN: "Catatan",
};

const WORK_STAGES = ["VERIFIKASI", "DIPROSES", "DOKUMEN", "SELESAI"] as const;

export const ORDER_STEPS = [
  { key: "BAYAR", label: "Pembayaran" },
  { key: "VERIFIKASI", label: "Verifikasi" },
  { key: "DIPROSES", label: "Diproses" },
  { key: "DOKUMEN", label: "Dokumen" },
  { key: "SELESAI", label: "Selesai" },
] as const;

export type StepState = "done" | "current" | "pending";

export interface OrderStep {
  key: string;
  label: string;
  state: StepState;
}

export interface OrderProgress {
  current: number;
  completed: boolean;
  stopped: boolean;
  percent: number;
  /** Label tahap terakhir yang selesai (untuk tabel). */
  stageLabel: string;
  steps: OrderStep[];
}

type ProgressInput = {
  status: string;
  paidAt: unknown;
  events: Array<{ stage: string; createdAt: unknown }>;
};

/**
 * Turunan murni dari Order.status + OrderEvent.stage — sama dgn logika
 * portal klien (repo publik v1.86.0) agar admin & klien melihat progres
 * yang identik. Tahap CATATAN tidak memajukan progres.
 */
export function deriveOrderProgress(order: ProgressInput): OrderProgress {
  const steps: OrderStep[] = ORDER_STEPS.map((s) => ({ key: s.key, label: s.label, state: "pending" as StepState }));
  const paid = order.status === "PAID";
  const awaiting = order.status === "PENDING" || order.status === "CHALLENGE";

  if (!paid) {
    if (awaiting) steps[0].state = "current";
    return { current: awaiting ? 0 : -1, completed: false, stopped: !awaiting, percent: 0, stageLabel: awaiting ? "Menunggu pembayaran" : "Berhenti", steps };
  }

  steps[0].state = "done";
  let done = 1;
  const earliest = new Map<string, number>();
  for (const ev of order.events) {
    if (!(WORK_STAGES as readonly string[]).includes(ev.stage)) continue;
    const t = toMs(ev.createdAt);
    if (t === null) continue;
    const prev = earliest.get(ev.stage);
    if (prev === undefined || t < prev) earliest.set(ev.stage, t);
  }
  let highest = -1;
  WORK_STAGES.forEach((stage, i) => {
    if (earliest.has(stage)) highest = i;
  });
  for (let i = 0; i <= highest; i++) {
    steps[i + 1].state = "done";
    done += 1;
  }
  const completed = highest === WORK_STAGES.length - 1;
  if (!completed) steps[highest + 2].state = "current";
  const stageLabel = completed ? "Selesai" : highest >= 0 ? (STAGE_LABEL[WORK_STAGES[highest]] ?? WORK_STAGES[highest]) : "Pembayaran diterima";
  return { current: completed ? -1 : highest + 2, completed, stopped: false, percent: Math.round((done / steps.length) * 100), stageLabel, steps };
}

// ---------- Ringkasan keuangan ----------
export interface DayPoint {
  /** "YYYY-MM-DD" */
  d: string;
  /** "12 Des" */
  label: string;
  /** Jumlah pesanan lunas. */
  c: number;
  /** Nilai Rupiah. */
  v: number;
}

/** Deret harian `days` hari (terakhir = hari `now` menurut WIB) dari pesanan lunas. */
export function revenueSeries(
  paidOrders: Array<{ paidAt: unknown; amount: unknown }>,
  days: number,
  now: Date = new Date(),
): DayPoint[] {
  const n = Math.max(1, Math.min(120, Math.floor(days)));
  const today = dateKeyWib(now);
  const first = addDaysKey(today, -(n - 1));
  const index = new Map<string, number>();
  const out: DayPoint[] = [];
  for (let i = 0; i < n; i++) {
    const key = addDaysKey(first, i);
    index.set(key, i);
    const d = new Date(`${key}T00:00:00Z`);
    out.push({ d: key, label: `${d.getUTCDate()} ${MONTHS_ID_SHORT[d.getUTCMonth()]}`, c: 0, v: 0 });
  }
  for (const o of paidOrders) {
    const key = parseDay(o.paidAt);
    if (key === null) continue;
    const i = index.get(key);
    if (i === undefined) continue;
    out[i].c += 1;
    out[i].v += typeof o.amount === "number" && Number.isFinite(o.amount) ? o.amount : 0;
  }
  return out;
}

/**
 * Deret angka "rapi" untuk sumbu grafik: 0 → batas atas dengan langkah
 * 1/2/5 × 10^n (maksimal ± target+1 garis) supaya label tidak perlu
 * dibulatkan secara menyesatkan (mis. 1,75 jt → "2 jt").
 */
export function niceTicks(maxValue: number, target = 4): number[] {
  const max = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  const raw = max / Math.max(1, target);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  // Langkah minimal 1 (mata uang bulat); tik dihitung per indeks agar
  // tidak terakumulasi galat pecahan desimal.
  const step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow);
  const count = Math.ceil(max / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, i) => Math.round(i * step));
}

/** Rupiah singkat untuk sumbu grafik: "6 jt" · "1,5 jt" · "500 rb" · "0". */
export function axisRp(v: number): string {
  const one = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));
  if (v >= 1_000_000) return `${one(v / 1_000_000)} jt`;
  if (v >= 1000) return `${one(v / 1000)} rb`;
  return String(Math.round(v));
}

export function sumBy<T>(rows: T[], pick: (row: T) => number | null | undefined): number {
  return rows.reduce((total, row) => {
    const n = pick(row);
    return total + (typeof n === "number" && Number.isFinite(n) ? n : 0);
  }, 0);
}

// ---------- Jejak audit ----------
export const AUDIT_ACTIONS = ["CREATE", "UPDATE", "DELETE", "PUBLISH", "UNPUBLISH", "LOGIN", "SEED", "ROLLBACK"] as const;

const AUDIT_VERB: Record<string, string> = {
  CREATE: "membuat",
  UPDATE: "mengubah",
  DELETE: "menghapus",
  PUBLISH: "menerbitkan",
  UNPUBLISH: "menarik",
  LOGIN: "masuk ke",
  SEED: "mengisi data demo pada",
  ROLLBACK: "mengembalikan",
};

/** Kalimat manusiawi untuk satu baris audit (ringkasan admin menang bila ada). */
export function describeAudit(action: string, entity: string, summary: string | null | undefined): string {
  if (summary && summary.trim()) return summary.trim();
  const verb = AUDIT_VERB[action] ?? `melakukan ${action.toLowerCase()} pada`;
  return `${verb} ${entity}`;
}

export const AUDIT_TONE: Record<string, "success" | "info" | "warning" | "danger" | "muted"> = {
  CREATE: "success",
  UPDATE: "info",
  PUBLISH: "success",
  UNPUBLISH: "warning",
  DELETE: "danger",
  ROLLBACK: "warning",
  LOGIN: "muted",
  SEED: "muted",
};

// ---------- Aturan akun ----------
export type AccountParse<T> = { ok: true; value: T } | { ok: false; error: string };

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

/** PATCH /api/admin/auth — ganti nama/password akun SENDIRI (password lama wajib utk password). */
export function parseOwnAccount(body: unknown): AccountParse<{ name?: string; currentPassword?: string; newPassword?: string }> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Data tidak valid" };
  const input = body as Record<string, unknown>;
  const value: { name?: string; currentPassword?: string; newPassword?: string } = {};

  if (input.name !== undefined && input.name !== null) {
    const name = String(input.name).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 80) return { ok: false, error: "Nama harus 2–80 karakter" };
    value.name = name;
  }

  if (input.newPassword !== undefined && input.newPassword !== null && input.newPassword !== "") {
    const pw = String(input.newPassword);
    if (pw.length < ADMIN_PASSWORD_MIN || pw.length > ADMIN_PASSWORD_MAX) {
      return { ok: false, error: `Password baru minimal ${ADMIN_PASSWORD_MIN} karakter` };
    }
    const current = typeof input.currentPassword === "string" ? input.currentPassword : "";
    if (!current) return { ok: false, error: "Password saat ini wajib diisi untuk mengganti password" };
    if (current === pw) return { ok: false, error: "Password baru harus berbeda dari password saat ini" };
    value.currentPassword = current;
    value.newPassword = pw;
  }

  if (value.name === undefined && value.newPassword === undefined) return { ok: false, error: "Tidak ada perubahan yang dikirim" };
  return { ok: true, value };
}

/** POST /api/admin/users — OWNER membuat akun staf baru. */
export function parseNewAccount(body: unknown): AccountParse<{ email: string; name: string; role: AdminRoleLite; password: string }> {
  if (!body || typeof body !== "object") return { ok: false, error: "Data tidak valid" };
  const input = body as Record<string, unknown>;
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!isEmail(email) || email.length > 120) return { ok: false, error: "Email tidak valid" };
  const name = String(input.name ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 80) return { ok: false, error: "Nama harus 2–80 karakter" };
  const role = String(input.role ?? "");
  if (!(ADMIN_ROLE_LIST as readonly string[]).includes(role)) return { ok: false, error: "Peran tidak dikenal" };
  const password = String(input.password ?? "");
  if (password.length < ADMIN_PASSWORD_MIN || password.length > ADMIN_PASSWORD_MAX) {
    return { ok: false, error: `Password minimal ${ADMIN_PASSWORD_MIN} karakter` };
  }
  return { ok: true, value: { email, name, role: role as AdminRoleLite, password } };
}

/** Nama tampilan peran untuk UI. */
export const ROLE_LABEL: Record<string, string> = {
  OWNER: "Pemilik",
  ADMIN: "Administrator",
  MANAGER: "Manajer",
  EDITOR: "Editor",
  SEO: "SEO",
  CATALOG: "Katalog",
  KARYAWAN: "Karyawan",
};
