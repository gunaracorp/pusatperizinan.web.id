// ============================================================
// dump-kbli-export.ts — Dump seluruh data katalog KBLI 2025
// (kode, judul, slug, URL, risiko, harga berjalan situs, band
// pasar kompetitor, benchmark, sumber) ke JSON untuk pembuatan
// Excel katalog WA Business.
// Jalankan: npx tsx scripts/dump-kbli-export.ts <output.json>
// ============================================================
import { writeFileSync } from "node:fs";
import { KBLI_PAGES } from "@/lib/kbli-catalog";
import { KBLI2025_TOTAL } from "@/lib/kbli2025-data";
import { MARKET_BANDS, BENCH_ROWS, BENCH_SURVEI_BULAN } from "@/lib/kbli-harga-pasar";
import type { KbliRisk } from "@/lib/kbli-database";

const out = process.argv[2];
if (!out) {
  console.error("Usage: npx tsx scripts/dump-kbli-export.ts <output.json>");
  process.exit(1);
}

const bandKeys: KbliRisk[] = ["rendah", "menengah-rendah", "menengah-tinggi", "tinggi"];

// Harga mulai izin khusus (SPECIFIC_PERMIT_FROM di kbli-catalog.ts, tak diekspor)
// → dibaca dinamis dari pricing[1].priceFrom halaman pertama yang punya izin khusus.
const specificPermitFrom =
  KBLI_PAGES.find((p) => p.pricing.length > 1 && p.pricing[1].priceFrom)?.pricing[1].priceFrom ?? 3_500_000;

const payload = {
  generatedAt: new Date().toISOString(),
  surveyMonth: BENCH_SURVEI_BULAN,
  totalKode: KBLI2025_TOTAL,
  totalPages: KBLI_PAGES.length,
  specificPermitFrom: specificPermitFrom,
  bands: bandKeys.map((k) => ({
    risk: k,
    label: MARKET_BANDS[k].label,
    min: MARKET_BANDS[k].min,
    max: MARKET_BANDS[k].max,
    typical: MARKET_BANDS[k].typical,
    est: MARKET_BANDS[k].est,
    basis: MARKET_BANDS[k].basis,
    sumber: MARKET_BANDS[k].sumber,
  })),
  benchRows: BENCH_ROWS,
  pages: KBLI_PAGES.map((p) => ({
    code: p.code,
    title: p.h1.replace(`KBLI ${p.code} — `, ""),
    slug: p.slug,
    url: `https://pusatperizinan.com/kbli/${p.slug}`,
    section: p.category.letter,
    sectionName: p.category.name,
    risk: p.risk,
    riskLabel: p.riskLabel,
    riskEstimated: p.riskEstimated,
    priceFrom: p.priceFrom,
    lic: p.licenses.filter((l) => l.note.includes("sektor ini")).map((l) => l.name),
    marketMin: p.market.band.min,
    marketMax: p.market.band.max,
    marketTypical: p.market.band.typical,
    savingVsMinPct: p.market.position.savingVsMinPct,
    savingVsTypicalPct: p.market.position.savingVsTypicalPct,
  })),
};

writeFileSync(out, JSON.stringify(payload, null, 1));
console.log(
  `OK: ${payload.totalPages} halaman (total kode ${payload.totalKode}) → ${out}`
);
