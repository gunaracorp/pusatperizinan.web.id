import { getAllSlugs, getHubSlugs } from "@/lib/catalog";
import { KATALOG_V2_SLUGS } from "@/lib/katalog-v2";
import { KATALOG_V3_SLUGS } from "@/lib/katalog-v3";

// ============================================================
// PUSATPERIZINAN.COM — Proteksi slug statis (PP Content OS Tahap 1)
// Mandat: URL yang sudah terindeks Google TIDAK BOLEH berubah.
// Layanan CMS memakai slug BARU; slug yang menabrak dataset statis
// /layanan (v1/v2/v3) DITOLAK di API — bukan ditimpa saat render.
// Server-only: dipakai API admin, jangan diimpor client component.
// ============================================================

const STATIC_LAYANAN_SLUGS: ReadonlySet<string> = new Set([
  ...getAllSlugs(),
  ...getHubSlugs(),
  ...KATALOG_V2_SLUGS,
  ...KATALOG_V3_SLUGS,
]);

/** true bila slug menabrak halaman statis /layanan yang sudah ada (indibilitas aman) */
export function collidesWithStaticLayanan(slug: string): boolean {
  return STATIC_LAYANAN_SLUGS.has(slug);
}

export const STATIC_LAYANAN_COUNT = STATIC_LAYANAN_SLUGS.size;
