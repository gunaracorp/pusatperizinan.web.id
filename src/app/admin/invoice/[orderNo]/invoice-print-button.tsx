"use client";

import { Printer } from "lucide-react";

// ============================================================
// PUSATPERIZINAN.WEB.ID — tombol cetak invoice (Task 122, v1.6.0)
// Pulau client kecil: memanggil dialog cetak browser (pilih "Simpan
// sebagai PDF" untuk file PDF). Disembunyikan saat mencetak.
// ============================================================

export function InvoicePrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 pp-admin-no-print"
    >
      <Printer className="h-4 w-4" aria-hidden /> Cetak / Simpan PDF
    </button>
  );
}
