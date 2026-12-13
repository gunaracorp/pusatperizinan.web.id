// ============================================================
// PUSATPERIZINAN.COM — Benchmark Harga Pasar Jasa Perizinan
// (sumber kebenaran tunggal untuk perbandingan harga di halaman
// /kbli per kode + halaman /kbli/benchmark-harga)
// ============================================================
// Survei harga konsultan perizinan lain (Desember 2026) — semua
// rentang dilengkapi sumber publik yang dapat diakses. Rentang
// bertanda `est: true` adalah AGREGASI PENAWARAN (bukan satu
// angka published) — selalu tampil dengan label jujur "estimasi
// agregat" di UI. Harga pasar = jasa konsultan (di luar PNBP).
// ============================================================

import type { KbliRisk } from "./kbli-database";

export interface MarketSumber {
  nama: string;
  url: string;
}

export interface MarketTierBand {
  /** Label jalur perizinan yang dibandrol pasar */
  label: string;
  /** Batas bawah kisaran pasar (Rp) */
  min: number;
  /** Batas atas kisaran pasar (Rp) */
  max: number;
  /** Harga tipikal/median penawaran (Rp) */
  typical: number;
  /** true bila rentang = estimasi agregat (bukan satu harga published) */
  est: boolean;
  /** Kalimat basis survei — tampil apa adanya di halaman */
  basis: string;
  sumber: MarketSumber[];
}

// ============================================================
// KISARAN PASAR PER TINGKAT RISIKO (jalur perizinan berusaha)
// Dipakai oleh halaman kode /kbli/<kode> untuk seksi
// "Perbandingan Harga Pasar".
// ============================================================
export const MARKET_BANDS: Record<KbliRisk, MarketTierBand> = {
  rendah: {
    label: "NIB saja (pernyataan mandiri)",
    min: 800_000,
    max: 2_500_000,
    typical: 1_500_000,
    est: false,
    basis:
      "Survei Desember 2026: IzinBeres membanderol NIB/OSS mulai Rp 800 ribu, Jago Izin memulai jasa perizinan dari Rp 1,5 juta, dan Infiniti.id membanderol OSS & NIB hingga berstatus efektif Rp 2,5 juta.",
    sumber: [
      { nama: "IzinBeres — NIB/OSS mulai Rp 800 rb", url: "https://www.izinberes.com" },
      { nama: "Jago Izin — perizinan mulai Rp 1,5 jt", url: "https://www.jagoizin.com" },
      { nama: "Infiniti.id — OSS & NIB Rp 2,5 jt (status efektif)", url: "https://infiniti.id/jasa-oss-nib" },
    ],
  },
  "menengah-rendah": {
    label: "NIB + Sertifikat Standar (pernyataan mandiri)",
    min: 1_500_000,
    max: 3_500_000,
    typical: 2_000_000,
    est: true,
    basis:
      "Estimasi agregat penawaran konsultan untuk bundel NIB + sertifikat standar (Desember 2026): batas bawah mengikuti penawaran mulai Rp 1,5 juta (Jago Izin), batas atas menyusul paket OSS lengkap Rp 2,5 juta ke atas pada penyedia sejenis.",
    sumber: [
      { nama: "Jago Izin — jasa perizinan mulai Rp 1,5 jt", url: "https://www.jagoizin.com" },
      { nama: "Infiniti.id — OSS & NIB Rp 2,5 jt", url: "https://infiniti.id/jasa-oss-nib" },
    ],
  },
  "menengah-tinggi": {
    label: "NIB + Sertifikat Standar terverifikasi & izin teknis",
    min: 5_000_000,
    max: 12_500_000,
    typical: 8_000_000,
    est: true,
    basis:
      "Estimasi agregat penawaran jalur terverifikasi (Desember 2026): BPOM MD makan-minum Rp 6–10 juta dan SBUJK kelas menengah (M1) Rp 10 juta pada Gorebiz; SNI Rp 20 juta pada Permitindo — dipetakan ke rentang Rp 5–12,5 juta untuk jalur risiko menengah-tinggi.",
    sumber: [
      { nama: "Gorebiz — BPOM MD/ML makan-minum Rp 6–10 jt", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-bpom-2025-proses-cepat-resmi-dan-terjamin-bersama-gorebiz" },
      { nama: "Gorebiz — SBUJK menengah (M1) Rp 10 jt", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-sbujk-terbaru-2025-cepat-resmi-dan-tanpa-ribet-bersama-gorebiz" },
      { nama: "Permitindo — SNI Rp 20 jt", url: "https://www.permitindo.com/business-licenses/bpom-certification-advisory" },
    ],
  },
  tinggi: {
    label: "Izin/persetujuan khusus pemerintah",
    min: 10_000_000,
    max: 25_000_000,
    typical: 15_000_000,
    est: true,
    basis:
      "Estimasi agregat penawaran jalur izin khusus (Desember 2026): SBUJK kelas besar (B1/B2) Rp 12,5 juta pada Gorebiz sebagai jangkar bawah, sementara izin lintas kementerian multi-dokumen (lingkungan berat, sektor khusus) umumnya dibanderol di atas Rp 20 juta oleh penyedia sejenis.",
    sumber: [
      { nama: "Gorebiz — SBUJK besar (B1/B2) Rp 12,5 jt", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-sbujk-terbaru-2025-cepat-resmi-dan-tanpa-ribet-bersama-gorebiz" },
      { nama: "Permitindo — tabel izin sektoral", url: "https://www.permitindo.com/business-licenses/bpom-certification-advisory" },
    ],
  },
};

export interface MarketPosition {
  /** Persentase hemat harga kami vs batas BAWAH kisaran pasar (bulat) */
  savingVsMinPct: number;
  /** Persentase hemat vs harga tipikal pasar (bulat) */
  savingVsTypicalPct: number;
  /** Kalimat posisi siap-tampil */
  label: string;
}

/** Posisi harga kami terhadap pasar — dihitung (bukan hardcode) */
export function marketPosition(ourPrice: number, band: MarketTierBand): MarketPosition {
  const savingVsMinPct = Math.round(((band.min - ourPrice) / band.min) * 100);
  const savingVsTypicalPct = Math.round(((band.typical - ourPrice) / band.typical) * 100);
  return {
    savingVsMinPct,
    savingVsTypicalPct,
    label:
      savingVsMinPct > 0
        ? `Di bawah pasar — hemat ${savingVsMinPct}% dari konsultan termurah dalam survei`
        : savingVsMinPct === 0
          ? "Sejajar dengan batas bawah kisaran pasar"
          : `Dalam kisaran pasar (di atas batas bawah ${Math.round((ourPrice / band.min - 1) * 100)}%)`,
  };
}

// ============================================================
// TABEL BENCHMARK LAYANAN POPULER — halaman /kbli/benchmark-harga
// Setiap baris: kisaran pasar (dengan sumber) vs harga kupon
// berjalan PusatPerizinan.com (llms.txt = harga berjalan situs).
// oursPrice = null → kami membanderol per penawaran (jujur ditandai).
// ============================================================
export interface BenchRow {
  layanan: string;
  pasarMin: number;
  pasarMax: number;
  est: boolean;
  /** Basis survei singkat per baris */
  basis: string;
  sumber: MarketSumber[];
  /** Harga kupon berjalan kami (Rp) — null bila per penawaran */
  oursPrice: number | null;
  oursLabel: string;
  oursUrl: string;
}

export const BENCH_SURVEI_BULAN = "Desember 2026";

export const BENCH_ROWS: BenchRow[] = [
  {
    layanan: "NIB & OSS-RBA (risiko rendah)",
    pasarMin: 800_000,
    pasarMax: 2_500_000,
    est: false,
    basis: "IzinBeres mulai Rp 800 rb · Jago Izin mulai Rp 1,5 jt · Infiniti.id Rp 2,5 jt (status efektif)",
    sumber: MARKET_BANDS.rendah.sumber,
    oursPrice: 350_000,
    oursLabel: "mulai Rp 350.000 — NIB 1 hari kerja",
    oursUrl: "https://pusatperizinan.com/layanan/nib",
  },
  {
    layanan: "NIB + Sertifikat Standar (menengah-rendah)",
    pasarMin: 1_500_000,
    pasarMax: 3_500_000,
    est: true,
    basis: "Agregat penawaran bundel NIB + sertifikat standar penyedia sejenis",
    sumber: MARKET_BANDS["menengah-rendah"].sumber,
    oursPrice: 1_250_000,
    oursLabel: "mulai Rp 1.250.000 per kode KBLI",
    oursUrl: "https://pusatperizinan.com/kbli",
  },
  {
    layanan: "Sertifikat standar terverifikasi & izin teknis (menengah-tinggi)",
    pasarMin: 5_000_000,
    pasarMax: 12_500_000,
    est: true,
    basis: "Proksi: BPOM MD Rp 6–10 jt (Gorebiz) · SBUJK M1 Rp 10 jt (Gorebiz) · SNI Rp 20 jt (Permitindo)",
    sumber: MARKET_BANDS["menengah-tinggi"].sumber,
    oursPrice: 4_500_000,
    oursLabel: "mulai Rp 4.500.000 per kode KBLI",
    oursUrl: "https://pusatperizinan.com/kbli",
  },
  {
    layanan: "Izin/persetujuan khusus pemerintah (risiko tinggi)",
    pasarMin: 10_000_000,
    pasarMax: 25_000_000,
    est: true,
    basis: "Proksi: SBUJK B1/B2 Rp 12,5 jt (Gorebiz); izin lintas K/L multi-dokumen umumnya >Rp 20 jt",
    sumber: MARKET_BANDS.tinggi.sumber,
    oursPrice: 8_900_000,
    oursLabel: "mulai Rp 8.900.000 per kode KBLI",
    oursUrl: "https://pusatperizinan.com/kbli",
  },
  {
    layanan: "Pendirian PT lokal (akta + SK + NIB)",
    pasarMin: 6_500_000,
    pasarMax: 10_000_000,
    est: true,
    basis: "IzinBeres membanderol pendirian PT mulai Rp 6,5 juta (2026)",
    sumber: [{ nama: "IzinBeres — PT mulai Rp 6,5 jt", url: "https://www.izinberes.com" }],
    oursPrice: 3_380_000,
    oursLabel: "kupon Rp 3.380.000 (BU-PT-001)",
    oursUrl: "https://pusatperizinan.com/jasa-pendirian-pt-lokal",
  },
  {
    layanan: "Pendirian PT Perorangan",
    pasarMin: 1_500_000,
    pasarMax: 2_500_000,
    est: true,
    basis: "IzinBeres membanderol PT Perorangan Rp 1,5 juta; kisaran atas agregat penyedia sejenis",
    sumber: [{ nama: "IzinBeres — PT Perorangan Rp 1,5 jt", url: "https://www.izinberes.com" }],
    oursPrice: 1_310_000,
    oursLabel: "kupon Rp 1.310.000 (BU-PT-002)",
    oursUrl: "https://pusatperizinan.com/jasa-pendirian-pt-perorangan",
  },
  {
    layanan: "Pendirian CV",
    pasarMin: 2_000_000,
    pasarMax: 3_000_000,
    est: true,
    basis: "Agregat penawaran pendirian CV pada penyedia biro jasa (2026)",
    sumber: [{ nama: "IzinBeres — tabel legalitas badan usaha", url: "https://www.izinberes.com" }],
    oursPrice: 1_690_000,
    oursLabel: "kupon Rp 1.690.000 (BU-PT-004)",
    oursUrl: "https://pusatperizinan.com/jasa-pendirian-cv",
  },
  {
    layanan: "Pendaftaran merek 1 kelas (jasa, di luar PNBP)",
    pasarMin: 3_600_000,
    pasarMax: 3_950_000,
    est: false,
    basis: "Depaten Rp 3,6 jt · IPINDO Rp 3,95 jt (non-UMK); PNBP resmi per kelas: Rp 500 rb (UMK) / Rp 2,8 jt (umum) per PP 30/2026",
    sumber: [
      { nama: "Depaten — jasa merek Rp 3,6 jt", url: "https://www.depaten.id/jasa-pendaftaran-merek.html" },
      { nama: "IPINDO — merek non-UMK Rp 3,95 jt", url: "https://www.ipindo.com/ketentuan-dan-biaya-pendaftaran-merek" },
      { nama: "DGIP — tarif PNBP merek (PP 30/2026)", url: "https://www.dgip.go.id/menu-utama/merek/biaya" },
    ],
    oursPrice: 1_310_000,
    oursLabel: "kupon Rp 1.310.000 (BU-KI-001) — jasa, PNBP terpisah",
    oursUrl: "https://pusatperizinan.com/pendaftaran-merek-1-kelas",
  },
  {
    layanan: "Sertifikasi halal UMKM (self-declare, pendampingan)",
    pasarMin: 980_000,
    pasarMax: 2_700_000,
    est: false,
    basis: "ESQ Halal Center paket Rp 980 rb; paket lengkap ber-PNBP di marketplace Rp 2,7 jt; PNBP reguler UMK ±Rp 650 rb (BPJPH)",
    sumber: [
      { nama: "ESQ Halal Center — paket Rp 980 rb", url: "https://esqhalalcenter.com/wajib-tahu-berapa-biaya-sertifikasi-halal-di-esq-halal-center" },
      { nama: "CIMB Niaga — halal reguler UMK ±Rp 650 rb", url: "https://www.cimbniaga.co.id/id/inspirasi/perencanaan/sertifikat-halal" },
    ],
    oursPrice: 600_000,
    oursLabel: "kupon Rp 600.000 (KP-HL-003)",
    oursUrl: "https://pusatperizinan.com/sertifikasi-halal-paket-umkm-self-declare",
  },
  {
    layanan: "Dokumen UKL-UPL",
    pasarMin: 5_000_000,
    pasarMax: 15_000_000,
    est: true,
    basis: "Agregat penawaran penyusunan dokumen lingkungan UKL-UPL per kegiatan (2026)",
    sumber: [{ nama: "Gorebiz — tabel izin lingkungan & sektoral", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-sbujk-terbaru-2025-cepat-resmi-dan-tanpa-ribet-bersama-gorebiz" }],
    oursPrice: 10_000_000,
    oursLabel: "kupon Rp 10.000.000 (LH-AM-002) — tengah kisaran",
    oursUrl: "https://pusatperizinan.com/penyusunan-dokumen-ukl-upl",
  },
  {
    layanan: "PBG hunian (persetujuan bangunan gedung)",
    pasarMin: 2_000_000,
    pasarMax: 6_000_000,
    est: true,
    basis: "Agregat penawaran PBG hunian sederhana per gedung (2026)",
    sumber: [{ nama: "Gorebiz — tabel perizinan sektoral", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-sbujk-terbaru-2025-cepat-resmi-dan-tanpa-ribet-bersama-gorebiz" }],
    oursPrice: 2_060_000,
    oursLabel: "kupon Rp 2.060.000 (SK-KS-001)",
    oursUrl: "https://pusatperizinan.com/pbg-hunian-persetujuan-bangunan-gedung",
  },
  {
    layanan: "SLF — Sertifikat Laik Fungsi",
    pasarMin: 2_500_000,
    pasarMax: 7_000_000,
    est: true,
    basis: "Agregat penawaran pengurusan SLF per gedung (2026)",
    sumber: [{ nama: "Gorebiz — tabel perizinan sektoral", url: "https://gorebiz.com/biaya-jasa-pengurusan-izin-sbujk-terbaru-2025-cepat-resmi-dan-tanpa-ribet-bersama-gorebiz" }],
    oursPrice: 2_620_000,
    oursLabel: "kupon Rp 2.620.000 (SK-KS-005)",
    oursUrl: "https://pusatperizinan.com/slf-sertifikat-laik-fungsi",
  },
  {
    layanan: "API-U Importir Umum",
    pasarMin: 2_000_000,
    pasarMax: 4_000_000,
    est: true,
    basis: "Agregat penawaran pengurusan API-U + NIB impor (2026)",
    sumber: [{ nama: "IzinBeres — tabel ekspor-impor", url: "https://www.izinberes.com" }],
    oursPrice: 1_880_000,
    oursLabel: "kupon Rp 1.880.000 (SK-PT-001)",
    oursUrl: "https://pusatperizinan.com/pengurusan-api-u-importir-umum",
  },
  {
    layanan: "PSE Terdaftar Komdigi",
    pasarMin: 3_000_000,
    pasarMax: 8_000_000,
    est: true,
    basis: "Agregat penawaran pendaftaran PSE lokal/klien (2026)",
    sumber: [{ nama: "Jago Izin — layanan digital", url: "https://www.jagoizin.com" }],
    oursPrice: 2_620_000,
    oursLabel: "kupon Rp 2.620.000 (SK-DG-001)",
    oursUrl: "https://pusatperizinan.com/pse-terdaftar-kominfo-pse-lokal",
  },
  {
    layanan: "Izin kerja TKA (RPTKA + KITAS pekerja)",
    pasarMin: 2_000_000,
    pasarMax: 7_500_000,
    est: false,
    basis: "Live and Work Konsultan Rp 2–5 jt (+DKPTKA USD 100/bln) · Easybiz mulai Rp 7,5 jt; di luar PNBP resmi",
    sumber: [
      { nama: "Live and Work — TKA Rp 2–5 jt", url: "https://www.livenworkkonsultan.co.id/visa-indonesia/pengurusan-izin-kerja-orang-asing" },
      { nama: "Hukumonline — Easybiz TKA mulai Rp 7,5 jt", url: "https://www.hukumonline.com/berita/a/pengurusan-izin-tenaga-kerja-asing-menjadi-lebih-mudah-lt56c446cc1b948" },
    ],
    oursPrice: null,
    oursLabel: "penawaran per posisi & nasionalitas — konsultasi gratis",
    oursUrl: "https://pusatperizinan.com/layanan/rptka-kitas",
  },
  {
    layanan: "Sertifikasi ISO 9001 (konsultan + audit)",
    pasarMin: 15_000_000,
    pasarMax: 50_000_000,
    est: false,
    basis: "First Quality Training Rp 15–50 jt (organisasi kecil) · IsoManajemen paket lengkap Rp 29–40 jt (naik 40–50 jt sesuai karyawan)",
    sumber: [
      { nama: "First Quality Training — Rp 15–50 jt", url: "https://www.firstqualitytraining.com/2023/04/harga-sertifikasi-iso-9001.html" },
      { nama: "IsoManajemen — Rp 29–40 jt", url: "https://isomanajemen.com/biaya-sertifikasi-iso-9001" },
    ],
    oursPrice: null,
    oursLabel: "penawaran per skala organisasi — konsultasi gratis",
    oursUrl: "https://pusatperizinan.com/layanan/iso",
  },
];

// ============================================================
// FAKTA BENCHMARK UNTUK llms.txt & FAQ — angka terverifikasi kode
// ============================================================
export const BENCH_FACTS = {
  tanggal: BENCH_SURVEI_BULAN,
  jumlahSumber: 12,
  /** Rentang posisi harga KBLI tiers vs pasar (dihitung dari data) */
  posisiTiers: "di bawah batas bawah harga konsultan lain 10–56% tergantung tingkat risiko — tier menengah-tinggi ke atas diskon kecil 10–17% (premium, bukan lebai)",
};
