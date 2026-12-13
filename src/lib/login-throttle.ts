// ============================================================
// PUSATPERIZINAN.WEB.ID — LOGIN THROTTLE (Task 76, v1.1.0)
// ------------------------------------------------------------
// Rate limit brute-force login Mission Control, in-memory per
// proses (tanpa dependency): jendela geser per kombinasi IP +
// username. Setelah MESES_MAX percobaan gagal dalam jendela
// WINDOW_MS, endpoint menolak dengan 429 hingga jendela berlalu.
// Catatan arsitektur: server standalone Node.js tunggal per VPS —
// state in-memory aman; bila nanti multi-replika, pindah ke Redis.
// ============================================================

const WINDOW_MS = 10 * 60 * 1000; // jendela 10 menit
const MAX_FAILS = 5; // 5 kegagalan → kunci sementara
const LOCK_MS = 10 * 60 * 1000; // masa kunci 10 menit

interface Bucket {
  fails: number[];
  lockedUntil: number;
}

const buckets = new Map<string, Bucket>();
// Anti-bocor memori: buang bucket kedaluwarsa saat ukuran map membesar.
const BUCKET_GC_THRESHOLD = 512;

function cleanup(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.lockedUntil < now && (bucket.fails.length === 0 || bucket.fails[bucket.fails.length - 1] < now - WINDOW_MS)) {
      buckets.delete(key);
    }
  }
}

export function clientKey(req: { headers: { get(name: string): string | null } }): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const ip = fwd.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return ip;
}

export function loginThrottleCheck(req: { headers: { get(name: string): string | null } }, username: string): { allowed: boolean; retryAfterSeconds: number } {
  const key = `${clientKey(req)}|${username || "legacy"}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (buckets.size > BUCKET_GC_THRESHOLD) cleanup(now);

  if (bucket && bucket.lockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.lockedUntil - now) / 1000) };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Catat kegagalan login; bila ambil terlampaui, kunci kombinasi ini. */
export function loginThrottleFail(req: { headers: { get(name: string): string | null } }, username: string): void {
  const key = `${clientKey(req)}|${username || "legacy"}`;
  const now = Date.now();
  const bucket = buckets.get(key) ?? { fails: [], lockedUntil: 0 };
  bucket.fails = bucket.fails.filter((t) => t > now - WINDOW_MS);
  bucket.fails.push(now);
  if (bucket.fails.length >= MAX_FAILS) {
    bucket.lockedUntil = now + LOCK_MS;
    bucket.fails = [];
  }
  buckets.set(key, bucket);
}

/** Bersihkan riwayat gagal saat login sukses. */
export function loginThrottleSuccess(req: { headers: { get(name: string): string | null } }, username: string): void {
  buckets.delete(`${clientKey(req)}|${username || "legacy"}`);
}
