# STATE.md — pusatperizinan.web.id (Dashboard Admin Terpisah)

> Kontrak sesi: satu sesi = satu dashboard. Baca dulu, jangan eksplorasi ulang.

## 1. Identitas
| Atribut | Nilai |
|---|---|
| Peran | Dashboard admin terpisah untuk PusatPerizinan.com (mandat Task 75) |
| Database | SAMA dengan situs publik — satu DATABASE_URL (skema kanonik salinan contract.prisma 30 model) |
| Stack | Next.js 16.4.1 · React 19 · Prisma ORM 8 RC · standalone build (Hostinger Node.js) |
| Versi | v1.0.0 "Mission Control Terpisah" |
| Auth | RBAC 6 akun AdminUser (scrypt) — seed otomatis saat login pertama / scripts/seed-admin-users.ts |
| Modul | 12 tab dashboard (per role) + Master Operations 17 register (MoEntry) + CMS Layanan + Konten & SEO |
| Sinkron situs publik | webhook POST {PUSATPERIZINAN_ORIGIN}/api/internal/revalidate (Bearer REVALIDATE_SECRET) saat konten terbit; ISR 300s di situs publik sebagai fallback |
| Cron | TIDAK ADA di sini — follow-up/recovery hanya jalan di situs publik (anti duplikasi) |

## 2. Status (2026-12-13 — Task 75, rilis perdana)
- ✅ App dibangun dari basis situs publik: strip halaman publik, restore admin API/komponen dari git f465043, layout minimal noindex.
- ✅ RBAC: admin-auth.ts baru (scrypt + token sesi b64 + cek isActive DB + fallback legacy password tunggal → ADMIN), login username+password, NAV per role, guard tulis server-side (MO/users), /api/admin/users (OWNER).
- ✅ Master Operations: 17 register digenerate dari workbook (mo-registers.ts) + API CRUD generik + tab UI (cari/filter/CSV) + audit log tiap aksi.
- ✅ Sinkron: site-sync.pingMainRevalidate() dipanggil saat layanan terbit/diubah/dihapus.
- ⏳ Backlog: UI manajemen tim lengkap (ganti password dari UI), notification watcher per role, approval workflow MO, media library.
