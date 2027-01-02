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
export const APP_VERSION = "1.8.0";
/** Nama rilis berjalan. */
export const RELEASE_NAME = "Wajah Baru — Branding PusatPerizinan.com di Login & Halaman Error";
/** Tanggal rilis berjalan (WIB — Asia/Jakarta). */
export const RELEASE_DATE = "2027-01-02";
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
    version: "1.8.0",
    date: "2027-01-02",
    type: "minor",
    name: "Wajah Baru — Branding PusatPerizinan.com di Login & Halaman Error",
    taskId: "126",
    highlights: [
      "MANDAT OWNER (”tolong brandingkan pasang gambar diatas … gambar resepsionis untuk di pasang login, gambar kedua terserah”): halaman login berformat dua panel — foto lobi/resepsionis PusatPerizinan.com sebagai panel kiri di layar lebar (baner atas di ponsel) dengan blok brand (logo, PUSATPERIZINAN.COM · Licensing Consultancy Services · PT. Top Konsultan Internasional — Since 2009) dan tirai gelap agar teks terbaca; formulir di panel kanan.",
      "Foto kedua (fasad kantor dengan papan nama) menjadi latar berbranding halaman 404, 500, dan global-error (global-error memakai <img> polos agar tetap tampil tanpa optimizer).",
      "Aset: public/brand/resepsionis.webp (5000×3333 JPG 893 KB → 2000×1333 WebP 152 KB) dan public/brand/kantor-fasad.webp (2000×1333 JPG 534 KB → 1800×1200 WebP 201 KB), dioptimasi dengan sharp; gambar dimuat lewat next/image responsif (sizes) — satu unduhan per perangkat. Seluruh perilaku login v1.6.1 tetap (fokus di username, password dikosongkan setelah gagal)."
    ],
  },
  {
    version: "1.7.1",
    date: "2027-01-02",
    type: "patch",
    name: "Petunjuk Jelas — Sebab Kegagalan Login & Pemeriksaan Kesehatan",
    taskId: "125",
    highlights: [
      "Latar: pemilik tidak bisa login di situs produksi (masih menjalankan v1.3.1 di Vercel) dan hanya melihat 'Request tidak valid' — pesan generik yang menyembunyikan kegagalan server (basis data tidak terjangkau / ADMIN_SECRET belum diisi).",
      "POST /api/admin/auth kini menjelaskan sebab: basis data → 503 dgn kode DB_NOT_CONFIGURED / DB_SCHEMA_MISSING / DB_UNREACHABLE; ADMIN_SECRET tidak valid → 500 ADMIN_SECRET_INVALID; body tidak terbaca → 400 BODY_UNREADABLE. Nilai rahasia tidak pernah dikembalikan.",
      "API baru GET /api/health (publik, no-store): status basis data & ADMIN_SECRET dalam kata status + hint perbaikan + versi — satu alamat untuk mendiagnosis deployment tanpa membuka log. QA: ketiga mode kegagalan disimulasikan lokal (DB dihentikan, schema kosong, secret pendek)."
    ],
  },
  {
    version: "1.7.0",
    date: "2027-01-02",
    type: "minor",
    name: "Kunci Bawaan — Password Bootstrap untuk Instalasi Baru",
    taskId: "124",
    highlights: [
      "MANDAT OWNER (setelah dijelaskan risikonya): password BAWAAN B3rk@h165165 kembali tersimpan di kode sebagai DEFAULT_SEED_PASSWORD — dipakai HANYA saat tabel AdminUser kosong (instalasi baru) dan akun tersebut tidak punya entri di env ADMIN_SEED_PASSWORDS. Akun yang SUDAH ADA di database produksi TIDAK berubah.",
      "Urutan prioritas: (1) env ADMIN_SEED_PASSWORDS per akun (minimal 8 karakter) → (2) password bawaan. Jalur 'password acak kripto' dari Task 77 digantikan password bawaan; peringatan [ADMIN-SEED] tercetak di log server tanpa mencetak nilai passwordnya.",
      "Repo ini PUBLIK — password bawaan hukumnya TERKETAHUI: wajib diganti setelah login pertama (OWNER → Pengguna, atau Profil Saya); produksi dianjurkan menetapkan ADMIN_SEED_PASSWORDS agar password bawaan tidak pernah terpakai. QA: instalasi baru diverifikasi end-to-end (6 akun login dengan password bawaan; akun dengan env memakai nilai env)."
    ],
  },
  {
    version: "1.6.1",
    date: "2027-01-02",
    type: "patch",
    name: "Gembok Hidup — Sesi Ikut Basis Data, Gerbang Login Keras & Penyegaran Dependensi",
    taskId: "123",
    highlights: [
      "Audit menyeluruh gerbang login atas permintaan owner (\"test login ... pastikan tidak ada bug satupun\"): BUG KRITIS 'sesi beku' — peran & nama tersimpan di token dan hanya isActive yang dicek ulang, sehingga akun yang diturunkan/dinaikkan OWNER masih memakai hak LAMA di sesi berjalan sampai 12 jam; kini identitas & PERAN dibaca dari basis data pada setiap request (perubahan peran berlaku seketika, peran tak dikenal → sesi gugur).",
      "Pengerasan /api/admin/auth: request mutasi lintas-situs ditolak 403 (login CSRF lewat fetch no-cors text/plain — terbukti diterima sebelumnya), durasi 'user tak dikenal' dipersamakan dgn 'password salah' lewat scrypt umpan (anti enumerasi timing 4 ms vs 35 ms), karakter kontrol dibersihkan, batas masukan 120/512 karakter, kegagalan basis data dilaporkan 503 (bukan 400 'request tidak valid'), seluruh API admin Cache-Control: no-store.",
      "FIX UI: tombol 'Keluar' di sidebar desktop tidak terjangkau pada viewport < ±1.190 px (sidebar sticky h-screen tanpa gulir → footer terdorong ke y≈1.112) sehingga staf laptop TIDAK BISA LOGOUT; nav kini menggulir sendiri. Fokus awal login pindah ke kolom username (sebelumnya password); kolom password dikosongkan & difokuskan ulang setelah gagal. Dependensi: Next.js 16.5.2 → 16.5.3, sharp 0.35, @types, radix-ui/sentry/react-query dkk dalam rentang semver; allowScripts disinkronkan (npm kini menegakkannya). Prisma DIPERTAHANKAN di 8.0.0-rc (RC → stabil = rantai migrasi 10 langkah dgn skrip di DB produksi — lihat STATE §2). QA: smoke login baru npm run test:login 79 PASS/0 FAIL."
    ],
  },
  {
    version: "1.6.0",
    date: "2027-01-01",
    type: "minor",
    name: "Menara Kendali — Kokpit Keuangan, Kalender, Jejak Audit & Manajemen Akun",
    taskId: "122",
    highlights: [
      "Atas permintaan owner (\"maksimalkan websiteku dengan fitur-fitur AdminLTE v4 & Gentelella\"): widget klasik kedua template admin itu diadaptasi ke React + Tailwind TANPA Bootstrap/jQuery, dengan tema gelap Mission Control — Small Box, Callout, Timeline, Stepper, kartu keuangan, kalender, manajemen pengguna, invoice, halaman error.",
      "Mission Control +4 tab (14 → 18): panel Keuangan & Operasional di overview (6 Small Box + grafik pendapatan 30 hari + 'Perlu Keputusan' + 'Pesanan Berjalan' dgn Stepper yang dihitung server, logika sama dgn portal klien v1.86.0) · tab Kalender (kisi bulanan, 14 hari ke depan, hitungan konsultasi/cuti/kedaluwarsa/gajian) · tab Jejak Audit (saringan lengkap, Linimasa/Tabel, diff, ekspor CSV) · tab Pengguna (OWNER mengelola akun staf); tab Refund kini punya layar — API-nya ada sejak Task 75/78 tetapi pengajuan nasabah belum pernah bisa diputus dari UI.",
      "Profil Saya (ubah nama & ganti password sendiri, password lama wajib benar) + invoice siap cetak /admin/invoice/[orderNo] (kertas putih, stempel LUNAS/BELUM DIBAYAR jujur, catatan internal staf tersembunyi saat dicetak, PDF 1 halaman) + tombol invoice di setiap baris tabel Pesanan + halaman 404/500/global-error bergaya dashboard.",
      "Keamanan: anti-terkunci (OWNER tak bisa menonaktifkan/menurunkan peran akun sendiri → 400), password minimal 10 karakter & harus berbeda, sandi tak pernah masuk AuditLog, data rekening/identitas refund tersamar sampai sengaja ditampilkan, data HRIS di Kalender hanya untuk OWNER/ADMIN/MANAGER. Next.js 16.4.1 → 16.5.2 (build lama dihentikan SecurityFatalError). FIX: webhook ke situs publik memakai https://pusatperizinan.com (bukan www — redirect 301 mengubah POST menjadi GET → 405); tombol aksi tabel Pesanan yang tampil kotak putih dgn ikon nyaris tak terlihat kini berlatar gelap. Kontrak skema TIDAK berubah (38 model, byte-identik dgn repo saudara)."
    ],
  },
  {
    version: "1.5.0",
    date: "2026-12-18",
    type: "minor",
    name: "Company OS Fase 2 — ERP Payroll & Keuangan Internal",
    taskId: "101",
    highlights: [
      "ROADMAP-99 langkah 101 (FASE 13) HIDUP di dashboard: tab 'ERP · Payroll' (role OWNER/ADMIN/MANAGER) — penggajian bulanan + slip gaji per karyawan, komisi afiliasi (langkah 77) & bonus tim, biaya operasional internal, laporan arus kas keluar bulanan — TERPISAH TEGAS dari metrik revenue klien (langkah 67) agar margin operasional terlihat jujur.",
      "API /api/admin/payroll (GET ringkasan+periode+biaya+arus kas & detail ?periode=, POST jenis periode/slip-generate/biaya, PATCH jenis periode APPROVE/PAID + slip + biaya, DELETE periode DRAFT/biaya) — RBAC hasRole server-side (pola Task 78) + AuditLog tiap tulis; total slip dihitung SERVER (pokok + bonus + komisi − potongan, tak pernah dari client); siklus periode FORWARD-ONLY DRAFT → APPROVED → PAID dan terkunci setelah dibayar (edit slip 409, delete arsip 409).",
      "Fitur panel: 5 kartu (karyawan aktif, periode berjalan, gaji dibayar bulan ini, biaya ops bulan ini, arus keluar tahun ini) · tabel 24 periode terakhir · detail slip dgn edit bonus/komisi/potongan (hanya DRAFT) · generate slip idempoten dari karyawan AKTIF (gaji pokok di-snapshot dari HRIS field salaryBase; no slip PS-<tahun>-<bulan>-NNN berurut; catatan otomatis bila gaji belum di-set) · catat/edit/hapus biaya 8 kategori dgn tautan bukti · arus kas 12 bulan (gaji PAID + biaya internal) · ekspor CSV slip.",
      "Kontrak skema: contract.prisma +3 model Payroll (PayrollPeriod @@unique year+month, Payslip @@unique period+employee + slipNo unique, InternalExpense) 35 → 38 model — byte-identik dgn repo saudara (hash-gate pola Task 77); facade db.ts +3 delegasi + 2 field tanggal; QA: smoke E2E baru scripts/smoke-payroll.mjs 47 PASS/0 FAIL (RBAC 401, duplikat periode 409, generate idempoten, snapshot gaji, total server, kunci pasca-APPROVED, PAID forward-only, biaya validasi, arus kas, audit, cascade cleanup) + tsc 0 + eslint 0 + E2E browser: login → tab Payroll → dialog buat periode → tabel DRAFT → detail → hapus DRAFT → console bersih.",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-18",
    type: "minor",
    name: "Company OS Fase 1 — ERP HRIS & Organisasi",
    taskId: "100",
    highlights: [
      "ROADMAP-99 langkah 100 (FASE 13 'ERP & CRM Seluruh Karyawan') MULAI HIDUP di dashboard: tab 'ERP · HRIS' (role OWNER/ADMIN/MANAGER) — master data karyawan (profil, kontrak PKWT/PKWTT/PERCOBAAN/MAGANG/PROYEK, jabatan, divisi/tim), absensi & cuti, arsip dokumen kepegawaian — patuh UU 13/2003 + UU PDP 27/2022.",
      "API /api/admin/hris (GET ringkasan+daftar, POST tambah, PATCH update) + /api/admin/hris/aktivitas (GET log gabungan, POST absensi/cuti/dokumen, PATCH keputusan cuti) — RBAC server-side hasRole (pola Task 78), AuditLog di tiap tulis (mandat PP Content OS #9); NIK & NPWP SELALU tersamar (4 karakter + ****) — data pribadi utuh tak pernah keluar dari server.",
      "Fitur panel: 5 kartu ringkasan (aktif, cuti hari ini, kontrak habis ≤30 hari, absensi hari ini, cuti menunggu), search/filter status+divisi, paginasi, ekspor CSV; absensi idempoten (@@unique employee+date); cuti APPROVED mengisi absensi hari cuti otomatis kind=CUTI (idempoten upsert); dokumen ber-tautan + pengingat kedaluwarsa; nomor induk otomatis PPZ-<tahun>-NNN.",
      "Kontrak skema: contract.prisma +4 model ERP HRIS (Employee, AttendanceRecord, LeaveRequest, EmployeeDocument) 30 → 35 model — identik byte dengan repo saudara (hash-gate pola Task 77); facade db.ts ditambah 4 delegasi + 12 field tanggal; QA: smoke E2E scripts/smoke-hris.mjs 28 PASS/0 FAIL (RBAC 401, PDP masking, duplikat 409, absensi idempoten, cuti auto-attendance, cascade cleanup) + tsc 0 + eslint 0 + E2E browser: login → tab HRIS → dialog tambah karyawan → tabel render NIK tersamar → console bersih.",
    ],
  },
  {
    version: "1.3.1",
    date: "2026-12-14",
    type: "patch",
    name: "Guard Sandbox Pulih — ensure-pg.sh Hidup Kembali",
    taskId: "79",
    highlights: [
      "BUG bash nyata diperbaiki: scripts/ensure-pg.sh (guard predev/bootstrap sandbox) patah sintaks sejak Task 78 — baris ADMIN_SEED_PASSWORDS ditambahkan dengan escape backslash-quote di dalam format-string printf single-quote, pasangan quote jadi kacau (bash: unexpected EOF) dan skrip gagal SEBELUM satu baris pun dieksekusi — npm run dev di sandbox ikut mati total. Kini ditulis ulang dengan heredoc yang bebas kelas bug escape kutip.",
      "Koreksi sekalian: komentar stale “skema 14 model” → 30 model (contract.prisma kanonik) dan header file kini menyebut pusatperizinan.web.id (salinan Task 75 dulu memakai judul repo saudara).",
      "Verifikasi: bash -n lolos; skrip dijalankan penuh di sandbox (initdb + start PostgreSQL + .env dipulihkan) dan QA basis kode sebelum commit: tsc --noEmit 0 error, eslint 0 temuan (node_modules lengkap), prisma contract emit OK (30 model).",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-14",
    type: "minor",
    name: "Gerbang Tertutup — RBAC Server-Side Total & Jalur Legacy Mati",
    taskId: "78",
    highlights: [
      "P5 tingkat lanjut ditutup: SEMUA endpoint tulis dashboard (19 endpoint / 27 method tulis, termasuk 17 endpoint / 23 method yang baru digate) kini ber-gate hasRole server-side — dulu 17 endpoint cukup 'sudah login' sehingga role apa pun (mis. EDITOR atau KARYAWAN) bisa mengubah status pesanan, memutus refund, menghapus layanan, dan menyentuh pengaturan notifikasi asal punya cookie valid.",
      "Jalur login legacy ADMIN_PASSWORD DIHAPUS total (fungsi adminPassword, token format lama expiry.hmac, fallback {password} tanpa username) — login kini WAJIB username akun RBAC; UI login menonaktifkan tombol Masuk sampai username terisi; cookie sesi format lama otomatis gugur.",
      "Matriks role mengikuti NAV UI: Pesanan/Refund/Tanda-tangan = OWNER/ADMIN/MANAGER; Konten/Blog/Editorial = OWNER/ADMIN/EDITOR/SEO; Layanan/Kategori = OWNER/ADMIN/EDITOR/CATALOG; Leads/Konsultasi = +KARYAWAN; Checker = OWNER/ADMIN/KARYAWAN; Database = +MANAGER/CATALOG; Notifikasi & alat data demo = OWNER/ADMIN; manajemen Pengguna tetap OWNER.",
      "Konsistensi UI: tombol Isi/Hapus Data Demo disembunyikan untuk role lain (server menolak 403); skrip smoke QA & dokumentasi env disinkron ke login RBAC (ADMIN_USERNAME + ADMIN_PASSWORD = password akun, bukan lagi jalur bypass).",
    ],
  },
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
  adminTabs: 18,
  moRegisters: 17,
  adminRoles: 7,
  apiRoutes: 32,
  prismaModels: 38,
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
