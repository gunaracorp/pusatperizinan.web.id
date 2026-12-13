import raw from "@/data/katalog-merger.json";
import { KBLI_PAGES } from "@/lib/kbli-catalog";

// ============================================================
// PUSATPERIZINAN.COM — Katalog Merger Super Lengkap (Task 75)
// Union 1.559 kode KBLI 2025 × 500 layanan jasa dengan pemetaan
// berprovenance (eksplisit / kurasi-repo / tematik / nama).
// Data digenerate dari CSV 500 + Excel Katalog-WA-1559 (sheet
// KATALOG) — sumber & metode tercatat di field `metode`.
// ============================================================

export interface MergerLayanan {
  nama: string;
  hargaJasa: number;
  hargaDiskon: number;
  slug: string | null;
  statusLink: string;
  kodeItem: string;
  metode: string;
}

export interface MergerKbli {
  kode: string;
  nama: string;
  seksi: string;
  seksiNama: string;
  risiko: string;
  hargaJual: number | null;
  hargaDasar: number | null;
  izinKhusus: string | null;
  layanan: MergerLayanan[] | null;
}

export interface MergerLayanan500 {
  kodeItem: string;
  nama: string;
  kategori: string;
  seksi: string;
  hargaJasa: number;
  hargaDiskon: number;
  slug: string | null;
  statusLink: string;
  kbli: { kode: string; nama: string; metode: string; skor: number }[] | null;
}

export const MERGER_META = {
  generated: raw.generated as string,
  sumber: raw.sumber as string[],
  metode: raw.metode as string,
};

export const MERGER_STATS = raw.stats as {
  kbli: number;
  layanan: number;
  layananDenganMatch: number;
  kbliDenganLayanan: number;
  matchPerMetode: Record<string, number>;
  slugAktif: number;
  kategoriLayanan: string[];
};

export const MERGER_SEKSI = raw.seksi as { letter: string; name: string; defaultRisk: string }[];
export const KATALOG_MERGER_KBLI: MergerKbli[] = raw.kbli as MergerKbli[];
export const KATALOG_MERGER_LAYANAN: MergerLayanan500[] = raw.layanan500 as MergerLayanan500[];

export const MERGER_KATEGORI: string[] = [...MERGER_STATS.kategoriLayanan].sort();

export function mergerKategoriBySeksi(letter: string): string[] {
  return [...new Set(
    KATALOG_MERGER_LAYANAN
      .filter((l) => l.seksi.includes(letter))
      .map((l) => l.kategori)
  )];
}

/** kode KBLI → slug halaman /kbli/{kode}-{nama} (untuk tautan merger page) */
export const MERGER_KBLI_SLUG_BY_CODE: Record<string, string> = Object.fromEntries(
  KBLI_PAGES.map((p) => [p.code, p.slug])
);
