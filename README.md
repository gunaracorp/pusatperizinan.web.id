<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:064e3b,45:059669,75:10b981,100:f59e0b&height=170&section=header&text=PUSATPERIZINAN.WEB.ID&fontSize=44&fontColor=ffffff&fontAlignY=34&desc=Mission%20Control%20%E2%80%94%20Dashboard%20Admin%20%26%20Master%20Operations&descSize=16&descAlignY=60&animation=fadeIn" width="100%" alt="pusatperizinan.web.id — Dashboard Admin"/>

</div>

# pusatperizinan.web.id — Dashboard Admin Terpisah (Task 75)

**Satu database, dua aplikasi.** Situs publik tetap di [pusatperizinan.com](https://www.pusatperizinan.com)
(repo [`gunaracorp/pusatperizinan`](https://github.com/gunaracorp/pusatperizinan)); seluruh dashboard
admin, CRM, CMS konten, dan **Master Operations** berjalan terpisah di domain ini — keduanya
terhubung langsung ke database PostgreSQL yang sama, plus webhook revalidasi saat konten terbit.

## 1. Arsitektur "pisah tapi nyambung"

| Aspek | Situs publik | Dashboard ini |
|---|---|---|
| Domain | pusatperizinan.com | pusatperizinan.web.id |
| Repo | gunaracorp/pusatperizinan | gunaracorp/pusatperizinan.web.id |
| Isi | ±12 ribu halaman publik + SEO | Mission Control + RBAC + Master Operations |
| Database | **SAMA** — satu `DATABASE_URL` PostgreSQL | **SAMA** |
| Skema | `src/prisma/contract.prisma` (kanonik, 30 model) | salinan identik — jangan bedakan |
| Sinkron konten | `/api/internal/revalidate` (Bearer REVALIDATE_SECRET) | web.id memanggil webhook saat layanan/artikel terbit → situs publik `revalidatePath` instan; kalau webhook gagal, ISR 5 menit menangkap perubahan |
| Cron follow-up | tetap di situs publik | tidak ada (mencegah follow-up ganda) |

## 2. 6 Pengguna default (RBAC)

Login di `https://pusatperizinan.web.id` — akun otomatis di-seed saat login pertama
(`AdminUser`, password scrypt + salt). **Ganti password default setelah login pertama**
(OWNER: menu Tim/API `PATCH /api/admin/users`).

| Username | Nama | Role | Akses menu | Password default |
|---|---|---|---|---|
| `ceo` | CEO / Owner | **OWNER** | Semua menu + kelola akun | `PPZ-CEO-2026#x7Km` |
| `admin` | Administrator | **ADMIN** | Semua menu | `PPZ-Admin-2026#m4Tq` |
| `manager` | Manager Operasional | **MANAGER** | Control, Pesanan, Leads, Pipeline, Konsultasi, Database, Master Ops (tulis) | `PPZ-Mgr-2026#v8Rn` |
| `editor` | Editor Konten | **EDITOR** | Konten & SEO, Layanan (CMS), Master Ops (baca) | `PPZ-Editor-2026#p2Wz` |
| `seo` | SEO Manager | **SEO** | Konten & SEO, Master Ops (baca) | `PPZ-SEO-2026#k5Jd` |
| `karyawan` | Karyawan Operasional | **KARYAWAN** | Leads, Konsultasi, Chat, AI Checker, Master Ops (baca) | `PPZ-Staff-2026#t9Hb` |

Menu yang tidak termasuk role otomatis disembunyikan, dan endpoint tulis diproteksi server-side
(403) — bukan sekadar hidden UI. Jalur transisi lama (password tunggal `ADMIN_PASSWORD`) masih
diterima tanpa username → role ADMIN, sampai semua memakai akun.

## 3. Master Operations (17 register)

Seluruh struktur workbook `PusatPerizinan_Master_Operations.xlsx` kini modul database:

Klien · Pipeline Prospek · Register Proyek/Order · Daftar Tugas · Checklist Dokumen ·
Register Izin & Legalitas · Invoice & Piutang · Jurnal Kas & Bank · Refund & Pemulihan ·
Master Service & Price Book · Mitra/Vendor · Akun Non-Rahasia · Keluhan CAPA ·
Risiko & Peluang · Dokumen Mutu/SOP · Log Follow-up · Log Perubahan.

Satu model `MoEntry` (register + title + status + data JSON tervalidasi + tags + dueDate) —
struktur kolom tiap register didefinisikan `src/lib/mo-registers.ts` (digenerate dari workbook).
Fitur: tambah/edit/hapus, pencarian, filter status, ekspor CSV, semua aksi masuk AuditLog.

## 4. Menjalankan

```bash
npm install          # butuh DATABASE_URL PostgreSQL di .env (bisa sama dengan produksi)
npm run db:verify    # verifikasi skema
npx tsx scripts/seed-admin-users.ts   # seed 6 akun (otomatis juga saat login pertama)
npm run dev          # http://localhost:3000
npm run build        # standalone build (prisma contract emit + next build)
```

## 5. Environment (.env)

| Variabel | Wajib? | Keterangan |
|---|---|---|
| `DATABASE_URL` | ✅ | **sama** dengan situs publik (PostgreSQL; Prisma Postgres free tier didukung) |
| `ADMIN_SECRET` | ✅ prod | ≥32 karakter acak (sign token sesi) |
| `ADMIN_PASSWORD` | opsional | jalur transisi password tunggal |
| `REVALIDATE_SECRET` | ✅ prod | secret yang sama diisi di situs publik — kunci webhook revalidasi |
| `PUSATPERIZINAN_ORIGIN` | opsional | default `https://www.pusatperizinan.com` |
| `PAYMENT_DEMO_MODE` | opsional | dashboard tidak menjalankan webhook (tetap di situs publik) |

## 6. Deploy Hostinger + DNS (checklist owner)

1. **DNS**: di pengelola domain, arahkan `pusatperizinan.web.id` (A record) ke IP VPS Hostinger
   yang sama dengan situs publik, atau ke hosting Node terpisah bila ingin isolasi penuh.
2. **Hostinger hPanel → Website → Node.js**: buat aplikasi Node **kedua** (entry
   `node .next/standalone/server.js`, port bebas mis. 3001). Build di lokal/CI: `npm run build`,
   unggah `.next/standalone` + `.next/static` + `public`.
3. Isi `.env` aplikasi kedua (tabel di atas) — `DATABASE_URL` **identik** dengan situs publik.
4. Situs publik: tambahkan `REVALIDATE_SECRET` (nilai sama) di environment pusatperizinan.com.
5. Subdomain SSL aktif otomatis (Let's Encrypt) — cookie admin `secure` menyala di HTTPS.
6. Login pertama → 6 akun otomatis dibuat → **ganti semua password default**.
7. Opsional: batasi akses `/api/admin/*` web.id ke IP kantor via firewall.

## 7. Keamanan

- Login multi-user scrypt + rate terbatas sesi 12 jam (cookie httpOnly/SameSite=Lax/secure).
- RBAC dua lapis: menu disembunyikan per role **dan** endpoint tulis divalidasi server-side.
- Audit trail: setiap aksi CMS & Master Operations tercatat (`AuditLog`).
- Dashboard noindex; tanpa analytics; tanpa webhook pembayaran.
