"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// ============================================================
// PUSATPERIZINAN.WEB.ID — halaman error batas rute (Task 122, v1.6.0)
// Padanan "error-500" AdminLTE v4 / Gentelella 500.html (tema gelap).
// Pesan error mentah SENGAJA tidak ditampilkan (bisa membocorkan
// detail server/DB); hanya kode acak `digest` dari Next yang aman
// dicatat user untuk pelacakan bersama teknisi.
// ============================================================

export default function AdminRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[Mission Control] Kesalahan merender halaman:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center p-6">
      <section role="alert" aria-live="assertive" className="w-full max-w-md rounded-2xl border border-stone-800 bg-stone-900/60 p-8 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300" aria-hidden>
          <AlertTriangle className="h-7 w-7" />
        </div>
        <p className="mt-5 text-5xl font-extrabold tracking-tight text-stone-100">500</p>
        <h1 className="mt-1 text-lg font-bold text-stone-100">Halaman ini gagal dimuat</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-400">
          Data tetap aman — ini gangguan tampilan, bukan kehilangan data. Coba muat ulang halaman.
          Bila terjadi berulang, catat waktunya lalu hubungi teknisi.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-[11px] text-stone-500">Kode pelacakan: {error.digest}</p>
        ) : null}
        <Button onClick={reset} className="mt-6 bg-emerald-600 text-white hover:bg-emerald-500">
          <RefreshCw className="h-4 w-4" aria-hidden /> Coba lagi
        </Button>
      </section>
    </main>
  );
}
