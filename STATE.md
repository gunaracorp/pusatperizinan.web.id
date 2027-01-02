# STATE.md — pusatperizinan.web.id (Dashboard Admin Terpisah)

> Kontrak sesi: satu sesi = satu dashboard. Baca dulu, jangan eksplorasi ulang.

## 1. Identitas
| Atribut | Nilai |
|---|---|
| Peran | Dashboard admin terpisah untuk PusatPerizinan.com (mandat Task 75) |
| Database | SAMA dengan situs publik — satu DATABASE_URL (skema kanonik salinan contract.prisma **35 model**) |
| Stack | Next.js 16.5.3 · React 19 · Prisma ORM 8 RC (8.0.0-rc.27 / orm-postgres rc.20 — lihat §2) · standalone build (Hostinger Node.js) |
| Versi | v1.8.0 "Wajah Baru — Branding PusatPerizinan.com di Login & Halaman Error" |
| Auth | RBAC 6 akun AdminUser (scrypt) — seed otomatis saat login pertama; **password BAWAAN instalasi baru `B3rk@h165165` ada di kode (v1.7.0, mandat owner; env ADMIN_SEED_PASSWORDS menimpa per akun; wajib diganti setelah login pertama)**; login WAJIB username (jalur legacy ADMIN_PASSWORD dihapus v1.3.0); SELURUH endpoint tulis ber-gate hasRole server-side; **sejak v1.6.1 peran/nama sesi dibaca dari DB tiap request** (perubahan peran berlaku seketika), request lintas situs ditolak 403, timing anti-enumerasi, API admin `no-store` |
| Modul | 12 tab dashboard (per role) + Master Operations 17 register (MoEntry) + CMS Layanan + Konten & SEO |
| Sinkron situs publik | webhook POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate (Bearer REVALIDATE_SECRET) saat konten terbit; ISR 300s di situs publik sebagai fallback |
| Cron | TIDAK ADA di sini — follow-up/recovery hanya jalan di situs publik (anti duplikasi) |

## 2. Status Saat Ini (2027-01-02 — Task 126, v1.8.0 · Wajah Baru)

- ✅ **v1.8.0 "Wajah Baru" (Task 126)** — branding atas permintaan owner: login dua panel (foto lobi/resepsionis + blok brand PUSATPERIZINAN.COM · Licensing Consultancy Services · PT. Top Konsultan Internasional — Since 2009; baner atas di ponsel) dan foto fasad kantor sebagai latar halaman 404/500/global-error. Aset WebP dioptimasi di `public/brand/` (152 KB & 201 KB); dimuat responsif via next/image. Jalur autentikasi tidak berubah.
- ✅ QA: browser 1440×900 / 1366×768 / 390×844 (console 0 error, tanpa gulir horizontal) · test:login 83/0 · admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.
- 📌 **PRODUKSI BELUM TERPASANG:** pemilik melaporkan `/api/health` → 404. `/api/version` produksi = **1.7.0** (Vercel) → v1.7.1 (diagnosis login + /api/health) dan v1.8.0 belum ter-deploy; tidak ada auto-deploy dari `main` yang terlihat (v1.7.1 sudah >1 jam di main tanpa terpasang). **Owner perlu deploy ulang di Vercel** (Deployments → Redeploy commit terbaru `main`). Akar masalah login di produksi tetap: kueri basis data gagal (503 pada v1.7.0) → lihat §2b/§2c dan `/api/health` setelah deploy.
- 📌 Gambar brand: `public/brand/resepsionis.webp` (login) & `public/brand/kantor-fasad.webp` (error). Ganti file dgn nama sama untuk memperbarui.

## 2c. Status Arsip (2027-01-02 — Task 125, v1.7.1 · Petunjuk Jelas) — diarsipkan Task 126

- ✅ **v1.7.1 "Petunjuk Jelas" (Task 125)** — laporan owner "Request tidak valid" saat login di produksi. DIAGNOSIS: **produksi (Vercel) masih menjalankan v1.3.1 (2026-12-14)** — bukan main; pada kode lama setiap exception login menjadi "Request tidak valid". Perbaikan sesi ini (v1.6.1–v1.7.0) belum terpasang di sana.
- ✅ Kode: login menjelaskan sebab (503 DB_NOT_CONFIGURED/DB_SCHEMA_MISSING/DB_UNREACHABLE · 500 ADMIN_SECRET_INVALID · 400 BODY_UNREADABLE) + API baru **GET /api/health** (publik, no-store, tanpa rahasia) → status basis data & ADMIN_SECRET + hint perbaikan.
- ✅ QA: 3 mode kegagalan disimulasikan lokal (PG dihentikan; secret kosong di produksi; normal) · test:login PASS/0 FAIL · admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.
- 📌 **TINDAKAN OWNER (di luar jangkauan sandbox — tidak ada akses Vercel):** (1) deploy ulang project Vercel dari `main` terbaru (produksi masih v1.3.1); (2) buka `https://pusatperizinan.web.id/api/health` → baca `checks` & `hints`; (3) pastikan Environment Variables Vercel memuat `DATABASE_URL` yang **terjangkau dari Vercel** (database embedded di VPS Hostinger TIDAK terjangkau dari luar — perlu Postgres terkelola; lihat docs/PRISMA-POSTGRES-GRATIS.md) dan `ADMIN_SECRET` ≥ 32 karakter; (4) pada database itu jalankan `npm run db:init` + `db:sign`; (5) login: bila tabel akun masih kosong → user id ceo/admin/… + password bawaan `B3rk@h165165`; bila akun sudah ada → password lama atau reset lewat OWNER.
- 📌 Vercel Security Checkpoint aktif di web.id (menolak klien non-browser) — wajar untuk dashboard; pastikan TIDAK diterapkan ke situs publik .com (SEO).

## 2b. Status Arsip (2027-01-02 — Task 124, v1.7.0 · Kunci Bawaan) — diarsipkan Task 125

- ✅ **v1.7.0 "Kunci Bawaan" (Task 124)** — mandat owner setelah risiko dijelaskan: `DEFAULT_SEED_PASSWORD = "B3rk@h165165"` di `src/lib/admin-auth.ts`. Dipakai HANYA saat tabel AdminUser kosong dan akun tidak punya entri env `ADMIN_SEED_PASSWORDS` (env menimpa per akun). Akun yang sudah ada di database TIDAK berubah (terverifikasi 401 utk password bawaan pada akun lama). Peringatan `[ADMIN-SEED]` tercetak tanpa nilai password.
- ⚠️ **Repo publik → password bawaan = TERKETAHUI.** Wajib diganti setelah login pertama (OWNER → Pengguna / Profil Saya); di produksi tetap disarankan `ADMIN_SEED_PASSWORDS`. Riwayat aturan: v1.0 ada 6 password default → v1.2.0 dihapus (audit I-01) → v1.7.0 password bawaan tunggal dikembalikan atas mandat owner.
- ✅ QA: instalasi baru E2E (5 akun + bawaan → 200; akun env: bawaan 401, env 200) · regresi: test:login 79/0 · admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0 · test:tools 175.
- 📌 **Jawaban pertanyaan owner "apa user id dan passwordnya?"**: user id = `ceo`, `admin`, `manager`, `editor`, `seo`, `karyawan`. Password **server produksi tidak berubah** oleh rilis ini — akun produksi sudah ada sejak Task 75/77 dengan password dari `ADMIN_SEED_PASSWORDS` server atau acak yang dulu dicetak di log. Cara memakai password bawaan di produksi: login sebagai ceo → menu Pengguna → reset password akun; bila terkunci total: `UPDATE "AdminUser" SET "passwordHash" = '<hash>' WHERE email = '<email>'` lewat klien SQL, dengan hash scrypt (`scrypt$<salt-hex-16B>$<scrypt-64B-hex>`).

## 2a. Status Arsip (2027-01-02 — Task 123, v1.6.1 · Gembok Hidup) — diarsipkan Task 124

- ✅ **v1.6.1 "Gembok Hidup" (Task 123)** — audit & perbaikan menyeluruh gerbang login (mandat owner: "test login … pastikan tidak ada bug satupun") + penyegaran dependensi. **Bug kritis diperbaiki: "sesi beku"** — peran pada sesi aktif tidak pernah dicek ulang (akun yang diturunkan OWNER tetap berhak ADMIN ≤ 12 jam); kini `verifyToken` membaca id/email/nama/**peran** dari DB pada setiap request. **Bug UX diperbaiki: tombol "Keluar" tidak terjangkau di viewport < ±1.190 px** (sidebar sticky tanpa gulir) — staf laptop tidak bisa logout; nav kini menggulir sendiri.
- ✅ Pengerasan `/api/admin/auth`: tolak request lintas situs (403; login CSRF terbukti diterima sebelumnya) · scrypt umpan agar "user tak dikenal" ≈ "password salah" (±38 ms vs ±38 ms; sebelumnya 4 vs 35 ms) · karakter kontrol dibersihkan · batas masukan 120/512 · DB gagal → 503 (bukan 400) · `Cache-Control: no-store` untuk seluruh `/api/admin/*`. Fokus awal login di username; password dikosongkan setelah gagal.
- ✅ QA: smoke baru `npm run test:login` **79 PASS/0 FAIL** · `test:admintools` 113 PASS/0 FAIL/0 SKIP · HRIS 28 · Payroll 47 · editorial & wilayah PASS · tsc 0 · eslint 0 · build produksi OK · E2E browser 1440×900 / 1366×768 / 390×844, console 0 error.
- ✅ Dependensi: Next.js 16.5.2 → **16.5.3**, sharp 0.35.6, @types, radix-ui ×20, sentry, react-query, react-hook-form, next-intl, zustand, tsx, bun-types, tw-animate-css, eslint-config-next (dalam rentang semver); `pg`/`@types/pg` eksplisit; `allowScripts` disinkronkan (npm 11 menegakkannya). Repo saudara disegarkan sama (Task 122 di sana, v1.86.1).
- ⚠️ **Prisma TETAP di 8.0.0-rc.27 / orm-postgres 8.0.0-rc.20 (sengaja).** Versi stabil (prisma 8.0.2, orm-postgres 8.0.1) ada, tetapi lompatan rc.20 → 8.0 adalah **rantai migrasi 10 langkah** (rc.20→21→…→30→8.0; panduan resmi: `skills/prisma-8/upgrading/app` di paket, jalankan `npx prisma skills sync` lalu hapus foldernya) dengan skrip pada **basis data** (format kontrak `schemaVersion`→`formatVersion`, stored-files-format-version, contract-hash-inputs) dan aturan deploy serentak — database dipakai bersama DUA aplikasi. Rencana: task tersendiri — backup DB produksi → latihan di salinan → jalankan rantai di web.id & pusatperizinan → `db:verify:strict` → smoke penuh → deploy. `pg`, `@types/pg` dan 4 paket `@prisma/orm-*` menjadi peerDependency di versi stabil (tidak terpasang otomatis karena `.npmrc` legacy-peer-deps) — sudah diantisipasi dengan deklarasi `pg` eksplisit.
- 📌 Antrean upgrade MAYOR (diperlukan task/UI-test sendiri, bukan drop-in): recharts 2→3, eslint 9→10, typescript 5.9→7, lucide-react 0.525→1.x, @mdxeditor/editor 3→5, @hookform/resolvers 5→7, @tanstack/react-table 8→9, react-day-picker 9→10, react-resizable-panels 3→4, react-syntax-highlighter 15→16, dotenv 17→18, uuid 11→14, @embedded-postgres 18→19 beta.
- 📌 Known limitation sesi: token stateless — logout menghapus cookie di browser, tetapi token yang sempat dicuri tetap sah ≤ 12 jam (butuh `tokenVersion`/tabel sesi = perubahan kontrak lintas-repo). Peristiwa login belum masuk `AuditLog` (rekomendasi berikutnya).
- ⏳ Sisa FASE 13 di dashboard ini: langkah 102 (Operasi & Dispatch), 103 (Pengetahuan & SOP), 104 (CRM Akun Korporat), 105 (Company OS satu atap).
- 📌 Token GitHub owner ditempel kembali di chat sesi ini — WAJIB di-revoke/diganti setelah push.

## 3. Status Arsip (2027-01-01 — Task 122, v1.6.0 · Menara Kendali)

- ✅ **v1.6.0 "Menara Kendali — Kokpit Keuangan, Kalender, Jejak Audit & Manajemen Akun" (Task 122)** — adaptasi widget AdminLTE v4 & Gentelella (tanpa Bootstrap/jQuery): panel **Keuangan & Operasional** di overview (6 Small Box, grafik 30 hari, Perlu Keputusan, Pesanan Berjalan dgn Stepper dari server) · tab **Kalender** · **Jejak Audit** · **Pengguna** · layar keputusan **Refund** (API-nya sudah ada sejak Task 75/78 tanpa UI) · **Profil Saya** (ubah nama/ganti password sendiri) · **invoice siap cetak** `/admin/invoice/[orderNo]` · halaman 404/500/global-error. Tab 14 → 18; API route file 27 → 31. Kontrak skema TIDAK berubah (38 model).
- ✅ Keamanan: anti-terkunci OWNER (400), password sendiri wajib password lama benar (403) & min 10 karakter, sandi tak pernah masuk AuditLog, data rekening refund tersamar, HRIS di Kalender hanya OWNER/ADMIN/MANAGER, Next.js 16.4.1 → 16.5.2 (SecurityFatalError pada versi lama).
- ✅ QA: unit `npm run test:tools` 175 PASS/0 FAIL · smoke E2E `npm run test:admintools` 113 PASS/0 FAIL/0 SKIP (termasuk bagian OWNER) · E2E browser desktop 1440 + ponsel 390, console 0 error, invoice PDF 1 halaman · tsc 0 · eslint 0 · regresi smoke HRIS/Payroll hijau.
- ✅ Versioning 7 titik: version.ts · package.json + lockfile · ver.json (ver:gen) · CHANGELOG [1.6.0] · WORKLOG Task 122 · STATE · README.
- ✅ Jawaban arsitektur owner: repo web.id dan pusatperizinan **saling terhubung** lewat SATU database PostgreSQL (contract.prisma identik + hash-gate CI), webhook revalidate dashboard → situs publik (`POST /api/internal/revalidate`), dan redirect `/admin` di situs publik. Rekomendasi: **tetap dua repo + dua domain** (.com = situs publik, web.id = dashboard) — alasan lengkap di README seksi arsitektur.
- ⏳ Sisa FASE 13 di dashboard ini: langkah 102 (Operasi & Dispatch), 103 (Pengetahuan & SOP), 104 (CRM Akun Korporat), 105 (Company OS satu atap).
- 📌 Token GitHub owner pernah ditempel di chat — WAJIB di-revoke/diganti setelah sesi ini.

## 4. Status Arsip (2026-12-18 — Task 101, v1.5.0)

- ✅ **v1.5.0 "Company OS Fase 2 — ERP Payroll & Keuangan Internal" (Task 101)** — ROADMAP-99 langkah 101 HIDUP: kontrak +3 model Payroll (PayrollPeriod @@unique year+month · Payslip @@unique period+employee + slipNo unique · InternalExpense) 35→38 model byte-identik dengan repo saudara (hash-gate pola Task 77); tab **ERP · Payroll** (OWNER/ADMIN/MANAGER) hidup: periode penggajian bulanan, generate slip idempoten dari karyawan AKTIF (gaji pokok snapshot dari HRIS salaryBase, no slip PS-<tahun>-<bulan>-NNN berurut), edit bonus/komisi/potongan per slip (hanya DRAFT), biaya operasional 8 kategori + tautan bukti, arus kas keluar 12 bulan (gaji PAID + biaya internal), ekspor CSV slip; **siklus forward-only DRAFT → APPROVED → PAID terkunci setelah dibayar**; **total slip dihitung SERVER (pokok+bonus+komisi−potongan)**; TERPISAH TEGAS dari metrik revenue klien (langkah 67).
- ✅ QA: smoke E2E baru `scripts/smoke-payroll.mjs` 47 PASS/0 FAIL (RBAC 401, duplikat 409, bulan invalid 400, generate idempoten, total server, nilai negatif aman, kunci pasca-APPROVED, PAID forward-only, biaya validasi/edit/hapus, arus kas, audit berjejak, cascade cleanup) · E2E browser: tab Payroll render + dialog buat periode + detail + hapus DRAFT + console bersih · tsc 0 · eslint 0 · contract emit/init/sign/verify PASS (38 tabel) · regresi smoke HRIS 28 PASS tetap hijau.
- ✅ Bonus infra: generator `scripts/ver.json` (npm run ver:gen, pola Task 76 repo saudara) — ver.json kini mirror 1:1 version.ts, tak lagi disunting manual.
- ✅ Versioning 6 titik: version.ts (1.5.0 + entri Task 101 + stats adminTabs 14/apiRoutes 27/prismaModels 38) · package.json 1.5.0 (+ script test:payroll & ver:gen) + lockfile 2 titik root · ver.json mirror 7 rilis · CHANGELOG [1.5.0] · WORKLOG Task 101 · STATE · README · sidebar footer v1.5.0.
- ⏳ Sisa FASE 13 di dashboard ini: langkah 102 (Operasi & Dispatch), 103 (Pengetahuan & SOP), 104 (CRM Akun Korporat), 105 (Company OS satu atap RBAC + audit trail — AuditLog & hasRole sudah jadi fondasinya).
- 📌 Token GitHub owner WAJIB di-revoke setelah sesi.

## 5. Status Arsip (2026-12-18 — Task 100, v1.4.0)

- ✅ **v1.4.0 "Company OS Fase 1 — ERP HRIS & Organisasi" (Task 100)** — ROADMAP-99 langkah 100 MULAI: kontrak +4 model ERP HRIS (Employee, AttendanceRecord, LeaveRequest, EmployeeDocument) 30→35 model byte-identik dengan repo saudara (hash-gate pola Task 77); tab **ERP · HRIS** (OWNER/ADMIN/MANAGER) hidup: master karyawan (no induk otomatis PPZ-<tahun>-NNN, status kerja UU 13/2003, kontrak + peringatan ≤30 hari, salaryBase prasyarat Payroll langkah 101), absensi idempoten (@@unique employee+date), cuti dgn keputusan (APPROVED mengisi absensi otomatis kind=CUTI), arsip dokumen ber-tautan + kedaluwarsa; API /api/admin/hris + /api/admin/hris/aktivitas ber-RBAC hasRole + AuditLog di tiap tulis; **UU PDP: NIK/NPWP selalu tersamar (4 karakter + ****) — utuh tak pernah keluar dari server**.
- ✅ QA: smoke E2E `scripts/smoke-hris.mjs` 28 PASS/0 FAIL (RBAC 401, PDP masking, duplikat 409, idempoten, auto-attendance cuti, cascade cleanup) · E2E browser: tab render + dialog tambah karyawan + tabel NIK tersamar + console bersih · tsc 0 · eslint 0 · contract emit/init/sign/verify PASS (35 tabel).
- ✅ FIX QA saat smoke: facade `include` nested-object diam-abaikan (→ 500) — diganti include:{employee:true} + proyeksi PDP-aman; smoke kini baca DATABASE_URL dari .env repo (bukan process.env sandbox ber-template SQLite); toast sukses tanpa variant.
- ✅ Versioning 6 titik: version.ts (1.4.0 + entri Task 100 + stats adminTabs 13/apiRoutes 26/prismaModels 35) · package.json + lockfile · ver.json mirror 6 rilis · CHANGELOG [1.4.0] · WORKLOG Task 100 · STATE.
- ⏳ Sisa FASE 13 di dashboard ini: langkah 101 (Payroll & Keuangan Internal — kolom salaryBase sudah tersedia), 102 (Operasi & Dispatch), 103 (Pengetahuan & SOP), 104 (CRM Akun Korporat), 105 (Company OS satu atap RBAC + audit trail — AuditLog & hasRole sudah jadi fondasinya).
- 📌 Token GitHub owner WAJIB di-revoke setelah sesi.

## 6. Status Arsip (2026-12-14 — Task 79, v1.3.1)
- ✅ **BUG bash nyata diperbaiki**: `scripts/ensure-pg.sh` patah sintaks sejak Task 78 (escape `\'` di printf single-quote → unexpected EOF → guard predev/bootstrap MATI sebelum satu baris dieksekusi) — ditulis ulang via heredoc; `bash -n` lolos, skrip dijalankan penuh di sandbox (initdb + start + `.env` dipulihkan + contract emit OK 30 model). Audit seluruh 15 skrip shell ter-track kedua repo: hanya 1 yang rusak, kini nol.
- ✅ **Rekonsiliasi pasca-recycle sandbox**: lokal ff-merge ulang ke origin/main (78a4fd6) — seluruh kerja Task 77/78 aman di GitHub; 93/67 file "modified" = noise flip mode-file (0 baris konten) di-discard + `core.fileMode=false`.
- ✅ **Review kode berisiko tinggi Task 77/78 tanpa temuan baru**: webhook revalidate (whitelist + batas 1–50 = kontrak sender batch 50), site-sync (batching + warn), admin-auth (timing-safe, seed idempoten) · CI kedua repo hijau · mirror versi konsisten.
- ✅ QA: bash -n OK · tsc --noEmit 0 error · eslint 0 temuan · ver.json mirror version.ts (5 rilis).

### Riwayat
**2026-12-14 — Task 78, v1.3.0 "Gerbang Tertutup"**
- ✅ **P5 TINGKAT LANJUT — RBAC total**: 17 endpoint / 23 method tulis yang dulu hanya cek "sudah login" kini ber-gate `hasRole` server-side (403 + pesan role) — consultations, orders, orders/events, services & services/[id], service-categories, seed, editorial, posts & posts/[id], collections, notifications, signatures, checks, leads, refunds & refunds/[id]. Bersama gate lama `mo` (Task 75) + `users` (OWNER): cakupan akhir **19 endpoint / 27 method tulis tanpa kecuali**; matriks role = NAV UI (Pesanan/Refund/Tanda-tangan OM/AD/MG · Konten/Blog/Editorial OM/AD/ED/SEO · Layanan/Kategori OM/AD/ED/CATALOG · Leads/Konsultasi +KARYAWAN · Checker OM/AD/KR · Database +MG/CATALOG · Notifikasi & demo OM/AD · Pengguna OWNER). GET tetap cukup sesi aktif.
- ✅ **Jalur legacy ADMIN_PASSWORD DIHAPUS total**: `adminPassword()`, cabang token legacy `expiry.hmac` (`verifyTokenLegacyHmac`), pengecualian sesi id "legacy", dan fallback `{password}` di login — login WAJIB username akun RBAC (400 bila kosong); cookie format lama otomatis gugur.
- ✅ UI konsisten: tombol Masuk nonaktif sampai username terisi (login.tsx); tombol Isi/Hapus Data Demo disembunyikan untuk non-OWNER/ADMIN (dashboard.tsx — server tetap 403).
- ✅ CI & smoke pindah ke login RBAC: workflow +ADMIN_USERNAME +ADMIN_SEED_PASSWORDS; verify-followup / verify-recovery / test-onpublish-hook login {username,password}; ADMIN_PASSWORD kini berarti password akun (bukan bypass). Dokumen env disinkron (.env.example, README §05+tabel, 2 runbook, remote-setup.sh, ensure-pg.sh).
- ✅ QA: tsc --noEmit 0 error · eslint 0 temuan · nol referensi guard() yatim (grep) · 27/27 method tulis ber-gate hasRole · ver.json mirror version.ts (4 rilis).

### Riwayat
**2026-12-14 — Task 77, v1.2.0 "Sinkron Penuh"**
- ✅ I-03 webhook blog (publish/unpublish/hapus → pingMainRevalidate via after), I-04 site-sync batch 50 + tidak diam (warn di log), I-01 6 password default dihapus dari repo (bootstrap env ADMIN_SEED_PASSWORDS / log [ADMIN-SEED]), P6 contract.prisma byte-identik + CI hash-gate dua arah, P0 lockfile di-commit.

**2026-12-13 — Task 76, v1.1.0 "Perisai Mission Control"**
- ✅ FIX KRITIS gate login /admin (await verifyToken) + 2 endpoint PII (followup/recovery 401 anonim); throttle login anti-brute-force; scheduler follow-up dihapus dari instrumentation (anti dobel-kirim); next.config dibersihkan; sinkronisasi versi total (version.ts → ver.json → /api/version).

**2026-12-13 — Task 75, rilis perdana (v1.0.0)**
- ✅ App dibangun dari basis situs publik: strip halaman publik, restore admin API/komponen dari git f465043, layout minimal noindex.
- ✅ RBAC: admin-auth.ts baru (scrypt + token sesi b64 + cek isActive DB), login username+password, NAV per role, guard tulis server-side (MO/users), /api/admin/users (OWNER).
- ✅ Master Operations: 17 register digenerate dari workbook (mo-registers.ts) + API CRUD generik + tab UI + audit log tiap aksi.
- ✅ Sinkron: site-sync.pingMainRevalidate() dipanggil saat layanan terbit/diubah/dihapus.
- ⏳ Backlog: UI manajemen tim lengkap (ganti password dari UI), notification watcher per role, approval workflow MO, media library.
