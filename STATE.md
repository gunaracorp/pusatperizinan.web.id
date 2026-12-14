# STATE.md — pusatperizinan.web.id (Dashboard Admin Terpisah)

> Kontrak sesi: satu sesi = satu dashboard. Baca dulu, jangan eksplorasi ulang.

## 1. Identitas
| Atribut | Nilai |
|---|---|
| Peran | Dashboard admin terpisah untuk PusatPerizinan.com (mandat Task 75) |
| Database | SAMA dengan situs publik — satu DATABASE_URL (skema kanonik salinan contract.prisma 30 model) |
| Stack | Next.js 16.4.1 · React 19 · Prisma ORM 8 RC · standalone build (Hostinger Node.js) |
| Versi | v1.3.1 "Guard Sandbox Pulih — ensure-pg.sh Hidup Kembali" |
| Auth | RBAC 6 akun AdminUser (scrypt) — seed otomatis saat login pertama / scripts/seed-admin-users.ts; login WAJIB username (jalur legacy ADMIN_PASSWORD dihapus v1.3.0); SELURUH endpoint tulis ber-gate hasRole server-side (27/27 method tulis) |
| Modul | 12 tab dashboard (per role) + Master Operations 17 register (MoEntry) + CMS Layanan + Konten & SEO |
| Sinkron situs publik | webhook POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate (Bearer REVALIDATE_SECRET) saat konten terbit; ISR 300s di situs publik sebagai fallback |
| Cron | TIDAK ADA di sini — follow-up/recovery hanya jalan di situs publik (anti duplikasi) |

## 2. Status (2026-12-14 — Task 79, v1.3.1)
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
