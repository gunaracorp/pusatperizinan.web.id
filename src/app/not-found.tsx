import Link from "next/link";
import Image from "next/image";
import { Compass } from "lucide-react";

// ============================================================
// PUSATPERIZINAN.WEB.ID — halaman 404 (Task 122, v1.6.0)
// Padanan "error-404" AdminLTE v4 / Gentelella 404.html (tema gelap).
// Tanpa data apa pun — aman untuk pengunjung tanpa sesi.
// Task 126 (v1.8.0 "Wajah Baru"): latar berbranding — foto fasad kantor
// PusatPerizinan.com (public/brand/kantor-fasad.webp) dgn tirai gelap.
// ============================================================

export default function AdminNotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <Image src="/brand/kantor-fasad.webp" alt="" fill sizes="100vw" className="object-cover" aria-hidden />
      <div aria-hidden className="absolute inset-0 bg-stone-950/50" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-stone-950/30 via-stone-950/40 to-stone-950/90" />
      <section className="relative w-full max-w-md rounded-2xl border border-stone-800 bg-stone-900/85 p-8 text-center shadow-xl backdrop-blur">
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
      <p className="absolute inset-x-0 bottom-4 text-center text-[11px] font-medium uppercase tracking-widest text-stone-400">
        PusatPerizinan.com · Licensing Consultancy Services · Mission Control
      </p>
    </main>
  );
}
