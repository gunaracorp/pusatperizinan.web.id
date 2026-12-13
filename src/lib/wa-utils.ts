// ============================================================
// PUSATPERIZINAN.WEB.ID — UTILITAS WA BERSAMA (Task 76, v1.1.0)
// ------------------------------------------------------------
// Satu definisi untuk follow-up lead & recovery checkout.
// Lampau (v1.0.0): normalizeWaDigits() terduplikasi identik di
// src/lib/followup.ts dan src/lib/recovery.ts — perubahan di satu
// file mudah lupa di file satunya (source of bug diam-diam).
// ============================================================

/** 62xxx → kirim gateway aman. Sumber: form/seed bisa 08xx / 8xx / 62xxx. */
export function normalizeWaDigits(wa: string): string {
  const d = (wa || "").replace(/[^0-9]/g, "");
  if (d.startsWith("62")) return d;
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}

/** Nama brand yang tampil di pesan WA/Telegram. */
export function messageBrand(): string {
  return "PusatPerizinan.com";
}

/** Batas jumlah entri per sweep (sama antar engine). */
export const SWEEP_BATCH = 50;
