import Link from "next/link";
import { Compass } from "lucide-react";

// ============================================================
// PUSATPERIZINAN.WEB.ID — halaman 404 (Task 122, v1.6.0)
// Padanan "error-404" AdminLTE v4 / Gentelella 404.html (tema gelap).
// Tanpa data apa pun — aman untuk pengunjung tanpa sesi.
// ============================================================

export default function AdminNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl border border-stone-800 bg-stone-900/60 p-8 text-center shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300" aria-hidden>
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-5 text-5xl font-extrabold tracking-tight text-stone-100">404</p>
        <h1 className="mt-1 text-lg font-bold text-stone-100">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-400">
          Alamat yang Anda buka tidak ada di Mission Control. Mungkin tautannya sudah berubah atau ada salah ketik.
        </p>
        <Link
          href="/admin"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-extrabold text-white hover:bg-emerald-500"
        >
          <Compass className="h-4 w-4" aria-hidden /> Kembali ke Mission Control
        </Link>
      </section>
    </main>
  );
}
