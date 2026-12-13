"use client";

// ============================================================
// PUSATPERIZINAN.COM — TOMBOL "TAMBAH KE KERANJANG"
// (langkah 10 ROADMAP-99 — keranjang multi-layanan)
// Komponen client yang aman dipakai di dalam server component
// (halaman detail katalog v2/v3): props polos, state via store.
// ============================================================

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ShoppingCart } from "lucide-react";
import { useCartStore, type CartItem } from "@/lib/cart";

export function AddToCartButton({
  item,
  className,
  label = "Tambah ke Keranjang",
}: {
  item: CartItem;
  className?: string;
  label?: string;
}) {
  const items = useCartStore((s) => s.items);
  const hydrated = useCartStore((s) => s.hydrated);
  const add = useCartStore((s) => s.add);
  const [justAdded, setJustAdded] = useState(false);

  // Sinkronkan flag lokal saat item dihapus dari keranjang di tab lain
  useEffect(() => {
    if (justAdded && !items.some((i) => i.id === item.id)) setJustAdded(false);
  }, [items, item.id, justAdded]);

  const inCart = hydrated && items.some((i) => i.id === item.id);

  if (inCart) {
    return (
      <Link
        href="/checkout"
        className={
          className ??
          "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
        }
      >
        <Check className="h-4 w-4" aria-hidden />
        Di Keranjang — Lanjut Checkout
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (add(item)) setJustAdded(true);
      }}
      className={
        className ??
        "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
      }
      aria-label={`${label}: ${item.name}`}
    >
      <ShoppingCart className="h-4 w-4" aria-hidden />
      {justAdded ? "Ditambahkan ke Keranjang ✓" : label}
    </button>
  );
}
