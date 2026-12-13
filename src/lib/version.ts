// ============================================================
// src/lib/version.ts — SINGLE SOURCE OF TRUTH VERSI APLIKASI
// ============================================================
// ⭐ Diperkenalkan di v1.4.0 "Version Master" (2026-10-22).
// Semua tampilan versi (footer, JSON-LD, /api/version) WAJIB
// membaca dari file ini — dilarang hardcode nomor versi di
// tempat lain. Checklist rilis baru ada di CHANGELOG.md §
// "Aturan Versioning Proyek Ini".
//
// Aturan (SemVer 2.0.0): MAJOR = perombakan arah produk /
// breaking change · MINOR = fitur baru · PATCH = bug fix.
// Ritme proyek: 1 task = 1 nomor versi.

export const APP_NAME = "PusatPerizinan.com";
export const APP_DOMAIN = "pusatperizinan.com";
export const APP_TAGLINE =
  "Konsultan Perizinan, Perpajakan & Penempatan PMI #1 Indonesia";

/** Versi berjalan — tanpa prefiks "v" (SemVer murni). */
export const APP_VERSION = "1.0.0";
/** Nama rilis berjalan. */
export const RELEASE_NAME = "Mission Control Terpisah — RBAC + Master Operations";
/** Tanggal rilis berjalan (WIB — Asia/Jakarta). */
export const RELEASE_DATE = "2026-12-13";
/** Channel rilis: stable | beta | alpha. */
export const RELEASE_CHANNEL = "stable" as const;

export type ReleaseType = "major" | "minor" | "patch";

export interface ReleaseEntry {
  /** SemVer tanpa prefiks "v", mis. "1.4.0". */
  version: string;
  /** Tanggal rilis (WIB); era fondasi 0.x presisi bulan. */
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
 * Riwayat lengkap 67 rilis — urut TERBARU lebih dulu.
 * Sumber: CHANGELOG.md (1:1 dengan WORKLOG.md).
 */
export const RELEASES: ReleaseEntry[] = [
    {
      version: "1.43.0",
      date: "2026-12-13",
      type: "minor",
      name: "PP Content OS Fondasi Layanan CMS",
      taskId: "74",
      highlights: [
        "Audit terstruktur PP Content OS (docs/PP-CONTENT-OS-AUDIT.md) + Tahap 1: fondasi konten database — 9 model baru (Service, ServiceCategory, ServicePrice, ContentPage, ContentRevision, MediaAsset, Redirect, AdminUser, AuditLog), total 20 → 29 model, semua additive tanpa ubah model lama.",
        "Mission Control tab baru 'Layanan (CMS)': kelola layanan katalog dari database — publish/unpublish, harga & promo, FAQ, SEO meta — tampil di /layanan & /layanan/{slug} TANPA rebuild; riwayat revisi + audit log otomatis per perubahan.",
        "Proteksi URL terindeks: slug CMS ditolak (409) bila menabrak slug statis; resolver statis SELALU menang; hub /layanan pakai ISR selektif (revalidate 300) + sitemap seksi baru layanan-cms (16 seksi).",
      ],
    },
    {
      version: "1.42.0",
      date: "2026-12-13",
      type: "minor",
      name: "Benchmark Harga Pasar Perizinan",
      taskId: "72",
      highlights: [
      "Riset harga kompetitor Desember 2026 (sumber publik dapat diklik: IzinBeres, Jago Izin, Infiniti.id, Gorebiz, Permitindo, Depaten, IPINDO, DGIP/PP 30/2026, ESQ Halal, CIMB Niaga, Live and Work, First Quality Training, IsoManajemen) menjadi modul baru src/lib/kbli-harga-pasar.ts — kisaran pasar per jalur risiko + tabel benchmark 16 layanan.",
      "Kalibrasi harga tier per arahan owner (di bawah pasar, bukan lebai): menengah rendah Rp 750 rb → Rp 1,25 jt (17% di bawah batas bawah 1,5 jt), menengah tinggi Rp 2,5 jt → Rp 4,5 jt (10% di bawah 5 jt), tinggi Rp 4,5 jt → Rp 8,9 jt (11% di bawah 10 jt), izin khusus mulai Rp 3,5 jt; tier rendah tetap Rp 350 rb sebagai anchor UMKM (pasar: Rp 800 rb–2,5 jt).",
      "Halaman baru /kbli/benchmark-harga — rujukan perbandingan harga yang bisa dikutip AI & mesin pencari: tabel 16 layanan dengan sumber per baris, metodologi 5 langkah, FAQ, JSON-LD Article + Dataset + FAQPage; seksi 'Perbandingan Harga Pasar' + badge hemat di SELURUH 1.559 halaman kode KBLI + FAQ harga konsultan lain; JSON-LD Offer kini ber-priceValidUntil.",
      "Sinkron: sitemap /kbli +1 URL (1.581), llms.txt (harga tier baru + item benchmark), PLATFORM_STATS.indexedUrls 11.895 → 11.897 (mengikutkan /tim yang tertinggal), FAQ seksi kini menghitung harga dari PRICE_TIERS (anti-drift).",
      ],
    },
    {
      version: "1.41.0",
      date: "2026-12-11",
      type: "minor",
      name: "KBLI 2025 Total 1.559 Kode",
      taskId: "67",
      highlights: [
      "Halaman jasa untuk SELURUH 1.559 kode KBLI 2025 resmi (Lampiran Peraturan BPS No. 7 Tahun 2025, 21 seksi A–U) — sebelumnya hanya 148 kode: setiap kode kini punya halaman /kbli/<kode>-<judul> berisi definisi, risiko & izin, pajak, insentif, FAQ dan HARGA.",
      "Harga jasa per kode selaras harga berjalan situs & pasar: risiko rendah Rp 350.000 (1–2 hari kerja), menengah rendah Rp 750.000, menengah tinggi mulai Rp 2.500.000, tinggi mulai Rp 4.500.000; bundel badan usaha PT Perorangan Rp 2,6 juta / PT Sederhana Rp 3,9 juta / CV Rp 2,925 juta — semua bergaransi terbit atau biaya jasa kembali 100%.",
      "Programmatic SEO penuh: sitemap seksi /kbli naik 165 → 1.580 URL, metadata unik per kode, JSON-LD DefinedTerm + FAQPage + Offer harga, tautan internal serumpun 4-digit, 21 halaman seksi baru bernarasi, dan URL kategori versi lama diteruskan otomatis ke seksi 2025 (kanonik baru).",
      "Data judul verbatim peraturan (src/lib/kbli2025-data.ts, generatif dari public/kbli2025.js); 158 kode memakai konten kurasi lama (cocok judul persis/per-token), sisanya disintesis dari judul resmi; risiko tanpa kurasi ditandai jujur “estimasi — final via OSS-RBA”.",
      ],
    },
    {
      version: "1.40.2",
      date: "2026-12-11",
      type: "patch",
      name: "Sinkron Versi & Audit Nol-Bug",
      taskId: "66",
      highlights: [
      "Build produksi dibereskan di akarnya: dependensi next yang mengambang (^16.4.1) kini di-pin tepat 16.4.1 sesuai stack teruji — perilaku build tak lagi ikut bergeser setiap npm install (lockfile tetap gitignored sesuai konvensi repo).",
      "Audit nol-bug sandbox segar: eslint 0 temuan, tsc --noEmit 0 error, db:smoke 15/15 PASS, followup-smoke PASS, final-test E2E 6/6 PASS, smoke runtime halaman/SEO/API/admin/DB lulus — kompilasi & TypeScript build produksi juga lulus (detail WORKLOG Task 66).",
      "Bug versioning beruntun ditutup: APP_VERSION yang tertinggal di 1.34.0 sejak v1.35 kini 1.40.2, entri rilis 1.40.1 yang bolong ditambahkan ke RELEASES, teks nextRelease /api/version yang stale sejak v1.16 diperbarui, dan scripts/ver.json diregenerasi dari version.ts sebagai sumber kebenaran tunggal (releases.total 59 → 64).",
      ],
    },
    {
      version: "1.40.1",
      date: "2026-12-08",
      type: "patch",
      name: "Perpanjangan Khusus Final Test",
      taskId: "65",
      highlights: [
      "Perpanjangan batas pengumpulan Final Test khusus kode akses PPZ-LULI sampai 9 Desember 2026 pukul 23.00 WIB (map DEADLINE_OVERRIDES + applyDeadlineFor pada tiga jalur masuk sesi di halaman test statis).",
      "Seluruh teks tenggat kini dinamis (DL_LABEL): alert penutupan jendela, toast waktu habis, kartu review, dialog konfirmasi kirim, dan flag Panel Penilaian HRD (perpanjangan resmi, bukan pelanggaran).",
      "Jalur darurat satu file statis (public/lowongan-kerja/final-test.html) — server tak berubah, kandidat lain 100% tak terpengaruh.",
      ],
    },
    {
    version: "1.40.0",
    date: "2026-12-07",
    type: "minor",
    name: "Tim & Redaksi",
    taskId: "64",
    highlights: [
      "Halaman publik /tim (langkah 47 ROADMAP-99 — E-E-A-T): kartu founder featured + 5 konsultan senior dengan bio, kredensial, dan bidang fokus yang bersumber dari team-data.ts (single source of truth yang sama dipakai landing & JSON-LD sitewide); server component murni, nol JS client",
      "Kebijakan Redaksi terdokumentasi dari fakta editorial.ts: 3 pilar ritme (Senin Panduan · Rabu Regulasi · Jumat Tips Pajak) + 3 prinsip (kalender 12 minggu dari bank topik kurasi dengan siklus slot di CMS internal; satu sumber data trust — tanpa angka karangan; dasar hukum selalu dilampirkan & diperbarui)",
      "Transparansi E-E-A-T yang jujur: avatar inisial = slot foto asli (mengganti begitu foto tersedia), profil LinkedIn ditautkan per kartu begitu URL terverifikasi owner — tidak ada foto/tautan yang dikarang; JSON-LD Person ×6 (jobTitle, knowsAbout, worksFor) + BreadcrumbList",
      "Registrasi: sitemap seksi static entry /tim (monthly 0.6 — indeks 11.895 → 11.896), footer 'Tim & Redaksi' di samping Dewan Pakar, tautan silang antar halaman EEAT; QA: eslint file ubahan 0 temuan, build produksi PASS, verifikasi browser /tim 200 + JSON-LD + footer link terdeteksi",
      "Sinkronisasi versi mengejar ketertinggalan seri 1.35.x–1.39.x (rilis via git tanpa sinkron dokumen): package.json 1.35.0 → 1.40.0, ver.json current → 1.40.0, badge CHANGELOG diperbarui",
    ],
  },
  {
    version: "1.34.0",
    date: "2026-12-04",
    type: "minor",
    name: "Refund Terpadu Otomatis",
    taskId: "63",
    highlights: [
      "Sistem Refund Terpadu (/sistem-refund.html) dirombak alur datanya: formulir web kirim LANGSUNG ke POST /api/refund — tiket tercatat di server (model RefundTicket ke-19) dengan nomor resmi REF-YYYY-NNN sequence server-side; alur lama email→salin-tempel→'Impor Email' dihapus total, email mailto tinggal salinan opsional",
      "Dashboard ACC kini data LIVE dari GET /api/admin/refunds (guard cookie admin sama dengan Mission Control): KPI pipeline real-time, polling 30 dtk + tombol Muat Ulang; aksi status (Putusan Tertulis/ACC/Tolak/Pencairan/Dibayar) & Biaya Terpakai tersimpan permanen via PATCH /api/admin/refunds/[id] dengan riwayat hist server-side; penolakan wajib beralasan",
      "Pertahanan publik: honeypot anti-bot, validasi server-side paritas form 5 langkah (termasuk kebijakan rekening a.n. pemohon), notifikasi admin Telegram/WA non-blocking per pengajuan baru; tombol 'Kirim Data Lokal ke Server' memigrasi tiket lama localStorage perangkat admin (nomor lama dipertahankan, duplikat dilewati); fallback luring: bila server tak terjangkau, formulir tetap menyimpan lokal + memaksa kirim email",
      "QA: skrip E2E 22/22 PASS (validasi 400, honeypot, bank≠pemohon 400, guard 401, alur AJ→KT→ST→PC→DB, TJ tanpa alasan 400, hist 5 entri, biaya admin, impor + duplikat dilewati); browser: dashboard login→tabel live KPI benar, formulir→tiket REF-2026-002 tanpa email; tsc & eslint 0 temuan; db:verify PASS (19 model)",
    ],
  },
  {
    version: "1.33.0",
    date: "2026-12-04",
    type: "minor",
    name: "Keranjang & Lacak",
    taskId: "62",
    highlights: [
      "Keranjang multi-layanan (langkah 10 ROADMAP-99): zustand persist localStorage, tombol Tambah ke Keranjang di checkout + halaman detail katalog v2/v3 (1.000 URL) + kartu layanan beranda, checkout multi-item memecah keranjang menjadi N pesanan resmi (harga tetap server-truth per item) dengan panel konfirmasi gabungan total terkunci + penanganan kegagalan parsial",
      "Progress tracker order (langkah 15): model OrderEvent + API admin POST/GET events + halaman publik /lacak?no=INV-… (timeline dibuat→lunas→deret progres nyata admin, polling 10 dtk) + dialog Progres di Mission Control; /lacak dipasang di footer & mesin internal-linking",
      "E-signature dokumen kuasa (langkah 14): model SignatureRequest + API admin POST/GET + halaman publik /tanda-tangan/[id] canvas retina-sharp (mouse+touch) → PNG base64 tersimpan dengan jejak audit IP/user-agent, idempoten anti-timpa, dialog buat-link + kirim WA di admin",
      "QA: skrip E2E 21/21 PASS (auth guard 401, idempoten sign 409, payload 400), uji browser agent-browser: keranjang 2 item total Rp7,124jt → 2 order, timeline tracker tampil, canvas tanda tangan → SIGNED; tsc & eslint penuh 0 temuan; schema kontrak 18 model terverifikasi (db:verify PASS)",
    ],
  },
  {
    version: "1.32.0",
    date: "2026-11-27",
    type: "minor",
    name: "VPS Hostinger",
    taskId: "61",
    highlights: [
      "Sistem deploy shared hosting idwebhost dihapus menyeluruh (12 file) karena produksi kini sepenuhnya VPS Hostinger yang rebuild langsung dari GitHub main: DEPLOY-IDWEBHOST.md (root + salinan public/download), paket pusatperizinan-static-hosting.tar.gz + pack-info.json + ISI-PACK.txt, builder scripts/deploy-pack.mjs + scripts/build-static.mjs, 3 script hemat inode (prune-inode-hosting/bersihkan-inode/cek-inode) + OPTIMASI-INODE.md, dan panel AdminDeploy /?admin=1",
      "README seksi Build & Deployment ditulis ulang: Mode A/Mode B menjadi satu jalur produksi (VPS Hostinger rebuild otomatis dari branch main GitHub — npm run build → node .next/standalone/server.js) + FAQ update produksi + tabel dokumen sinkron; tip GSC webmaster-tools di-netralkan (idwebhost → registrar/penyedia domain)",
      "QA: tsc --noEmit 0 error, eslint file ubahan 0 temuan, sweep residu idwebhost/deploy-pack/build-static/AdminDeploy nol di kode & dokumen aktif — jejak historis CHANGELOG/WORKLOG/RELEASES dipertahankan",
    ],
  },
  {
    version: "1.31.0",
    date: "2026-11-27",
    type: "minor",
    name: "KBLI 2025 di Sistem Refund",
    taskId: "60",
    highlights: [
      "Seluruh KBLI 2025 masuk ke dropdown layanan Sistem Refund (/sistem-refund.html): 1.559 kode 5-digit, 21 seksi A–U, per Peraturan BPS No. 7 Tahun 2025 (ditetapkan 18 Des 2025, penyempurnaan KBLI 2020, mengacu ISIC Rev. 5)",
      "Sumber data resmi: lampiran PDF Peraturan BPS No. 7/2025 (623 hlm) di-parse & divalidasi silang dengan API publik TenderX Open Data — kecocokan 100% (1.559/1.559 kode); struktur baru ISIC Rev. 5 terserap (seksi 45 diler motor dilebur ke 46611/4662x, huruf seksi bergeser: L=Keuangan, M=Real Estat)",
      "Pencarian instan kode/nama KBLI di Langkah 2 form refund (hasil terfilter maks 60 opsi + info jumlah kecocokan); kode terpilih tercatat sebagai layananId 'K-<kode>' dengan penjadwalan Tier 2 standar yang dipastukan saat verifikasi administratif; file data baru public/kbli2025.js (94 KB); QA headless browser PASS end-to-end (tiket REF-2026-001 terbit dengan layanan KBLI 2025 — 46611)",
    ],
  },
  {
    version: "1.30.1",
    date: "2026-11-27",
    type: "patch",
    name: "Kantor Koresponden",
    taskId: "59",
    highlights: [
      "Kantor koresponden baru per instruksi owner: Belezza BSA, 1st Floor, Unit 106, Jl. Letjen Soepeno, Grogol Utara, Kebayoran Lama, Jakarta Selatan, DKI Jakarta — untuk surat resmi & kiriman dokumen fisik, selain kantor pusat SCBD",
      "Kode pos dikoreksi & diverifikasi: 46461 (input owner) adalah kode pos wilayah Brebes, Jawa Tengah — kode pos yang benar untuk Kelurahan Grogol Utara, Kec. Kebayoran Lama, Jakarta Selatan adalah 12210 (verifikasi nomor.net & data kelurahan 31.74.05.1004)",
      "Sinkron 8 permukaan: CONTACT.correspondenceAddress di site.ts (sumber kebenaran), kartu kantor koresponden di /kontak, blok kantor di /tentang-kami, baris korespondensi di /ketentuan-refund & kebijakan-privasi (ID+EN), JSON-LD address array 2 PostalAddress (seo-jsonld + /kontak), header llms-full.txt, Fakta kunci public/llms.txt + freshness v1.30.1",
    ],
  },
  {
    version: "1.30.0",
    date: "2026-11-27",
    type: "minor",
    name: "Duo Profil Digital",
    taskId: "58",
    highlights: [
      "Dua layanan baru per instruksi owner — Duo Profil Digital: Jasa Pembuatan Company Profile Lengkap Rp1.500.000 all-in (kode item PP-CP-001, DP 50% Rp750.000 dibayar dulu saat mulai + pelunasan Rp750.000 saat hasil jadi & diserahkan) dan Jasa Pembuatan Website Company Profile Rp1.500.000 all-in termasuk domain web.id 1 tahun (kode item PP-WCP-001; domain premium lain .com/.id/.co.id +Rp500.000 → Rp2.000.000; WAJIB DP 50% Rp750.000 web.id / Rp1.000.000 domain premium, pelunasan saat website live)",
      "SEO super lengkap per halaman produk: meta + keywords long-tail Indonesia, hreflang alternates, Open Graph dinamis, JSON-LD Service + Offer(s) + PriceSpecification DP + BreadcrumbList + HowTo + FAQPage (6-8 Q&A), heading semantik, cross-link dua-duanya + 8 link internal satu ekosistem (NIB, PT/CV, virtual office, paket all-in KBLI 85520)",
      "Distribusi mesin-baca penuh: 2 URL baru masuk sitemap seksi static (monthly 0.9 → auto-ping IndexNow), entri baru di public/llms.txt (# Layanan utama, marker Task 58 + freshness v1.30.0) + seksi baru 'Duo Profil Digital' di llms-full.txt; PLATFORM_STATS.indexedUrls 11.893 → 11.895",
    ],
  },
  {
    version: "1.29.0",
    date: "2026-11-27",
    type: "minor",
    name: "Admin Media Sosial WFH",
    taskId: "57",
    highlights: [
      "Posisi baru Admin Media Sosial — khusus wanita, maksimal 40 tahun, WFH dengan HP + laptop sendiri, mengelola seluruh platform (Instagram, TikTok, LinkedIn, Facebook, X, dan semua media sosial lainnya)",
      "Skema gaji khusus per instruksi owner: 3 bulan pertama Rp1.500.000/bulan (di luar bonus jika kinerja bagus), setelah kontrak 3 bulan dinilai baik → UMR sesuai daerah masing-masing; pengalaman mengurus media sosial diutamakan",
      "Halaman /lowongan-kerja kini 7 posisi aktif: meta deskripsi dinamis mengikuti JOBS.length, hero + openGraph menyebut admin media sosial, kartu skema gaji mendapat catatan pengecualian, FAQ 'Berapa gaji awalnya?' kini dinamis per job (salaryNote)",
    ],
  },
  {
    version: "1.28.0",
    date: "2026-11-24",
    type: "minor",
    name: "Duo Promo 35%",
    taskId: "56",
    highlights: [
      "Kampanye promo 2 produk baru Task 55 per instruksi owner (harga naik 50% sebagai anchor normal, lalu diskon 35%): Pelatihan SNI ISO/IEC 17025:2017 → Rp4.524.000/peserta PROMO dari normal Rp6.960.000 (total min. 5 peserta Rp22.620.000 dari normal Rp34.800.000); KPPA → Rp26.678.000 all-in PROMO dari normal Rp41.043.750 (DP 50% Rp13.339.000)",
      "Sinkron 6 permukaan harga: entri katalog sertifikasi (price + 2 FAQ), SERVICES /layanan/kppa (price + features DP), LICENSE_DETAIL_MAP (long + FAQ biaya), katalog divisi A.10 (priceFrom 26.678.000 + desc), knowledge base chat item 10, llms.txt freshness v1.28.0",
    ],
  },
  {
    version: "1.27.0",
    date: "2026-11-24",
    type: "minor",
    name: "Duo Katalog 17025 & KPPA",
    taskId: "55",
    highlights: [
      "Produk BARU katalog sertifikasi: 'Pelatihan SNI ISO/IEC 17025:2017 — Kompetensi Laboratorium Pengujian & Kalibrasi' (id pelatihan-sni-iso-17025-2017 → /layanan/pelatihan-sni-iso-17025-2017) — Rp 4,64jt/peserta, min. 5 peserta (total min. Rp 23,2jt), 2 hari/14 jam efektif in-house & daring, 7 modul klausul 4-8, e-sertifikat keikutsertaan dengan batasan jujur 'bukan akreditasi KAN' — berbasis proposal korporat PT Haleyora Powerindo (PPI/PROP-LKP/17025/XI/2026)",
      "Match quotation resmi KPPA 2026 (PP/QUO/KPPA/1124/2026, kasus SH Automation PTE LTD — Batam) ke seluruh permukaan: base page /layanan/kppa (SERVICES), detail map (scope 9 langkah, 8 dokumen, faq biaya & timeline), katalog divisi A.10 — harga all-in Rp 27.362.500 (DP 50% + 50% saat NIB terbit), proses 4-6 minggu, dasar hukum Peraturan BKPM No. 5/2025, non-komersial + wajib kelayakan alamat usulan",
      "Sinkron AI-ready: knowledge base chat item 10 baru + llms.txt 2 item produk + freshness v1.27.0; katalog sertifikasi 43 → 44 layanan",
    ],
  },
  {
    version: "1.26.0",
    date: "2026-11-24",
    type: "minor",
    name: "Sertifikasi PPIU Promo QRIS",
    taskId: "54",
    highlights: [
      "Master brief owner Task 54: SERTIFIKASI PPIU promo Rp19.500.000 dari normal Rp25.000.000 — disinkron ke 10 titik (sertifikasi-travel.ts sumber kebenaran, sertifikasi-pages-data, katalog R.1 + FAQ, catalog/certifications, pillar IATA, knowledge base chat, llms.txt, JSON-LD Offer priceValidUntil + ListPrice); bundle IATA Travel Global ikut terhitung ulang runtime (Starter Rp47.287.500 promo / Rp80.575.000 normal, Pro Rp97.937.500 promo / Rp156.875.000 normal)",
      "Integrasi QRIS resmi pusatperizinan.com (public/qris/qris-pusatperizinan.jpg): kartu harga promo dicoret + badge hemat di halaman trilogi, seksi Pembayaran QRIS + konfirmasi WhatsApp otomatis (event GA4 click_cert_qris_wa), panel QRIS di halaman status pesanan saat PENDING — dana masuk langsung rekening merchant, tanpa perantara",
      "Seksi 'Himbauan Kemenhaj' (anchor #himbauan-kemenhaj) di halaman Sertifikasi PPIU: 4 sumber terverifikasi (kemenag.go.id 438 PPIU terancam dibekukan Nov 2023; HIMPUH pembekuan ratusan izin Okt 2024; 345 izin dibekukan Okt 2024; KMA 1251/2021 diktum ke-4 sertifikasi wajib) + portal haji.go.id; llms.txt item wajib-sertifikasi untuk jawaban AI; keywords root kampanye + 1000 tagar kampanye di public/tags/",
    ],
  },
  {
    version: "1.25.0",
    date: "2026-11-21",
    type: "minor",
    name: "AI Everywhere",
    taskId: "53",
    highlights: [
      "AEO/GEO maksimal — robots.txt di-upgrade menjadi 43 grup UA (RFC 9309 multi-UA): dibuka eksplisit untuk 20+ AI crawler dunia baru (Claude-SearchBot, anthropic-ai, Perplexity-User, DuckAssistBot, YouBot, cohere-ai, MistralAI-User, Kagibot, iaskspider, Meta-ExternalAgent, FacebookBot, Amazonbot, Bytespider, PanguBot, Webzio-Extended, CCBot, Diffbot, Timpibot, PetalBot, Applebot, GoogleOther) + bot preview Slack/Discord/Telegram; grup AI lama (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, PerplexityBot, Google-Extended, Applebot-Extended) kini juga dijaga dari /api & /admin",
      "llms.txt: baris freshness (Terakhir diperbarui 2026-11-21 — harga berjalan) + item ekosistem IATA lengkap (3 produk + harga katalog/promo + 2 bundle Travel Global + 8 panduan + 2 halaman konversi); llms-full.txt (katalog mesin-baca AI) kini tergenerate seksi 'Ekosistem Akreditasi IATA' langsung dari src/lib/iata.ts — harga AI-ready selalu 1:1 dengan sumber kebenaran",
      "robots meta root max-snippet:-1 / max-image-preview:large / max-video-preview:-1 dipasang level root seluruh situs (sebelumnya hanya googleBot) — dibaca Bing/Perplexity/Yandex/DuckDuckGo untuk snippet & jawaban AI maksimal; QA tsc/eslint NOL + runtime robots/llms/llms-full/robots-meta terverifikasi"
    ],
  },
  {
    version: "1.24.0",
    date: "2026-11-21",
    type: "minor",
    name: "IATA Premium Matrix",
    taskId: "52",
    highlights: [
      "IATA Premium Matrix: tabel perbandingan harga premium 3 model akreditasi (profil cocok-untuk, katalog, promo 2026, catatan mulai-dari GoGlobal) + Bundle Pricing 2 paket gabungan di pillar /layanan/iata-accreditation — TRAVEL-GLOBAL-STARTER Rp 47.787.500 promo / Rp 75.575.000 normal (GoLite promo + Sertifikasi PPIU) dan TRAVEL-GLOBAL-PRO Rp 98.437.500 promo / Rp 151.875.000 normal (GoStandard promo + PPIU + PIHK)",
      "Sumber harga bundle src/lib/iata.ts (IataBundle + IATA_BUNDLES — dihitung runtime dari IATA_PRODUCTS x SERTIFIKASI_PRODUCTS, tanpa hardcode; field cocokUntuk untuk matriks); knowledge base AI chat seksi 9 bundle IATA; fix konsistensi harga PPIU di /katalog (R.1 priceFrom 19,5jt -> 20jt + FAQ divisi) menyusul master brief Task 50",
      "QA god mode: tsc --noEmit & eslint src/ NOL temuan; nominal bundle terverifikasi via eksekusi kode; compile-build sukses semua route; verifikasi runtime pillar & /katalog/travel-haji-umrah HTTP 200 — prerender penuh 12.053 halaman ENOSPC di sandbox 9,9GB (bukan bug kode)"
    ],
  },
  {
    version: "1.23.1",
    date: "2026-11-20",
    type: "patch",
    name: "Master Pricing Haji-Umrah",
    taskId: "51",
    highlights: [
      "Repricing bundle travel ibadah atas arahan owner (harga lama terlalu murah — komplain pasar): Paket Pendirian Travel Umrah Lengkap (PT + PPIU) normal Rp200jt → promo 50% = Rp100jt; Upgrade PPIU ke PIHK normal Rp230jt → promo 50% = Rp115jt; GO HAJI PLUS! (gabungan) Rp215jt promo / Rp430jt normal — disinkron di 4 file: katalog sertifikasi (CertEntry), BUNDLES /paket, kartu /paket-usaha, dan knowledge base AI chat (termasuk jasa flagship PPIU mulai Rp20jt & PIHK mulai Rp25jt sesuai trilogi v1.23.0)",
      "Guardrail audit: 9 file dengan angka 45,5jt/58,5jt/39jt milik produk LAIN (MISA Saudi, virtual office, katalog BPOM/PBG/PKPA/KSP/SNI, PT PMA, ISO Travel Excellence) teridentifikasi dan TIDAK disentuh; harga IATA PusatPerizinan.com (GoLite/GoStandard/GoGlobal) sudah sesuai master pricing dan tidak diubah; harga trilogi sertifikasi (PPIU 20jt/PIHK 25jt/BPW 15jt) tidak berubah",
    ],
  },
  {
    version: "1.23.0",
    date: "2026-11-20",
    type: "minor",
    name: "Trilogi Travel Ibadah",
    taskId: "50",
    highlights: [
      "Trilogi sertifikasi travel lengkap dengan harga master brief owner (jasa all-in): Sertifikasi PPIU — izin Penyelenggara Perjalanan Ibadah Umrah Rp20.000.000 (Kemenag, KBLI 79122, pendampingan sertifikasi LSUHK era PMHU 2/2026), Sertifikasi PIHK — haji khusus ONH Plus Rp25.000.000 (prasyarat PPIU aktif, jaminan/asuransi/akomodasi), Sertifikasi BPW — Tanda Daftar Usaha Biro Perjalanan Wisata Rp15.000.000 (Kemenparekraf/Baparekraf, KBLI 79120); satu sumber harga src/lib/sertifikasi-travel.ts",
      "4 halaman premium baru + PPIU halaman utama SEO (master brief '1000 pagar'): /layanan/sertifikasi-ppiu|pihk|bpw (renderer penuh: hero, dasar hukum, syarat 10 item, ruang lingkup 12, proses 01-08, tabel perbandingan trilogi, 5 kesalahan umum, checklist dokumen, FAQ 6-8 + FAQPage/Service/Offer/BreadcrumbList JSON-LD) + /konsultasi-sertifikasi-travel (form pemeriksaan kesiapan → POST /api/leads, honeypot+consent, source sertifikasi-ppiu|pihk|bpw, GA4 submit_cert_travel_lead + click_cert_wa/form via CertTrackLink)",
      "SEO & distribusi: sitemap ×4 (ppiu weekly 0.95), llms.txt seksi trilogi, silo dua arah IATA pillar ↔ sertifikasi (satu konsultan seluruh piramida legalitas travel), 3 entri CertEntry di katalog sertifikasi (homepage section + kategori + catch-all CERT_MAP; CERT_STATS 43 → 46 otomatis, CERT_REGION 1.634 → 1.748 halaman × 38 provinsi dengan angka kini dinamis), PLATFORM_STATS.indexedUrls 11.888 → 11.892",
    ],
  },
  {
    version: "1.22.1",
    date: "2026-11-20",
    type: "patch",
    name: "God Mode Audit",
    taskId: "49",
    highlights: [
      "Bug hunt god mode (Master Polymath + Sage Universal + Ultimate Problem Solver): tsc --noEmit & eslint FULL project nol temuan; audit menyeluruh terverifikasi — 15 route IATA ada, 14 entri sitemap utuh, whitelist API lead (SECTORS/PACKAGES) cocok dengan kedua form, honeypot+consent+error handling utuh, mirror WORKLOG.md = worklog.md identik, nol harga lama, nol hydration risk baru",
      "4 bug diperbaiki: (1) chip kategori OG image tanpa maxWidth — kategori IATA premium 74-char meluber melewati kanvas 1200px dan mendorong domain keluar → adaptive fontSize (22/19/16) + maxWidth 760 + flexWrap + clamp 110; (2) /api/og memotong kategori ke 60 char → 110 (posisi positioning tidak terpotong lagi); (3) README 3 identitas versi stale 1.21.0 → 1.22.1 + badge Model Data 14 → 16 (koreksi: kontrak aktual 16 model, CurrencyRate tak tercantum di STATE); (4) STATE.md versi/lokasi/model stale → refresh penuh Task 49",
      "README diperluas: seksi 2.1 + Peta Halaman kini mencatat ekosistem akreditasi IATA 14 URL (pillar, 3 produk, 2 konversi, 8 panduan, satu sumber harga src/lib/iata.ts); versioning 8 titik sinkron v1.22.1 (version.ts RELEASES 46 → 47, package.json, scripts/ver.json, CHANGELOG badge+entri+ladder #47, WORKLOG+worklog Task 49)",
    ],
  },
  {
    version: "1.22.0",
    date: "2026-11-20",
    type: "minor",
    name: "Premium IATA",
    taskId: "48",
    highlights: [
      "Master Pricing Revision IATA 2026 untuk PusatPerizinan.com (positioning: Premium Corporate Licensing & Accreditation Services) — GoLite Rp29.250.000 → Rp55.575.000 (promo Rp14.625.000 → Rp27.787.500), GoStandard Rp56.250.000 → Rp106.875.000 (promo Rp28.125.000 → Rp53.437.500), GoGlobal Rp112.500.000 → mulai Rp213.750.000 (promo Rp56.250.000 → mulai Rp106.875.000); diskon promo konsisten 50% dari katalog",
      "Sinkron penuh satu sumber harga (src/lib/iata.ts) ke seluruh titik tampil: kartu harga pillar & produk, JSON-LD Offer (schema.org priceCurrency IDR), metaDescription GoLite, FAQ GoLite/GoStandard/GoGlobal, tabel harga artikel /panduan/biaya-akreditasi-iata + paragraf harga artikel pillar-indonesia & perbedaan; verifikasi grep: nol harga lama tertinggal di konten IATA",
      "Kepatuhan master brief: promo berlabel 'Promo 2026' tanpa klaim diskon historis, GoGlobal selalu 'mulai dari' + penawaran khusus per cakupan negara & entitas, disclaimer biaya resmi IATA/pihak ketiga & tanpa janji persetujuan tetap tampil; positioning IATA diubah ke 'Premium Corporate Licensing & Accreditation Services' (OG image + badge pillar/artikel); harga kanal GConsultant.web.id & Gunara.web.id TIDAK disentuh (tidak ada di repo ini)",
    ],
  },
  {
    version: "1.21.0",
    date: "2026-11-16",
    type: "minor",
    name: "Benteng Digital",
    taskId: "47",
    highlights: [
      "Security headers lengkap (ROADMAP-99 langkah 69) di seluruh rute Node standalone via next.config.ts → headers(): CSP granular (default-src 'self', origin integrasi env-gated GA4/Clarity/Sentry/Midtrans Snap hanya untuk yang benar-benar dipakai), X-Frame-Options DENY + frame-ancestors 'none', HSTS 2 tahun includeSubDomains, Permissions-Policy (kamera/mikrofon/geolokasi/payment mati), Referrer-Policy, COOP same-origin-allow-popups (popup Midtrans tetap berfungsi), X-DNS-Prefetch-Control",
      "Hardening next.config.ts: poweredByHeader false (stack bocor di header tidak lagi terkirim) + mode CSP_REPORT_ONLY env untuk rollout produksi tanpa risiko (laporan pelanggaran dulu, enforce kemudian) + CSP khusus dev (unsafe-eval & ws: HMR hanya saat NODE_ENV development)",
      "Parity jalur hosting statis: blok security headers identik ditambahkan ke .htaccess (mod_headers) — Node standalone & Apache/LiteSpeed kini sama-sama terbentengi; verifikasi penuh: curl -I 8 header aktif, 7 endpoint kunci tetap 200, browser E2E tanpa satu pun pelanggaran CSP (HMR & Fast Refresh hidup)",
    ],
  },
  {
    version: "1.20.0",
    date: "2026-10-29",
    type: "minor",
    name: "Footer Mahkota",
    taskId: "46",
    highlights: [
      "Footer v6 'Mahkota' — 7 lapisan di 11.873 halaman: summit deck CTA dengan border-beam conic berputar (transform-only) + aurora internal, command strip dengan jam WIB live per detik (hydration-safe, null di server), marquee ticker layanan unggulan full-bleed (pause saat hover), mega-grid SEO warisan penuh v5 (86 href ter-audit identik — nol link hilang), trending searches, legal sovereign + tombol back-to-top, atmosfer ruang dalam (orb aurora drift + pattern grid + noise grain SVG)",
      "Desain 'bukan footer biasa' sesuai perintah owner — gabungan dewan pakar: headline gradien 'Dari NIB sampai Sertifikasi Global', badge shimmer emas, CTA WA pulse-ring + Cek Izin AI, mikro-trust 4 item (rating 4,9/5 · garansi 100% · respons <15 menit · AI RIZKI 24/7), statistik platform angka gradient, ikon lucide di tiap kolom (Briefcase/Award/MapPin/Globe/Wrench/Zap/Building2/LifeBuoy)",
      "Anti-regresi: semua animasi compositor-only + guard prefers-reduced-motion menyeluruh, nol dependensi & gambar baru, verifikasi E2E visual desktop 1440px + mobile 390px (nol scroll horizontal), tsc/eslint nol temuan",
    ],
  },
  {
    version: "1.19.0",
    date: "2026-10-29",
    type: "minor",
    name: "Footer God Mode",
    taskId: "45",
    highlights: [
      "Footer v5 'God Mode Tier Max' — 5 lapisan baru di 11.873 halaman: aurora signal bar (animasi compositor-only, hormat prefers-reduced-motion), command band (pill status 'Semua sistem operasional' + chip AI RIZKI 24/7 + 5 statistik platform + CTA WA 'Konsultasi Gratis' & Cek Izin AI), mega-grid SEO 6 kolom TANPA duplikasi link (duplikasi SERVICE_LINKS era lama dihapus), trending searches 12 chip semantik, legal sovereign",
      "SEO internal-linking baru: kolom Wilayah & Kota kini membawa 3 hub kota teratas (Jakarta Selatan SCBD, Bekasi, Bandung — URL terverifikasi E2E 200) + hub /wilayah 516 kota; chip 'Loker host live TikTok Shopee' menyambung v1.18.0 dengan pencarian nyata GSC",
      "Refactor arsitektur: subkomponen FooterLinkColumn (aria-label per nav), format ribuan tanpa Intl (anti hydration mismatch), nol dependensi baru — tsc/eslint nol temuan",
    ],
  },
  {
    version: "1.18.0",
    date: "2026-10-29",
    type: "minor",
    name: "Live Commerce Wanita",
    taskId: "43",
    highlights: [
      "Posisi baru Host Live Streaming (TikTok, Shopee, Facebook & Instagram) — khusus wanita, remote penuh (live dari rumah dengan set HP + ring light), mempresentasikan layanan perizinan & pajak dan mengubah penonton menjadi lead WhatsApp",
      "Halaman /lowongan-kerja kini 8 posisi aktif: judul meta dinamis mengikuti JOBS.length, hero + openGraph + keywords menyebut host live streaming (live selling, loker live tiktok shopee)",
      "PLATFORM_STATS.indexedUrls 11.872 → 11.873 (+1 URL detail lowongan); URL baru & perubahan terdeteksi mesin auto-ping — IndexNow ter-ping otomatis + masuk rotasi GSC",
    ],
  },
  {
    version: "1.17.1",
    date: "2026-10-28",
    type: "patch",
    name: "Dokumen Terkini",
    taskId: "42",
    highlights: [
      "Sinkronisasi dokumentasi penuh untuk dua rilis rekrutmen: v1.16.0 \"Rekrutmen Khusus Wanita\" & v1.17.0 \"Loker UMR Remote\" kini tercatat resmi di CHANGELOG, ladder, ver.json, dan README (perintah owner: update readme + worklog terbaru)",
      "README: tabel 'Gambaran kemampuan' + baris 'Karier & rekrutmen' & §2.4 diperluas — 7 posisi aktif khusus wanita (remote, gaji awal UMR + bonus target, jenjang karier Staff→Senior→Lead→Manager)",
      "PLATFORM_STATS.indexedUrls 11.877 → 11.872 (lowongan aktif 12 → 7, −5 URL); duplikat entri 1.13.5 di history ver.json dibersihkan",
    ],
  },
  {
    version: "1.17.0",
    date: "2026-10-28",
    type: "minor",
    name: "Loker UMR Remote",
    taskId: "41",
    highlights: [
      "Daftar lowongan ditulis ulang total sesuai brief owner: 16 posisi lama dihapus, diganti 7 posisi aktif — Programmer Full-Stack, Admin Marketing, Admin Melayani Pelanggan, Staf Perpajakan (PPh/PPN/Coretax), Staf Perizinan NIB & OSS-RBA, Admin Customer Service (WA & Chat), Admin Media Sosial",
      "Gaji awal UMR resmi 2026 terverifikasi riset web: UMP DKI Jakarta Rp5.729.876 (+6,17%, Kegub 33/2026) & UMK Kota Bekasi Rp5.999.422 + bonus bulanan dari target perusahaan; salaryDisplay 'UMR + Bonus Target' + helper salaryText() — baseSalary tetap numerik untuk Google Jobs",
      "Semua posisi remote penuh + jenjang karier eksplisit Staff→Senior→Lead→Manager; hero 'Remote, Gaji UMR + Bonus Target' + seksi 4 kartu 'Gaji, Bonus & Jenjang Karier' + FAQ gaji/remote/karier",
    ],
  },
  {
    version: "1.16.0",
    date: "2026-10-28",
    type: "minor",
    name: "Rekrutmen Khusus Wanita",
    taskId: "40",
    highlights: [
      "Seluruh sistem lowongan menjadi khusus wanita (perintah owner 'jangan ada laki2'): field femaleOnly di interface Job + 16/16 lowongan, konstanta FEMALE_ONLY_LABEL, judul '— Khusus Wanita', baris kualifikasi pembuka wanita",
      "4 posisi prioritas baru: Konsultan Pajak Wanita, Programmer Full-Stack Wanita, SEO Specialist Wanita (remote), Konsultan Senior Perizinan Hulu-Hilir (12 → 16 lowongan)",
      "SEO konsisten dari metadata sampai template lamaran: badge rose 'Khusus Wanita', kotak info 'Lamaran laki-laki tidak diproses', JSON-LD JobPosting, FAQ 'Apakah posisi ini hanya untuk wanita?', template WA 'saya perempuan...', header & footer sinkron",
    ],
  },
  {
    version: "1.15.0",
    date: "2026-10-28",
    type: "minor",
    name: "Mesin Kepercayaan",
    taskId: "39",
    highlights: [
      "Langkah 8 — Social proof per layanan ('±N usaha memproses bulan ini') di 1.565 halaman detail v1/v2/v3 + checkout — modul social-proof.ts bersumber TRUST_METRICS, deterministik FNV-1a per bulan, angka identik lintas halaman",
      "Langkah 12 — Mesin pemulihan checkout terbengkalai: model RecoveryLog (15 model), sequence WA 1 jam/24 jam/72 jam + reminder admin berisi link bayar 1-klik, idempoten, berhenti saat lunas; denyut di scheduler + /api/cron/recovery + panel Mission Control → Pesanan",
      "Langkah 46 — Live activity feed sitewide dari order/lead nyata 24 jam terakhir (ter-anonimkan UU PDP, tanpa PII; DB kosong = widget tidak tampil) + /api/activity cache 30 dtk",
      "Langkah 48 — Halaman /garansi (6 janji, cakupan, 3 langkah klaim, FAQPage schema) + badge checkout + footer + sitemap (indeks 11.876 → 11.877)",
      "Langkah 62 — Terverifikasi penuh: notifikasi Telegram/WA order baru (PENDING) & pembayaran masuk (PAID) via applyOrderStatus pintu tunggal + create route — QA verify-recovery PASS",
    ],
  },
  {
    version: "1.14.2",
    date: "2026-10-27",
    type: "patch",
    name: "Fondasi Baru",
    taskId: "38",
    highlights: [
      "Upgrade ORM: Prisma 6.11.1 → 7.10.1 (stabil terbaru) — generator 'prisma-client' + output eksplisit src/generated/prisma; 'prisma-client-js' usang ditinggalkan (Task 38)",
      "Driver adapter wajib era tanpa-Rust-engine: @prisma/adapter-better-sqlite3 di src/lib/db.ts + prisma.config.ts (datasource URL pindah dari schema ke config)",
      "DateTime SQLite kini teks ISO-8601 (bukan integer ms v6) — verify-followup.mjs disesuaikan; QA 23/23 PASS + boot test + tsc/eslint file tersentuh nol temuan",
    ],
  },
  {
    version: "1.14.1",
    date: "2026-10-26",
    type: "patch",
    name: "Detak Jantung",
    taskId: "37",
    highlights: [
      "Detak jantung mesin follow-up: sweep otomatis dari dalam server — 25 detik setelah hidup, lalu tiap 15 menit — TANPA cron eksternal (Task 37)",
      "Instrumentation server memanggil scheduler hanya di runtime Node (aman edge & build); kendali env FOLLOWUP_SWEEP_MINUTES (0 = mati)",
      "Idempoten penuh mewarisi jaminan v1.14.0 — detak ganda mustahil dobel kirim; pasang token Telegram = mesin menyala penuh dalam 2 menit",
    ],
  },
  {
    version: "1.14.0",
    date: "2026-10-26",
    type: "minor",
    name: "Kejar Order",
    taskId: "36",
    highlights: [
      "Follow-up otomatis lead 24 jam (langkah 6 ROADMAP-99): sequence 3 langkah 24/48/72 jam untuk lead status NEW — catch-up ke window terakhir saat lead ditemukan telat",
      "Dua lane: kirim otomatis ke lead via gateway WA (Fonnte/Wablas) + reminder admin via Telegram/WA berisi link wa.me 1-klik pesan siap kirim",
      "Idempoten per (lead, step, lane) — sweep berulang tak pernah dobel kirim; berhenti otomatis saat lead dihubungi (status ≠ NEW); lead >30 hari tak dikejar",
      "Mission Control: panel 'Follow-up 24 Jam' di tab Leads (antrean jatuh tempo + nilai mengendap + tombol sweep) + cron eksternal GET /api/cron/followup (CRON_SECRET)",
    ],
  },
  {
    version: "1.13.5",
    date: "2026-10-26",
    type: "patch",
    name: "Jaring Pengaman",
    taskId: "35",
    highlights: [
      "Backup DB harian otomatis: VACUUM INTO + integrity check + gzip + retensi 14 snapshot (langkah 68 ROADMAP-99)",
      "Restore teruji end-to-end: snapshot 13 tabel/171 baris identik dengan DB aktif; mode dry-run/--to/--commit",
      "Self-healing tanpa cron: predev/prestart hook backup bila terakhir > 24 jam + crontab produksi terdokumentasi",
      "Error monitoring Sentry server+client ENV-GATED (@sentry/nextjs) — DSN kosong = mati total, nol overhead CWV",
    ],
  },
  {
    version: "1.13.4",
    date: "2026-10-26",
    type: "patch",
    name: "Dokumen Hidup II",
    taskId: "34",
    highlights: [
      "README.md di-refresh penuh (ID+EN) agar 1:1 dengan kode: 11.876 URL / 15 seksi sitemap, 13 model Prisma, 33 rilis, riwayat Task 1–34 — plus seksi baru 'Analytics & Conversion Tracking GA4'",
      "Semua angka basi era v1.4.0 dikoreksi berdasarkan server hidup; badge header + roadmap + footer + kredit entitas resmi (v1.12.0) disesuaikan",
      "Sinkron scripts/ver.json (stagnan di v1.5.0) → v1.13.4 dengan stats terkini",
    ],
  },
  {
    version: "1.13.3",
    date: "2026-10-26",
    type: "patch",
    name: "Analitik Penuh",
    taskId: "33",
    highlights: [
      "GA4 G-KMZRQJQXCB aktif di SELURUH halaman: gtag.js dirender SSR di <head> root layout — satu pintu, nol rute terlewat, tahan semua mode build berkat fallback hardcode (tanpa .env)",
      "Tracking konversi full-funnel via trackEvent(): generate_lead (hero, lead-form, final-cta, kalkulator +value_estimate, kontak), sign_up (kursus email), chat_message (AI RIZKI)",
      "Preconnect/dns-prefetch googletagmanager.com · clarity.ms · wa.me — Core Web Vitals terjaga; menuntaskan langkah 4 ROADMAP-99",
    ],
  },
  {
    version: "1.13.2",
    date: "2026-10-25",
    type: "patch",
    name: "Peta Live",
    taskId: "32",
    highlights: [
      "Perbaikan laporan GSC \"Kesalahan HTTP 404\" pada /sitemap.xml: paket deploy statis dibangun ulang dari v1.13.1 (266 halaman, sebelumnya 48 dari build 2026-10-16) — sitemap ikut segar",
      "Sitemap statis konsisten otomatis: indeks 3 seksi (blog, glosarium, static 35 URL) + robots.txt disinkronkan; seksi kosong pasca-prune dihapus agar GSC bebas 404",
      "File deploy root dipulihkan: .htaccess & DEPLOY-IDWEBHOST.md kembali ke root (deploy-pack menempelkannya hanya if-exists — tanpa ini paket baru lahir tanpa routing/404/gzip cPanel)",
    ],
  },
  {
    version: "1.13.1",
    date: "2026-10-25",
    type: "patch",
    name: "Logo Resmi",
    taskId: "31",
    highlights: [
      "Hapus sisa logo template \"Z\" (huruf Z putih + animasi breathe — warisan template awal) dari /logo.svg; file kini berisi marka resmi situs: perisai emerald + centang emas, konsisten dengan favicon.svg",
      "Aset PNG utama (logo-icon.png, logo-icon-white.png, logo.png — karangan PP + bintang emas) terverifikasi visual bersih; rilis v1.14.0 \"Identitas Visual\" yang keliru dipasang sudah di-revert penuh (revert commit eab4f49)",
      "Verifikasi menyeluruh: nol referensi /logo.svg di kode (penggantian isi aman), manifest.json + metadata ikon + header/footer tetap logo PP, cache .next bersih dari aset Z",
    ],
  },
  {
    version: "1.13.0",
    date: "2026-10-25",
    type: "minor",
    name: "Peta Provinsi",
    taskId: "29",
    highlights: [
      "ROADMAP-99 langkah 7 — schema Service + OfferCatalog/Offer per wilayah: seluruh 38 hub provinsi /layanan/wilayah/{prov} & 516 hub kota kini membawa node Service dengan areaServed State/City (kode ISO 3166-2:ID + GeoCoordinates ibu kota) dan katalog Offer IDR dari harga nyata layanan anggota",
      "Bug laten geo: PROVINCE_GEO kehilangan Banten → /layanan/wilayah/banten* tanpa meta geo.region; kini lengkap 38/38 (ID-BT, Serang)",
      "Fix JSON-LD laten: setiap node schema di hub kini membawa @context sendiri (pola lama hanya node pertama) — QA verify-wilayah-schema.ts PASS 38 provinsi + 3 kota + regresi kategori",
    ],
  },
  {
    version: "1.12.0",
    date: "2026-10-25",
    type: "minor",
    name: "Identitas Resmi",
    taskId: "28",
    highlights: [
      "Entitas legal resmi situs → PT Top Konsultan Internasional: satu sumber LEGAL_ENTITY (site.ts) mengalir ke JSON-LD legalName/alternateName, meta publisher, /kontak, /kebijakan-privasi (id+en), FAQ invoice, halaman biaya & generator katalog, dokumen deploy publik",
      "Kredit support system → \"Support system by PT Top Konsultan Internasional\" di 30 locale footer + badge footer jadi tautan digiman.id; © footer kini atas nama PT Top Konsultan Internasional",
      "/tentang-kami: kartu Badan Usaha memuat entitas + dukungan sistem (tautan digiman.id); konstanta baru SUPPORT_SYSTEM + SUPPORT_SYSTEM_URL di site.ts",
    ],
  },
  {
    version: "1.11.0",
    date: "2026-10-25",
    type: "minor",
    name: "Sapa Langsung",
    taskId: "27",
    highlights: [
      "Floating WhatsApp CTA sitewide (langkah 5): tombol WA melayang di seluruh halaman publik dengan pesan kontekstual berisi URL halaman aktif + event GA4 whatsapp_click — sembunyi otomatis di /, /admin, /webmaster, /checkout; nomor tunggal dari landing-data.ts",
      "Langkah 3 tuntas: blok bundle \"Sering Diambil Bersama — Paket Hemat 10%\" kini juga di 500 halaman detail v1 (sebelumnya hanya v2/v3) — 2 pelengkap lintas kategori deterministik FNV-1a, CTA WA bundle + checkout tunggal",
      "Microsoft Clarity env-gated (langkah 4, kode siap): pasang NEXT_PUBLIC_CLARITY_ID di env → heatmap & session recording aktif tanpa deploy ulang kode; QA verify-order-cta.ts PASS",
    ],
  },
  {
    version: "1.10.0",
    date: "2026-10-25",
    type: "minor",
    name: "Mesin Redaksi",
    taskId: "26",
    highlights: [
      "Kalender editorial blog 3×/minggu (langkah 35): Senin=Panduan · Rabu=Regulasi (berita) · Jumat=Tips Pajak — berjalan penuh di CMS admin (Mission Control → Konten & SEO → tab Kalender Editorial)",
      "Bank topik kurasi 36 topik (12 minggu × 3 pilar) digulir otomatis & idempoten — slot bisa diedit, diganti dari bank, dilewati, dan satu-klik 'Tulis draft' membuat Post CMS ter-prefill (judul, kategori, kata kunci, sudut pandang, kerangka 3 H2)",
      "Siklus PLANNED → DRAFTED → PUBLISHED tersinkron otomatis dengan siklus hidup Post (terbit/unpublish/hapus), model EditorialSlot + API /api/admin/editorial + QA verify-editorial.ts PASS",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-10-25",
    type: "minor",
    name: "Kamus Raja",
    taskId: "25",
    highlights: [
      "Glosarium 214 istilah perizinan (langkah 41): 8 kategori — dasar/OSS, badan usaha, pajak, sektor, ketenagakerjaan, ekspor-impor, regulasi, proses — definisi 30-60 kata + 2 paragraf pendalaman + dasar hukum eksplisit",
      "Schema DefinedTerm + BreadcrumbList per istilah dan DefinedTermSet (214 hasDefinedTerm) di indeks — ramah featured snippet sekaligus rujukan kutipan AI/LLM",
      "Sitemap seksi glosarium (214 URL) + llms.txt + nav header & footer; indeks 11.661 → 11.876 URL, seksi sitemap 14 → 15",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-10-25",
    type: "minor",
    name: "Arena Banding",
    taskId: "24",
    highlights: [
      "Langkah 34 — arena perbandingan 48 → 78 halaman: +30 pasangan programatik dari katalog nyata (ISO, pajak, PMI, virtual office, tambang) + handmade NIB vs SIUP (lisensi warisan dihapus UU Cipta Kerja)",
      "Trio pertama 'PT vs CV vs PT Perorangan' (comparisons-trio.ts + TrioView): tabel 10 aspek 3-kolom ber-pewarnaan per pihak, peta keputusan 3 jalur — kartu mobile / grid desktop",
      "Fix internal-link /bandingkan/*: entitas base kini ke /layanan/{slug} masing-masing (bukan fallback nib) — sitemap bandingkan 78 URL, indeks 11.629 → 11.661",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-10-25",
    type: "minor",
    name: "Konten Raja",
    taskId: "23",
    highlights: [
      "Anti-thin content (langkah 33): prosa deterministik ±300 kata di 1.000 halaman Katalog v2/v3 + 65 halaman induk v1 — 100% kombinasi unik",
      "rich-content.ts: 4 paragraf business-real (konteks, dokumen & jebakan, timeline jujur, kewajiban pasca-terbit) — FNV-1a stabil antar build",
      "Fix overflow mobile latent: link bundle truncate wajib display:block + FAQ syarat sadar-kurung (tidak terpotong di dalam \"(...)\")",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-10-25",
    type: "minor",
    name: "Peta Nusantara",
    taskId: "22",
    highlights: [
      "Halaman kota level-3 diperluas 94 → 516 hub: seluruh 514 kab/kota resmi (BPS 2022) + 2 alias existing (langkah 25)",
      "Data baru kabkota-data.ts (516 entri terverifikasi per provinsi, nol duplikat slug, nol perubahan URL lama)",
      "/wilayah jadi engine internal-linking 554 halaman lokal + ItemList JSON-LD 516 kab/kota — indeks 11.207 → 11.629 URL",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-10-24",
    type: "minor",
    name: "SEO Titan",
    taskId: "21",
    highlights: [
      "FAQPage + HowTo schema & section nyata di 1.000 halaman Katalog v2/v3 (langkah 23)",
      "Ringkasan Cepat 40–60 kata (featured snippet) + internal-linking 38 hub wilayah (langkah 24/27)",
      "E-E-A-T blog (author url/knowsAbout + speakable) & perf: i18n lazy-load + chat widget idle-mount",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-10-22",
    type: "minor",
    name: "Version Master",
    taskId: "20",
    highlights: [
      "Sistem versi SemVer 2.0.0 resmi: 20 rilis dipetakan dari seluruh riwayat",
      "CHANGELOG.md Keep a Changelog 1.1.0 + WORKLOG.md (rename) ber-tag versi",
      "GET /api/version + badge versi di footer 11.207 halaman + softwareVersion JSON-LD",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-10-21",
    type: "minor",
    name: "Search Master",
    taskId: "19",
    highlights: [
      "Panel /webmaster: verifikasi 26 mesin pencari 4 tier — Google diprioritaskan",
      "API IndexNow terbukti hidup (ping 202 diterima jaringan nyata)",
      "Meta verifikasi 6 mesin via env + robots.txt diperbaiki (2 sitemap hilang)",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-10-21",
    type: "minor",
    name: "Blueprint 99",
    taskId: "18",
    highlights: [
      "ROADMAP-99.md: 99 langkah penyempurnaan dalam 12 fase (TERSIMPAN, belum dieksekusi)",
      "Quick Wins Top-10 + 3 Horison pertumbuhan + milestone kuartalan",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-10-21",
    type: "minor",
    name: "Emerald Docs",
    taskId: "17",
    highlights: [
      "README bilingual ID/EN 1.427 baris dengan full design animatif (53/53 anchor valid)",
      "WORKLOG terlengkap 650 baris + Lampiran statistik & peta artefak",
    ],
  },
  {
    version: "1.0.1",
    date: "2026-10-21",
    type: "patch",
    name: "Restart",
    taskId: "fix-preview",
    highlights: [
      "Fix preview hanya logo Z: dev server mati antar sesi — restart + E2E penuh",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-10-21",
    type: "major",
    name: "Mesin Revenue",
    taskId: "16",
    highlights: [
      "KepatuhanPRO MRR 6 SKU (Rp 499rb–39,9jt) + Instant Order 1.500 layanan",
      "Bundle hemat 10% + social proof di 1.000 halaman + hub /wilayah 38 provinsi",
      "Harga dikunci server-side (anti-manipulasi) — 11.207 URL terindeks",
    ],
  },
  {
    version: "0.10.0",
    date: "2026-10",
    type: "minor",
    name: "Pro v3",
    taskId: "4-a/b/c, 5 (Sesi 2)",
    highlights: [
      "Katalog v3: 500 layanan PP3-XX-NNN (6 kategori baru, lifecycle) → 11.206 URL",
    ],
  },
  {
    version: "0.9.1",
    date: "2026-10",
    type: "patch",
    name: "Phoenix",
    taskId: "1 reinstall (Sesi 2)",
    highlights: ["Clone ulang sandbox + seed 132 data demo + resep OOM-safe"],
  },
  {
    version: "0.9.0",
    date: "2026-10",
    type: "minor",
    name: "Premium v2",
    taskId: "14",
    highlights: [
      "Katalog v2: 500 layanan PP-XX-NNN dari file 'Terlengkap Se Asia' → 10.706 URL",
      "Total hemat katalog Rp 3,55 M — integrasi aditif, nol URL rusak",
    ],
  },
  {
    version: "0.8.0",
    date: "2026-10",
    type: "minor",
    name: "Kemitraan",
    taskId: "13",
    highlights: ["Program Kemitraan /mitra: 3 tier komisi + simulasi profit"],
  },
  {
    version: "0.7.0",
    date: "2026-10",
    type: "minor",
    name: "Funnel Emas",
    taskId: "12 / 12-b",
    highlights: [
      "4 halaman dedikasi CTA + 19 CTA sitewide diarahkan + 2 bug produksi dimitigasi",
    ],
  },
  {
    version: "0.6.1",
    date: "2026-10",
    type: "patch",
    name: "Dokumen Hidup",
    taskId: "11",
    highlights: ["README 959 baris berbasis kode aktual"],
  },
  {
    version: "0.6.0",
    date: "2026-10",
    type: "minor",
    name: "Mesin Deploy",
    taskId: "10",
    highlights: [
      "/download + AdminDeploy + pipeline static export cPanel (MD5, badge kesegaran)",
    ],
  },
  {
    version: "0.5.0",
    date: "2026-10",
    type: "minor",
    name: "Kepercayaan Visual",
    taskId: "8–9",
    highlights: ["5 foto kantor asli + mega-dropdown 5 grup + galeri beranda"],
  },
  {
    version: "0.4.1",
    date: "2026-10",
    type: "patch",
    name: "Patch Sitemap",
    taskId: "7",
    highlights: [
      "EMERGENCY: fix sitemap 500 sitewide → arsitektur sitemap permanen",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-10",
    type: "minor",
    name: "Gerak & Presisi",
    taskId: "6-a/b/c/final",
    highlights: [
      "Motion system compositor-only + audit SEO 25 masukan + rebuild /kontak",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-10",
    type: "minor",
    name: "Nusantara 30 Bahasa",
    taskId: "4-a/b, 4, 5",
    highlights: [
      "UI 30 bahasa (RTL penuh) + FAQ 51 Q&A + privasi v2.0 (UU PDP + GDPR)",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-10",
    type: "minor",
    name: "Katalog 500",
    taskId: "3",
    highlights: ["500 layanan BU-XX-NNN + sitemap 10.201 URL + rebranding"],
  },
  {
    version: "0.1.1",
    date: "2026-10",
    type: "patch",
    name: "Verifikasi Pertama",
    taskId: "2",
    highlights: ["E2E agent-browser: lead → SQLite → dashboard admin"],
  },
  {
    version: "0.1.0",
    date: "2026-10",
    type: "minor",
    name: "Fondasi",
    taskId: "1",
    highlights: [
      "Instalasi repo GitHub penuh: 12 model Prisma + Admin + checkout + 5 alat AI",
    ],
  },
];

/** Entri rilis berjalan (elemen pertama RELEASES). */
export const CURRENT_RELEASE: ReleaseEntry = RELEASES[0];

/** Statistik platform yang dikirim /api/version — singkron dengan site.ts. */
export const PLATFORM_STATS = {
  // Task 72: +1 URL halaman benchmark /kbli/benchmark-harga; 11.895 → 11.897
  // (mengikutkan /tim yang belum tercatat di konstanta ini sejak Task 64).
  indexedUrls: 11897,
  sitemapSections: 15,
  orderableServices: 1500,
  subscriptionSkus: 6,
  languages: 30,
  aiTools: 5,
  provinces: 38,
  prismaModels: 15,
} as const;

/** Ringkasan ringkas untuk tampilan footer/chip. */
export function versionLabel(): string {
  return `v${APP_VERSION}`;
}

/** Label panjang, mis. "v1.4.0 — Version Master". */
export function versionFullLabel(): string {
  return `v${APP_VERSION} — ${RELEASE_NAME}`;
}

/** Validasi ringan format SemVer (dipakai API untuk sanity check). */
export function isSemVer(v: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(v);
}
