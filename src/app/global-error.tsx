"use client";

import { AlertOctagon, RefreshCw } from "lucide-react";

// ============================================================
// PUSATPERIZINAN.WEB.ID — global-error (Task 122, v1.6.0)
// Cadangan terakhir bila root layout sendiri gagal dirender.
// WAJIB membawa <html> dan <body> sendiri + memuat globals.css.
// Tidak memakai komponen UI apa pun (asumsi: modul lain ikut gagal).
// Task 126 (v1.8.0): latar brand memakai <img> polos (bukan next/image) agar
// tetap tampil walau optimizer gambar ikut gagal.
// ============================================================

export default function AdminGlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-stone-950 text-stone-100 antialiased">
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
          <img src="/brand/kantor-fasad.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 bg-stone-950/50" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-stone-950/30 via-stone-950/40 to-stone-950/90" />
          <section role="alert" aria-live="assertive" className="relative w-full max-w-md rounded-2xl border border-stone-800 bg-stone-900/85 p-8 text-center shadow-xl backdrop-blur">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300" aria-hidden>
              <AlertOctagon className="h-7 w-7" />
            </div>
            <p className="mt-5 text-5xl font-extrabold tracking-tight">500</p>
            <h1 className="mt-1 text-lg font-bold">Mission Control gagal dimuat</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-400">
              Data tetap aman. Muat ulang halaman; bila terjadi berulang, hubungi teknisi.
            </p>
            {error.digest ? <p className="mt-3 font-mono text-[11px] text-stone-500">Kode pelacakan: {error.digest}</p> : null}
            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white hover:bg-emerald-500"
            >
              <RefreshCw className="h-4 w-4" aria-hidden /> Muat ulang
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
