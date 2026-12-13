// dump-slug-sets.ts — Dump semua slug set situs ke JSON untuk merger katalog
// (Task 75). Jalankan: npx tsx scripts/dump-slug-sets.ts <output.json>
import { writeFileSync } from "node:fs";
import { getAllSlugs, getHubSlugs } from "@/lib/catalog";
import { KBLI_PAGES, SECTION_2025, SECTION_SERVICES } from "@/lib/kbli-catalog";
import { KATALOG_V2_SLUGS } from "@/lib/katalog-v2";
import { KATALOG_V3_SLUGS } from "@/lib/katalog-v3";
import { LAYANAN_500 } from "@/lib/layanan-500";

const out = process.argv[2];
if (!out) {
  console.error("Usage: npx tsx scripts/dump-slug-sets.ts <output.json>");
  process.exit(1);
}

const slugOf500 = (s: { tautan: string }) => s.tautan.split("/").filter(Boolean).pop() ?? "";

writeFileSync(out, JSON.stringify({
  layanan500Root: LAYANAN_500.map(slugOf500),
  layanan500Detail: LAYANAN_500.map((s) => ({ slug: slugOf500(s), kode: s.kode, nama: s.nama })),
  catalogStatic: getAllSlugs(),
  catalogHub: getHubSlugs(),
  katalogV2: KATALOG_V2_SLUGS,
  katalogV3: KATALOG_V3_SLUGS,
  kbliSlugs: KBLI_PAGES.map((p) => p.slug),
  seksi: SECTION_2025.map((s) => ({ id: s.id, letter: s.letter, name: s.name, defaultRisk: s.defaultRisk })),
  sectionServices: SECTION_SERVICES,
}, null, 1));
console.log(`OK → ${out}`);
