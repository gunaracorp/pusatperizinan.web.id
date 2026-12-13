// ============================================================
// QA — kontrak arsitektur dashboard (adaptasi Task 76, v1.1.0)
// ------------------------------------------------------------
// Lampau (v1.0.0, salinan Task 75): script ini mengetes 38 hub
// provinsi + 3 kota + 1 kategori di /layanan/wilayah/* — halaman
// PUBLIK milik situs pusatperizinan.com (repo saudara) yang memang
// TIDAK ADA di dashboard → 41× HTTP 404 → CI gagal.
//
// Adaptasi kini dua lapis:
//   0. Integritas data library: 38 provinsi coverage ↔ PROVINCE_GEO
//      lengkap (modul bersama yang tetap dibawa dashboard).
//   1. KONTRAK PEMISAHAHAN: halaman publik sampel HARUS 404 di
//      dashboard — kalau ada (200), berarti ada kebocoran warisan
//      situs publik yang melanggar batas tanggung jawab.
// Jalankan: npx tsx scripts/verify-wilayah-schema.ts (dev/standalone :3000)
// ============================================================

import { PROVINCES } from "../src/lib/coverage-data";
import { PROVINCE_GEO } from "../src/lib/geo";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

const BASE = process.env.VERIFY_BASE ?? "http://localhost:3000";

let failures = 0;
function fail(msg: string) {
  failures++;
  console.error(`  ✗ ${msg}`);
}
function ok(msg: string) {
  console.log(`  ✓ ${msg}`);
}

/** Kontrak: halaman publik harus 404 di dashboard (milik repo saudara). */
async function expectPublicPageAbsent(path: string) {
  const res = await fetch(`${BASE}${path}`);
  if (res.ok) {
    fail(`${path} → HTTP ${res.status} — KEBOCORAN: halaman publik tidak boleh ada di dashboard`);
    return;
  }
  if (res.status !== 404) {
    // 404 adalah kontrak; status lain (401/500/3xx tanpa lanjutan) dicatat
    // sebagai anomali yang perlu dilihat — bukan kegagalan keras.
    console.log(`  • ${path} → HTTP ${res.status} (anomali non-404 — periksa manual)`);
    return;
  }
  ok(`${path} → 404 ✓ (benar tidak ada di dashboard)`);
}

async function main() {
  console.log(`QA kontrak arsitektur dashboard (adaptasi langkah 7) di ${BASE}\n`);

  // 0) Data check: 38 provinsi coverage ↔ PROVINCE_GEO lengkap
  const slugs = PROVINCES.map((p) => slugify(p.name));
  const missing = slugs.filter((s) => !PROVINCE_GEO[s]);
  console.log(`[0] coverage-data: ${slugs.length} provinsi · PROVINCE_GEO: ${Object.keys(PROVINCE_GEO).length} entri`);
  if (slugs.length !== 38) fail(`jumlah provinsi coverage = ${slugs.length}, harusnya 38`);
  if (missing.length) fail(`PROVINCE_GEO kurang: ${missing.join(", ")}`);
  else ok("PROVINCE_GEO lengkap 38/38 (banten termasuk)");

  // 1) KONTRAK PEMISAHAHAN — sampel halaman publik harus absen
  console.log("\n[1] halaman publik sampel HARUS 404 di dashboard");
  const publicSample = [
    `/layanan/wilayah/${slugify(PROVINCES[0]?.name ?? "aceh")}`, // hub provinsi pertama
    "/layanan/wilayah/jawa-barat",                               // hub provinsi padat
    "/layanan/wilayah/jawa-barat/bandung",                       // hub kota
    "/layanan/kategori/pajak",                                   // hub kategori
    "/layanan",                                                  // hub layanan
  ];
  for (const path of publicSample) {
    await expectPublicPageAbsent(path);
  }

  // 2) Kontrak endpoint dashboard tetap hidup
  console.log("\n[2] endpoint dashboard tetap hidup");
  const versionRes = await fetch(`${BASE}/api/version`);
  if (!versionRes.ok) {
    fail(`/api/version → HTTP ${versionRes.status} (wajib 200)`);
  } else {
    const body = (await versionRes.json()) as { version?: { current?: string } };
    const ver = body?.version?.current;
    if (!ver) fail("/api/version — field version.current tidak ditemukan");
    else ok(`/api/version ✓ — v${ver}`);
  }

  console.log("\n========================================");
  if (failures > 0) {
    console.error(`VERDICT: FAIL — ${failures} gagal`);
    process.exit(1);
  }
  console.log("VERDICT: PASS — data wilayah utuh & kontrak pemisahan dijaga");
}

// Top-level await tidak didukung pada konteks CJS (tsx/esbuild) —
// jalankan main() lewat promise chain agar aman di Node maupun Bun.
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
