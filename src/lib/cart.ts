"use client";

// ============================================================
// PUSATPERIZINAN.COM — KERANJANG MULTI-LAYANAN (langkah 10 ROADMAP-99)
// ============================================================
// Satu keranjang client-side (localStorage via zustand persist) untuk
// membeli BEBERAPA layanan sekaligus. Checkout memecah keranjang menjadi
// N pesanan resmi (satu per layanan — harga tetap server-side truth via
// /api/payment/create) lalu menampilkan konfirmasi gabungan.
//
// Aturan:
// - Item disimpan MINIMAL (id, nama, harga) — harga di client hanya
//   TAMPILAN; server selalu me-resolve ulang harga saat order dibuat.
// - `hydrated` guard mencegah mismatch SSR (isi keranjang baru tampil
//   setelah rehidrasi selesai).
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartItem {
  /** Kode paket pricing.ts ATAU kode item katalog (BU/PP/PP3-*). */
  id: string;
  name: string;
  /** Harga tampilan (Rupiah) — bukan sumber kebenaran pembayaran. */
  price: number;
  strike?: number;
  duration?: string;
}

interface CartState {
  items: CartItem[];
  hydrated: boolean;
  add: (item: CartItem) => boolean;
  remove: (id: string) => void;
  clear: () => void;
  markHydrated: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,
      add: (item) => {
        if (get().items.some((i) => i.id === item.id)) return false;
        set({ items: [...get().items, item] });
        return true;
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      clear: () => set({ items: [] }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: "pp-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }) as CartState,
      onRehydrateStorage: () => (state) => state?.markHydrated(),
    }
  )
);

/** Total harga tampilan keranjang (bukan nominal tagihan server). */
export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.price, 0);
}
