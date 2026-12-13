// ============================================================
// src/lib/version.ts — SINGLE SOURCE OF TRUTH VERSI APLIKASI
// (pusatperizinan.web.id — Mission Control Dashboard)
// ============================================================
// Semua tampilan versi (footer, JSON-LD, /api/version) WAJIB
// membaca dari file ini — dilarang hardcode nomor versi di
// tempat lain. Checklist rilis baru ada di CHANGELOG.md.
//
// Aturan (SemVer 2.0.0): MAJOR = perombakan arah produk /
// breaking change · MINOR = fitur baru · PATCH = bug fix.
// Ritme proyek: 1 task = 1 nomor versi.
//
// NOTE sejarah (Task 76): file ini lahir dari situs publik.
// Sejak dashboard berdiri sendiri (v1.0.0, Task 75), riwayat
// di bawah HANYA mencatat rilis dashboard. Riwayat platform
// bersama (v1.0.0 → v1.44.0 situs publik) tetap terdokumentasi
// di repo saudara gunaracorp/pusatperizinan (CHANGELOG.md).

export const APP_NAME = "PusatPerizinan.web.id — Mission Control";
export const APP_DOMAIN = "pusatperizinan.web.id";
export const APP_TAGLINE =
  "Mission Control PusatPerizinan.com — satu database, dua aplikasi";

/** Versi berjalan — tanpa prefiks "v" (SemVer murni). */
export const APP_VERSION = "1.2.0";
/** Nama rilis berjalan. */
export const RELEASE_NAME = "Sinkron Penuh — Webhook Blog, Batch Revalidate & Nol Kredensial";
/** Tanggal rilis berjalan (WIB — Asia/Jakarta). */
export const RELEASE_DATE = "2026-12-14";
/** Channel rilis: stable | beta | alpha. */
export const RELEASE_CHANNEL = "stable" as const;

export type ReleaseType = "major" | "minor" | "patch";

export interface ReleaseEntry {
  /** SemVer tanpa prefiks "v", mis. "1.1.0". */
  version: string;
  /** Tanggal rilis (WIB). */
  date: string;
  type: ReleaseType;
  /** Nama kode rilis. */
  name: string;
  /** Task ID di WORKLOG.md yang menghasilkan rilis ini. */
  taskId: string;
  /** 1–3 sorotan utama. */
  highlights: string[];
}

/**
 * Riwayat rilis DASHBOARD — urut TERBARU lebih dulu.
 * Sumber: CHANGELOG.md (1:1 dengan WORKLOG.md).
 */
export const RELEASES: ReleaseEntry[] = [
  {
    version: "1.2.0",
    date: "2026-12-14",
    type: "minor",
    name: "Sinkron Penuh — Webhook Blog, Batch Revalidate & Nol Kredensial",
    taskId: "77",
    highlights: [
      "I-03 ditutup: publish/unpublish/hapus blog kini MEMICU webhook revalidate ke situs publik (dulu hanya IndexNow — cache /blog/<slug> di pusatperizinan.com basi sampai ISR 300 s menangkapnya; pengunjung bisa melihat artikel lama/hilang selama ±5 menit).",
      "I-04 ditutup: pingMainRevalidate tidak lagi membuang path ke-51+ secara diam (slice(0,50)) — kini dipecah batch 50 dan SEMUA dikirim; secret kosong & kegagalan fetch dicatat console.warn di log Vercel (dulu ditelan tanpa jejak).",
      "I-01 ditutup: 6 password default TIDAK ada lagi di kode/README — bootstrap via env ADMIN_SEED_PASSWORDS (JSON per akun) atau password acak kripto yang dicetak SEKALI ke log server [ADMIN-SEED]; akun lama di database tidak terpengaruh.",
      "P6: contract.prisma byte-identik dengan repo publik (sha256 299751c7... sama) + CI hash-gate dua arah mencegah drift kontrak database; .gitignore lockfile kini di-commit (build reproducible).",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-13",
    type: "minor",
    name: "Perisai Mission Control — Hardening Keamanan & Sinkronisasi",
    taskId: "76",
    highlights: [
      "FIX KRITIS: gate login /admin kini meng-await verifyToken — sebelumnya Promise selalu truthy sehingga dashboard ter-serve ke pengunjung anonim dan client terjebak reload loop tak berujung.",
      "FIX KRITIS: GET /api/admin/followup dan /api/admin/recovery kini benar-benar menolak akses anonim (401) — sebelumnya antrean berisi PII (nama, WhatsApp, nilai kontrak, link pembayaran) bisa ditarik siapa pun.",
      "Hardening: throttle login anti-brute-force per IP+username (5 gagal / 10 menit → kunci 10 menit, HTTP 429 + Retry-After), scheduler follow-up dimatikan di dashboard (mencegah dobel-kirim pesan pada DB bersama dengan situs publik), next.config dibersihkan dari rewrite/redirect warisan situs publik yang mengarah ke route tidak ada.",
      "Sinkronisasi versi penuh: scripts/ver.json + /api/version diperbaiki dan kini 100% turunan version.ts; .env.example baru (25+ variabel terdokumentasi); 3 tests shell warisan yang merujuk infrastruktur tidak ada dihapus.",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-12-13",
    type: "minor",
    name: "Mission Control Terpisah — RBAC + Master Operations",
    taskId: "75",
    highlights: [
      "Dashboard admin berdiri sendiri di pusatperizinan.web.id (Task 75: pemisahan dari repo situs publik) — SATU database PostgreSQL bersama pusatperizinan.com, sinkron cache via webhook revalidate (fallback ISR 300s).",
      "RBAC 6 akun default (CEO/ADMIN/MANAGER/EDITOR/SEO/KARYAWAN) — scrypt + salt per user, token HMAC-SHA256 cookie httpOnly 12 jam, re-check isActive ke DB tiap request, seed otomatis idempoten saat login pertama.",
      "Master Operations 17 register dari workbook owner (model MoEntry): CRUD + search + filter + ekspor CSV + audit trail; CMS Layanan & Konten terpindah utuh; ping IndexNow + webhook saat layanan terbit.",
    ],
  },
];

/** Entri rilis berjalan (elemen pertama RELEASES). */
export const CURRENT_RELEASE: ReleaseEntry = RELEASES[0];

/** Statistik dashboard yang dikirim /api/version. */
export const PLATFORM_STATS = {
  // Statistik aplikasi dashboard (situs publik punya statistik sendiri
  // di repo saudara — jangan tertukar; lihat TASK 76).
  adminTabs: 12,
  moRegisters: 17,
  adminRoles: 6,
  apiRoutes: 24,
  prismaModels: 30,
  // Statistik platform bersama yang dirujuk komponen warisan landing
  // (tidak dirender di dashboard, tetap dirawat agar build sehat dan
  // angka konsisten dengan situs publik):
  indexedUrls: 11898,
  sitemapSections: 16,
  orderableServices: 1500,
  subscriptionSkus: 6,
  languages: 30,
  aiTools: 5,
  provinces: 38,
} as const;

/** Ringkasan ringkas untuk tampilan footer/chip. */
export function versionLabel(): string {
  return `v${APP_VERSION}`;
}

/** Label panjang, mis. "v1.1.0 — Perisai Mission Control". */
export function versionFullLabel(): string {
  return `v${APP_VERSION} — ${RELEASE_NAME}`;
}

/** Validasi ringan format SemVer (dipakai API untuk sanity check). */
export function isSemVer(v: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(v);
}

/** Rilis berikutnya pada antrean ROADMAP-99 (dinamis, anti-stale). */
export const NEXT_RELEASE_NOTE =
  "Unreleased — antrean ROADMAP-99 (lihat ROADMAP-99.md)";
