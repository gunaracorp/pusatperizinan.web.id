// ============================================================
// PUSATPERIZINAN.WEB.ID — INSTRUMENTATION SERVER (Dashboard)
// ------------------------------------------------------------
// 1. 🫀 Detak jantung follow-up TIDAK AKTIF di app ini (Task 76 /
//    v1.1.0): scheduler hanya berjalan di situs publik
//    pusatperizinan.com (repo saudara). Kedua app berbagi SATU
//    database — dua sweep bersamaan berisiko dobel-kirim pesan
//    WA/Telegram ke lead (log idempotensi ditulis SETELAH kirim).
//    Situs publik menyapu via src/instrumentation.ts + /api/cron/*.
// 2. Error monitoring Sentry sisi server, ENV-GATED seperti GA4:
//    - SENTRY_DSN kosong → Sentry mati total (nol overhead)
//    - SENTRY_DSN terisi → init otomatis, error server terkirim
// Aktifasi: isi SENTRY_DSN (dan NEXT_PUBLIC_SENTRY_DSN untuk klien)
// di .env — tanpa perubahan kode.
// ============================================================

import { APP_VERSION } from "@/lib/version";
import type { Instrumentation } from "next";

export async function register() {
  // Detak jantung & Sentry hanya runtime Node.js — bukan edge.
  if (process.env.NEXT_RUNTIME === "edge") return;

  // 🫀 FIX Task 76 (v1.1.0): startFollowUpScheduler() DIHAPUS dari
  // dashboard. Lampau: scheduler ikut terbawa dari situs publik dan
  // default menyala tiap 15 menit (FOLLOWUP_SWEEP_MINUTES), menyapu
  // tabel FollowUpLog/RecoveryLog pada DB bersama → risiko dobel-kirim.
  // Antrean tetap terlihat di tab Leads/Pesanan via /api/admin/followup
  // dan /api/admin/recovery (read-only, tanpa kirim pesan).
  // Opsional hard-disable belt-and-suspenders: set FOLLOWUP_SWEEP_MINUTES=0
  // di .env produksi web.id.

  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;

  const Sentry = await import("@sentry/nextjs");
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? "development",
    release: `v${APP_VERSION}`,
    tracesSampleRate: 0, // performa dulu; tracing off
  });
}

// Hook error server-side Next.js (route handler, RSC, server action).
// Use Next's contract so Sentry receives the correctly typed request context.
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const Sentry = await import("@sentry/nextjs");
  await Sentry.captureRequestError(error, request, context);
};
