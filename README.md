<div align="center">
<a id="top"></a>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1d4ed8,50:2563eb,100:059669&height=180&section=header&text=PUSATPERIZINAN.WEB.ID&fontSize=52&fontColor=ffffff&fontAlignY=33&desc=Mission%20Control%20%C2%B7%20Dashboard%20Admin%20Terpisah%20%C2%B7%20Satu%20Database%2C%20Dua%20Aplikasi&descSize=16&descAlignY=57&animation=fadeIn" width="100%" alt="PusatPerizinan.web.id — Mission Control"/>

<br>

<a href="https://readme-typing-svg.demolab.com">
<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=22&duration=3200&pause=900&color=2563EB&center=true&vCenter=true&multiline=false&repeat=true&random=false&width=860&height=44&lines=Dashboard+admin+terpisah+%E2%80%94+%22pisah+tapi+nyambung%22;12+tab+Mission+Control+%C3%97+RBAC+6+akun;Master+Operations+%E2%80%94+17+register+operasional;SATU+database+bersama+pusatperizinan.com;Webhook+revalidate+lintas-app+%E2%80%94+terbukti+E2E;Prisma+8+Contract-First+%C3%97+30+model" alt="Animasi mengetik fitur"/>
</a>

<br><br>

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9_strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.18_(24_direkomendasikan)-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma_ORM-8_Contract_First-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![RBAC](https://img.shields.io/badge/RBAC-6_Akun_%C3%97_7_Role-7C3AED?style=for-the-badge&logo=auth0&logoColor=white)](#05-keamanan-rbac-dan-token-sesi)
[![Motion](https://img.shields.io/badge/Design-Motion_%2B_Reduced_Motion-059669?style=for-the-badge&logo=framer&logoColor=white)](#04-peta-fitur-mission-control)

<br>

![Versi](https://img.shields.io/badge/Versi_aplikasi-1.2.0_Sinkron_Penuh-2563EB?style=flat-square)
![Tab](https://img.shields.io/badge/Tab_Dashboard-12_per_role-2563EB?style=flat-square)
![Register](https://img.shields.io/badge/Master_Operations-17_register-2563EB?style=flat-square)
![Model](https://img.shields.io/badge/Model_Data-30_(kontrak_bersama)-7C3AED?style=flat-square)
![API](https://img.shields.io/badge/API_Route-24_(21_ber_guard_auth)-2563EB?style=flat-square)
![Rate Limit](https://img.shields.io/badge/Login-Brute_Force_Throttle-059669?style=flat-square)
![Situs Publik](https://img.shields.io/badge/Situs_Publik-pusatperizinan.com-059669?style=flat-square)
![Repo Saudara](https://img.shields.io/badge/Repo_Saudara-gunaracorp%2Fpusatperizinan-181717?style=flat-square)
![CI](https://img.shields.io/badge/CI-GitHub_Actions_%C3%97_PostgreSQL_16-2088FF?style=flat-square)
![Roadmap](https://img.shields.io/badge/Roadmap-12_Fase_%C2%B7_99_Langkah-7C3AED?style=flat-square)
![Motion](https://img.shields.io/badge/Motion-Reduced_Motion_Siap-059669?style=flat-square)

<br>

**📆 `pusatperizinan.web.id` → berjalan di `v1.2.0 — "Sinkron Penuh — Webhook Blog, Batch Revalidate & Nol Kredensial"`**

<sub>Versi terlihat hidup di: chip versi dashboard · <a href="https://pusatperizinan.web.id/api/version"><code>GET /api/version</code></a> (force-static, mesin-baca) · <code>package.json</code> · <code>scripts/ver.json</code> · dokumen ini</sub>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:1d4ed8,100:059669&height=3&section=footer" width="100%" alt=""/>

</div>

---

## 🧭 Navigasi

| # | Bagian | Isi |
|---|---|---|
| ⚡ | [Quick Start — 5 Menit](#-quick-start--5-menit) | Clone → install → jalan → login |
| 01 | [Ringkasan Proyek](#01-ringkasan-proyek) | Gambaran, identitas teknis, statistik |
| 02 | [Arsitektur: Dua Aplikasi, Satu Database](#02-arsitektur-dua-aplikasi-satu-database) | "Pisah tapi nyambung" + diagram mermaid |
| 03 | [Peta Fitur Mission Control](#03-peta-fitur-mission-control) | 18 tab × peran + matriks RBAC |
| 04 | [Master Operations — 17 Register](#04-master-operations--17-register) | Model MoEntry, CRUD, CSV, audit |
| 05 | [Keamanan, RBAC, dan Token Sesi](#05-keamanan-rbac-dan-token-sesi) | scrypt, HMAC, throttle, scheduler |
| 06 | [Peta API — 24 Route](#06-peta-api--24-route) | Semua endpoint + guard per role |
| 07 | [Peta Struktur Repository](#07-peta-struktur-repository) | Pohon folder + file yang sering disentuh |
| 08 | [Tutorial Super Lengkap: Jalankan Lokal](#08-tutorial-super-lengkap-menjalankan-lokal) | Langkah 1–7 dari nol sampai E2E |
| 09 | [Tutorial Deploy: Hostinger VPS](#09-tutorial-deploy-hostinger-vps) | Build → standalone → Caddy → DNS |
| 10 | [Tutorial Sinkronisasi Lintas-App](#10-tutorial-sinkronisasi-lintas-app) | REVALIDATE_SECRET + uji webhook |
| 11 | [Konfigurasi Environment](#11-konfigurasi-environment) | Tabel lengkap 25+ variabel |
| 12 | [Database: Prisma 8 Contract-First](#12-database-prisma-8-contract-first) | Kontrak, perintah, peringatan |
| 13 | [Versioning — Satu Kebenaran](#13-versioning--satu-kebenaran) | Aturan, 8 titik sinkron, riwayat |
| 14 | [Worklog & Siklus Kerja](#14-worklog--siklus-kerja) | Format entri, ROADMAP-99 |
| 15 | [QA & Pemeriksaan Kualitas](#15-qa--pemeriksaan-kualitas) | Script verifikasi + CI |
| 16 | [Pemecahan Masalah](#16-pemecahan-masalah) | Diagnosa cepat 12 gejala umum |
| 17 | [FAQ Developer](#17-faq-developer) | 10 pertanyaan paling sering |
| 18 | [Dokumen Pendukung & Kontribusi](#18-dokumen-pendukung--kontribusi) | CHANGELOG, WORKLOG, ROADMAP |

> 🔗 **Repo saudara (situs publik):** [gunaracorp/pusatperizinan](https://github.com/gunaracorp/pusatperizinan) — situs publik pusatperizinan.com, 11.898 URL terindeks, 16 seksi sitemap, 30 bahasa antarmuka, 5 alat AI. Dashboard (repo ini) dan situs publik **saling terhubung** (bagian [02](#02-arsitektur-dua-aplikasi-satu-database)).
>
> 📌 **Catatan akurasi:** dokumen ini merinci kondisi riil kode pada `v1.1.0` (2026-12-13). Angka statistik dijaga sinkron dengan `src/lib/version.ts` — bila menemukan perbedaan, version.ts adalah sumber kebenarannya (lihat [13](#13-versioning--satu-kebenaran)).

---

## ⚡ Quick Start — 5 Menit

```bash
# 1. Clone (satu database bersama dengan repo saudara — lihat §02)
git clone https://github.com/gunaracorp/pusatperizinan.web.id.git
cd pusatperizinan.web.id

# 2. Pasang dependensi (Node ≥ 22.18 — 24 direkomendasikan)
npm install          # postinstall otomatis: prisma contract emit

# 3. Siapkan environment
cp .env.example .env # isi DATABASE_URL + ADMIN_SECRET (≥ 32 karakter acak)

# 4. Inisialisasi & verifikasi database (Prisma 8 contract-first)
npm run db:init      # buat artefak DB dari kontrak kanonik
npm run db:sign      # tandai tanda tangan kontrak
npm run db:verify    # verifikasi kesesuaian (harus PASS)

# 5. Jalankan dev server
npm run dev          # → http://localhost:3000 (otomatis redirect ke /admin)

# 6. Login Mission Control
#    Buka http://localhost:3000/admin — akun di-bootstrap saat login pertama:
#    • Tanpa env: 6 akun memakai password BAWAAN (lihat §05) — WAJIB diganti setelah login pertama
#    • Rekomendasi (produksi): set ADMIN_SEED_PASSWORDS di .env agar password bawaan tidak pernah terpakai
#    (v1.7.0 — password bawaan ada di kode atas mandat owner; repo publik → ganti setelah login pertama; lihat §05)
```

> ⚠️ **Wajib setelah login pertama:** simpan password bootstrap, lalu ganti semua password via menu Pengguna (hanya OWNER) — panduan ada di [§05](#05-keamanan-rbac-dan-token-sesi). Sejak v1.2.0 tidak ada password yang ter-commit di source code.

<details>
<summary><b>🧪 Verifikasi super-kilat (opsional, direkomendasikan)</b></summary>

```bash
npm run db:smoke        # smoke test lapisan DB  — harus PASS semua
npm run test:followup   # verifikasi antrean follow-up via library
npm run lint            # eslint — 0 temuan
npx tsc --noEmit        # TypeScript strict — 0 error
npm run build           # build produksi penuh (webpack, standalone)
```

Semua hijau = aplikasi siap. Detail tiap perintah: [§15 QA](#15-qa--pemeriksaan-kualitas).
</details>

---

## 01. Ringkasan Proyek

`pusatperizinan.web.id` adalah **dashboard admin Mission Control yang berdiri sendiri** — hasil pemisahan (Task 75) dari repo situs publik [gunaracorp/pusatperizinan](https://github.com/gunaracorp/pusatperizinan). Mandat owner: dashboard dan situs publik harus **saling terhubung** meski berdiri di dua repo, dua domain, dan dua deployment terpisah.

Filosofinya: **"pisah tapi nyambung"**. Keduanya membaca dan menulis **satu database PostgreSQL yang sama** (data tersinkron tingkat database), dan dashboard memicu **revalidasi cache instan** di situs publik via webhook (tersinkron tingkat cache). Editor menerbitkan layanan di Mission Control → halaman `pusatperizinan.com` terbaru **tanpa deploy, tanpa rebuild, tanpa menunggu**.

### Gambaran kemampuan

- **Mission Control 18 tab** — overview KPI **+ panel Keuangan & Operasional** (v1.6.0: 6 kartu pendapatan, grafik 30 hari, pesanan berjalan), **Kalender** (v1.6.0: konsultasi, cuti, kedaluwarsa kontrak, gajian), **Jejak Audit** (v1.6.0: cari & ekspor seluruh jejak audit), **Pengguna** (v1.6.0: kelola akun staf), **Profil Saya + invoice siap cetak** (v1.6.0), **ERP · HRIS (master karyawan, absensi & cuti, arsip dokumen — UU 13/2003 & UU PDP, NIK/NPWP tersamar server-side)**, **ERP · Payroll (v1.5.0 — periode gaji bulanan + slip, komisi & bonus, biaya operasional, arus kas — terpisah dari metrik revenue klien)**, Konten & SEO (blog), Layanan (CMS), Master Operations (17 register), Pesanan (+refund & tanda tangan), Leads (+follow-up 24/48/72 jam), Pipeline, Konsultasi, Chat, AI Checker, Database koleksi, Notifikasi (Telegram/WA) — navigasi difilter per role.
- **RBAC 6 akun default × 7 role** (`OWNER/ADMIN/MANAGER/EDITOR/SEO/CATALOG/KARYAWAN`) — login username/email + password, password di-hash scrypt + salt per user, sesi token HMAC-SHA256 di cookie httpOnly 12 jam, dan **re-check `isActive` ke database pada setiap request** — akun yang dinonaktifkan langsung gugur tanpa menunggu sesi berakhir.
- **Master Operations 17 register** dari workbook owner (klien, prospek, proyek, tugas, invoice, keuangan, refund, harga, mitra, risiko, SOP, keluhan CAPA, follow-up, dokumen, legalitas, akun, perubahan) — model `MoEntry` dengan kolom JSON terstruktur per register, CRUD + pencarian + filter status + ekspor CSV + **audit trail otomatis** tiap aksi.
- **CMS Layanan & Konten** pindah utuh dari situs publik: terbitkan/ubah/hapus layanan katalog dan post blog → webhook revalidate + ping IndexNow otomatis ke situs publik.
- **Sinkronisasi lintas-app terbukti E2E**: publish layanan via API dashboard → kartu + halaman detail langsung muncul di situs publik tanpa deploy (dibuktikan saat Task 75).

### Identitas teknis utama

| Atribut | Nilai |
|---|---|
| Nama aplikasi | `pusatperizinan-web-id` — Mission Control Dashboard |
| Domain | `pusatperizinan.web.id` (dashboard) · saudara: `pusatperizinan.com` (publik) |
| Framework | Next.js **16.4.1** (App Router, output `standalone`, build `--webpack`) |
| UI | React **19** · Tailwind **4** · shadcn/ui (Radix) · lucide-react |
| Bahasa | TypeScript **5.9.3** `strict` |
| Database | PostgreSQL (prod) / embedded-postgres (sandbox dev) via **Prisma ORM 8 contract-first** |
| Kontrak data | `src/prisma/contract.prisma` — **38 model** kanonik (incl. 4 ERP HRIS + 3 Payroll), dipatok `scripts/verify-prisma-contract.mjs` |
| Auth | RBAC AdminUser (scrypt) + token HMAC cookie `pp_admin_token` 12 jam + throttle login |
| Sinkron cache | `POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate` (Bearer `REVALIDATE_SECRET`) |
| Scheduler | **TIDAK AKTIF di app ini** — sweep follow-up/recovery = monopoli situs publik (§05) |
| Deploy | Hostinger Node.js (`.next/standalone/server.js`) + Caddy reverse proxy |
| CI | GitHub Actions — PostgreSQL 16 service, build + smoke + verifikasi kontrak |
| Versi | **1.7.0** "Kunci Bawaan — Password Bootstrap untuk Instalasi Baru" — 2027-01-02 (WIB) |

---

## 02. Arsitektur: Dua Aplikasi, Satu Database

```mermaid
flowchart LR
    subgraph DASH["pusatperizinan.web.id — repo ini"]
        MC["🔐 Mission Control<br/>18 tab · RBAC 6 akun<br/>Next.js 16 standalone"]
        API["24 API Route<br/>/api/admin/*<br/>guard per role"]
        SYNC["site-sync.ts<br/>pingMainRevalidate()"]
    end

    subgraph DB[("PostgreSQL — SATU DATABASE<br/>DATABASE_URL identik di kedua app")]
        CONTRACT["38 model<br/>kontrak kanonik<br/>contract.prisma"]
    end

    subgraph PUB["pusatperizinan.com — repo saudara"]
        SITE["🌐 Situs Publik<br/>1.559 KBLI × 500 layanan<br/>16 seksi sitemap · 30 bahasa"]
        HOOK["POST /api/internal/revalidate<br/>guard Bearer REVALIDATE_SECRET"]
        CRON["🫀 Scheduler<br/>follow-up 24/48/72 jam<br/>recovery checkout 1/24/72 jam"]
    end

    BROWSER(["👨‍💼 Tim Operasional"])

    BROWSER -->|"HTTPS + cookie httpOnly"| MC
    MC --> API
    API -->|"Prisma 8 contract-first"| CONTRACT
    SYNC -->|"1. webhook Bearer (instan)"| HOOK
    HOOK -->|"revalidatePath + ISR fallback 300s"| SITE
    SITE -->|"baca langsung"| CONTRACT
    CRON -->|"MONOPOLI sweep — dashboard tidak ikut menyapu"| CONTRACT
```

### Dua lapis "nyambung"

1. **Lapis data — satu database.** Kedua aplikasi memakai nilai `DATABASE_URL` yang **identik**. Dashboard menulis, situs publik membaca — tidak ada replikasi, tidak ada lag, tidak ada konflik data. Skema didefinisikan **sekali** di kontrak kanonik (`src/prisma/contract.prisma`, 38 model) dan dipatok hash oleh `scripts/verify-prisma-contract.mjs` di kedua repo.
2. **Lapis cache — webhook revalidate.** Situs publik memakai ISR (`revalidate = 300` detik) sebagai fallback. Saat konten terbit/ubah/hapus dari dashboard, `pingMainRevalidate()` memanggil `POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate` (Bearer `REVALIDATE_SECRET`, maks 50 path per panggilan) → `revalidatePath()` instan di situs publik. Pengunjung melihat konten baru **dalam hitungan detik**, bukan menunggu 5 menit.

### Batas tanggung jawab (dipatuhi ketat)

| Tanggung jawab | Repo ini (web.id) | Repo saudara (.com) |
|---|---|---|
| Menulis data bisnis (layanan, MO, pesanan, lead) | ✅ via Mission Control | ❌ (read-mostly) |
| Menyajikan halaman publik & SEO | ❌ | ✅ |
| **Scheduler follow-up/recovery** (kirim pesan WA/Telegram) | ❌ **dihapus sejak v1.1.0** — dua sweep pada DB bersama = dobel-kirim | ✅ satu-satunya pemilik sweep |
| Webhook `/api/internal/revalidate` | pemanggil (klien) | penyedia (server) |
| Ping IndexNow saat konten terbit | ✅ (URL situs publik) | ✅ |
| Halaman `/admin` | ✅ aplikasi utuh | redirect ke `ADMIN_SITE_URL` |

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563eb,100:059669&height=3&section=footer" width="100%" alt=""/>

</div>

### Kenapa tetap dua repo & dua domain (keputusan Task 122, v1.6.0)

Owner bertanya: kedua repo ini benar-benar terhubung? Sebaiknya digabung atau dipisah? Dan bagaimana memakai domain `.com` dan `web.id`?

**Jawaban singkat:** ya, keduanya terhubung — lewat satu database, hash-gate kontrak di CI, webhook revalidate, dan redirect `/admin` (tiga lapis di atas). Untuk "super web app" jangka panjang, rekomendasinya **tetap dua repo + dua domain**:

| | Pisah (dua repo, dua domain) — **dipilih** | Digabung (satu repo, satu domain) |
|---|---|---|
| Kecepatan situs publik | ✅ CSS/JS dashboard tidak pernah dimuat pengunjung `.com` (halaman awal tetap ringan, baik untuk SEO & Core Web Vitals) | ⚠️ paket kode membengkak; perlu disiplin ekstra agar kode admin tidak bocor ke halaman publik |
| Rilis | ✅ dashboard bisa dirilis tanpa menyentuh situs publik, dan sebaliknya | ⚠️ satu rilis = dua aplikasi ikut berubah |
| Keamanan | ✅ cookie & layar admin terpisah asal (origin) dari situs publik; `.web.id` bisa dikunci lebih ketat | ⚠️ admin dan publik berbagi satu asal |
| Biaya perawatan | ⚠️ dua repo harus dijaga tetap sinkron (kontrak database, variabel lingkungan) — **disedingkan oleh hash-gate CI** yang gagal bila `contract.prisma` berbeda | ✅ satu tempat, tanpa risiko drift |
| Kolaborasi tim | ⚠️ agen/tim harus tahu repo mana yang disentuh (aturan: konten publik → `.com`; operasional/admin → `web.id`) | ✅ cukup satu repo |

**Pembagian domain:** `pusatperizinan.com` = etalase publik (ditemukan Google, dibaca nasabah) · `pusatperizinan.web.id` = ruang kerja staf (Mission Control; `noindex`). Jika suatu hari ingin satu alamat saja, `web.id` cukup diarahkan (redirect) ke `.com` tanpa mengubah kode dashboard.

Aturan praktis agar tetap sinkron: (1) nilai `DATABASE_URL`, `ADMIN_SECRET`, `REVALIDATE_SECRET`, dan `PUSATPERIZINAN_ORIGIN` sama di kedua aplikasi; (2) ubah `contract.prisma` hanya lewat prosedur hash-gate; (3) jangan menyalin kode dari satu repo ke repo lain — panggil lewat API/database.

## 03. Peta Fitur Mission Control

Semua tab ada di satu halaman `/admin` (single-page dashboard, komponen `src/components/admin/dashboard.tsx`), navigasi difilter per role.

| # | Tab | Kemampuan utama | Role minimal |
|---|---|---|---|
| 1 | **Overview / KPI** | statistik lead, pesanan, konten, antrean follow-up & recovery | semua role (tampilan dibatasi) |
| 2 | **Konten & SEO (Blog)** | post terbit/draft, publish/unpublish, SEO meta, ping IndexNow otomatis saat terbit | EDITOR |
| 3 | **Layanan (CMS)** | kelola layanan katalog database: publish/unpublish, harga & promo, FAQ, SEO meta, riwayat revisi + audit | EDITOR |
| 4 | **Master Operations** | 17 register operasional — CRUD, cari, filter status, ekspor CSV, audit trail | MANAGER (tulis) |
| 5 | **Pesanan** | daftar order + status pembayaran + antrean pemulihan checkout (read-only) | MANAGER |
| 6 | **Refund** | tiket refund: saringan status, detail dgn data rekening tersamar, keputusan bertahap + riwayat (layar baru v1.6.0) | ADMIN |
| 7 | **Tanda Tangan** | permintaan signature request + status | MANAGER |
| 8 | **Leads + Follow-up** | antrean follow-up 24/48/72 jam (read-only — pengiriman oleh situs publik) | MANAGER |
| 9 | **Pipeline** | proyek per tahap proses | MANAGER |
| 10 | **Konsultasi** | permintaan konsultasi masuk + status | KARYAWAN |
| 11 | **Chat** | percakapan AI konsultan + lead tertangkap | KARYAWAN |
| 12 | **AI Checker** | hasil license-checker & document-checker | MANAGER |
| 13 | **Database Koleksi** | cek lisensi, subscriber, testimoni, dsb. (read collection) | MANAGER |
| 14 | **Notifikasi** | pengaturan Telegram/WA + log notifikasi | ADMIN |
| 15 | **Pengguna** (v1.6.0) | tambah akun staf, ubah peran, aktif/nonaktifkan, reset password — hanya OWNER (ADMIN: baca) | OWNER |
| 16 | **ERP · HRIS** (v1.4.0, langkah 100) | master karyawan (no induk otomatis, status kerja UU 13/2003, kontrak + peringatan ≤30 hari, salaryBase), absensi idempoten, cuti dgn keputusan + absensi otomatis, arsip dokumen kepegawaian; NIK/NPWP tersamar server-side (UU PDP) | MANAGER |
| 17 | **ERP · Payroll** (v1.5.0, langkah 101) | periode gaji bulanan (DRAFT → APPROVED → PAID forward-only), generate slip idempoten dari karyawan AKTIF (snapshot salaryBase, no slip PS-YYYY-MM-NNN), edit bonus/komisi/potongan (DRAFT saja), biaya operasional 8 kategori + bukti, arus kas keluar 12 bulan, CSV slip — terpisah tegas dari metrik revenue klien | MANAGER |
| 18 | **Kalender** (v1.6.0) | kisi bulanan mulai Senin, agenda per tanggal, 14 hari ke depan; hitungan konsultasi · cuti · kedaluwarsa kontrak/dokumen · periode gajian (data HRIS hanya untuk MANAGER ke atas) | KARYAWAN |
| 19 | **Jejak Audit** (v1.6.0) | cari seluruh AuditLog (aksi, entitas, pelaku, kata kunci), Linimasa/Tabel, diff perubahan, ekspor CSV | MANAGER |
| 20 | **Profil Saya & Invoice** (v1.6.0) | ubah nama & ganti password sendiri (Profil Saya) · invoice siap cetak/PDF `/admin/invoice/[orderNo]` dari tombol di tabel Pesanan | semua role (invoice: sesi admin) |

> Guard tulis dieksekusi **server-side** di setiap route (bukan hanya menyembunyikan tombol di UI) — karyawan yang memanggil API tulis langsung mendapat `403`.

---

## 04. Master Operations — 17 Register

Model `MoEntry` (kontrak bersama, dikelola dari dashboard ini) menyimpan baris data operasional bisnis dari workbook owner. Kolom spesifik per register disimpan sebagai **JSON terstruktur** di kolom `data` — schema per register divalidasi aplikasi (pola mandat PP Content OS).

| Register | Kode | Isi khas |
|---|---|---|
| Klien | `klien` | nama, badan usaha, kontak, status kerja sama |
| Prospek | `prospek` | sumber, kebutuhan, estimasi nilai, tahap |
| Proyek | `proyek` | progres perizinan, tenggat, penanggung jawab |
| Tugas | `tugas` | checklist harian tim |
| Invoice | `invoice` | nomor, nominal, jatuh tempo, status bayar |
| Keuangan | `keuangan` | kas masuk/keluar |
| Refund | `refund` | pengajuan & keputusan refund |
| Master Harga | `harga` | kalibrasi harga jasa |
| Mitra | `mitra` | notaris, RKA, partner kanal |
| Risiko | `risiko` | register risiko operasional |
| SOP | `sop` | prosedur baku kerja |
| Keluhan (CAPA) | `keluhan` | corrective & preventive action |
| Follow-up | `followup` | rekam jejak follow-up manual |
| Dokumen | `dokumen` | arsip dokumen klien |
| Legalitas | `legalitas` | status izin per klien |
| Akun | `akun` | kredensial portal resmi klien (terkunci per role) |
| Perubahan | `perubahan` | log mutasi lintas register |

### Kemampuan tab Master Operations

- **CRUD penuh** dengan validasi schema per register server-side (`/api/admin/mo`).
- **Pencarian instan** (title) + **filter status** (`AKTIF | SELESAI | BATAL | ARSIP`).
- **Ekspor CSV** satu klik per register (buka di Excel/Sheets).
- **Audit trail otomatis** — setiap create/update/delete tercatat di `AuditLog` (aktor, aksi, diff, IP+UA).
- Form dinamis: kolom berubah mengikuti register yang dipilih (di-generate dari `mo-registers.ts`).

---

## 05. Keamanan, RBAC, dan Token Sesi

### Alur autentikasi

```mermaid
sequenceDiagram
    participant U as Tim Operasional
    participant A as /admin (RSC)
    participant L as POST /api/admin/auth
    participant D as PostgreSQL (AdminUser)

    U->>A: GET /admin (cookie pp_admin_token?)
    A->>A: await verifyToken(cookie) — FIX v1.1.0
    A->>D: cek isActive user (tiap request)
    A-->>U: tanpa sesi → <AdminLogin/>
    U->>L: POST {username, password}
    L->>L: throttle per IP+username (5 gagal/10 mnt → 429)
    L->>D: scrypt verify + seed otomatis bila tabel kosong
    L-->>U: Set-Cookie pp_admin_token (HMAC, 12 jam, httpOnly)
    U->>A: GET /admin (dengan sesi)
    A-->>U: <AdminDashboard/> sesuai role
```

| Lapisan | Implementasi (lokasi) |
|---|---|
| Hash password | `scrypt` node:crypto + salt 16 byte per user → `scrypt$salt$hash` (`admin-auth.ts`) |
| Token sesi | payload b64url `{expiry, session}` + HMAC-SHA256, cookie `pp_admin_token` httpOnly sameSite=lax, TTL **12 jam** |
| Re-check live | `verifyToken` membaca `AdminUser.isActive` **setiap request** — akun dinonaktifkan langsung gugur. **v1.6.1: id/email/nama/PERAN juga dibaca dari DB tiap request** — akun yang diturunkan/dinaikkan OWNER kehilangan/mendapat hak **seketika** (sebelumnya hak lama bertahan ≤ 12 jam) |
| Perbandingan | `crypto.timingSafeEqual` untuk HMAC & password (tahan-timing) |
| Throttle login | `login-throttle.ts` (v1.1.0) — sliding window per IP+username, 5 gagal/10 menit → kunci 10 menit, HTTP 429 + `Retry-After`, GC bucket anti-bocor memori |
| Guard role | `hasRole()` + guard server-side **di SELURUH endpoint tulis** (v1.3.0, Task 78) — 17 endpoint / 22 method tulis ber-gate role sesuai NAV; penulisan MO: `OWNER/ADMIN/MANAGER`; penulisan **ERP HRIS** (v1.4.0): `OWNER/ADMIN/MANAGER`; penulisan **ERP Payroll** (v1.5.0): `OWNER/ADMIN/MANAGER`; manajemen akun: `OWNER`; **Keuangan / Kalender-HRIS / Jejak Audit** (v1.6.0): `OWNER/ADMIN/MANAGER`; anti-terkunci: OWNER tak bisa menonaktifkan/menurunkan akun sendiri |
| Seed otomatis | `ensureAdminUsersSeeded()` idempoten — mengisi 6 akun default bila tabel kosong (dipanggil saat login pertama; bootstrap tanpa terminal) |
| Anti lintas-situs | **v1.6.1**: `POST/PATCH/DELETE /api/admin/auth` menolak `Sec-Fetch-Site: cross-site` atau `Origin` yang host-nya berbeda → **403** (login CSRF). Klien tanpa header tersebut (curl, CI) tetap dilayani |
| Anti enumerasi | **v1.6.1**: akun tak ditemukan tetap menjalankan satu scrypt umpan → durasi ≈ password salah; pesan 401 identik; username ≤ 120 & password ≤ 512 karakter; karakter kontrol dibersihkan; DB tidak terjangkau → 503 |
| Cache API admin | **v1.6.1**: `Cache-Control: no-store` untuk seluruh `/api/admin/*` (aturan `next.config.ts`) — respons sesi tidak disimpan cache browser/proxy |
| Login | **WAJIB username akun RBAC** sejak v1.3.0 (Task 78) — jalur legacy `{password}` saja (env `ADMIN_PASSWORD` → role ADMIN) **DIHAPUS total** dari server + UI; cookie sesi format lama otomatis gugur |
| Noindex | `/admin` + seluruh API admin dijaga dari indeks (`robots.txt` situs publik juga menolak `/admin`) |

### 6 akun default — password BAWAAN untuk instalasi baru (v1.7.0, Task 124)

| Username | Email | Role |
|---|---|---|
| `ceo` | ceo@pusatperizinan.web.id | `OWNER` |
| `admin` | admin@pusatperizinan.web.id | `ADMIN` |
| `manager` | manager@pusatperizinan.web.id | `MANAGER` |
| `editor` | editor@pusatperizinan.web.id | `EDITOR` |
| `seo` | seo@pusatperizinan.web.id | `SEO` |
| `karyawan` | karyawan@pusatperizinan.web.id | `KARYAWAN` |

> ⚠️ **Sejak v1.7.0 (Task 124, mandat owner): password BAWAAN `B3rk@h165165` tersimpan di kode** (`DEFAULT_SEED_PASSWORD` di `src/lib/admin-auth.ts`) untuk **instalasi baru** — repo ini publik, jadi password itu hukumnya TERKETAHUI dan **wajib diganti setelah login pertama**. Aturan bootstrap (tabel `AdminUser` kosong):
> 1. **Produksi (disarankan)** — set env `ADMIN_SEED_PASSWORDS` berisi JSON per akun: `{"ceo":"KataSandiKuat1!","admin":"KataSandiKuat2!",…}` (minimal 8 karakter per akun). Entri env **menimpa** password bawaan untuk akun tersebut; akun tanpa entri env memakai password bawaan. Buka `/admin` → seed berjalan otomatis dengan password itu.
> 2. **Instalasi baru / sandbox tanpa env** — keenam akun memakai password bawaan `B3rk@h165165`; server mencetak peringatan `[ADMIN-SEED] Password BAWAAN dari kode dipakai untuk akun: …` (nilai password tidak dicetak). Login, lalu **ganti password** akun lewat menu Pengguna (OWNER) atau Profil Saya.
>
> ⚠️ **Riwayat**: 6 password lama pernah ter-commit (v1.0.0–v1.1.0), dihapus pada v1.2.0 (temuan audit I-01), lalu password bawaan tunggal dikembalikan pada v1.7.0 atas mandat owner setelah risiko dijelaskan. Akun yang SUDAH ADA di database **tidak berubah** oleh aturan ini (seed hanya berjalan saat tabel kosong). Jika akun produksi Anda memakai password bawaan atau salah satu password lama, GANTI SEKARANG via dashboard (OWNER → Pengguna → ubah password). Rotasi rutin juga lewat menu yang sama. Role `CATALOG` ada di union `AdminRole` & NAV namun tidak punya akun default (disiapkan untuk kurator katalog).

### Kenapa scheduler follow-up TIDAK ada di sini (v1.1.0)

Kedua aplikasi membaca satu database. Jika dashboard ikut menyapu tabel `FollowUpLog`/`RecoveryLog` (interval 15 menit) **bersamaan** dengan situs publik, log idempotensi yang ditulis *setelah* pengiriman bisa lolos dua kali → **pesan WA/Telegram terkirim dobel ke lead**. Karena itu sweep = monopoli situs publik; dashboard hanya **membaca antrean** (`/api/admin/followup`, `/api/admin/recovery`). Opsional hard-disable belt-and-suspenders: `FOLLOWUP_SWEEP_MINUTES=0` di env produksi web.id.

---

## 06. Peta API — 32 Route

Semua di `src/app/api/**` (route handler). Guard auth = `verifyToken` cookie + filter role; **kecuali** `/api/version` (publik, force-static) dan `/api/admin/auth` (endpoint login itu sendiri).

| Endpoint | Metode | Guard | Fungsi |
|---|---|---|---|
| `/api/version` | GET | publik | metadata versi + riwayat rilis (mirror `version.ts`, force-static, cache 300s) |
| `/api/health` | GET | publik | pemeriksaan kesehatan untuk pemilik: status basis data & ADMIN_SECRET (kata status + hint, tanpa rahasia) — v1.7.1 |
| `/api/admin/auth` | POST / GET / PATCH / DELETE | publik + throttle | login (seed otomatis) · info sesi · ubah nama/password akun sendiri (PATCH, v1.6.0) · logout |
| `/api/admin/users` | GET / POST / PATCH | OWNER (GET: OWNER+ADMIN) | daftar akun · tambah akun (POST) · ubah peran · aktif/nonaktif + ganti password |
| `/api/admin/finance` | GET | OWNER/ADMIN/MANAGER | panel keuangan: kpis, deret 30 hari, pesanan berjalan, antrean keputusan (v1.6.0) |
| `/api/admin/calendar` | GET | sesi (data HRIS: OWNER/ADMIN/MANAGER) | kisi bulanan + agenda konsultasi/cuti/kedaluwarsa/gajian (v1.6.0) |
| `/api/admin/audit` | GET | OWNER/ADMIN/MANAGER | jejak audit: saringan, diff, filter, ekspor didukung client (v1.6.0) |
| `/api/admin/mo` | GET / POST / PATCH / DELETE | OWNER/ADMIN/MANAGER (tulis) | CRUD Master Operations 17 register + audit |
| `/api/admin/services` · `/[id]` | GET / POST / PATCH / DELETE | OWNER/ADMIN/MANAGER | CMS layanan + snapshot revisi + webhook + IndexNow |
| `/api/admin/service-categories` | GET / POST / PATCH | OWNER/ADMIN/MANAGER | kategori layanan CMS |
| `/api/admin/posts` · `/[id]` | GET / POST / PATCH / DELETE | OWNER/ADMIN/MANAGER | CMS blog (+`helpers.ts` sanitasi) |
| `/api/admin/editorial` | GET / PATCH | OWNER/ADMIN/MANAGER | slot editorial kalender konten |
| `/api/admin/orders` · `/events` | GET | OWNER/ADMIN/MANAGER | pesanan + riwayat event |
| `/api/admin/refunds` · `/[id]` | GET / PATCH | OWNER/ADMIN | tiket refund |
| `/api/admin/signatures` | GET / PATCH | OWNER/ADMIN/MANAGER | tanda tangan dokumen |
| `/api/admin/leads` | GET / PATCH | OWNER/ADMIN/MANAGER | lead + status |
| `/api/admin/consultations` | GET / PATCH | OWNER/ADMIN/MANAGER | konsultasi masuk |
| `/api/admin/chats` | GET | OWNER/ADMIN/MANAGER | percakapan AI + lead chat |
| `/api/admin/checks` | GET | OWNER/ADMIN/MANAGER | hasil license/document checker |
| `/api/admin/collections` | GET | OWNER/ADMIN/MANAGER | koleksi database (testimoni, subscriber, dsb.) |
| `/api/admin/overview` | GET | semua role | KPI dashboard |
| `/api/admin/notifications` | GET / PATCH | OWNER/ADMIN | pengaturan + log notifikasi |
| `/api/admin/seed` | POST | OWNER/ADMIN | demo data (non-produksi) |
| `/api/admin/followup` | GET | auth (read-only) | antrean follow-up jatuh tempo — **401 utk anonim sejak v1.1.0** |
| `/api/admin/recovery` | GET | auth (read-only) | antrean pemulihan checkout — **401 utk anonim sejak v1.1.0** |

---

## 07. Peta Struktur Repository

```text
pusatperizinan.web.id/
├── src/
│   ├── app/
│   │   ├── page.tsx                    → redirect("/admin")
│   │   ├── admin/
│   │   │   ├── page.tsx                → gate login (RSC, await verifyToken)
│   │   │   └── layout.tsx              → layout noindex
│   │   └── api/
│   │       ├── version/route.ts        → metadata versi (force-static)
│   │       └── admin/…                 → 24 route handler (tabel §06)
│   ├── components/admin/               → login, dashboard, 15 tab UI
│   ├── lib/
│   │   ├── admin-auth.ts               → scrypt, HMAC token, seed, RBAC
│   │   ├── login-throttle.ts           → rate limit login (v1.1.0)
│   │   ├── wa-utils.ts                 → utilitas WA bersama (v1.1.0)
│   │   ├── followup.ts / recovery.ts   → mesin antrean (read + template pesan)
│   │   ├── site-sync.ts                → pingMainRevalidate + IndexNow
│   │   ├── db.ts                       → facade delegate Prisma 7-gaya → runtime 8
│   │   ├── mo-registers.ts             → schema 17 register (generated)
│   │   ├── version.ts                  → ⭐ SINGLE SOURCE OF TRUTH VERSI
│   │   └── site.ts / privacy-content.ts / …
│   ├── prisma/
│   │   └── contract.prisma             → ⭐ kontrak kanonik 38 model
│   └── instrumentation.ts              → Sentry env-gated (scheduler TIDAK ada — v1.1.0)
├── scripts/
│   ├── ver.json                        → mirror mesin-baca dari version.ts
│   ├── verify-prisma-contract.mjs      → patok hash kontrak kedua repo
│   ├── ensure-pg.sh                    → embedded-postgres untuk dev sandbox
│   ├── prebuild-clean.mjs / postbuild.mjs → guard kuota disk + pembersihan
│   ├── smoke-prisma8.ts / verify-followup.ts → QA (§15)
│   └── seo/, backup-db.mjs, restore-postgres-backup.mjs, …
├── tests/                              → (dibersihkan v1.1.0 — shell warisan mati dihapus)
├── .github/workflows/prisma8-migration.yml → CI (PostgreSQL 16 + build + smoke)
├── Caddyfile                           → reverse proxy :81 → localhost:3000
├── next.config.ts                      → headers, standalone, guards (bersih v1.1.0)
├── .env.example                        → 25+ variabel terdokumentasi (v1.1.0)
├── CHANGELOG.md · WORKLOG.md · STATE.md · ROADMAP-99.md · AGENTS.md
└── package.json                        → versi 1.1.0 + 26 script
```

### File yang paling sering disentuh

| File | Kapan disentuh |
|---|---|
| `src/lib/version.ts` | **setiap rilis** — satu-satunya tempat nomor versi (§13) |
| `scripts/ver.json` | setiap rilis — mirror mesin-baca (regenerate, jangan edit manual) |
| `src/prisma/contract.prisma` | menambah/mengubah model (harus sama dgn repo saudara — CI patok hash) |
| `src/components/admin/*` | menambah tab/kolom UI |
| `src/app/api/admin/**` | menambah endpoint (jangan lupa guard `verifyToken` + role) |
| `.env.example` | menambah env var (kode & template harus sinkron) |

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563eb,100:059669&height=3&section=footer" width="100%" alt=""/>

</div>

## 08. Tutorial Super Lengkap: Menjalankan Lokal

Tutorial dari **nol sampai terverifikasi end-to-end** — cocok untuk onboarding developer baru maupun pemulihan mesin.

### Prasyarat

| Komponen | Versi | Cara cek |
|---|---|---|
| Node.js | ≥ 22.18.0 (24 direkomendasikan — versi CI) | `node -v` |
| npm | ≥ 10 (ikut Node) | `npm -v` |
| PostgreSQL 16 | prod: terkelola (Neon/Supabase/VPS) · dev sandbox: embedded otomatis | `psql --version` |
| Git | ≥ 2.40 | `git --version` |

### Langkah 1 — Clone & dependensi

```bash
git clone https://github.com/gunaracorp/pusatperizinan.web.id.git
cd pusatperizinan.web.id
npm install
```

`npm install` otomatis menjalankan `postinstall: prisma contract emit` — menghasilkan artefak `generated/prisma8/contract.{json,d.ts}` dari kontrak kanonik. **Artefak ini tidak di-commit** (di-generate ulang setiap install/build; hash kontrak diverifikasi `scripts/verify-prisma-contract.mjs`).

> 💡 **Kontrak emit butuh `DATABASE_URL` terisi** meski hanya generate artefak (tidak connect). Bila belum membuat `.env`, salin dulu dari `.env.example` (Langkah 2) sebelum `npm install` — atau set sekali: `DATABASE_URL="postgresql://dev:dev@127.0.0.1:5432/dev" npm install`.

### Langkah 2 — Environment

```bash
cp .env.example .env
```

Minimal yang wajib diisi untuk lokal:

```ini
DATABASE_URL="postgresql://dev:dev@127.0.0.1:5432/dev"   # atau embedded sandbox
ADMIN_SECRET="dev-secret-minimal-32-karakter-acak-xxxx"  # ≥ 32 karakter di produksi
PUSATPERIZINAN_ORIGIN="http://localhost:3100"            # situs publik lokal (bila ada)
REVALIDATE_SECRET="dev-webhook-secret"                   # sama dgn repo saudara
PAYMENT_DEMO_MODE="true"                                 # checkout demo tanpa gateway
```

Generasi secret yang benar:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Langkah 3 — Database: init → sign → verify

```bash
npm run db:init          # buat DB + tabel dari kontrak (self-heal, additive)
npm run db:sign          # tandai tanda tangan kontrak
npm run db:verify        # verifikasi kesesuaian — WAJIB PASS
npm run db:smoke         # smoke test lapisan DB (opsional, direkomendasikan)
```

- Dev sandbox: `npm run predev` (dijalankan otomatis oleh `npm run dev`) memasang **embedded-postgres** lokal sehingga tidak perlu Docker.
- Prod: pakai connection string PostgreSQL terkelola dengan `sslmode=require`.

<details>
<summary><b>📖 Kenapa bukan <code>prisma migrate</code> biasa?</b></summary>

Repo ini memakai pola **Prisma 8 contract-first**: skema kanonik adalah `src/prisma/contract.prisma` (dibagikan 1:1 dengan repo situs publik dan dipatok hash), sedangkan perubahan fisik DB dijalankan lewat `db:init`/`db:sign`/`db:verify` (additive, self-heal — hanya menambah tabel/kolom baru, tidak pernah mengubah/menghapus struktur eksisting). `npm run db:migrate` tersedia untuk kasus khusus (`prisma db migrate --advance-ref db`) tapi **jangan dipakai untuk perubahan harian** — lihat [§12](#12-database-prisma-8-contract-first).
</details>

### Langkah 4 — Jalankan dev server

```bash
npm run dev     # next dev -p 3000 (log juga tertulis dev.log)
```

Buka `http://localhost:3000` → otomatis `redirect("/admin")`. Halaman login Mission Control tampil.

### Langkah 5 — Login & uji RBAC

1. Login sebagai `ceo` dengan password dari `ADMIN_SEED_PASSWORDS`, atau password bawaan `B3rk@h165165` bila instalasi baru tanpa env (lalu ganti)
2. Logout, login sebagai `karyawan` dengan password bootstrap-nya → hanya tab terbatas; menu Master Operations & manajemen tim hilang.
3. **Uji guard server-side** (bukan cuma UI) — dengan cookie sesi karyawan:
   ```bash
   curl -X PATCH http://localhost:3000/api/admin/mo \
     -H "Content-Type: application/json" \
     -b "pp_admin_token=<token-karyawan>" \
     -d '{"register":"tugas","title":"tes"}'      # → 403 (guard role)
   ```
4. **Uji throttle login** (fitur v1.1.0): 5 kali password salah → percobaan ke-6 mendapat `429` + `Retry-After`.
5. **Ganti semua password default** via `PATCH /api/admin/users` (login OWNER), atau ganti password Anda sendiri lewat **Profil Saya** (v1.6.0).
6. **Uji otomatis seluruh gerbang login (v1.6.1)** — dengan server berjalan dan `ADMIN_SEED_PASSWORDS` (6 akun) + `ADMIN_SECRET` di `.env`:
   ```bash
   SMOKE_BASE=http://127.0.0.1:3000 SMOKE_EXPECT_SECURE=1 npm run test:login   # → 79 PASS / 0 FAIL
   ```
   Menguji: 6 akun & atribut cookie, 401 identik, muatan tepi, anti-CSRF, timing, token palsu, **perubahan peran berlaku seketika pada sesi hidup**, logout, throttle. Untuk logout manual: tombol **Keluar** di dasar sidebar (nav sidebar menggulir sendiri bila layar pendek).

### Langkah 6 — Verifikasi versi & kontrak

```bash
curl -s localhost:3000/api/version | head    # {"success":true,"product":{"name":"PusatPerizinan.web.id — Mission Control"...
npm run prisma8:verify                       # kontrak vs DB — PASS
```

### Langkah 7 — Checklist "sehat" sebelum commit

- [ ] `npm run lint` — 0 temuan
- [ ] `npx tsc --noEmit` — 0 error
- [ ] `npm run db:verify` — PASS
- [ ] `npm run db:smoke` — PASS
- [ ] `npm run build` — sukses (build webpack standalone)
- [ ] Versi dinaikkan di `version.ts` (+mirror) bila mengubah fitur/perilaku (§13)

---

## 09. Tutorial Deploy Hostinger VPS

Aplikasi dirancang untuk **Node.js standalone** (bukan static export): build menghasilkan `.next/standalone/server.js` yang dijalankan langsung.

### Arsitektur deploy

```text
Internet → Caddy (:81/:443, TLS otomatis) → reverse_proxy localhost:3000
                                              └─ node .next/standalone/server.js
                                                   └─ PostgreSQL terkelola (DATABASE_URL)
```

### Langkah 1 — Siapkan VPS & Node 24

Pasang **nvm** (Node Version Manager) di VPS Hostinger — unduh installer `nvm` dari repositori resmi `nvm-sh/nvm` di GitHub, jalankan script install-nya, lalu buka terminal baru:

```bash
nvm install 24          # Node.js 24 LTS (versi yang sama dengan CI)
nvm alias default 24
node -v                 # v24.x
```

Alternatif: pakai paket resmi Node.js untuk distribusi Anda (NodeSource/Repo distro) — yang penting **≥ 22.18**, idealnya 24.

### Langkah 2 — Clone & env PRODUKSI

```bash
cd ~ && git clone https://github.com/gunaracorp/pusatperizinan.web.id.git pusatperizinan-web-id
cd pusatperizinan-web-id

# ⚠️ URUTAN WAJIB: buat .env SEBELUM npm install (gotcha postinstall prisma CLI.CONFIG_UNREADABLE)
nano .env   # isi minimal: DATABASE_URL (sslmode=require), ADMIN_SECRET (≥32 acak),
            # PUSATPERIZINAN_ORIGIN=https://pusatperizinan.com, REVALIDATE_SECRET=<sama dgn repo publik>,
            # NEXT_PUBLIC_SITE_URL=https://pusatperizinan.web.id, FOLLOWUP_SWEEP_MINUTES=0
```

### Langkah 3 — Install & build

```bash
npm install                 # postinstall: prisma contract emit
npm run build               # prebuild guard → contract verify → next build --webpack → postbuild
```

- Build memakai **`--webpack`** (menghindari kegagalan Turbopack CSS worker pada VPS terbatas — pelajaran v1.36.0 repo saudara).
- `experimental.cpus` & `staticGenerationMaxConcurrency` sudah di-tuning untuk VPS kecil di `next.config.ts`.
- Kuota disk sempit? `npm run clean:deep` membersihkan artefak build sampah.

### Langkah 4 — Init/verifikasi database produksi

```bash
npm run db:init && npm run db:sign && npm run db:verify   # semua WAJIB PASS
npm run db:smoke                                          # smoke lapisan DB
npm run db:backup                                         # snapshot sebelum go-live
```

### Langkah 5 — Jalankan & jagal

```bash
npm start                    # node .next/standalone/server.js (port 3000)
# jagal dengan PM2 (rekomendasi):
pm2 start npm --name pp-web-id -- start
pm2 save && pm2 startup      # auto-restart saat reboot
pm2 logs pp-web-id           # pantau
```

### Langkah 6 — Caddy reverse proxy + TLS

`Caddyfile` bawaan sudah siap (proxy `:81` → `localhost:3000` dengan header `X-Forwarded-*`).
Untuk domain produksi, gunakan blok berikut agar TLS otomatis Let's Encrypt:

```caddyfile
pusatperizinan.web.id {
    reverse_proxy localhost:3000 {
        header_up Host {host}
        header_up X-Forwarded-For {remote_host}
        header_up X-Forwarded-Proto {scheme}
        header_up X-Real-IP {remote_host}
    }
}
```

```bash
caddy validate --config Caddyfile && systemctl reload caddy
```

### Langkah 7 — DNS checklist (arahkan ke VPS)

| Tipe | Nama | Nilai | TTL | Keterangan |
|---|---|---|---|---|
| A | `@` (pusatperizinan.web.id) | IP publik VPS | 3600 | dashboard |
| A | `www` | IP publik VPS | 3600 | opsional |
| TXT | `@` | (verifikasi bila diminta penyedia) | 3600 | opsional |

Setelah DNS resolve: buka `https://pusatperizinan.web.id/admin` → login ( password dari `ADMIN_SEED_PASSWORDS` — di produksi JANGAN andalkan password bawaan) → **segera ganti password bawaan/soft default** (§05).

### Langkah 8 — Uji sinkronisasi lintas-app di produksi

```bash
# dari dashboard, terbitkan layanan uji via tab Layanan (login OWNER),
# lalu cek halaman publik:
curl -I https://pusatperizinan.com/layanan | head -1      # 200
# buka /layanan/{slug} di browser → konten terbaru tampil TANPA deploy situs publik
```

<details>
<summary><b>🚨 Panduan rollback cepat</b></summary>

```bash
cd ~/pusatperizinan-web-id
git fetch && git checkout <tag-versi-sebelumnya>   # contoh: v1.0.0
npm install && npm run build
pm2 restart pp-web-id
npm run db:verify                                  # kontrak tetap cocok
```

Rollback kode TIDAK mengembalikan data — bila perlu data lama: `npm run db:restore` (dari `db:backup`) pada staging dulu, bukan langsung produksi.
</details>

---

## 10. Tutorial Sinkronisasi Lintas-App

### Setup sekali saja

1. Pilih satu secret acak (min 32 karakter) — misal hasil `openssl rand -hex 24`.
2. Set **`REVALIDATE_SECRET=<secret>` di KEDUA env**: repo ini (dashboard) dan repo saudara (situs publik).
3. Set `PUSATPERIZINAN_ORIGIN=https://pusatperizinan.com` di env dashboard (tujuan webhook).
4. Restart kedua aplikasi.

### Cara kerja

| Pemicu di dashboard | Aksi otomatis | Efek di situs publik |
|---|---|---|
| Layanan CMS terbit/diubah/dihapus | `pingMainRevalidate()` → `POST /api/internal/revalidate` (Bearer) | `revalidatePath` instan halaman terkait + ping IndexNow (`after()`) |
| Post blog terbit | sama | halaman blog + hub + sitemap cache segar |
| Webhook gagal / secret belum diset | fallback | ISR `revalidate = 300` — konten tetap segar maksimal 5 menit |

### Uji manual webhook (curl)

```bash
# dari dashboard, uji langsung ke situs publik:
curl -X POST https://pusatperizinan.com/api/internal/revalidate \
  -H "Authorization: Bearer $REVALIDATE_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"paths":["/layanan"]}'

# respons sukses: {"ok":true,"revalidated":["/layanan"],"count":1}
# secret salah/kosong: 401/501 — periksa REVALIDATE_SECRET di kedua env
```

### Tanda-tanda sinkron SEHAT (E2E)

1. Terbitkan layanan di Mission Control (tab Layanan) → catat slug.
2. Buka `https://pusatperizinan.com/layanan/{slug}` → **langsung ada** (bukan 404 menunggu 5 menit).
3. Hub `https://pusatperizinan.com/layanan` → kartu layanan baru muncul.
4. `AuditLog` di dashboard mencatat aksi + webhook sukses.

> ⚠️ **Satu database, dua penulis** — hal terlarang: menjalankan scheduler sweep di kedua aplikasi sekaligus (§05) dan mengubah `contract.prisma` di satu repo saja (CI akan memblok — hash kontrak mismatch).

---

## 11. Konfigurasi Environment

Salin `.env.example` → `.env`, isi nilai. **Nilai nyata hanya di env runtime — jangan pernah di-commit.**

<details open>
<summary><b>🗄️ Tabel lengkap semua variabel (25+)</b></summary>

| Kelompok | Variabel | Wajib? | Fungsi & nilai |
|---|---|---|---|
| **Database** | `DATABASE_URL` | ✅ WAJIB | koneksi PostgreSQL — **HARUS identik** dengan repo saudara (satu database); `sslmode=require` di produksi |
| **Auth** | `ADMIN_SECRET` | ✅ WAJIB | kunci HMAC token sesi — ≥ 32 karakter acak; tanpa ini produksi menolak login |
| **Auth** | `ADMIN_USERNAME` | opsional | username akun RBAC utk skrip smoke QA (default `admin`) — bukan jalur bypass; login selalu lewat akun |
| **Auth** | `ADMIN_PASSWORD` | opsional | password AKUN RBAC yang dipakai skrip smoke QA (verify-followup/verify-recovery) — sejak v1.3.0 BUKAN lagi jalur bypass login |
| **Auth** | `ADMIN_SEED_PASSWORDS` | opsional | JSON per akun `{"admin":"..."}` — dipakai seed 6 akun default SAAT tabel kosong dan **menimpa password bawaan** per akun (v1.7.0) |
| **Sinkron** | `PUSATPERIZINAN_ORIGIN` | ✅ WAJIB | origin situs publik, tujuan webhook revalidate (default `https://pusatperizinan.com`) |
| **Sinkron** | `REVALIDATE_SECRET` | ✅ WAJIB | Bearer webhook — **harus sama** dengan repo saudara; kosong = webhook ditolak 501 di sana |
| **Sinkron** | `INDEXNOW_KEY` | opsional | kunci IndexNow Bing/Yandex untuk ping URL situs publik saat konten terbit |
| **Scheduler** | `FOLLOWUP_SWEEP_MINUTES` | jangan diisi | scheduler TIDAK berjalan di app ini (v1.1.0); set `0` sebagai belt-and-suspenders — sweep = monopoli situs publik |
| **Notifikasi** | `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` | opsional | pemberitahuan lead/pesanan ke tim |
| **Notifikasi** | `FONNTE_TOKEN` + `WHATSAPP_TARGET` | opsional | gateway WA (pengiriman pesan dieksekusi situs publik) |
| **Notifikasi** | `RESEND_API_KEY` + `RESEND_FROM` + `LEAD_EMAIL_TO` | opsional | email notifikasi via Resend (verifikasi domain di resend.com) |
| **Pembayaran** | `PAYMENT_DEMO_MODE` | opsional | `true` = checkout demo tanpa gateway |
| **Pembayaran** | `MIDTRANS_SERVER_KEY` / `MIDTRANS_CLIENT_KEY` / `MIDTRANS_IS_PRODUCTION` | opsional | Midtrans Snap |
| **Pembayaran** | `TRIPAY_API_KEY` / `TRIPAY_PRIVATE_KEY` / `TRIPAY_MERCHANT_CODE` / `TRIPAY_METHODS` / `TRIPAY_IS_PRODUCTION` | opsional | Tripay |
| **Pembayaran** | `BANK_TRANSFER_INFO` | opsional | instruksi transfer manual |
| **Monitoring** | `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | opsional | Sentry server+client, env-gated: kosong = mati total (nol overhead) |
| **Metadata** | `NEXT_PUBLIC_SITE_URL` | ✅ WAJIB di produksi | `https://pusatperizinan.web.id` (URL absolut) |
| **Analitik** | `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_CLARITY_ID` | opsional | GA4 + Clarity (kosong = tidak dirender) |

</details>

### Aturan environment produksi

1. **Satu database, dua aplikasi** — `DATABASE_URL` identik di kedua repo. Salah satu beda = data tidak sinkron (gejala: konten terbit tak muncul).
2. **`ADMIN_SECRET` ≥ 32 karakter acak**, unik per aplikasi.
3. **`REVALIDATE_SECRET` sama** di kedua aplikasi.
4. Jangan pernah commit `.env` — `.gitignore` sudah menjaganya; nilai real hanya di Hostinger Environment Variables / file `.env` di server.
5. Setelah menambah env var baru di kode → tambahkan juga di `.env.example` (aturan repo: kode & template selalu sinkron).

---

## 12. Database: Prisma 8 Contract-First

### Pola "kontrak kanonik"

- Sumber skema = **`src/prisma/contract.prisma`** (38 model) — file ini disalin 1:1 di kedua repo dan dipatok `storageHash` oleh `scripts/verify-prisma-contract.mjs` saat build. CI gagal bila kontrak dua repo berbeda.
- Artefak runtime (`generated/prisma8/contract.{json,d.ts}`) **di-emit**, bukan di-commit — jalan setiap `npm install` / `npm run build`.
- Aplikasi mengakses DB via dua lapis: `src/prisma/db.ts` (native ORM 8) + `src/lib/db.ts` (facade delegate gaya Prisma 7 — flattening compound-unique & filter builder) sehingga kode bisnis tetap ergonomis.

### 38 model (kelompok bisnis)

| Kelompok | Model |
|---|---|
| Lead & interaksi | `Lead`, `Consultation`, `ChatMessage`, `Subscriber`, `RoadmapRequest`, `Testimonial` |
| Pemeriksaan AI | `LicenseCheck`, `DocumentCheck` |
| Transaksi | `Order`, `OrderEvent`, `RefundTicket`, `SignatureRequest`, `RecoveryLog` |
| Operasional | `FollowUpLog`, `NotificationLog`, `NotificationSetting`, `EditorialSlot`, `CurrencyRate`, `MoEntry` |
| Konten | `Post`, `ServiceCategory`, `Service`, `ServicePrice`, `ContentPage`, `ContentRevision`, `MediaAsset`, `Redirect` |
| Portal klien | `ClientUser` (v1.63.0, dari repo saudara) |
| ERP HRIS (v1.4.0, langkah 100) | `Employee`, `AttendanceRecord`, `LeaveRequest`, `EmployeeDocument` — modul **ERP · HRIS** di dashboard ini |
| ERP Payroll (v1.5.0, langkah 101) | `PayrollPeriod`, `Payslip`, `InternalExpense` — modul **ERP · Payroll** di dashboard ini (keuangan internal, terpisah dari metrik revenue klien) |
| Admin & audit | `AdminUser`, `AuditLog` |

### Perintah yang tersedia

```bash
npm run db:init             # buat DB + tabel dari kontrak (additive, self-heal)
npm run db:sign             # tandai tanda tangan kontrak
npm run db:verify           # verifikasi kontrak vs DB (PASS di CI)
npm run db:verify:strict    # verifikasi ketat
npm run db:plan             # pratinjau rencana migrasi
npm run db:migrate          # prisma db migrate --advance-ref db (kasus khusus)
npm run db:smoke            # smoke test lapisan DB
npm run db:backup           # snapshot PostgreSQL
npm run db:restore          # pulihkan dari backup (uji di staging dulu!)
npm run db:import-sqlite    # impor era SQLite lama
npm run prisma8:emit        # emit artefak kontrak manual
npm run prisma8:verify      # verifikasi artefak
```

### Peringatan migrasi data

1. Perubahan kontrak **harus additive** (tambah tabel/kolom) — tidak pernah mengubah/menghapus struktur eksisting; data produksi tak tersentuh.
2. Ubah `contract.prisma` → **salin identik ke repo saudara di commit yang sama** — CI kedua repo memverifikasi hash.
3. `db:restore` hanya pada **staging kosong** yang cocok skema; verifikasi jumlah record & sampel penting sebelum menyentuh produksi.
4. Akun PostgreSQL produksi: prinsip least privilege (app hanya butuh DDL/DML pada DB-nya).

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:2563eb,100:059669&height=3&section=footer" width="100%" alt=""/>

</div>

## 13. Versioning — Satu Kebenaran

**Aturan repo: setiap update = versi naik.** Dilarang bertahan di satu nomor versi; 1 task/permintaan = 1 nomor versi baru (SemVer 2.0.0): fitur baru → `MINOR`, perbaikan → `PATCH`, perombakan arah produk → `MAJOR`.

### ⭐ Single source of truth: `src/lib/version.ts`

Semua tampilan versi WAJIB membaca dari file ini — **dilarang hardcode nomor versi di tempat lain** (footer, JSON-LD, `/api/version`, mirror). `nextRelease` pun kini turunan konstanta `NEXT_RELEASE_NOTE` — tidak pernah stale lagi (pelajaran dari dua regresi yang sama: Task 66 & Task 76).

### 8 titik sinkronisasi wajib setiap rilis (checklist)

| # | Titik | Cara |
|---|---|---|
| 1 | `src/lib/version.ts` | `APP_VERSION`, `RELEASE_NAME`, `RELEASE_DATE`, +1 entri `RELEASES` |
| 2 | `package.json` | `"version"` |
| 3 | `scripts/ver.json` | mirror mesin-baca — konsisten dengan version.ts (jangan edit manual selisih) |
| 4 | `/api/version` | otomatis (membaca version.ts) — cek `nextRelease` tak stale |
| 5 | `CHANGELOG.md` | seksi baru (kategori Keep a Changelog) |
| 6 | `WORKLOG.md` | entri Task ID baru |
| 7 | `STATE.md` | status & identitas versi |
| 8 | `README.md` | badge versi + statistik |

### Riwayat rilis dashboard

| Versi | Tanggal (WIB) | Nama rilis | Task | Sorotan |
|---|---|---|---|---|
| **1.7.0** | 2027-01-02 | 🔑 Kunci Bawaan — Password Bootstrap untuk Instalasi Baru | 124 | Password bawaan `B3rk@h165165` untuk instalasi baru (mandat owner; env `ADMIN_SEED_PASSWORDS` menimpa; akun lama tidak berubah; wajib diganti setelah login pertama) |
| 1.6.1 | 2027-01-02 | 🔐 Gembok Hidup — Sesi Ikut Basis Data, Gerbang Login Keras | 123 | Bug kritis "sesi beku" (peran beku ≤ 12 jam) diperbaiki; Keluar kini terjangkau di laptop; anti login-CSRF, anti enumerasi timing, API admin no-store; Next 16.5.3; smoke `test:login` 79 PASS |
| 1.6.0 | 2027-01-01 | 🗼 Menara Kendali — Kokpit Keuangan, Kalender, Jejak Audit & Manajemen Akun | 122 | Panel keuangan, Kalender, Jejak Audit, Pengguna, Refund UI, Profil Saya, invoice cetak, halaman error |
| **1.1.0** | 2026-12-13 | 🛡️ Perisai Mission Control — Hardening Keamanan & Sinkronisasi | 76 | 2 fix kritis auth (gate login + 2 endpoint PII), throttle login, scheduler liar dimatikan, config dibersihkan, ver.json + versi 3 sumber disinkronkan, `.env.example` baru |
| 1.0.0 | 2026-12-13 | 🚀 Mission Control Terpisah — RBAC + Master Operations | 75 | dashboard berdiri sendiri, satu database dgn situs publik, RBAC 6 akun, MO 17 register, webhook lintas-app terbukti E2E |

### API mesin-baca

`GET /api/version` (force-static, cache 300s) menyajikan: identitas produk, versi + label + channel, statistik dashboard (`adminTabs`, `moRegisters`, `adminRoles`, `apiRoutes`, `prismaModels`), tautan dokumen (CHANGELOG/WORKLOG/ROADMAP + repo saudara), dan `releases` (total, current, history) — dipakai CI/verifikasi deploy tanpa login.

---

## 14. Worklog & Siklus Kerja

### Format entri WORKLOG.md (satu tugas = satu entri, dipisah `---`)

```markdown
---
Task ID: <angka berurutan — selaras ROADMAP-99>
Agent: <siapa mengeksekusi + mandat owner ringkas>
Task: <satu kalimat tujuan>

Work Log:
- <langkah nyata yang dilakukan, berkas yang disentuh, keputusan teknis>

Stage Summary:
- <hasil akhir + apa yang tinggal untuk owner>
```

### Siklus kerja standar

1. **Baca `STATE.md` dulu** (kontrak sesi: satu sesi = satu konteks — jangan eksplorasi ulang).
2. Pilih langkah berikutnya dari **`ROADMAP-99.md`** (12 fase × 99 langkah) atau mandat owner langsung.
3. Eksekusi dengan prinsip repo: **tanpa mengubah URL/data produksi tanpa mandat**, perubahan additive, guard tetap terpasang.
4. **Naikkan versi** (§13 — 8 titik sinkron), tulis WORKLOG + CHANGELOG.
5. QA: lint + tsc + db:verify + build (§15) → push → pantau CI.

### ROADMAP-99

Peta strategi 12 fase / 99 langkah dipakai bersama kedua repo (`ROADMAP-99.md` identik di keduanya) — progress dashboard dicatat di WORKLOG repo ini, progress situs publik di WORKLOG repo saudara.

---

## 15. QA & Pemeriksaan Kualitas

### Pipeline CI (`.github/workflows/prisma8-migration.yml`)

PostgreSQL 16 service → `npm install` (+contract emit) → `db:init`/`db:sign`/`db:verify` → verifikasi kontrak hash → build produksi → smoke standalone + `test:followup`. Push ke `main` memicu penuh.

### Skrip pemeriksaan lokal

| Skrip | Memeriksa |
|---|---|
| `npm run lint` | eslint seluruh repo |
| `npx tsc --noEmit` | TypeScript strict penuh |
| `npm run db:verify` (+ `:strict`) | kontrak vs database |
| `npm run db:smoke` | CRUD lapisan DB end-to-end |
| `npm run test:login` | gerbang login end-to-end (79 pemeriksaan, v1.6.1) — butuh server berjalan |
| `npm run test:followup` | antrean follow-up via library |
| `npm run build` | build produksi standalone |
| `node scripts/verify-prisma-contract.mjs` | patok hash kontrak bersama |

### Standar mutu repo (dibuktikan di v1.1.0)

- 26 titik `verifyToken` seluruhnya di-await (audit otomatis per route).
- `tsc --noEmit` 0 error, `eslint` 0 temuan.
- Seluruh mutasi tulis ber-guard role server-side.
- Kredensial: sejak v1.7.0 password BAWAAN ada di kode atas mandat owner (dianggap terketahui → wajib diganti setelah login pertama; produksi memakai `ADMIN_SEED_PASSWORDS`). Password lain (secret, token) nol di kode.
- Setiap bug fix menulis lesinya di CHANGELOG + WORKLOG (append-only, tidak pernah dihapus).

---

## 16. Pemecahan Masalah

<details open>
<summary><b>🩺 12 gejala umum & obatnya</b></summary>

| Gejala | Penyebab paling mungkin | Obat |
|---|---|---|
| Login → **"Request tidak valid"** | versi lama (≤ v1.6.0): pesan generik untuk kegagalan server — paling sering basis data tidak terjangkau dari server aplikasi (mis. dashboard di Vercel, database hanya di VPS) atau `ADMIN_SECRET` belum diisi | **deploy ulang ke ≥ v1.7.1** (pesan akan menyebut sebabnya), lalu buka **`/api/health`** → baca `checks.database` / `checks.adminSecret` dan ikuti `hints` |
| Ingin tahu mengapa login gagal tanpa buka log | — | buka `https://<domain>/api/health` — `ok:true` artinya database & `ADMIN_SECRET` siap; bila tidak, `hints` berisi langkah perbaikannya (v1.7.1). Catatan: pada deploy standalone, file `.env` di folder aplikasi **menimpa** environment platform (`src/prisma/db.ts` memuatnya dgn `override: true`) — pastikan nilainya benar |
| Login selalu gagal & halaman "reload" terus | (lama) gate `verifyToken` tanpa await | sudah di-fix v1.1.0 — tarik versi terbaru; cek cookie `pp_admin_token` ada |
| `POST /api/admin/auth` → 429 | throttle login (5 gagal/10 menit) | tunggu 10 menit atau restart proses (state in-memory) |
| `ADMIN_SECRET wajib diatur...` saat login | env kosong di produksi | set `ADMIN_SECRET` ≥ 32 karakter, restart |
| Konten terbit di dashboard tak muncul di situs publik | `REVALIDATE_SECRET` beda/kosong di salah satu env; atau `DATABASE_URL` tidak identik | samakan kedua env (§10); uji curl webhook |
| `prisma contract emit` gagal: CLI.CONFIG_UNREADABLE | `DATABASE_URL` belum ada saat install | buat `.env` **sebelum** `npm install` (gotcha terdokumentasi §09 langkah 2) |
| `db:verify` FAIL di server | artefak kontrak lama / DB diubah manual | `npm run prisma8:emit && npm run db:verify`; jangan ubah DB di luar kontrak |
| Build gagal di VPS: CSS worker Turbopack | build tanpa `--webpack` | pakai `npm run build` bawaan (sudah `--webpack`) |
| Build gagal: kuota disk penuh (EDQUOT) | artefak build menumpuk | `npm run clean:deep` lalu build ulang |
| `/sitemap.xml` 404 di dashboard | (lama) rewrite warisan situs publik | sudah dihapus v1.1.0 — sitemap milik situs publik |
| Webhook 501 saat revalidate | `REVALIDATE_SECRET` kosong di situs publik | set secret di kedua env |
| Antrean follow-up terlihat tapi tidak pernah terkirim | memang by design: pengiriman oleh situs publik | pastikan situs publik menyala + `FOLLOWUP_SWEEP_MINUTES` > 0 di sana |
| Sentry tidak mengirim error | env-gated: `SENTRY_DSN` kosong = mati | isi `SENTRY_DSN` (+ client DSN) lalu restart |

</details>

### Cara melapor bug baru

Buka Issue GitHub dengan format: versi (`GET /api/version`) · langkah replikasi · log terkait (pm2 logs / dev.log) · hasil `db:verify` + `tsc --noEmit`. Semakin lengkap, semakin cepat selesai.

---

## 17. FAQ Developer

<details>
<summary><b>Kok dashboard dan situs publik bisa saling terhubung tanpa API antar-server?</b></summary>

Dua lapis: (1) data — satu database yang sama, jadi tak butuh replikasi; (2) cache — webhook revalidate ber-Bearer saat konten terbit, dengan ISR 300s sebagai fallback. Lihat diagram di [§02](#02-arsitektur-dua-aplikasi-satu-database).
</details>

<details>
<summary><b>Kenapa scheduler follow-up tidak jalan di dashboard, padahal tabnya ada?</b></summary>

Tab memanggil `/api/admin/followup` dan `/api/admin/recovery` yang bersifat **read-only** (lihat antrean). Pengiriman pesan = monopoli situs publik — dua sweep pada satu database bisa dobel-kirim pesan ke lead (log idempotensi ditulis setelah kirim). Detail: [§05](#05-keamanan-rbac-dan-token-sesi).
</details>

<details>
<summary><b>Boleh menambah kolom baru di model?</b></summary>

Boleh, asal **additive** dan kontrak disalin identik ke repo saudara di commit yang sama (CI mematok hash). Jangan mengubah/menghapus kolom eksisting tanpa rencana migrasi eksplisit.
</details>

<details>
<summary><b>Kenapa artefak <code>generated/prisma8/</code> tidak di-commit?</b></summary>

Di-emit dari kontrak kanonik setiap install/build dan dipatok hash verifikasi — commit artefak hanya menambah sumber ketidak-sinkronan. Artifacts build (`node_modules`, `.next`, `generated/`) semuanya gitignored.
</details>

<details>
<summary><b>Apa beda role CATALOG dengan 6 role lain?</b></summary>

`CATALOG` ada di union `AdminRole` dan NAV (disiapkan untuk kurator katalog) namun tidak punya akun default — buat manual via SQL/seed bila dibutuhkan.
</details>

<details>
<summary><b>Bagaimana menonaktifkan akun mantan karyawan?</b></summary>

Login OWNER → `PATCH /api/admin/users` (aktif/nonaktifkan). Efektif **seketika** karena `verifyToken` re-check `isActive` ke DB di setiap request — tanpa menunggu sesi 12 jam berakhir.
</details>

<details>
<summary><b>Kenapa password default terlihat di source code?</b></summary>

Desain bootstrap: owner tanpa akses terminal bisa login pertama (seed otomatis idempoten). Password bawaan `B3rk@h165165` (v1.7.0) sengaja ada di kode atas mandat owner — repo ini publik sehingga password itu dianggap terketahui: WAJIB diganti lewat UI/API sebelum go-live, dan di produksi gunakan `ADMIN_SEED_PASSWORDS` agar password bawaan tidak pernah dipakai (checklist [§08 langkah 5](#08-tutorial-super-lengkap-menjalankan-lokal)).
</details>

<details>
<summary><b>Apakah bisa deploy static export ke shared hosting?</b></summary>

Tidak — dashboard bergantung server runtime (route handler, cookie, DB). Jalur resmi: Node.js standalone + Caddy (§09). Situs publik pun punya jalur Node standalone (static export dihapus sejak v1.32.0 repo saudara).
</details>

<details>
<summary><b>Bagaimana menambahkan tab dashboard baru?</b></summary>

(1) Komponen di `src/components/admin/` → (2) daftar NAV + filter role di `dashboard.tsx` → (3) route API di `src/app/api/admin/**` dengan guard `verifyToken` + `hasRole` → (4) audit aksi tulis → (5) naikkan versi (§13).
</details>

<details>
<summary><b>Versi di footer dashboard dari mana?</b></summary>

Satu sumber: `src/lib/version.ts` → dibaca komponen versi + `/api/version` + mirror `scripts/ver.json`. Mengubah versi di satu tempat otomatis menyebar ke semua titik — dilarang hardcode.
</details>

---

## 18. Dokumen Pendukung & Kontribusi

| Dokumen | Isi |
|---|---|
| [CHANGELOG.md](./CHANGELOG.md) | riwayat versi aplikasi dashboard (Keep a Changelog) |
| [WORKLOG.md](./WORKLOG.md) | rekam jejak 1:1 seluruh tugas (Task ID) |
| [STATE.md](./STATE.md) | kontrak sesi + status terkini — baca dulu sebelum bekerja |
| [ROADMAP-99.md](./ROADMAP-99.md) | peta strategi 12 fase × 99 langkah (identik dgn repo saudara) |
| [AGENTS.md](./AGENTS.md) | aturan untuk agent AI (Next.js 16 breaking changes) |
| [Repo saudara — situs publik](https://github.com/gunaracorp/pusatperizinan) | README situs publik 16+ seksi: fitur, SEO, deploy, dsb. |
| [`GET /api/version`](./src/app/api/version/route.ts) | metadata versi mesin-baca (force-static) |

### Alur kontribusi

1. Fork/branch dari `main` — penamaan `feat/<topik>` atau `fix/<topik>`.
2. Ikuti checklist "sehat" (§08 langkah 7) + konvensi dokumen (§13–§14).
3. **Naikkan versi** bila mengubah perilaku — PR tanpa versi baru akan diminta revisi.
4. PR → CI PostgreSQL 16 harus hijau → merge ke `main` oleh OWNER.
5. Push langsung ke `main` hanya untuk owner dengan WORKLOG terisi.

### Konvensi rilis

- **1 task = 1 versi** (naik setiap update — tidak boleh mentok di satu nomor).
- Tanggal selalu WIB (`Asia/Jakarta`).
- Riwayat append-only: entri lama tidak pernah diubah — koreksi = versi patch baru.

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1d4ed8,50:2563eb,100:059669&height=120&section=footer&text=Mission%20Control%20%C2%B7%20v1.1.0&fontSize=28&fontColor=ffffff&fontAlignY=62&desc=pisah%20tapi%20nyambung%20%C2%B7%20satu%20database%20%C2%B7%20dua%20aplikasi&descSize=14&descAlignY=84&animation=fadeIn" width="100%" alt="Footer"/>

<br>

<sub><strong>PusatPerizinan.web.id — Mission Control</strong> · dibangun untuk tim operasional PusatPerizinan.com<br>
Situs publik: <a href="https://pusatperizinan.com">pusatperizinan.com</a> · Dashboard: <a href="https://pusatperizinan.web.id">pusatperizinan.web.id</a> · <a href="https://github.com/gunaracorp/pusatperizinan">Repo situs publik</a></sub>

</div>
