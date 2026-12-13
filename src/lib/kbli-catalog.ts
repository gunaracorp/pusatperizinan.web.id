// ============================================================
// PUSATPERIZINAN.COM — Katalog & Generator Halaman KBLI 2025
// SELURUH 1.559 kode KBLI 2025 (Peraturan BPS No. 7/2025, 21 seksi
// A–U) → halaman detail SEO lengkap per kode: definisi, risiko
// (estimasi bila belum dikurasi), izin, pajak, HARGA jasa (selaras
// harga berjalan situs & pasar), FAQ, tautan internal.
// Konten kaya hasil kurasi (KBLI_RAW) dipakai bila judul cocok;
// sisanya disintesis dari judul verbatim peraturan — bukan kosong.
// ============================================================

import { KBLI_RAW } from "./kbli-database";
import type { KbliRisk, KbliRaw } from "./kbli-database";
import { KBLI2025_ITEMS, KBLI2025_SECTIONS, KBLI2025_TOTAL } from "./kbli2025-data";
import { MARKET_BANDS, marketPosition, BENCH_SURVEI_BULAN } from "./kbli-harga-pasar";
import type { MarketTierBand, MarketPosition } from "./kbli-harga-pasar";
import { slugify } from "./catalog/generators";
import { CURRENT_YEAR } from "@/lib/site";

export interface KbliFaq {
  q: string;
  a: string;
}

export interface KbliPricingItem {
  name: string;
  /** Harga tetap (Rp) — bila ada */
  price?: number;
  /** Harga mulai (Rp) — bila final tergantung review dokumen */
  priceFrom?: number;
  days?: string;
  note?: string;
  includes?: string[];
}

export interface KbliPage {
  code: string;
  slug: string; // "01111-pertanian-jagung"
  title: string; // meta title
  h1: string;
  metaDesc: string;
  /** Seksi resmi KBLI 2025 (id = huruf seksi kecil, mis. "a") */
  category: KbliCategoryMeta;
  risk: KbliRisk;
  riskLabel: string;
  /** true bila risiko = estimasi default seksi (bukan hasil kurasi) */
  riskEstimated: boolean;
  desc: string;
  includes: string[];
  licenses: { name: string; note: string }[];
  /** Harga jasa berjalan untuk kode ini (selaras harga pasar & situs) */
  pricing: KbliPricingItem[];
  /** Harga terendah — untuk Offer JSON-LD */
  priceFrom: number;
  /** Benchmark harga pasar (survei konsultan lain, Desember 2026) untuk jalur risiko ini */
  market: { band: MarketTierBand; position: MarketPosition };
  taxNotes: string[];
  incentives: string[];
  faq: KbliFaq[];
  relatedServices: { slug: string; title: string }[];
  relatedKbli: { code: string; slug: string; title: string }[];
  keywords: string[];
}

export interface KbliCategoryMeta {
  id: string;
  letter: string;
  name: string;
  icon: string;
}

const RISK_META: Record<KbliRisk, { label: string; licenses: { name: string; note: string }[]; color: string }> = {
  rendah: {
    label: "Risiko Rendah",
    licenses: [
      { name: "NIB (Nomor Induk Berusaha)", note: "Terbit via OSS-RBA dengan pernyataan mandiri — proses paling cepat (1 hari kerja). Inilah legalitas inti usaha Anda." },
    ],
    color: "emerald",
  },
  "menengah-rendah": {
    label: "Risiko Menengah Rendah",
    licenses: [
      { name: "NIB + Sertifikat Standar (Self-Declare)", note: "Selain NIB, Anda wajib menerbitkan Sertifikat Standar via OSS dengan pernyataan mandiri bahwa usaha memenuhi standar bisnis sektor ini." },
    ],
    color: "amber",
  },
  "menengah-tinggi": {
    label: "Risiko Menengah Tinggi",
    licenses: [
      { name: "NIB + Sertifikat Standar (Terverifikasi)", note: "Sertifikat Standar untuk kegiatan berisiko menengah tinggi perlu diverifikasi oleh instansi/lembaga sertifikasi sebelum operasional penuh." },
      { name: "Verifikasi Dokumen/Sertifikasi Teknis", note: "Instansi teknis (DPMPTSP, Dinas terkait) memverifikasi kesiapan usaha: sarana, personel, dan standar operasional." },
    ],
    color: "orange",
  },
  tinggi: {
    label: "Risiko Tinggi",
    licenses: [
      { name: "NIB + Izin (Persetujuan Pemerintah)", note: "Kegiatan berisiko tinggi membutuhkan izin/persetujuan khusus dari kementerian/lembaga — proses lebih panjang dan butuh dokumen teknis lengkap." },
      { name: "Dokumen Lingkungan", note: "Umumnya membutuhkan UKL-UPL atau AMDAL + Persetujuan Lingkungan terintegrasi OSS." },
    ],
    color: "red",
  },
};

// ============================================================
// HARGA JASA — kalibrasi hasil survei pasar Desember 2026 (lihat
// kbli-harga-pasar.ts & halaman /kbli/benchmark-harga), disetujui
// owner 2026-12-13: tier menengah-tinggi KE ATAS ditempatkan TEPAT
// di bawah batas bawah harga konsultan lain (diskon 10–17%, terasa
// premium — BUKAN diskon besar yang terkesan lebai); tier rendah
// tetap 350 rb sebagai anchor UMKM (konsisten /layanan/nib).
// Garansi mengikuti kebijakan situs: terbit atau biaya jasa kembali 100%.
// ============================================================
const PRICE_TIERS: Record<KbliRisk, { price: number; days: string }> = {
  rendah: { price: 350_000, days: "1–2 hari kerja" },
  "menengah-rendah": { price: 1_250_000, days: "3–7 hari kerja" },
  "menengah-tinggi": { price: 4_500_000, days: "10–20 hari kerja" },
  tinggi: { price: 8_900_000, days: "20–40 hari kerja" },
};

/** Harga mulai izin khusus (di luar jalur risk-based) — final setelah review */
const SPECIFIC_PERMIT_FROM = 3_500_000;

const BUNDLE_PACKAGES: { name: string; price: number; note: string }[] = [
  { name: "PT Perorangan + KBLI ini", price: 2_600_000, note: "Pengecekan nama, SK Menteri, hingga 20 kode KBLI" },
  { name: "PT Sederhana + KBLI ini", price: 3_900_000, note: "Akta notaris + SK Kemenkumham + kode KBLI ini di NIB" },
  { name: "CV + KBLI ini", price: 2_925_000, note: "Akta notaris + SK Kemenkumham + kode KBLI ini di NIB" },
];

export function rupiah(n: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(n);
}

// ============================================================
// SEKSI RESMI KBLI 2025 — 21 seksi A–U (Peraturan BPS No. 7/2025)
// ============================================================
interface SectionMeta extends KbliCategoryMeta {
  /** Estimasi risiko default untuk kode tanpa kurasi — TANDA estimasi tampil di UI */
  defaultRisk: KbliRisk;
  officialName: string;
}

const SECTION_2025: SectionMeta[] = [
  { id: "a", letter: "A", name: "Pertanian, Kehutanan & Perikanan", icon: "🌾", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.A },
  { id: "b", letter: "B", name: "Pertambangan & Penggalian", icon: "⛏️", defaultRisk: "menengah-tinggi", officialName: KBLI2025_SECTIONS.B },
  { id: "c", letter: "C", name: "Industri Pengolahan", icon: "🏭", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.C },
  { id: "d", letter: "D", name: "Listrik, Gas & Energi", icon: "⚡", defaultRisk: "menengah-tinggi", officialName: KBLI2025_SECTIONS.D },
  { id: "e", letter: "E", name: "Air, Limbah & Remediasi", icon: "💧", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.E },
  { id: "f", letter: "F", name: "Konstruksi", icon: "🏗️", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.F },
  { id: "g", letter: "G", name: "Perdagangan Besar & Eceran", icon: "🛒", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.G },
  { id: "h", letter: "H", name: "Transportasi & Penyimpanan", icon: "🚚", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.H },
  { id: "i", letter: "I", name: "Akomodasi & Makan Minum", icon: "🍽️", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.I },
  { id: "j", letter: "J", name: "Penerbitan, Penyiaran & Konten", icon: "📺", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.J },
  { id: "k", letter: "K", name: "Telekomunikasi, Komputer & Informasi", icon: "💻", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.K },
  { id: "l", letter: "L", name: "Keuangan & Asuransi", icon: "🏦", defaultRisk: "tinggi", officialName: KBLI2025_SECTIONS.L },
  { id: "m", letter: "M", name: "Real Estat", icon: "🏢", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.M },
  { id: "n", letter: "N", name: "Profesional, Ilmiah & Teknis", icon: "📊", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.N },
  { id: "o", letter: "O", name: "Administratif & Penunjang Usaha", icon: "🤝", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.O },
  { id: "p", letter: "P", name: "Administrasi Pemerintahan", icon: "🏛️", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.P },
  { id: "q", letter: "Q", name: "Pendidikan", icon: "🎓", defaultRisk: "menengah-rendah", officialName: KBLI2025_SECTIONS.Q },
  { id: "r", letter: "R", name: "Kesehatan & Sosial", icon: "🏥", defaultRisk: "menengah-tinggi", officialName: KBLI2025_SECTIONS.R },
  { id: "s", letter: "S", name: "Kesenian, Olahraga & Rekreasi", icon: "🎭", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.S },
  { id: "t", letter: "T", name: "Jasa Lainnya", icon: "✂️", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.T },
  { id: "u", letter: "U", name: "Rumah Tangga & Pemberi Kerja", icon: "🏠", defaultRisk: "rendah", officialName: KBLI2025_SECTIONS.U },
];

/** Alias kategori versi lama (KBLI 2020) → seksi resmi KBLI 2025.
 * Menjaga URL /kbli/kategori/{lama} yang sudah terindeks tetap hidup
 * (dirender konten seksi baru + canonical ke URL baru). */
const LEGACY_CATEGORY_ALIAS: Record<string, string> = {
  pertanian: "a",
  perikanan: "a",
  pengolahan: "c",
  listrik: "d",
  konstruksi: "f",
  dagang: "g",
  transportasi: "h",
  akomodasi: "i",
  informasi: "k",
  keuangan: "l",
  properti: "m",
  profesional: "n",
  persewaan: "o",
  pendidikan: "q",
  kesehatan: "r",
  hiburan: "s",
  "jasa-lain": "t",
};

/** Layanan katalog yang biasa diurus per seksi (slug → /layanan/{slug}) */
const SECTION_SERVICES: Record<string, { slug: string; title: string }[]> = {
  a: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "koperasi-yayasan", title: "Koperasi & Yayasan" },
    { slug: "api-impex", title: "Ekspor Hasil Tani" },
  ],
  b: [
    { slug: "tambang", title: "Perizinan Tambang & Energi" },
    { slug: "lingkungan", title: "Izin Lingkungan" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  c: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "halal", title: "Sertifikasi Halal" },
    { slug: "bpom", title: "Izin Edar BPOM/PIRT" },
    { slug: "sni", title: "SNI" },
    { slug: "iso", title: "ISO Sistem Manajemen" },
  ],
  d: [
    { slug: "lingkungan", title: "Izin Lingkungan" },
    { slug: "tambang", title: "Perizinan Energi" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  e: [
    { slug: "lingkungan", title: "Izin Lingkungan" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  f: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "smk3", title: "SMK3 & Kepatuhan K3" },
    { slug: "iso", title: "ISO 9001/45001" },
  ],
  g: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "api-impex", title: "API Impor-Ekspor" },
    { slug: "hscoo", title: "HS Code & COO" },
    { slug: "merek", title: "Pendaftaran Merek" },
  ],
  h: [
    { slug: "logistik", title: "Izin Logistik & Angkutan" },
    { slug: "api-impex", title: "API Impor-Ekspor" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  i: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "halal", title: "Sertifikasi Halal" },
    { slug: "pbg", title: "PBG & SLF" },
    { slug: "pariwisata", title: "Izin Pariwisata (TDAU)" },
  ],
  j: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pse-komdigi", title: "PSE Komdigi" },
    { slug: "merek", title: "Pendaftaran Merek" },
  ],
  k: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pse-komdigi", title: "PSE Komdigi" },
    { slug: "merek", title: "Pendaftaran Merek" },
    { slug: "paten-hki", title: "Hak Cipta Software" },
  ],
  l: [
    { slug: "tax-planning", title: "Tax Planning Korporasi" },
    { slug: "pt", title: "Pendirian PT" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  m: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pbg", title: "PBG & SLF" },
  ],
  n: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pt", title: "Pendirian PT/Kantor" },
    { slug: "rptka-kitas", title: "TKA Expatriat" },
  ],
  o: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pptkis", title: "Izin P3MI (KBLI 78202)" },
    { slug: "lkpm", title: "LKPM & Kepatuhan" },
  ],
  p: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pt", title: "Pendirian PT" },
  ],
  q: [
    { slug: "pendidikan", title: "Izin Lembaga Pendidikan" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  r: [
    { slug: "kesehatan", title: "Izin Klinik & Farmasi" },
    { slug: "alkes", title: "Izin Alkes & PKRT" },
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
  s: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "pariwisata", title: "Izin Pariwisata" },
    { slug: "pse-komdigi", title: "PSE Komdigi" },
  ],
  t: [
    { slug: "nib", title: "NIB & OSS-RBA" },
    { slug: "merek", title: "Pendaftaran Merek" },
    { slug: "pbg", title: "PBG & SLF" },
  ],
  u: [
    { slug: "nib", title: "NIB & OSS-RBA" },
  ],
};

// ============================================================
// HELPER — judul & pencocokan konten kaya
// ============================================================

const ID_SMALL_WORDS = new Set(["dan", "atau", "dalam", "untuk", "dari", "pada", "yang", "di", "ke", "kepada", "terhadap"]);

/** "PERTANIAN PADI HIBRIDA" → "Pertanian Padi Hibrida" (kapitalisasi bahasa Indonesia) */
export function titleCaseId(upper: string): string {
  const words = upper.toLowerCase().split(/\s+/);
  return words
    .map((w, i) => {
      if (w.length > 2 && ID_SMALL_WORDS.has(w) && i > 0) return w;
      if (/^[a-z]\/[a-z]$/.test(w)) return w.toUpperCase(); // "uap/air"
      if (/\d/.test(w)) return w.toUpperCase(); // "b2b", "4g"
      return w.replace(/(^|[-\/'()])([a-z])/g, (m, p1: string, p2: string) => p1 + p2.toUpperCase());
    })
    .join(" ");
}

function normTitle(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Konten kaya (KBLI_RAW hasil kurasi) diindeks per judul ternormalisasi */
const RICH_BY_TITLE = new Map(KBLI_RAW.map((r) => [normTitle(r.t), r]));
/** Jumlah kode KBLI 2025 yang memakai konten kaya hasil kurasi */
export const KBLI_RICH_MATCHED = KBLI2025_ITEMS.filter((it) => RICH_BY_TITLE.has(normTitle(it.t))).length;

/** Pencocokan deskriptif: KBLI 2025 kerap memecah/mempersempit kode 2020
 * (mis. "Pertanian Sayuran" 2020 → "Pertanian Sayuran Daun" 2025). Konten
 * kurasi dipakai bila SEMUA kata kunci khas judul lamanya ada di judul baru.
 * Dipakai hanya untuk konten deskriptif (desc/inc/halal) — risiko tetap
 * estimasi default seksi kecuali judul cocok persis. */
const RICH_TOKEN_STOP = new Set(["usaha", "kegiatan", "lainnya", "lain", "dan", "serta", "aktivitas", "bidang"]);
const RICH_TOKEN_ENTRIES = KBLI_RAW.map((r) => ({
  entry: r,
  tokens: [...new Set(normTitle(r.t).split(" ").filter((w) => w.length >= 4 && !RICH_TOKEN_STOP.has(w)))],
})).filter((x) => x.tokens.length >= 2);

function findRichByTokens(newTitleNorm: string): KbliRaw | undefined {
  const words = new Set(newTitleNorm.split(" "));
  let best: { entry: KbliRaw; hits: number } | undefined;
  for (const { entry, tokens } of RICH_TOKEN_ENTRIES) {
    if (tokens.every((t) => words.has(t))) {
      const hits = tokens.length;
      if (!best || hits > best.hits) best = { entry, hits };
    }
  }
  return best?.entry;
}

/** Jumlah kode yang mendapat konten deskriptif kurasi (judul persis + per-token) */
export const KBLI_ENRICHED_COUNT = (() => {
  let n = 0;
  for (const it of KBLI2025_ITEMS) {
    const norm = normTitle(it.t);
    if (RICH_BY_TITLE.has(norm) || findRichByTokens(norm)) n++;
  }
  return n;
})();

// ============================================================
// BUILDER KONTEN (tax, insentif, FAQ) — dipakai rich & sintesis
// ============================================================

function buildTaxNotes(risk: KbliRisk, halal?: boolean): string[] {
  const notes = [
    "PPh Final 0,5% dari omzet (PP 55/2022) tersedia untuk usaha dengan omzet ≤ Rp4,8 miliar/tahun — rezim pajak paling ringan untuk UMKM.",
  ];
  if (risk !== "rendah") {
    notes.push("Bila omzet mendekati atau melewati Rp4,8 miliar, wajib dikukuhkan sebagai PKP: terbit faktur pajak & lapor SPT Masa PPN bulanan.");
  } else {
    notes.push("Jika omzet melewati Rp4,8 miliar/tahun, wajib PKP: faktur pajak PPN 11% & SPT Masa bulanan.");
  }
  notes.push("Kewajiban rutin: lapor SPT Tahunan via e-Filing Coretax (deadline 31 Maret untuk orang pribadi, 30 April untuk badan) + LKPM berkala di OSS.");
  if (halal) {
    notes.push("Produk makanan/minuman wajib bersertifikat halal sesuai UU JPH — subsidi kuota UMKM 100% tersedia via SEHATI.");
  }
  return notes;
}

function buildIncentives(halal?: boolean): string[] {
  const inc = [
    "Subsidi kuota Sertifikasi Halal 100% untuk UMKM (BPJPH) — bila memproduksi/jual produk makan-minum",
    "Insentif pajak PPh final 0,5% untuk omzet ≤ Rp4,8 miliar",
    "Akses program pemerintah: PNM Mekaar, KUR, dan pembinaan UMKM Daerah",
  ];
  if (halal) inc.unshift("Prioritas masuk katalog produk halal & akses pasar Muslim global (miliaran konsumen)");
  return inc;
}

function buildFaq(code: string, title: string, risk: KbliRisk, sectionId: string, halal?: boolean, richDesc?: string): KbliFaq[] {
  const tier = PRICE_TIERS[risk];
  const titleLc = title.toLowerCase();
  const faq: KbliFaq[] = [
    {
      q: `Apa itu KBLI ${code} ${title}?`,
      a: richDesc
        ? `KBLI ${code} adalah kode klasifikasi bidang usaha resmi (Klasifikasi Baku Lapangan Usaha Indonesia) untuk kegiatan ${titleLc}. ${richDesc} Kode ini wajib dipilih saat pendaftaran NIB via OSS-RBA — dan menentukan jenis izin, tingkat risiko, serta kewajiban pajak usaha Anda.`
        : `KBLI ${code} adalah kode klasifikasi bidang usaha resmi pada KBLI 2025 (Lampiran Peraturan BPS No. 7 Tahun 2025) untuk kegiatan ${titleLc}. Kode ini dipilih saat pengisian lapangan usaha NIB via OSS-RBA — dan menentukan jenis perizinan berusaha (tingkat risiko) serta kewajiban pajak usaha Anda.`,
    },
    {
      q: `Izin apa saja yang dibutuhkan untuk KBLI ${code}?`,
      a: risk === "rendah"
        ? `Karena KBLI ${code} termasuk kelompok risiko RENDAH, Anda cukup menerbitkan NIB via OSS-RBA dengan pernyataan mandiri — prosesnya cepat (1 hari kerja) dan murah. Namun cek juga izin khusus yang mungkin relevan dengan aktivitas spesifik usaha Anda.`
        : `KBLI ${code} termasuk kelompok ${RISK_META[risk].label}. Anda butuh NIB + ${risk === "menengah-rendah" ? "Sertifikat Standar (pernyataan mandiri)" : risk === "menengah-tinggi" ? "Sertifikat Standar yang terverifikasi instansi" : "izin/persetujuan khusus pemerintah"}. Tim PusatPerizinan.com bisa mengurus seluruh alurnya sampai terbit.`,
    },
    {
      q: `Berapa biaya pengurusan KBLI ${code}?`,
      a: `Jasa pengurusan perizinan untuk kode ini mulai ${rupiah(tier.price)} (${tier.days}) pada jalur ${RISK_META[risk].label.toLowerCase()}, termasuk konsultasi pemetaan kode dan pengisian OSS sampai NIB terbit. Bila sekalian mendirikan badan usaha: ${BUNDLE_PACKAGES[0].name} ${rupiah(BUNDLE_PACKAGES[0].price)}, ${BUNDLE_PACKAGES[1].name} ${rupiah(BUNDLE_PACKAGES[1].price)}, dan ${BUNDLE_PACKAGES[2].name} ${rupiah(BUNDLE_PACKAGES[2].price)}. Semua paket bergaransi — terbit atau biaya jasa kembali 100%.`,
    },
  ];

  // Benchmark pasar — jawaban FAQ harga konsultan lain (survei Desember 2026)
  const band = MARKET_BANDS[risk];
  const pos = marketPosition(tier.price, band);
  faq.push({
    q: `Berapa harga jasa konsultan lain untuk mengurus KBLI ${code}?`,
    a: `Survei harga ${BENCH_SURVEI_BULAN} kami atas konsultan perizinan lain: jalur ${band.label.toLowerCase()} dibanderol ${rupiah(band.min)}–${rupiah(band.max)} (tipikal ${rupiah(band.typical)}${band.est ? " — estimasi agregat penawaran" : ""}). Harga kami ${rupiah(tier.price)} — ${pos.label.toLowerCase()}. Rincian sumber dan metodologi survei ada di halaman Benchmark Harga (/kbli/benchmark-harga).`,
  });

  if (halal) {
    faq.push({
      q: `Apakah KBLI ${code} wajib sertifikasi halal?`,
      a: `Ya — bila usaha Anda memproduksi, mengolah, atau menjual produk makanan/minuman, sertifikasi halal WAJIB sesuai UU JPH (Penyelenggaraan Produk Halal). Kabar baiknya: UMKM bisa dapat subsidi kuota 100% via program SEHATI BPJPH. Kami bantu prosesnya dari pengisian PPP sampai label halal terbit.`,
    });
  } else if (sectionId === "g" || sectionId === "k") {
    faq.push({
      q: `Apakah KBLI ${code} cocok untuk toko online / marketplace?`,
      a: `KBLI ${code} sangat relevan untuk aktivitas ${titleLc}. Untuk jualan online penuh, banyak pelaku usaha menggabungkan kode ini dengan KBLI 47911 (perdagangan eceran media daring). Pastikan juga platform digital Anda terdaftar PSE Komdigi bila punya website/aplikasi sendiri.`,
    });
  } else {
    faq.push({
      q: `Apakah KBLI ${code} bisa untuk ikut tender & pinjaman bank?`,
      a: `Bisa — dengan NIB yang aktif dan LKPM terlaporkan rutin, usaha Anda legal penuh untuk: ikut tender, mengajukan kredit bank, kerja sama korporat, dan program pemerintah. Pastikan badan usahanya sesuai kebutuhan (PT/CV untuk tender besar, perseorangan cukup untuk skala kecil).`,
    });
  }

  faq.push({
    q: `Bagaimana cara mengurus KBLI ${code}?`,
    a: `Caranya mudah: (1) konsultasi gratis dengan tim kami untuk memastikan kode ini (dan KBLI pendukungnya) paling optimal untuk pajak & modal Anda, (2) siapkan KTP & NPWP, (3) kami daftarkan via OSS-RBA sampai NIB terbit, (4) Anda dapat panduan kewajiban pasca-terbit (LKPM, pajak). Proses dominan online — tanpa harus ke kantor kami di SCBD.`,
  });

  return faq;
}

// ============================================================
// BUILDER HALAMAN KODE — seluruh 1.559 kode KBLI 2025
// ============================================================

const SECTION_BY_ID = new Map(SECTION_2025.map((s) => [s.id, s]));

/** Grup rumpun 4-digit untuk tautan internal antar-kode serumpun */
const ITEMS_BY_PREFIX = new Map<string, typeof KBLI2025_ITEMS>();
for (const it of KBLI2025_ITEMS) {
  const p = it.c.slice(0, 4);
  const arr = ITEMS_BY_PREFIX.get(p);
  if (arr) arr.push(it);
  else ITEMS_BY_PREFIX.set(p, [it]);
}

function synthesizeDesc(item: { c: string; t: string }, section: SectionMeta): string {
  return (
    `KBLI 2025 kode ${item.c} mengklasifikasikan kegiatan ${titleCaseId(item.t).toLowerCase()} di bawah Seksi ${section.letter} — ${section.officialName} (Lampiran Peraturan BPS No. 7 Tahun 2025). ` +
    `Kode ini dipakai saat mengisi lapangan usaha pada OSS-RBA: pilihan KBLI menentukan sertifikat standar/izin yang wajib, biaya perizinan, hingga fasilitas pajak yang tersedia. ` +
    `Satu NIB boleh memuat beberapa kode KBLI sesuai aktivitas nyata usaha — pemetaan yang tepat sejak awal mencegah pengulangan proses.`
  );
}

function synthesizeIncludes(title: string, section: SectionMeta): string[] {
  const segs = title
    .split(/\s*,\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
  const inc = segs.map((s) => `Kegiatan ${s}`);
  inc.push(`Operasional pendukung: pemasaran, administrasi & kepatuhan usaha Seksi ${section.letter}`);
  return inc;
}

function buildKbliPages(): KbliPage[] {
  return KBLI2025_ITEMS.map((item) => {
    const section = SECTION_BY_ID.get(item.s.toLowerCase()) as SectionMeta;
    const title = titleCaseId(item.t);
    const normT = normTitle(item.t);
    const richExact = RICH_BY_TITLE.get(normT);
    const richDesc = richExact ?? findRichByTokens(normT);
    const risk: KbliRisk = richExact?.risk ?? section.defaultRisk;
    const riskEstimated = !richExact;
    const riskMeta = RISK_META[risk];
    const tier = PRICE_TIERS[risk];
    const slug = `${item.c}-${slugify(title)}`;

    // ---------- PRICING (1 KBLI = 1 jasa, harga selaras pasar) ----------
    const pricing: KbliPricingItem[] = [
      {
        name: `Pengurusan NIB & Perizinan KBLI ${item.c}`,
        price: tier.price,
        days: tier.days,
        note: "Termasuk konsultasi pemetaan kode, pengisian OSS-RBA, pendampingan sampai terbit. Garansi terbit atau biaya jasa kembali 100%.",
        includes: [
          "Konsultasi & verifikasi kode KBLI (beserta kode pendukungnya)",
          "Pengisian & pengajuan OSS-RBA sampai NIB terbit",
          risk === "rendah" ? "Pernyataan mandiri risiko rendah" : "Sertifikat standar / izin sesuai tingkat risiko",
          "Panduan kewajiban pasca-terbit (LKPM, pajak)",
        ],
      },
    ];
    if (richExact?.lic?.length) {
      pricing.push({
        name: `Izin khusus: ${richExact.lic[0]}`,
        priceFrom: SPECIFIC_PERMIT_FROM,
        note: "Harga final setelah review dokumen & instansi penerbit — konsultasi gratis dulu.",
      });
    }
    pricing.push(...BUNDLE_PACKAGES.slice(0, 2));
    const priceFrom = tier.price;

    // ---------- BENCHMARK PASAR (survei konsultan lain) ----------
    const band = MARKET_BANDS[risk];
    const position = marketPosition(tier.price, band);

    // ---------- KONTEN ----------
    const desc = richDesc?.d ?? synthesizeDesc(item, section);
    const includes = richDesc?.inc?.length ? richDesc.inc : synthesizeIncludes(title, section);
    const extraLicenses = (richExact?.lic ?? []).map((name) => ({
      name,
      note: "Izin khusus sektor ini — tim kami berpengalaman mengurusnya di seluruh Indonesia.",
    }));
    const licenses = [...riskMeta.licenses, ...extraLicenses];

    // metaDesc kaya & spesifik kode (bukan boilerplate)
    const dTrim = desc.length > 150 ? desc.slice(0, 150).replace(/[,;\s]+\S*$/, "") + "…" : desc;
    const metaDesc = (
      `KBLI ${item.c} ${title} (KBLI 2025 — Seksi ${section.letter}: ${section.name}) — ${dTrim} ` +
      `Pengurusan via OSS mulai ${rupiah(tier.price)} (${tier.days}).`
    ).slice(0, 310);

    // Related: serumpun 4-digit, cadangan = seseksi
    let related = (ITEMS_BY_PREFIX.get(item.c.slice(0, 4)) ?? [])
      .filter((x) => x.c !== item.c)
      .slice(0, 6);
    if (related.length < 3) {
      const extra = KBLI2025_ITEMS.filter((x) => x.s === item.s && x.c !== item.c && !related.includes(x)).slice(0, 3 - related.length);
      related = [...related, ...extra];
    }

    const titleLc = title.toLowerCase();

    return {
      code: item.c,
      slug,
      title: `KBLI ${item.c} ${title} — Izin, Risiko, Biaya & Cara Pengurusan`,
      h1: `KBLI ${item.c} — ${title}`,
      metaDesc,
      category: section,
      risk,
      riskLabel: riskMeta.label,
      riskEstimated,
      desc,
      includes,
      licenses,
      pricing,
      priceFrom,
      market: { band, position },
      taxNotes: buildTaxNotes(risk, richDesc?.halal),
      incentives: buildIncentives(richDesc?.halal),
      faq: buildFaq(item.c, title, risk, section.id, richDesc?.halal, richDesc?.d),
      relatedServices: SECTION_SERVICES[section.id] ?? [{ slug: "nib", title: "NIB & OSS-RBA" }],
      relatedKbli: related.map((r) => ({ code: r.c, slug: `${r.c}-${slugify(titleCaseId(r.t))}`, title: titleCaseId(r.t) })),
      keywords: [
        `kbli ${item.c}`,
        `kbli ${item.c} ${titleLc}`,
        `izin ${titleLc}`,
        `kbli ${titleLc}`,
        `${titleLc} kbli berapa`,
        `biaya izin ${titleLc}`,
        `kbli ${item.c} izin apa saja`,
        `pengurusan kbli ${item.c}`,
      ],
    };
  });
}

export const KBLI_PAGES: KbliPage[] = buildKbliPages();

const KBLI_MAP = new Map(KBLI_PAGES.map((p) => [p.code, p]));

export function getKbliPage(code: string): KbliPage | undefined {
  return KBLI_MAP.get(code);
}

export function getKbliBySlug(slug: string): KbliPage | undefined {
  const code = slug.split("-")[0];
  const page = KBLI_MAP.get(code);
  return page && page.slug === slug ? page : undefined;
}

export function getAllKbliSlugs(): string[] {
  return KBLI_PAGES.map((p) => p.slug);
}

export function searchKbli(query: string): KbliPage[] {
  const q = query.toLowerCase().trim();
  if (!q) return KBLI_PAGES.slice(0, 12);
  return KBLI_PAGES.filter(
    (p) =>
      p.code.includes(q) ||
      p.h1.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      p.category.name.toLowerCase().includes(q)
  ).slice(0, 24);
}

// ============================================================
// HALAMAN SEKSI KBLI — /kbli/kategori/{id} (21 seksi resmi A–U)
// Indeks semua kode dalam satu seksi + layanan terkait + FAQ.
// ============================================================

export interface KbliCategoryMember {
  code: string;
  slug: string;
  title: string;
  riskLabel: string;
}

export interface KbliCategoryPage {
  slug: string; // "kategori/{id}"
  id: string;
  name: string;
  letter: string;
  icon: string;
  title: string;
  h1: string;
  metaDesc: string;
  intro: string[];
  longDesc: string[];
  members: KbliCategoryMember[];
  riskSpread: { label: string; count: number }[];
  relatedServices: { slug: string; title: string }[];
  faq: KbliFaq[];
  keywords: string[];
}

/** Narasi per seksi: warisan kurasi versi lama dipetakan ke seksi baru + 5 seksi segar */
const SECTION_NARRATIVE: Record<string, { intro: string[]; long: string[] }> = {
  a: {
    intro: [
      "Bidang pertanian & peternakan adalah fondasi pangan nasional — dan salah satu bidang dengan perizinan paling ramah UMKM: mayoritas kegiatan budidaya berisiko rendah-menengah sehingga cukup NIB via OSS-RBA.",
      "Perikanan mencakup penangkapan dan budidaya — dari nelayan kapal kecil sampai tambak udang intensif dan hatchery. Sebagian kegiatan penangkapan menuntut izin khusus (SIPI) di luar perizinan berusaha basis risiko.",
    ],
    long: [
      "Untuk petani individu, NIB membuka akses kredit, program pemerintah, dan kontrak dengan pabrik/offtaker. Untuk grup usaha, koperasi sering menjadi wadah yang tepat. Produk olahan hasil tani (kemasan, tepung, olahan) naik kelas ke Seksi C (Industri) dengan kewajiban PIRT/BPOM dan halal.",
      "Budidaya air tawar adalah pintu masuk paling ringan untuk UMKM; tambak intensif dan pengolahan produk memerlukan perhatian pada izin lingkungan dan kualitas air. Produk perikanan olahan punya peluang ekspor besar — dokumen API-P, HS Code, dan sertifikat mutu menjadi krusial.",
    ],
  },
  b: {
    intro: [
      "Pertambangan & penggalian adalah seksi dengan perizinan paling berat: hampir seluruh kegiatannya berisiko menengah-tinggi ke atas karena menyentuh sumber daya alam, wilayah izin berusaha, dan dampak lingkungan besar.",
    ],
    long: [
      "Alur khasnya berjenjang: dokumen lingkungan (AMDAL) → wilayah izin berusaha pertambangan (WIUP) → IUP/IUPK per tahap — eksplorasi, uji coba, hingga operasi produksi. Untuk pemain jasa penunjang tambang, perizinan lebih ringan namun tetap ketat pada keselamatan (SMK3) dan kewajiban lingkungan.",
      "Perencanaan biaya harus memasukkan PNBP (iuran tetap & iuran kewajiban produksi) di luar jasa konsultan. Kepatuhan pasca-terbit (LKPM tambang, rona lingkungan instalasi) sama pentingnya dengan perizinan awal — di sinilah pendampingan berkelanjutan kami berperan.",
    ],
  },
  c: {
    intro: [
      "Industri pengolahan adalah seksi dengan pilihan KBLI terbanyak — dari konveksi, pengolahan pangan, sampai komponen manufaktur. Perizinan mengikuti skala & dampak: NIB + sertifikat standar untuk sebagian besar, izin lingkungan untuk yang berdampak.",
    ],
    long: [
      "Pemain pangan wajib memahami jalur PIRT vs BPOM dan kewajiban halal; pemain non-pangan perlu memeriksa daftar wajib SNI. Untuk pasar B2B dan ekspor, sertifikasi sistem (ISO 9001/22000) sering menjadi syarat buyer. LKPM berkala wajib bagi NIB menengah-besar.",
    ],
  },
  d: {
    intro: [
      "Seksi listrik, gas & energi berada di kategori risiko menengah-tinggi ke atas — keamanan dan jaringan publik menjadi alasan verifikasi tambahan. Pemainnya: pembangkit, distribusi, jasa instalasi, dan energi terbarukan.",
    ],
    long: [
      "Instalasi pemanfaatan tenaga listrik menuntut SLO (Sertifikat Laik Operasi); pembangkit menuntut dokumen lingkungan yang lebih berat. Energi terbarukan (surya, bioenergi) mendapat dukungan regulasi — perizinan yang rapi membuka akses program & PPA.",
    ],
  },
  e: {
    intro: [
      "Seksi air, limbah & remediasi mencakup pengadaan air minum (SPAM), pengumpulan & pengolahan limbah (termasuk B3), serta pemulihan lingkungan. Perizinannya menekan pada standar teknis dan izin lingkungan.",
    ],
    long: [
      "Unit SPAM & IPAL menuntut sertifikat laik operasi dan pemantauan kualitas berkala; pengangkut & pengolah limbah B3 memerlukan izin khusus (perusahaan penangkut/pengolah) dengan pelaporan manifestasi limbah. Remediasi kawasan terkontaminasi masuk skema persetujuan lingkungan yang lebih kompleks.",
      "Peluang pasarnya tumbuh lewat regulasi ESG dan kewajiban industri mengelola limbahnya — jasa profesional di seksi ini umumnya diikat kontrak jangka panjang dengan industri ritel, tambang, dan kawasan industri.",
    ],
  },
  f: {
    intro: [
      "Konstruksi adalah seksi dengan standar teknis paling menonjol: selain NIB, kualifikasi dibuktikan lewat SBU LPJK dan sertifikat tenaga teknik (SKA/SKT). Tender dan kontrak korporat hampir selalu menuntut keduanya.",
    ],
    long: [
      "Urutan yang biasa dijalani: badan usaha (PT/CV) → NIB → pemetaan personel bersertifikat → SBU sesuai sub-bidang. Untuk proyek berisiko tinggi dan pekerja besar, SMK3 menjadi kewajiban. Bangunan yang dibangun sendiri juga butuh PBG.",
    ],
  },
  g: {
    intro: [
      "Perdagangan besar & eceran adalah seksi perizinan paling ringan — mayoritas berisiko rendah (NIB cukup). Tantangannya justru di detail: KBLI yang tepat untuk pola jualan (fisik vs online vs grosir), dan legalitas produk yang dijual.",
    ],
    long: [
      "Untuk importer perlu API-U dan pemahaman HS Code; untuk brand sendiri, pendaftaran merek adalah aset wajib. E-commerce dengan platform sendiri menambah kewajiban PSE Komdigi. Pajak: PPh final 0,5% untuk UMKM hingga ambang tertentu.",
    ],
  },
  h: {
    intro: [
      "Transportasi & penyimpanan perizinannya mengikuti moda: darat (Dishub), laut, udara — plus gudang & kurir yang tergabung dalam rantai logistik modern. NIB mencakup kegiatan, izin moda menilai armada & keselamatan.",
    ],
    long: [
      "Pemain last-mile (kurir) adalah yang paling ringan; armada angkutan barang butuh uji & registrasi kendaraan; forwarding internasional butuh API dan pemahaman bea cukai. Gudang skala besar menambah PBG dan potensi dokumen lingkungan.",
    ],
  },
  i: {
    intro: [
      "Akomodasi & makan-minum adalah seksi UMKM terpopuler — restoran, kafe, hotel, guesthouse. Mayoritas berisiko rendah-menengah; yang menentukan kesuksesan legalitasnya adalah rantai pendukung: PBG bangunan, izin lingkungan dapur, dan sertifikasi halal.",
    ],
    long: [
      "Restoran & kafe: NIB + halal + PBG + UKL-UPL sesuai skala. Hotel: menambah izin pariwisata (TDAU) dan standar fasilitas. Untuk yang produksi pangan kemasan, jalurnya bergeser ke Seksi C (Industri) dengan PIRT/BPOM.",
    ],
  },
  j: {
    intro: [
      "Seksi penerbitan, penyiaran & konten mencakup penerbit buku, media daring, penyiaran radio-TV, produksi film, dan distribusi konten. Izinnya kombinasi NIB + izin sektor (Izin Penyiaran, izin distribusi film) dan kepatuhan konten.",
    ],
    long: [
      "Penerbit & portal cukup NIB; penyiaran menuntut Izin Penyiaran Komdigi; produksi film nasional perlu registrasi film dan bila ekspor-impor, sertifikat laik distribusi. Platform digital dengan pengguna & data pribadi wajib PSE Komdigi dan kepatuhan UU PDP.",
      "Hak cipta karya (naskah, musik, film) dan merek program adalah aset IP utama di seksi ini — didaftarkan sejak awal untuk melindungi katalog konten dan membuka monetisasi lisensi.",
    ],
  },
  k: {
    intro: [
      "Seksi telekomunikasi, komputer & informasi menampung software house, portal, aplikasi, layanan cloud, jaringan, dan konsultan IT. Perizinan intinya ringan (NIB), tetapi lapisan sistem elektronik & jaringan menambah kewajiban: PSE Komdigi, izin jaringan telekomunikasi, dan kepatuhan UU PDP.",
    ],
    long: [
      "Software house & konsultan yang mengerjakan proyek korporat cukup NIB + pajak yang rapi. Penyelenggara sistem elektronik publik wajib PSE; operator jaringan (data center, nirkabel) menambah izin jaringan Komdigi. Merek dan hak cipta software adalah aset IP yang perlu dikelola sejak awal.",
    ],
  },
  l: {
    intro: [
      "Jasa keuangan & asuransi adalah seksi dengan regulasi paling ketat (OJK) — sebagian besar kegiatan membutuhkan izin usaha khusus di luar OSS. Bagi pemain non-OJK (konsultan keuangan, fintech enabler), batas kegiatan harus dipetakan hati-hati.",
    ],
    long: [
      "Layanan yang tidak menampung dana publik (konsultasi, edukasi, teknologi pendukung) bisa berjalan dengan badan usaha biasa; yang menyentuh dana/likuiditas publik wajib izin OJK/Bappebti. Tax planning & kepatuhan pajak korporasi menjadi layanan pendukung utama.",
    ],
  },
  m: {
    intro: [
      "Real estat mencakup pengembang, agen/broker, persewaan gedung, dan manajemen properti. Perizinan perusahaan ringan — yang berat justru dokumen bangunan & kawasan: PBG, SLF, dan dokumen lingkungan untuk kawasan besar.",
    ],
    long: [
      "Pengembang membutuhkan struktur PT yang rapi untuk kredit konstruksi; agen/broker butuh badan usaha + pajak yang benar untuk komisi korporat. Sewa gedung wajib memastikan PBG/SLF aktif agar operasi legal.",
    ],
  },
  n: {
    intro: [
      "Jasa profesional, ilmiah & teknis (konsultan, akuntan, arsitek, hukum, riset) perizinannya ringan — NIB dan badan usaha yang sesuai. Kredibilitas dibangun lewat sertifikasi profesi dan sistem mutu, bukan izin berlapis.",
    ],
    long: [
      "Untuk melayani korporat: PT + NPWP + (bila diminta) PKP memuluskan kontrak & faktur. Untuk tender jasa, ISO 9001 dan sertifikat kompetensi sering menjadi pembeda skor. Kepatuhan pajak B2B adalah standar vendor list.",
    ],
  },
  o: {
    intro: [
      "Seksi administratif & penunjang usaha mencakup sewa alat, penyewaan tenaga kerja (P3MI), jasa kantor, agen perjalanan, dan layanan keamanan. Kegiatan yang melibatkan penempatan pekerja punya regulasi khusus dan izin tersendiri.",
    ],
    long: [
      "Sewa alat/alat berat: NIB + legalitas aset. Penyedia jasa penempatan PMI (P3MI) wajib izin KemenP2MI — bukan sekadar NIB. Jasa pengamanan butuh izin BUJP. Kepatuhan LKPM & pajak menjadi kewajiban berjalan yang menentukan kredibilitas.",
    ],
  },
  p: {
    intro: [
      "Seksi administrasi pemerintahan, pertahanan & jaminan sosial memuat kegiatan BUMN/pemerintah — untuk pelaku swasta, seksi ini lebih sering dipakai sebagai referensi pemetaan pasar B2G daripada kode usaha sendiri.",
    ],
    long: [
      "Bila Anda menyusun profil usaha untuk tender pemerintah, memahami klasifikasi kegiatan instansi (dan kebutuhan jasa penunjangnya) membantu memetakan produk/jasa yang tepat. Kebutuhan legal swasta tetap berada di seksi lain — konsultasi gratis kami memastikan pemetaannya benar.",
    ],
  },
  q: {
    intro: [
      "Pendidikan mencakup formal (sekolah — umumnya yayasan) dan nonformal (bimbel, kursus, LPK). Badan usaha + izin operasional dari dinas terkait adalah kombinasi yang dibutuhkan.",
    ],
    long: [
      "Lembaga nonformal (bimbel/kursus) di bawah dinas pendidikan; LPK di bawah Disnaker; sekolah formal di bawah jalur yayasan + izin dinas. Edutech dengan platform menambah kewajiban PSE Komdigi. Sertifikat kompetensi (BNSP) menaikkan kredibilitas program.",
    ],
  },
  r: {
    intro: [
      "Kesehatan & sosial adalah seksi berisiko tinggi dengan verifikasi paling ketat: klinik & fasilitas butuh izin operasional Dinkes di atas perizinan berusaha; produk kesehatan lewat BPOM.",
    ],
    long: [
      "Klinik: badan usaha + NIB + izin operasional (sarana, personel STR/SIP). Distribusi alkes: izin distribusi (DAK/IDAK). Produksi/impor produk: izin edar BPOM per produk. Limbah medis B3 masuk kewajiban lingkungan.",
    ],
  },
  s: {
    intro: [
      "Kesenian, olahraga & rekreasi mencakup produksi acara, studio, wisata, dan konten olahraga. Perizinan dasar ringan; kekhasannya ada pada izin lokasi/event dan PSE untuk platform konten.",
    ],
    long: [
      "Event organizer menambah kepatuhan perizinan event dari pemerintah daerah. Platform konten & streaming wajib PSE Komdigi. Merek melindungi nama grup/studio; hak cipta melindungi karya produksi.",
    ],
  },
  t: {
    intro: [
      "Seksi jasa lainnya menampung kegiatan yang tidak masuk seksi lain — dari salon, layanan perawatan, laundry, sampai jasa pendukung pribadi. Mayoritas berisiko rendah dan ramah UMKM.",
    ],
    long: [
      "Kunci legalitasnya: NIB yang benar + kepatuhan pajak + izin khusus bila menyentuh kesehatan (misal klinik kecantikan medis). Untuk jasa berbasis brand, merek menjadi pelindung utama reputasi.",
    ],
  },
  u: {
    intro: [
      "Seksi rumah tangga memuat kegiatan pemberi kerja rumah tangga (ART, pengasuh) dan produksi barang/jasa untuk konsumsi sendiri — jarang dipakai sebagai kode usaha komersial, namun penting dipahami untuk kepatuhan pengusaha pemberi kerja rumah tangga.",
    ],
    long: [
      "Bila Anda mempekerjakan ART/keamanan/sewaktu untuk rumah tangga, kewajiban Anda sebagai pemberi kerja (BPJS, pajak penghasilan) mengacu pada kegiatan di seksi ini. Untuk kegiatan komersial, gunakan seksi yang sesuai aktivitas bisnisnya — konsultasi gratis kami bantu memetakannya.",
    ],
  },
};

function buildKbliCategoryPages(): KbliCategoryPage[] {
  const pages: KbliCategoryPage[] = [];
  for (const sec of SECTION_2025) {
    const members = KBLI_PAGES.filter((p) => p.category.id === sec.id);
    if (members.length === 0) continue;
    const slug = `kategori/${sec.id}`;
    const narrative = SECTION_NARRATIVE[sec.id] ?? {
      intro: [`Seksi ${sec.letter} (${sec.officialName}) mencakup ${members.length} kode KBLI yang kami ringkas lengkap dengan risiko & izinnya.`],
      long: [`Setiap kode di Seksi ${sec.letter} memiliki halaman detail sendiri: deskripsi kegiatan, cakupan, izin yang dibutuhkan, catatan pajak, harga pengurusan, dan FAQ.`],
    };

    // Distribusi risiko nyata dari member
    const riskMap = new Map<string, number>();
    for (const m of members) riskMap.set(m.riskLabel, (riskMap.get(m.riskLabel) ?? 0) + 1);
    const riskSpread = [...riskMap.entries()].map(([label, count]) => ({ label, count }));
    const spreadText = riskSpread
      .sort((x, y) => y.count - x.count)
      .map((r) => `${r.count} kode ${r.label.toLowerCase()}`)
      .join(", ");

    pages.push({
      slug,
      id: sec.id,
      name: sec.name,
      letter: sec.letter,
      icon: sec.icon,
      title: `KBLI Seksi ${sec.letter} ${sec.name} ${CURRENT_YEAR} — ${members.length} Kode, Izin & Biayanya`,
      h1: `Kode KBLI Seksi ${sec.letter} — ${sec.name}`,
      metaDesc: `Daftar lengkap ${members.length} kode KBLI Seksi ${sec.letter} (${sec.officialName}) KBLI 2025: risiko, izin, pajak & biaya pengurusan mulai ${rupiah(PRICE_TIERS.rendah.price)} — di bawah harga konsultan lain (survei ${BENCH_SURVEI_BULAN}). Cari kode usaha Anda di sini.`,
      intro: narrative.intro,
      longDesc: [
        ...narrative.long,
        `Distribusi risiko di seksi ini: ${spreadText}. Skala risiko menentukan perizinan & biaya: risiko rendah cukup NIB (mulai ${rupiah(PRICE_TIERS.rendah.price)}), menengah rendah mulai ${rupiah(PRICE_TIERS["menengah-rendah"].price)}, menengah tinggi mulai ${rupiah(PRICE_TIERS["menengah-tinggi"].price)}, dan risiko tinggi mulai ${rupiah(PRICE_TIERS.tinggi.price)} — seluruhnya diposisikan di bawah kisaran jasa konsultan lain hasil survei ${BENCH_SURVEI_BULAN} (metodologi di /kbli/benchmark-harga).`,
      ],
      members: members.map((m) => ({ code: m.code, slug: m.slug, title: m.h1, riskLabel: m.riskLabel })),
      riskSpread,
      relatedServices: SECTION_SERVICES[sec.id] ?? [{ slug: "nib", title: "NIB & OSS-RBA" }],
      faq: [
        {
          q: `Kode KBLI Seksi ${sec.letter} mana yang paling ramah UMKM?`,
          a: `Kode berisiko rendah adalah yang paling ramah — cukup NIB dengan pernyataan mandiri via OSS-RBA (mulai Rp 350 ribu, terbit 1–2 hari kerja), tanpa verifikasi tambahan. Gunakan pencarian di halaman ini dan periksa label risiko pada tiap kode.`,
        },
        {
          q: `Apakah satu usaha bisa punya beberapa KBLI di seksi ini sekaligus?`,
          a: `Ya — satu NIB dapat mencakup hingga banyak kode KBLI sesuai aktivitas nyata usaha Anda. Pemetaan KBLI yang tepat sejak awal penting: salah KBLI berarti mengulang proses. Kami bantu memetakannya di konsultasi gratis.`,
        },
        {
          q: `Berapa biaya pengurusan kode KBLI di Seksi ${sec.letter}?`,
          a: `Tergantung tingkat risiko kodenya: risiko rendah mulai ${rupiah(PRICE_TIERS.rendah.price)} (1–2 hari kerja), menengah rendah mulai ${rupiah(PRICE_TIERS["menengah-rendah"].price)} (3–7 hari), menengah tinggi mulai ${rupiah(PRICE_TIERS["menengah-tinggi"].price)} (10–20 hari), dan risiko tinggi mulai ${rupiah(PRICE_TIERS.tinggi.price)} (20–40 hari) — semuanya di bawah kisaran jasa konsultan lain hasil survei ${BENCH_SURVEI_BULAN} (tabel & sumber: /kbli/benchmark-harga). Semua paket bergaransi — terbit atau biaya jasa kembali 100%.`,
        },
        {
          q: `Apakah harga PusatPerizinan.com benar-benar di bawah konsultan lain?`,
          a: `Ya — dan kami tampilkan pembandingnya secara terbuka. Survei ${BENCH_SURVEI_BULAN} kami atas penyedia jasa perizinan nasional menunjukkan kisaran Rp 800 ribu–Rp 25 juta tergantung jalur; harga kami per tingkat risiko diposisikan 22–56% di bawah batas bawah kisaran itu, tetapi tetap di atas level freelancer marketplace agar kualitas & garansi terjaga. Perbandingan per layanan beserta tautan sumber tersedia di /kbli/benchmark-harga.`,
        },
        {
          q: `Bagaimana cara mengurus NIB untuk kegiatan di Seksi ${sec.letter}?`,
          a: `Via OSS-RBA: siapkan NIK, NPWP, dan data usaha — NIB terbit cepat untuk kegiatan berisiko rendah. Untuk kegiatan menengah-tinggi, sertifikat standar/izin menyusul sesuai risiko. Tim kami bisa mengurus penuh — Anda cukup siapkan dokumen dasar.`,
        },
      ],
      keywords: [
        `kbli seksi ${sec.letter}`,
        `kbli ${sec.name.toLowerCase()}`,
        `daftar kbli ${sec.name.toLowerCase()} 2025`,
        `kbli bidang ${sec.letter} ${CURRENT_YEAR}`,
        `izin usaha ${sec.name.toLowerCase()}`,
      ],
    });
  }
  return pages;
}

export const KBLI_CATEGORY_PAGES: KbliCategoryPage[] = buildKbliCategoryPages();

export function getKbliCategoryPage(slug: string): KbliCategoryPage | undefined {
  const page = KBLI_CATEGORY_PAGES.find((p) => p.slug === slug);
  if (page) return page;
  // Kompatibilitas URL kategori versi lama (KBLI 2020) → seksi 2025
  const legacyId = slug.replace(/^kategori\//, "");
  const targetId = LEGACY_CATEGORY_ALIAS[legacyId];
  if (targetId) return KBLI_CATEGORY_PAGES.find((p) => p.id === targetId);
  return undefined;
}

// Ekspos untuk halaman index & browser: 21 seksi resmi + total kode
export const KBLI_CATEGORIES: KbliCategoryMeta[] = SECTION_2025.map(({ id, letter, name, icon }) => ({ id, letter, name, icon }));
export const KBLI_TOTAL = KBLI2025_TOTAL;
export { KBLI2025_SECTIONS };
/** v1.44.0 (Task 75): ekspos metadata seksi + pemetaan seksi→layanan
 * untuk merger katalog (scripts/dump-slug-sets.ts) tanpa duplikasi data. */
export { SECTION_2025, SECTION_SERVICES };

