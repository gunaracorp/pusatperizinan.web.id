# STATE.md — pusatperizinan.web.id (Dashboard Admin Terpisah)

> Kontrak sesi: satu sesi = satu dashboard. Baca dulu, jangan eksplorasi ulang.

## 1. Identitas
| Atribut | Nilai |
|---|---|
| Peran | Dashboard admin terpisah untuk PusatPerizinan.com (mandat Task 75) |
| Database | SAMA dengan situs publik — satu DATABASE_URL (skema kanonik salinan contract.prisma 30 model) |
| Stack | Next.js 16.4.1 · React 19 · Prisma ORM 8 RC · standalone build (Hostinger Node.js) |
| Versi | v1.2.0 "Sinkron Penuh — Webhook Blog, Batch Revalidate & Nol Kredensial" |
| Auth | RBAC 6 akun AdminUser (scrypt) — seed otomatis saat login pertama / scripts/seed-admin-users.ts |
| Modul | 12 tab dashboard (per role) + Master Operations 17 register (MoEntry) + CMS Layanan + Konten & SEO |
| Sinkron situs publik | webhook POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate (Bearer REVALIDATE_SECRET) saat konten terbit; ISR 300s di situs publik sebagai fallback |
| Cron | TIDAK ADA di sini — follow-up/recovery hanya jalan di situs publik (anti duplikasi) |

## 2. Status (2026-12-14 — Task 77, v1.2.0)
- ✅ RENCANA ARSITEKTUR audit DISETUJUI owner; sisi dashboard dieksekusi di branch `fix/internal-vercel-hardening` (repo publik: `fix/public-build-optimization`, v1.46.0).
- ✅ **I-03**: publish/unpublish/hapus blog → webhook revalidate situs publik (dulu hanya IndexNow — cache /blog/<slug> basi sampai ISR 300 s).
- ✅ **I-04**: site-sync batching chunk 50 (dulu slice(0,50) membuang path 51+ diam) + kegagalan/secret-kosong dicatat warn (dulu ditelan).
- ✅ **I-01/P5**: 6 password default dihapus dari kode+README — bootstrap env ADMIN_SEED_PASSWORDS atau acak kripto [ADMIN-SEED] ke log; akun DB lama tak terpengaruh.
- ✅ **P0/P6**: lockfile di-commit; CI hash-gate contract.prisma dua arah (hash 299751c7... identik publik); YAML pull_request.branches diperbaiki; CI kedua repo SUCCESS.
- ⏳ Owner: ROTASI 6 password lama via menu Pengguna (dulu ter-commit = terkatahui publik); set REVALIDATE_SECRET sama dengan repo publik bila belum.

### Riwayat v1.1.0 (2026-12-13 — Task 76)
- ✅ **FIX KRITIS #1** — gate login `/admin` kini `await verifyToken` (dulu Promise selalu truthy: dashboard ter-serve ke anonim + client reload loop tak berujung).
- ✅ **FIX KRITIS #2** — `GET /api/admin/followup` & `/api/admin/recovery` kini menolak anonim 401 (dulu antrean PII lead/order — nama, WhatsApp, nilai kontrak, link pembayaran — bisa ditarik siapa pun).
- ✅ Hardening: throttle login anti-brute-force (`src/lib/login-throttle.ts` — 5 gagal/10 menit → kunci 10 menit, 429 + Retry-After; klaim "rate limited" README kini nyata).
- ✅ Scheduler follow-up/recovery DIHAPUS dari `src/instrumentation.ts` — dulu ikut terbawa dan menyala tiap 15 menit pada DB bersama (risiko dobel-kirim pesan dengan situs publik yang juga menyapu). Klaim lama "Cron TIDAK ADA di sini" kini benar-benar kenyataan.
- ✅ next.config.ts dibersihkan: rewrite `/sitemap.xml` ke route yang tidak ada + 12 redirect `/lowongan-kerja/*` warisan situs publik dihapus (kini `redirects()` kosong).
- ✅ Sinkronisasi versi total: scripts/ver.json diregenerasi (mirror version.ts — dulu warisan situs publik 1.43.0), `/api/version` nextRelease turunan konstanta `NEXT_RELEASE_NOTE`, PLATFORM_STATS kini statistik dashboard (12 tab, 17 register, 6 role, 24 API, 30 model), 67 entri riwayat warisan diganti riwayat dashboard (2 entri).
- ✅ `.env.example` baru (25+ variabel terdokumentasi — dulu tidak ada sama sekali); 3 tests shell warisan yang merujuk infrastruktur `.zscripts` tidak ada dihapus; duplikasi `normalizeWaDigits`/`brand`/`SWEEP_BATCH` disatukan ke `src/lib/wa-utils.ts`; komentar kontrak prisma dikoreksi (role + 17 register).
- ✅ QA: tsc --noEmit 0 error · eslint 0 temuan.

**2026-12-13 — Task 76, v1.1.0**

- ✅ App dibangun dari basis situs publik: strip halaman publik, restore admin API/komponen dari git f465043, layout minimal noindex.
- ✅ RBAC: admin-auth.ts baru (scrypt + token sesi b64 + cek isActive DB + fallback legacy password tunggal → ADMIN), login username+password, NAV per role, guard tulis server-side (MO/users), /api/admin/users (OWNER).
- ✅ Master Operations: 17 register digenerate dari workbook (mo-registers.ts) + API CRUD generik + tab UI (cari/filter/CSV) + audit log tiap aksi.
- ✅ Sinkron: site-sync.pingMainRevalidate() dipanggil saat layanan terbit/diubah/dihapus.
- ⏳ Backlog: UI manajemen tim lengkap (ganti password dari UI), notification watcher per role, approval workflow MO, media library.

**2026-12-13 — Task 75, rilis perdana (v1.0.0)**
- ✅ App dibangun dari basis situs publik: strip halaman publik, restore admin API/komponen dari git f465043, layout minimal noindex.
- ✅ RBAC: admin-auth.ts baru (scrypt + token sesi b64 + cek isActive DB + fallback legacy password tunggal → ADMIN), login username+password, NAV per role, guard tulis server-side (MO/users), /api/admin/users (OWNER).
- ✅ Master Operations: 17 register digenerate dari workbook (mo-registers.ts) + API CRUD generik + tab UI (cari/filter/CSV) + audit log tiap aksi.
- ✅ Sinkron: site-sync.pingMainRevalidate() dipanggil saat layanan terbit/diubah/dihapus.
- ⏳ Backlog: UI manajemen tim lengkap (ganti password dari UI), notification watcher per role, approval workflow MO, media library.
