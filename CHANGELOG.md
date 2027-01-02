## 🎨 [1.8.0] — 2027-01-02 — "Wajah Baru — Branding PusatPerizinan.com di Login & Halaman Error" (Task 126)

Atas permintaan owner (*"tolong brandingkan pasang gambar diatas … aku pilih resepsionis untuk di pasang login lalu jadikan gambar kedua itu sebagai terserah kamu mau pasang dimana"*).

### ✨ Added
- **Halaman login berformat dua panel.** Di layar lebar: panel kiri (55%) berisi foto lobi/resepsionis PusatPerizinan.com dengan blok brand — logo, **PUSATPERIZINAN.COM · Licensing Consultancy Services · PT. Top Konsultan Internasional — Since 2009** — dan keterangan Mission Control; formulir tetap di panel kanan. Di ponsel: foto menjadi baner atas (240 px) dengan blok brand ringkas, formulir di bawahnya. Tirai gradien memastikan teks terbaca.
- **Foto fasad kantor (papan nama PusatPerizinan.com)** menjadi latar halaman **404, 500, dan global-error**, dgn kartu pesan di atasnya dan baris brand kecil di bawah. `global-error` memakai `<img>` polos agar tetap tampil walau optimizer gambar ikut gagal.
- Aset baru `public/brand/`: `resepsionis.webp` (5000×3333 JPG 893 KB → 2000×1333 WebP 152 KB) dan `kantor-fasad.webp` (2000×1333 JPG 534 KB → 1800×1200 WebP 201 KB), dioptimasi dengan sharp. Gambar login dimuat lewat `next/image` responsif (`sizes`, `priority`): satu elemen untuk ponsel & desktop — browser hanya mengunduh varian yang sesuai (terukur: varian 390 w di ponsel, 792 w di desktop 1440).

### 🔒 Security
- Tidak ada perubahan pada jalur autentikasi: seluruh perilaku v1.6.1 tetap (fokus awal di username, password dikosongkan & difokuskan ulang setelah gagal, pesan sebab kegagalan v1.7.1). Gambar dekoratif bersifat `alt=""`/`aria-hidden`; sumber gambar same-origin (CSP `img-src 'self'`).

### 🧪 QA
- E2E browser (Chromium) pada build produksi: 1440×900 · 1366×768 · 390×844 — login salah → pesan inline, password dikosongkan, fokus kembali ke password; login benar → dashboard; tanpa gulir horizontal; **console 0 error**. Halaman 404 menampilkan latar fasad + kartu pesan.
- Regresi: `test:login` **83 PASS / 0 FAIL** · `test:admintools` 113 / 0 / 0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.

## 🩺 [1.7.1] — 2027-01-02 — "Petunjuk Jelas — Sebab Kegagalan Login & Pemeriksaan Kesehatan" (Task 125)

Atas laporan owner: *"Request tidak valid — aku login di pusatperizinan.web.id tapi ini yang keluar, fix dulu ini biar bisa login."* Pemeriksaan situs langsung: `/api/version` produksi melaporkan **1.3.1 (2026-12-14)** di Vercel — perbaikan login v1.6.1 dan password bawaan v1.7.0 **belum terpasang** di sana. Pada versi lama itu "Request tidak valid" adalah pesan generik untuk setiap exception di handler login (basis data tidak terjangkau / tabel belum dibuat / `ADMIN_SECRET` tidak valid), sehingga pemilik tidak mendapat petunjuk apa pun.

### 🔧 Changed
- **`POST /api/admin/auth` menjelaskan sebab kegagalan server** (menggantikan pesan generik): basis data → **503** dengan `code` `DB_NOT_CONFIGURED` · `DB_SCHEMA_MISSING` · `DB_UNREACHABLE`; `ADMIN_SECRET` kosong/< 32 karakter di produksi → **500** `ADMIN_SECRET_INVALID` (sebelumnya exception kabur tanpa penjelasan); body tidak terbaca → **400** `BODY_UNREADABLE` "Data login tidak terbaca oleh server. Muat ulang halaman…". Nilai rahasia tidak pernah dikembalikan; detail tetap di log server.

### ✨ Added
- **`GET /api/health`** — publik, `no-store`, HTTP 200: `{ ok, version, checks: { database, adminSecret }, hints }` dalam kata status (`ok` · `not_configured` · `schema_missing` · `unreachable` · `missing` · `too_short`) + langkah perbaikan. Satu alamat untuk mendiagnosis deployment baru (Vercel/VPS) tanpa membuka log. Tidak memuat rahasia apa pun.

### 🧪 QA
- Kodefikasi kegagalan disimulasikan lokal pada build produksi: (1) PostgreSQL dihentikan → login **503 DB_UNREACHABLE**, health `database: "unreachable"`; (2) `NODE_ENV=production` tanpa `ADMIN_SECRET` → login dgn password benar **500 ADMIN_SECRET_INVALID**, health `adminSecret: "missing"`; (3) kondisi normal → health `ok: true`, login 200.
- Regresi: `test:login` (+4 pemeriksaan health) PASS/0 FAIL · `test:admintools` 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.

## 🔑 [1.7.0] — 2027-01-02 — "Kunci Bawaan — Password Bootstrap untuk Instalasi Baru" (Task 124)

Atas mandat owner ("kerjakan") setelah risikonya dijelaskan: password bawaan untuk instalasi baru kembali tersimpan di kode. Ini **membalik sebagian** keputusan Task 77 (v1.2.0) yang menghapus password default dari repo — dicatat apa adanya di bawah.

### ✨ Added
- **`DEFAULT_SEED_PASSWORD` = `B3rk@h165165`** di `src/lib/admin-auth.ts`: dipakai **hanya** saat tabel `AdminUser` kosong (instalasi baru) **dan** akun tersebut tidak punya entri valid di env `ADMIN_SEED_PASSWORDS`. Urutan prioritas: (1) env per akun (minimal 8 karakter) → (2) password bawaan. Jalur "password acak kripto" dari Task 77 digantikan password bawaan.
- Peringatan di log server saat password bawaan terpakai: `[ADMIN-SEED] Password BAWAAN dari kode dipakai untuk akun: …` — **nilai password tidak dicetak**.

### ⚠️ Security (keputusan owner — dibaca sadar)
- Repo ini **publik**, sehingga password bawaan hukumnya **TERKETAHUI**: wajib diganti setelah login pertama (OWNER → menu Pengguna, atau Profil Saya). Di produksi, tetap disarankan menetapkan `ADMIN_SEED_PASSWORDS` agar password bawaan tidak pernah terpakai.
- **Akun yang sudah ada di database tidak berubah** — seed hanya berjalan saat tabel kosong (terverifikasi: akun lama menolak password bawaan, 401).

### 📝 Docs
- README §05 ("6 akun default"), Quick Start, §08, §09, §11, §15, FAQ, dan `.env.example` disesuaikan agar tidak lagi menyatakan "tidak ada password di repo"; riwayat aturan (v1.0 → v1.2 → v1.7) dicatat lengkap. Komentar kepala `scripts/seed-admin-users.ts` yang usang diperbaiki.

### 🧪 QA
- **Instalasi baru (database kosong, env hanya untuk `admin`)**: `ceo`, `manager`, `editor`, `seo`, `karyawan` login dengan password bawaan → **200**; `admin` + password bawaan → **401**, `admin` + password env → **200** (env menimpa); peringatan tercetak, nilai password tidak ada di log; seed idempoten.
- Regresi build produksi v1.7.0 pada database lama: `test:login` **79 PASS / 0 FAIL** · `test:admintools` 113 / 0 / 0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0 · test:tools 175 PASS.

## 🔐 [1.6.1] — 2027-01-02 — "Gembok Hidup — Sesi Ikut Basis Data, Gerbang Login Keras & Penyegaran Dependensi" (Task 123)

Atas permintaan owner ("install kedua repo, upgrade apa yang belum di-upgrade, test login pusatperizinan.web.id pastikan tidak ada bug satupun, push ke GitHub"): gerbang login diaudit menyeluruh — pembacaan kode, pemrotesan HTTP pada build produksi (token palsu, CSRF, timing, throttle, muatan tepi), dan E2E browser desktop + ponsel — lalu setiap temuan diperbaiki dan dikunci dengan smoke test regresi.

### 🐞 Fixed
- **BUG KRITIS "sesi beku" — perubahan peran tidak berlaku pada sesi aktif.** Token sesi menyimpan peran & nama saat login, dan `verifyToken` hanya memeriksa ulang `isActive`. Akibatnya akun yang diturunkan OWNER (mis. ADMIN → KARYAWAN) **tetap memakai hak ADMIN hingga 12 jam** di sesi yang sedang berjalan (terbukti: `GET /api/admin/users` dengan sesi lama tetap 200). Kini token hanyalah "tiket": id, email, nama, dan terutama **peran selalu dibaca dari basis data pada setiap request** — penurunan/penaikan peran berlaku **seketika** di semua sesi, dan peran yang tidak dikenal di DB membuat sesi gugur (fail-closed). Nonaktifkan akun sudah benar sejak v1.1.0 (tetap teruji).
- **Tombol "Keluar" tidak terjangkau di layar laptop.** Sidebar desktop `sticky h-screen` memuat 18 tab + Alat Data (±1.189 px) tanpa area gulir, sehingga footer sidebar (profil · Keluar · versi) terdorong ke y≈1.112 px dan **tidak pernah terlihat** pada viewport lebih pendek dari ±1.190 px — staf tidak bisa logout lewat UI (di 1440×900 terbukti lewat browser). Navigasi kini menyusut dan menggulir sendiri (`min-h-0 overflow-y-auto`); footer selalu tampak.
- **Fokus awal login di kolom yang salah** — `autoFocus` tertinggal di kolom *password* (warisan login password-tunggal), sehingga username yang diketik menjadi titik-titik. Fokus kini di kolom username; setelah login gagal, kolom password dikosongkan dan difokuskan ulang agar staf langsung mengetik ulang.
- **Kegagalan basis data dilaporkan sebagai 400 "Request tidak valid"** (menyesatkan staf & pemantau) → kini **503** "Sistem sedang tidak tersedia" dengan catatan error di log server. Karakter kontrol pada username (mis. `ad\0min`) sebelumnya memicu exception PostgreSQL → dibersihkan lebih dulu.

### 🔒 Security
- **Anti login CSRF**: `POST/PATCH/DELETE /api/admin/auth` menolak request lintas situs (**403**) berdasar `Sec-Fetch-Site: cross-site` atau `Origin` yang host-nya berbeda (terbukti sebelumnya: `fetch` no-cors `text/plain` dari `https://evil.example` diterima dan cookie diterbitkan). Klien non-browser tanpa header tersebut (curl, skrip QA, CI) tetap dilayani.
- **Anti enumerasi username lewat timing**: jalur "akun tidak ditemukan" kini menjalankan satu verifikasi scrypt terhadap hash umpan, sehingga durasinya setara dengan "password salah" (sebelumnya ±4 ms vs ±35 ms; kini ±38 ms vs ±38 ms).
- **Batas masukan**: username ≤ 120 dan password ≤ 512 karakter ditolak tanpa menyentuh basis data.
- **`Cache-Control: no-store`** pada seluruh `/api/admin/*` (aturan `next.config.ts`) dan eksplisit pada setiap respons `/api/admin/auth` — Next.js tidak menetapkan header cache pada route handler dinamis (terbukti pada build produksi), sehingga respons sesi sebelumnya tanpa arahan cache.

### ⬆️ Changed
- **Next.js 16.5.2 → 16.5.3** (pinned), `sharp` 0.34 → 0.35.6, `@types/node` 26.6.12, `@types/react` 19.3.4, serta pembaruan dalam rentang semver untuk radix-ui (20 paket), `@sentry/nextjs`, `@tanstack/react-query`, `react-hook-form`, `next-intl`, `zustand`, `tsx`, `bun-types`, `tw-animate-css`, `eslint-config-next`. `allowScripts` disinkronkan (`@swc/core` 1.16.32; entri usang dihapus) karena npm 11 kini menegakkannya.
- `pg` & `@types/pg` dinyatakan eksplisit sebagai dependensi (sebelumnya hanya dependensi transitif) — skrip smoke dan `prisma.config.ts` memakainya langsung.
- **Prisma DIPERTAHANKAN di 8.0.0-rc.27 / @prisma/orm-postgres 8.0.0-rc.20** (lihat § Known limitations/STATE): lompatan ke 8.0 stabil adalah rantai migrasi 10 langkah (rc.20 → … → rc.30 → 8.0) dengan skrip pada basis data produksi yang dipakai bersama dua aplikasi — bukan pembaruan rutin; direncanakan sebagai task tersendiri dengan backup & latihan.

### 🧪 QA
- Smoke E2E baru `scripts/smoke-login.mjs` (`npm run test:login`): **79 PASS / 0 FAIL** — halaman & header keamanan, 6 akun seed, login via email/huruf besar, atribut cookie (HttpOnly · SameSite=Lax · Max-Age 43200 · Secure), 401 identik untuk user tak dikenal & password salah, 12 muatan tepi → 400 (tak pernah 500), 7 uji anti lintas-situs, pemerataan timing, 6 uji token palsu/kedaluwarsa, **perubahan peran & nonaktifasi berlaku seketika pada sesi hidup**, logout, dan throttle (5 gagal → 429 + Retry-After, username lain tak terdampak, sukses mereset hitungan).
- Regresi pada build produksi: `test:admintools` **113 PASS / 0 FAIL / 0 SKIP** · HRIS 28 PASS · Payroll 47 PASS · editorial & wilayah PASS · `tsc --noEmit` 0 error · `eslint` 0 temuan · `db:verify` OK (hash kontrak tak berubah).
- E2E browser (Chromium headless): 1440×900 dan 1366×768 — login salah → pesan inline tanpa reload; login benar → dashboard; sesi bertahan setelah reload; **Keluar kini terjangkau dan mengembalikan ke halaman login**; cookie sesi tidak terbaca `document.cookie` (HttpOnly); **console 0 error**. Ponsel 390×844: form login & drawer navigasi rapi tanpa gulir horizontal.

### 📝 Known limitations (dicatat, bukan regresi)
- Token sesi bersifat stateless: setelah **logout** cookie dihapus dari browser, namun salinan token yang sempat dicuri tetap sah sampai kedaluwarsa (≤ 12 jam) — pencabutan sesi per-perangkat membutuhkan kolom `tokenVersion`/tabel sesi pada `contract.prisma` (perubahan kontrak lintas-repo).
- Peristiwa login (sukses/gagal) belum ditulis ke `AuditLog` (hanya `lastLoginAt`) — direkomendasikan sebagai penyempurnaan berikutnya.

## 🗼 [1.6.0] — 2027-01-01 — "Menara Kendali — Kokpit Keuangan, Kalender, Jejak Audit & Manajemen Akun" (Task 122)

Atas permintaan owner ("maksimalkan websiteku dengan menambahkan fitur-fitur dari AdminLTE v4 & Gentelella"): widget-widget klasik kedua template admin itu diadaptasi ke React + Tailwind **tanpa Bootstrap/jQuery**, diwarnai tema gelap Mission Control. Repo dasar widget: `src/components/admin/widgets.tsx` (Small Box · Callout · Timeline · Stepper) dan logika murni di `src/lib/admin/tools.ts`.

### ✨ Added
- **Panel "Keuangan & Operasional" di Mission Control**: 6 kartu Small Box (Pendapatan 30 hari dgn sparkline · Total pendapatan · Menunggu pembayaran · Menunggu keputusan · Pesanan dikerjakan · Selesai) · grafik area pendapatan 30 hari (sumbu "rapi" langkah 1/2/5×10ⁿ agar label tidak salah dibulatkan) · "Perlu Keputusan" (refund & konsultasi menunggu) · "Pesanan Berjalan" dgn Stepper 5 tahap yang **dihitung server** (logika identik dgn portal klien situs publik v1.86.0). API baru `GET /api/admin/finance` (OWNER/ADMIN/MANAGER).
- **Tab `Kalender`** (semua role): kisi bulanan mulai Senin + tombol "Hari ini" + agenda tanggal + "14 Hari ke Depan" + 4 kartu hitung (konsultasi · cuti · kedaluwarsa kontrak/dokumen · periode gajian). API baru `GET /api/admin/calendar?month=YYYY-MM`; data HRIS (cuti, kedaluwarsa, gajian) **hanya** untuk OWNER/ADMIN/MANAGER — peran lain melihat konsultasi saja (`hrisAllowed=false`).
- **Tab `Jejak Audit`** (OWNER/ADMIN/MANAGER): seluruh `AuditLog` dapat dicari (aksi, entitas, pelaku, kata kunci, jumlah baris), tampilan Linimasa/Tabel, perubahan field (diff) dapat dibuka, ekspor CSV. API baru `GET /api/admin/audit`.
- **Tab `Refund`** (OWNER/ADMIN/MANAGER): API refund sudah ada sejak Task 75/78 tetapi **belum pernah punya layar** — pengajuan nasabah tidak bisa diputus dari UI selama ini. Kini: saringan status (Diajukan → Putusan terkirim → Disetujui → Pencairan → Dibayar / Ditolak), pencarian, detail tiket, tombol keputusan sesuai langkah yang sah, riwayat tiket.
- **Tab `Pengguna`** (OWNER mengelola; ADMIN membaca): tambah akun staf, ubah peran, aktifkan/nonaktifkan, reset password, "login terakhir". API `POST /api/admin/users` baru; `PATCH` kini mendukung `role`.
- **Profil Saya** (klik nama di bilah samping): ubah nama tampilan & ganti password sendiri dgn daftar syarat (min. 10 karakter, tidak berulang, ada angka/simbol). API baru `PATCH /api/admin/auth`; `GET /api/admin/auth` kini juga mengembalikan `email`.
- **Invoice siap cetak** `/admin/invoice/[orderNo]`: kertas putih di atas dashboard gelap, tombol Cetak / Simpan PDF, stempel LUNAS / BELUM DIBAYAR jujur sesuai status pesanan, kaki dokumen menyatakan "bukan faktur pajak", catatan internal staf otomatis tersembunyi saat mencetak (`.pp-admin-no-print`). Tombol invoice baru di setiap baris tabel Pesanan.
- **Halaman 404, 500 (error boundary) dan global-error** bergaya dashboard — tanpa menampilkan pesan error mentah (hanya kode `digest` aman untuk pelacakan).

### 🔒 Keamanan & Kepatuhan
- **Anti-terkunci**: OWNER tidak dapat menonaktifkan atau menurunkan peran akunnya sendiri (400) — dashboard tidak pernah kehilangan pemilik.
- **Ganti password sendiri**: wajib password saat ini yang benar (403 bila salah), minimal 10 karakter, harus berbeda dari yang lama; sandi **tidak pernah** ditulis ke `AuditLog`.
- **Privasi refund**: nomor rekening & nomor identitas pemohon disamar di layar sampai staf sengaja menampilkannya (UU PDP 27/2022).
- **site-sync**: origin default situs publik dikoreksi `https://www.pusatperizinan.com` → `https://pusatperizinan.com` — redirect 301 pada `www` mengubah POST webhook revalidate menjadi GET (405), sehingga cache situs publik bisa tidak ikut segar.
- Kontrak skema **tidak berubah**: 38 model, `contract.prisma` byte-identik dengan repo saudara (hash-gate Task 77 tetap berlaku).

### ⬆️ Security
- **Next.js 16.4.1 → 16.5.2** (pinned): versi lama ditandai rentan oleh Next sendiri — `SecurityFatalError` menghentikan build.

### 🐞 Fixed
- Tombol aksi tabel Pesanan (WhatsApp, progres, tanda tangan) dan beberapa tombol outline lainnya tampil sebagai **kotak putih dengan ikon nyaris tak terlihat** (gaya bawaan tombol berlatar putih di atas dashboard gelap) → diberi latar gelap; ikon kini jelas terbaca (cek kontras otomatis di browser: 0 tombol bermasalah di tab Pesanan/Audit/Pengguna/Refund/dialog Profil).
- Kartu keuangan: label terpotong di lebar laptop → tersusun 3 kolum hingga layar sangat lebar (2xl), label boleh dua baris di layar sempit; tanpa gulir horizontal di ponsel 390 px.

### 🧪 QA
- Uji unit baru `scripts/verify-admin-tools.ts` (`npm run test:tools`): **175 PASS / 0 FAIL** — aturan peran, tanggal WIB (tengah malam UTC, tahun kabisat), kisi kalender, progres pesanan, deret pendapatan, sumbu grafik, validasi akun. Menangkap 1 bug alpha (tik sumbu pecahan terakumulasi) sebelum rilis.
- Smoke E2E baru `scripts/smoke-admin-tools.mjs` (`npm run test:admintools`): **113 PASS / 0 FAIL / 0 SKIP** — 401 anonim di 4 endpoint, bentuk payload finance/calendar/audit, RBAC ADMIN (403 kelola akun), ganti nama → cookie baru, ganti password dua arah (lama 401, baru 200, dikembalikan), audit berjejak tanpa sandi, pesanan QA → revenue bertambah tepat 1, invoice 200/redirect/404, bagian OWNER (buat akun 201, duplikat 409, anti-terkunci 400, akun QA peran rendah → 403 di finance/audit/users, nonaktif → 401 login) + cleanup penuh.
- E2E browser (agent-browser, 1440×900 & 390×844): login → overview dgn panel keuangan → Kalender → Jejak Audit → Pengguna (ADMIN & OWNER) → Refund → dialog Profil → invoice (PDF 1 halaman rapi, alat dashboard tersembunyi) → 404; **console 0 error**.
- `tsc --noEmit` 0 error · `eslint` 0 temuan · build produksi lolos · regresi smoke HRIS & Payroll tetap hijau.

## 💰 [1.5.0] — 2026-12-18 — "Company OS Fase 2 — ERP Payroll & Keuangan Internal" (Task 101)

ROADMAP-99 **langkah 101** (FASE 13) HIDUP di dashboard: tab **ERP · Payroll** — modul ERP kedua.

### ✨ Added
- **Tab `ERP · Payroll`** (role OWNER/ADMIN/MANAGER): 5 kartu (Karyawan Aktif · Periode Berjalan dgn status+jumlah slip+total · Gaji Dibayar bulan ini · Biaya Ops bulan ini · Arus Keluar tahun ini) · tabel 24 periode terakhir (status, jumlah slip, total, disetujui oleh, dibayar) · detail periode (daftar slip + edit bonus/komisi/potongan pada periode DRAFT) · catat/edit/hapus biaya operasional 8 kategori (OPERASIONAL/SEWA/UTILITAS/PAJAK_INTERNAL/MARKETING/ALAT/GAJI/LAINNYA) dgn tautan bukti · **arus kas keluar 12 bulan** (gaji periode PAID + biaya internal) · ekspor CSV slip.
- **Siklus penggajian forward-only**: buat periode (unik per tahun+bulan, duplikat 409) → **generate slip idempoten** dari seluruh karyawan AKTIF (gaji pokok di-*snapshot* dari HRIS `salaryBase`; nomor slip `PS-<tahun>-<bulan>-NNN` berurut unik; catatan otomatis bila gaji pokok belum di-set di HRIS) → **APPROVE** (wajib ≥1 slip; tercatat approvedBy/approvedAt; slip terkunci) → **PAID** (paidAt serentak period + slip; arsip kekal — edit & hapus ditolak 409).
- **Total slip dihitung SERVER**: `pokok + bonus + komisi − potongan` (batal ke nol) — nilai tak pernah dikirim dari client; input negatif ditolak aman (fallback nilai lama).
- **API `/api/admin/payroll`**: GET (ringkasan + periode + biaya + arus kas, dan `?periode=` detail slip) · POST (`jenis: periode | slip-generate | biaya`) · PATCH (`jenis: periode APPROVE/PAID | slip | biaya`) · DELETE (`jenis: periode` DRAFT saja | `jenis: biaya`) — RBAC `hasRole` server-side OWNER/ADMIN/MANAGER (pola Task 78) + `AuditLog` di tiap tulis/hapus.
- **Kontrak skema**: `contract.prisma` +3 model Payroll — `PayrollPeriod` (@@unique year+month) · `Payslip` (@@unique period+employee, slipNo unique) · `InternalExpense` — **35 → 38 model**, byte-identik dengan repo saudara (hash-gate Task 77); facade `src/lib/db.ts` +3 delegasi +2 field tanggal.
- **Generator `scripts/ver.json`** (`npm run ver:gen`, pola generator repo saudara Task 76): mirror 1:1 dari `version.ts` — ver.json tak lagi disunting manual.

### 🔒 Keamanan & Kepatuhan
- **Terpisah tegas dari metrik revenue klien (langkah 67)**: modul ini hanya memuat keuangan INTERNAL (gaji, komisi afiliasi langkah 77, bonus tim, biaya operasional) — notice eksplisit di kepala tab; margin operasional terlihat jujur tanpa tercampur metrik klien.
- Slip gaji di-proyeksikan sebagai identitas kerja ringan (nama, no induk, divisi) — tanpa kolom PDP sensitif; setiap tulis berjejak `AuditLog` (prasyarat langkah 105 Company OS).

### 🧪 QA
- Smoke E2E baru `scripts/smoke-payroll.mjs` (`npm run test:payroll`): **47 PASS / 0 FAIL** — 401 anonim, login RBAC, karyawan QA + snapshot gaji, duplikat periode 409, bulan 13 → 400, generate idempoten (2× → created 0, skipped konsisten), no slip unik & berurut, total server, nilai negatif aman, APPROVE wajib slip (400), kunci pasca-APPROVED (409), PAID forward-only (409), generate pada PAID (409), delete PAID (409), paidAt slip terisi, stats arus kas memuat gaji & biaya QA, biaya amount 0 → 400, biaya edit/hapus, jenis tak dikenal → 400, cascade cleanup bersih, audit Payroll berjejak (23 entri).
- E2E browser: login RBAC → tab "ERP · Payroll" di NAV → notice + 5 kartu + tabel → dialog Buat Periode (Desember 2026) → periode DRAFT tampil → detail dgn tombol Generate Slip → hapus DRAFT → kembali kosong; **console 0 error**.
- `tsc --noEmit` 0 error · `eslint .` 0 temuan · `prisma contract emit` + `db init` + `db sign` + `db verify` PASS (38 tabel) · regresi: smoke HRIS 28 PASS tetap hijau.
- FIX QA: relasi `include employee` + proyeksi ringan (pola Task 100); skrip smoke membaca `DATABASE_URL` dari `.env` repo; periode QA PAID dibersihkan langsung via DB (arsip tak bisa dihapus API — by design).

## 🏢 [1.4.0] — 2026-12-18 — "Company OS Fase 1 — ERP HRIS & Organisasi" (Task 100)

ROADMAP-99 **langkah 100** (FASE 13 "ERP & CRM Seluruh Karyawan" — langkah pertama ERP) MULAI HIDUP di dashboard: tab **ERP · HRIS**.

### ✨ Added
- **Tab `ERP · HRIS`** (role OWNER/ADMIN/MANAGER — NAV & server sepakat): 5 kartu ringkasan (Karyawan Aktif · Cuti Hari Ini · Kontrak Habis ≤30 hari · Absensi Hari Ini · Cuti Menunggu) · search nama/no induk/jabatan/divisi · filter status & divisi · paginasi · ekspor CSV · panel aktivitas 3 kolom (Absensi 7 hari · Cuti PENDING dulu · Arsip Dokumen dgn pengingat kedaluwarsa).
- **Master data karyawan**: profil, jabatan, divisi/tim, status kerja UU 13/2003 (PKWT/PKWTT/PERCOBAAN/MAGANG/PROYEK), kontrak mulai/habis (+peringatan ≤30 hari di tabel), gaji pokok (prasyarat Payroll langkah 101), catatan; nomor induk otomatis `PPZ-<tahun>-NNN` (boleh diisi manual, duplikat ditolak 409).
- **Absensi & cuti**: absensi idempoten satu baris per karyawan per tanggal (HADIR/IZIN/SAKIT/CUTI/DINAS/ALPHA — tulis ulang menimpa, terakhir menang); pengajuan cuti 5 jenis (TAHUNAN/SAKIT/MELAHIRKAN/PENTING/LAINNYA) → PENDING → keputusan OWNER/ADMIN/MANAGER; **APPROVED mengisi absensi hari cuti otomatis** kind=CUTI (upsert idempoten, pengaman kap 60 hari).
- **Arsip dokumen kepegawaian**: KONTRAK/SK/SERTIFIKAT/IDENTITAS/PAJAK/LAINNYA + tautan berkas + tanggal kedaluwarsa (berkas fisik tidak disimpan di DB).
- **API**: `GET/POST/PATCH /api/admin/hris` + `GET/POST/PATCH /api/admin/hris/aktivitas` — RBAC `hasRole` server-side (pola Task 78), `AuditLog` di tiap tulis (mandat PP Content OS #9).
- **Kontrak skema**: `contract.prisma` +4 model ERP HRIS — `Employee` · `AttendanceRecord` (@@unique employee+date) · `LeaveRequest` (siklus PENDING→APPROVED/REJECTED/CANCELLED) · `EmployeeDocument` — **30 → 35 model**, byte-identik dengan repo saudara (hash-gate Task 77); facade `src/lib/db.ts` +4 delegasi +12 field tanggal.

### 🔒 Keamanan & Kepatuhan
- **UU PDP 27/2022**: NIK & NPWP diperlakukan data pribadi sensitif — **selalu tersamar** (4 karakter pertama + `****`) di seluruh respons API & tabel UI; data utuh tidak pernah keluar dari server; relasi employee di endpoint aktivitas diproyeksikan ke identitas ringan (nama/no induk/divisi) saja.
- **UU 13/2003**: status kerja & cuti mengikuti istilah regulasi; cuti tahunan terstruktur dgn jejak keputusan (decidedBy/decidedAt).
- Setiap tulis berjejak `AuditLog` (actor/action/entity/summary/ip/UA) — mesin penjaga audit trail prasyarat langkah 105 (Company OS satu atap).

### 🧪 QA
- Smoke E2E baru `scripts/smoke-hris.mjs` (`npm run test:hris`): **28 PASS / 0 FAIL** — 401 anonim, login RBAC, create + no induk otomatis, PDP masking (NIK utuh absen dari seluruh respons), duplikat 409, absensi idempoten (tulis terakhir menang), cuti 3 hari → APPROVED → absensi otomatis 3 hari berjejak, dokumen, status CUTI/RESIGN, cascade delete bersih.
- E2E browser: login → tab ERP · HRIS render (PDP notice + 5 kartu + toolbar) → dialog Tambah Karyawan → simpan → tabel menampilkan `NIK 3204****` → console tanpa error; data uji dihapus penuh (11 jejak audit tetap tercatat sebagai bukti).
- `tsc --noEmit` 0 error · `eslint .` 0 temuan · `prisma contract emit` + `db init` + `db sign` + `db verify` PASS (35 tabel).
- FIX QA saat smoke: relasi `include` nested-object tak didukung facade (diam-abaikan) — diganti `include: { employee: true }` + proyeksi PDP-aman; skrip smoke kini membaca `DATABASE_URL` dari `.env` repo (bukan process.env sandbox).

# CHANGELOG — pusatperizinan.web.id

Semua perubahan penting aplikasi **Mission Control Dashboard** (pusatperizinan.web.id)
didokumentasikan di file ini. Format: [Keep a Changelog 1.1.0](https://keepachangelog.com/id/1.1.0/) ·
Versioning: [SemVer 2.0.0](https://semver.org/lang/id/) · Tanggal: WIB (Asia/Jakarta) ·
Ritme: **1 task = 1 nomor versi**. Rekam jejak tugas 1:1: [WORKLOG.md](./WORKLOG.md).
Riwayat platform bersama (situs publik pusatperizinan.com): [CHANGELOG repo saudara](https://github.com/gunaracorp/pusatperizinan/blob/main/CHANGELOG.md).

## 🐛 [1.3.1] — 2026-12-14 — "Guard Sandbox Pulih — ensure-pg.sh Hidup Kembali" (Task 79)

Rilis patch perbaikan bug nyata hasil audit ulang menyeluruh pasca-restart sandbox: guard bash `scripts/ensure-pg.sh` terbukti MATI sejak Task 78.

### 🛠 Fixed
- **`scripts/ensure-pg.sh` patah sintaks bash (guard predev/bootstrap mati total)** — audit `bash -n` atas seluruh skrip shell kedua repo menemukan satu-satunya kegagalan di salinan web.id: penambahan baris `ADMIN_SEED_PASSWORDS` pada Task 78 memakai escape `\'` di dalam format-string `printf` single-quote; pasangan quote jadi kacau (`line 27: unexpected EOF while looking for matching '`), skrip gagal **sebelum satu baris pun dieksekusi** — artinya pemulihan `.env` sandbox, initdb, start PostgreSQL, dan `npm run dev` (via predev) semuanya tidak pernah jalan pada basis ini. **Fix:** blok penulisan `.env` ditulis ulang dengan **heredoc** (tidak butuh escape kutip — kebal kelas bug ini), verifikasi `bash -n` lolos dan skrip dijalankan penuh di sandbox (initdb + start + `.env` dipulihkan).
- Koreksi sekalian di file yang sama: komentar stale "skema **14 model** diinisialisasi" → **30 model** (contract.prisma kanonik), header komentar kini menyebut pusatperizinan.web.id (bukan judul repo saudara).
- `core.fileMode=false` disarankan di klon sandbox — 93/67 file "terlihat berubah" pasca-recycle ternyata hanya flip mode 644→754 (0 baris konten), pola noise yang dua kali nyaris lolos ke commit.

### 🧪 QA
- `bash -n scripts/ensure-pg.sh` OK (sebelumnya gagal di baris 27) · skrip dijalankan penuh: initdb + `pg_ctl start` + `.env` dipulihkan + `prisma contract emit` OK (30 model) · basis kode v1.3.0 @ 78a4fd6: `tsc --noEmit` 0 error, `eslint .` 0 temuan, CI GitHub hijau · Nol perubahan kode TypeScript — patch murni opsional/bash · `ver.json` mirror 1:1 `version.ts` (5 rilis).

## 🔐 [1.3.0] — 2026-12-14 — "Gerbang Tertutup — RBAC Server-Side Total & Jalur Legacy Mati" (Task 78)

Eksekusi **P5 tingkat lanjut** dari rencana arsitektur hasil audit (sisa fase kode yang ditunda di Task 77 agar rilis tetap sempit): semua endpoint tulis dashboard ber-gate role server-side, dan jalur login legacy password-tunggal dihapus total.

### 🔒 Security — P5 tingkat lanjut (fase terakhir rencana audit)
- **Semua endpoint tulis kini ber-gate `hasRole` server-side** (17 endpoint / 23 method tulis yang sebelumnya hanya cek "sudah login"): PATCH `consultations`, `orders`, `service-categories`, `editorial`, `collections`, `notifications`, `checks`, `leads`, `services/[id]`, `refunds/[id]`; POST `orders/events`, `services`, `service-categories`, `editorial`, `posts`, `notifications`, `signatures`, `refunds`, `seed`; PUT `posts/[id]`; DELETE `services/[id]`, `posts/[id]`, `seed` — dulu role APA PUN (EDITOR, SEO, KARYAWAN) bisa mengubah status pesanan, memutus refund, menghapus layanan/artikel, dan menyentuh pengaturan notifikasi asal punya cookie valid; kini ditolak **403** dengan pesan role eksplisit. Bersama `mo` (Task 75) dan `users` (OWNER) yang sudah ber-gate, cakupan seluruhnya **19 endpoint / 27 method tulis — tanpa kecuali**.
- **Matriks role mengikuti NAV UI** (`dashboard.tsx`) supaya gate server = desain layar: Pesanan/Refund/Tanda-tangan `OWNER/ADMIN/MANAGER` · Konten/Blog/Editorial `OWNER/ADMIN/EDITOR/SEO` · Layanan/Kategori `OWNER/ADMIN/EDITOR/CATALOG` · Leads/Konsultasi `+KARYAWAN` · AI Checker `OWNER/ADMIN/KARYAWAN` · Database `OWNER/ADMIN/MANAGER/CATALOG` · Notifikasi & alat data demo `OWNER/ADMIN` · Pengguna tetap `OWNER`. Endpoint baca (GET) tetap cukup sesi aktif.
- **Jalur login legacy `ADMIN_PASSWORD` DIHAPUS total**: fungsi `adminPassword()`, cabang token legacy (`expiry.hmac` → role ADMIN), dan fallback `{password}` tanpa username di `POST /api/admin/auth` — login kini **wajib username** akun RBAC (400 bila kosong). Cookie sesi format lama otomatis gugur di `verifyToken` (dihapus bersama `verifyTokenLegacyHmac`) → pemegangnya diminta login ulang dengan akun masing-masing; setiap aksi kini terikat identitas + audit trail.
- **UI konsisten dengan server**: form login menonaktifkan tombol Masuk sampai username & password terisi (`login.tsx`); tombol "Isi/Hapus Data Demo" disembunyikan untuk role non-OWNER/ADMIN (`dashboard.tsx` — server tetap menolak 403 sebagai jaring pengaman); footer sidebar versi diperbarui (v1.3.0).

### 🔧 Fixed — konsistensi QA & dokumentasi
- **CI & skrip smoke pindah ke login RBAC** (dulu bergantung jalur legacy yang dihapus — pasti merah): `verify-followup.ts`, `verify-recovery.ts`, `scripts/seo/test-onpublish-hook.mjs` kini login `{username, password}`; workflow CI diberi `ADMIN_USERNAME: admin` + `ADMIN_SEED_PASSWORDS: {"admin":"ci-only-not-a-production-secret"}` agar seed 6 akun saat tabel kosong memakai password yang dikenal smoke. `ADMIN_PASSWORD` berubah makna: **password akun RBAC**, bukan lagi bypass.
- Dokumentasi env disinkron: `.env.example` (+`ADMIN_USERNAME`, +`ADMIN_SEED_PASSWORDS`, makna `ADMIN_PASSWORD` baru), README §05 (guard role total + login wajib username) & tabel variabel, runbook `PRISMA-POSTGRES-GRATIS.md` + `HOSTINGER-NODEJS-DEPLOY.md` + `remote-setup.sh` + `ensure-pg.sh`.
- Versi sinkron 6 titik: `version.ts` (APP_VERSION 1.3.0 + entri rilis Task 78) · `package.json` 1.3.0 · `scripts/ver.json` mirror (4 rilis dashboard) · CHANGELOG (entri ini) · WORKLOG Task 78 · STATE.md.

### 📊 Stats
- Nol URL publik berubah (dashboard tetap noindex) · Model data: 30 (tetap) · Dependensi baru: 0 · Method tulis ber-gate role: **27/27** (dulu 4/27 — hanya `mo` + `users`).

### 🧪 QA
- `tsc --noEmit` 0 error · `eslint .` 0 temuan · semua handler GET yang bergantung `guard()` lama dipindah ke pola `session()` (nol referensi yatim — diverifikasi grep) · ver.json mirror version.ts.

## 🔗 [1.2.0] — 2026-12-14 — "Sinkron Penuh — Webhook Blog, Batch Revalidate & Nol Kredensial" (Task 77)

Eksekusi rencana optimasi hasil AUDIT ARSITEKTUR yang disetujui owner — sisi dashboard: menutup rantai konten yang belum lengkap (blog), memperbaiki pengirim webhook yang diam, dan menghapus kredensial ter-commit dari repo.

### 🔗 Fixed — rantai konten & webhook (I-03, I-04)
- **Publish/unpublish/hapus blog kini memicu revalidate ke situs publik** (`src/app/api/admin/posts/route.ts`, `src/app/api/admin/posts/[id]/route.ts` — temuan audit I-03): dulu hanya ping IndexNow, sehingga halaman `/blog/<slug>` di pusatperizinan.com basi sampai ISR 300 s menangkapnya. Kini `pingMainRevalidate(["/blog", "/blog/<slug>"])` dikirim via `after()` pada create-PUBLISHED, update (termasuk unpublish), dan delete (slug diambil sebelum hapus).
- **Pengirim webhook tidak lagi diam** (`src/lib/site-sync.ts` — temuan I-04): (1) dulu `slice(0, 50)` — path ke-51 ke atas DIBUANG tanpa pesan; kini dipecah batch 50 dan semua dikirim; (2) `REVALIDATE_SECRET` kosong / kegagalan fetch / HTTP ≠ 200 kini dicatat `console.warn` (terlihat di Function Logs Vercel) — dulu ditelan `.catch(() => {})`; (3) timeout 5 s per batch dipertahankan (non-blocking, publish tidak pernah gagal karenanya).

### 🔒 Security (I-01 — P5)
- **Enam password default dihapus dari repo** (`src/lib/admin-auth.ts`): dulu ter-commit di kode dan tercantum lengkap di README — hukumnya TERKETAHUI publik. Bootstrap akun baru kini: (1) env `ADMIN_SEED_PASSWORDS` (JSON per username, min 8 karakter) — direkomendasikan; atau (2) password acak kripto (`crypto.randomBytes`, base64url) yang dicetak **sekali** ke log server dengan penanda `[ADMIN-SEED]`. Akun yang sudah ada di database **tidak terpengaruh** (seed hanya jalan saat tabel kosong). README §05 + langkah setup + .env.example diperbarui; instruksi rotasi password lama ditegaskan.

### 🛠️ Fixed — fondasi (P0, P6)
- **Lockfile kini di-commit** (P-08): `.gitignore` tidak lagi menolak `package-lock.json` — build Vercel/CI reproducible (dulu resolve dari rentang versi).
- **CI hash-gate kontrak dua arah** (P6): workflow kini membandingkan sha256 `src/prisma/contract.prisma` vs repo kanonik `gunaracorp/pusatperizinan` — berbeda = CI gagal; juga diperbaiki `pull_request.branches` yang rusak (`ain]`). Kedua repo kini byte-identik (sha256 `299751c7…`).
- `.env.example` +`ADMIN_SEED_PASSWORDS` + catatan `REVALIDATE_SECRET`.

### 📊 Stats
- Nol URL berubah (dashboard tidak punya URL publik terindeks) · Model data: 30 (tetap) · Kredensial ter-commit: **0** · Dependensi baru: 0.

### 🧪 QA
- `tsc --noEmit` 0 error · `eslint .` 0 temuan · pola `after()` webhook non-blocking (publish tetap sukses walau webhook gagal) · ver.json mirror version.ts (v1.2.0, 3 rilis dashboard).

---

## 🛡️ [1.1.0] — 2026-12-13 — "Perisai Mission Control — Hardening Keamanan & Sinkronisasi" (Task 76)

### 🔒 Security
- **FIX KRITIS — gate login `/admin` mati** (`src/app/admin/page.tsx`): `verifyToken` async tidak di-await → nilai balik berupa Promise yang selalu truthy → dashboard ter-serve ke **semua pengunjung anonim** dan client terjebak reload loop tak berujung (fetch `/api/admin/auth` gagal → `window.location.reload()`). Kini `await` + komentar penjelas.
- **FIX KRITIS — 2 endpoint bocor PII tanpa auth**: `GET /api/admin/followup` dan `GET /api/admin/recovery` memakai pola `!verifyToken(...)` tanpa await (guard selalu lolos) → antrean berisi nama lead, nomor WhatsApp, nilai estimasi kontrak, dan link pembayaran bisa ditarik siapa pun. Kini 401 untuk anonim.
- **Throttle login anti-brute-force** (`src/lib/login-throttle.ts` baru): 5 kegagalan per kombinasi IP+username dalam jendela 10 menit → kunci 10 menit (HTTP 429 + `Retry-After`); login sukses membersihkan riwayat; GC bucket anti-bocor memori. Klaim README "login rate terbatas" kini didukung kode.

### 🛠️ Fixed
- **FIX KRITIS #3 — jalur login legacy transisi mati** (ditemukan CI smoke): `verifyToken` melakukan re-check `isActive` ke DB untuk SEMUA sesi — sesi legacy (id `"legacy"`, jalur env `ADMIN_PASSWORD`) tidak punya baris `AdminUser` → selalu ditolak 401 **setelah login sukses**. Kini sesi legacy dikecualikan dari re-check DB (dicek saat login dari env; memalsukan butuh `ADMIN_SECRET`). Bug dulu tertutupi oleh gate yang bocor — setelah FIX #1, CI langsung menampakkan gejalanya.
- **Scheduler follow-up/recovery dihapus dari dashboard** (`src/instrumentation.ts`): dulu `startFollowUpScheduler()` ikut terbawa dari situs publik dan menyala tiap 15 menit (default `FOLLOWUP_SWEEP_MINUTES`) pada **database yang sama** dengan situs publik — dua sweep bersamaan berisiko dobel-kirim pesan WA/Telegram ke lead (log idempotensi ditulis setelah kirim). Antrean tetap terlihat read-only via API admin.
- **`next.config.ts` dibersihkan dari warisan situs publik**: rewrite `/sitemap.xml → /api/sitemap-index` (route tidak ada di app ini → 404 permanen) dan 12 redirect `/lowongan-kerja/*` ke halaman yang tidak ada dihapus.
- **Inkonsistensi versi ditutup total**: `scripts/ver.json` warisan situs publik (1.43.0, 67 entri, prismaModels 29) diregenerasi untuk dashboard; `/api/version` `nextRelease` hardcode "v1.42.0" kini turunan konstanta `NEXT_RELEASE_NOTE`; `PLATFORM_STATS` kini statistik dashboard yang benar (12 tab, 17 register, 6 role, 24 API, 30 model) + komponen warisan landing tetap ter-serve angka platform yang konsisten.
- **Komentar kontrak prisma dikoreksi**: daftar role `AdminUser` (menambah MANAGER & KARYAWAN) dan "19 register" → **17 register** `MoEntry`.

- **FIX #4 — smoke CI recovery diadaptasi ke kontrak arsitektur** (ditemukan CI): `scripts/verify-recovery.ts` masih memanggil `POST /api/cron/recovery` yang memang tidak ada di dashboard (sisa salinan Task 75 dari situs publik) → 404 HTML → SyntaxError. Kini smoke JUSTRU mengetes kontrak: endpoint cron harus TIDAK ada di dashboard (HTTP 404) dan dashboard tidak boleh menyisakan `RecoveryLog` (anti dobel-kirim) — kegagalan kontrak = CI gagal.

- **FIX #5 — smoke wilayah diadaptasi ke kontrak dashboard** (ditemukan CI): `scripts/verify-wilayah-schema.ts` masih mengetes 41 halaman publik (`/layanan/wilayah/*` × 38 + kota + kategori) yang memang milik situs publik → 404 semua → CI gagal. Kini: integritas data library (38 provinsi ↔ PROVINCE_GEO) + kontrak pemisahan (halaman publik sampel WAJIB 404 di dashboard — kebocoran warisan = CI gagal) + `/api/version` tetap hidup dengan field versi terbaca.
- **Smoke CI kini mengetes kontrak pemisahan, bukan halaman yang tidak ada** — tiga lapis QA: follow-up API (4 PASS), recovery API + kontrak anti-dobel-kirim (6 PASS), data wilayah + kontrak pemisahan.

### 🧹 Changed / Removed
- Duplikasi kode disatukan: `normalizeWaDigits`, `brand`, `SWEEP_BATCH` kini satu definisi di `src/lib/wa-utils.ts` (dulu identik terduplikasi di `followup.ts` dan `recovery.ts` — perubahan satu sisi mudah lupa sisi lain).
- 3 tests shell warisan dihapus (`tests/*.sh`): merujuk folder `.zscripts` yang tidak pernah ada di repo — gagal langsung 100%.
- `.env.example` **baru**: 25+ variabel terdokumentasi per kategori (wajib / sinkronisasi lintas-app / scheduler / notifikasi / pembayaran / monitoring) — dulu tidak ada sama sekali.

### 📊 Stats
- Endpoint ter-guard auth: 21/21 (dulu 19/21) · Endpoint ber-rate-limit: 1 (login) · File env template: 0 → 1 · Duplikasi utilitas: 2 → 0 · tsc 0 error · eslint 0 temuan.

## 🚀 [1.0.0] — 2026-12-13 — "Mission Control Terpisah" (Task 75)

### Added
- Dashboard admin terpisah (RBAC 6 akun: CEO/ADMIN/MANAGER/EDITOR/SEO/KARYAWAN) dengan satu database bersama situs publik.
- Master Operations: 17 register operasional (dari workbook owner) — CRUD + search + filter + CSV + audit trail.
- CMS Layanan & Konten terpindah utuh dari situs publik; sinkron konten via webhook revalidate ke pusatperizinan.com.
