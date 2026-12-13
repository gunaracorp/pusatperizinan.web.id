# Panduan Prisma Postgres Gratis — dari Nol sampai Produksi (Hulu ke Hilir)

> Untuk: pemilik PusatPerizinan.com yang **belum pernah** mengelola database cloud.
> Disusun 2026-12-11 dari halaman resmi [prisma.io/pricing](https://www.prisma.io/pricing) dan [prisma.io/postgres](https://www.prisma.io/postgres) (diakses hari penyusunan) + audit aktual repository ini (WORKLOG Task 69).
> Panduan pendamping: [DEPLOY-VPS-v1.41.0.md] (runbook deploy) dan [docs/HOSTINGER-NODEJS-DEPLOY.md](./HOSTINGER-NODEJS-DEPLOY.md).

---

## 1. Konsep dasar — kenapa "prisma sudah terinstall tapi tidak terhubung"?

Ada **tiga hal berbeda** yang sering terasa seperti satu hal:

| Hal | Apa itu | Status kamu saat ini |
|---|---|---|
| **Prisma ORM** | Pustaka (kode) di dalam aplikasi untuk BICARA ke PostgreSQL. Ini yang "terinstall" di repo (`prisma` + `@prisma/orm-postgres`). | ✅ Terpasang & terbukti bekerja |
| **PostgreSQL (server database)** | Program server yang MENYIMPAN data. Harus berjalan di suatu tempat: VPS, lokal, atau cloud. | ✅ Di sandbox (embedded otomatis) / ⚠️ belum ada di VPS bersih |
| **Prisma Postgres (prisma.io)** | Layanan CLOUD dari perusahaan Prisma yang menyewakan server PostgreSQL siap-pakai. Prisma ORM ≠ Prisma Postgres. | ❌ Belum ada akun/database di sana |

**Jadi jawaban "kenapa nggak terhubung":** tidak ada yang rusak. Aplikasi + Prisma ORM sudah sehat; yang belum ada adalah **server database produksi** (VPS kamu baru dibersihkan) dan **database cloud di prisma.io** (belum dibuat). Keduanya bukan sesuatu yang bisa "terhubung sendiri" — harus dibuat dulu, lalu alamatnya dimasukkan ke `.env`.

### Hasil audit koneksi (Task 69, bukti nyata di sandbox)

| Pemeriksaan | Hasil |
|---|---|
| `npm run db:verify` (kontrak vs database) | **PASS** |
| `npm run db:smoke` (CRUD 14 model) | **18/18 PASS** |
| Audit via client aplikasi (`scripts/db-audit-69.ts`) | **20/20 model bisa di-query** |
| Isi data | 0 baris (database sandbox dibuat ulang otomatis oleh `ensure-pg.sh` — bukan data produksi) |
| Backup `npm run db:backup` | Berfungsi (file NDJSON terkompresi dibuat) |

### Berapa database yang terhubung?

- Aplikasi ini **selalu terhubung ke TEPAT SATU database** — yang alamatnya ada di `DATABASE_URL` (satu URL, satu database).
- Saat ini: 1 database aplikasi bernama `pusatperizinan` (sandbox, 127.0.0.1:5432).
- Di Prisma Postgres Free nanti: kamu boleh punya **hingga 50 database dalam satu workspace** — cukup untuk produksi + staging + database uji restore (lihat bagian 6).

---

## 2. Kuota plan Free Prisma Postgres (fakta resmi, 2026-12-11)

| Item | Nilai Free | Catatan |
|---|---|---|
| Operasi database | **200.000 / bulan** | 1 operasi = 1 statement SQL (BEGIN/COMMIT juga dihitung: transaksi 3 insert = 5 operasi) |
| Storage | **2 GB** | Dibagi oleh semua database di workspace |
| Jumlah database | **hingga 50 per workspace** | Produksi + staging + uji masih jauh dari batas |
| Transfer data | **Tanpa batas** | Tidak ada biaya egress |
| Kartu kredit | **Tidak perlu** | Spend limit "Fixed at $0" — mustahil tertagih |
| Batas waktu | **Tanpa batas waktu** | "Free tier with no time limit" — ini BUKAN trial 30 hari |
| Koneksi | 500 pooled / 45 direct per database | Pooler bawaan |
| **Backup otomatis** | **TIDAK ADA di Free** | Titik paling kritis → wajib rutinitas sendiri (bagian 7) |
| Kalau kuota habis | Database berhenti menerima query sampai reset bulan berikutnya (ada grace 24 jam sekali) | **Data TIDAK dihapus**; nol biaya kejutan |
| Region | Termasuk **ap-southeast-1 (Singapore)** | Terdekat untuk pengunjung Indonesia |

Angka plan berbayar untuk pembanding: Starter $10/bln (1M operasi, 10 GB, **backup harian retensi 7 hari**), Pro $49 (10M, 50 GB, +PITR 7 hari), Business $129 (50M, 100 GB, PITR 30 hari).

---

## 3. Hulu — membuat database di prisma.io (±10 menit)

### Langkah A — Daftar akun

1. Buka `https://console.prisma.io` di browser.
2. Klik **Sign up** → pilih daftar dengan Google/GitHub (paling cepat) atau email.
3. **Tidak diminta kartu kredit** — plan Free aktif otomatis.

### Langkah B — Buat workspace & project

1. Setelah masuk Console, kamu berada di dalam **workspace** (ruang kerja; kuota 200k operasi/2 GB/50 DB dihitung di level ini).
2. Klik **New project** → beri nama mis. `pusatperizinan` → Create.

### Langkah C — Buat database (pilih region Singapura)

1. Di dalam project, pilih **Create database** (atau "Set up a database").
2. **Region: pilih `ap-southeast-1 (Singapore)`** — latensi terpendek ke pengunjung dan VPS Indonesia (alternatif: Tokyo `ap-northeast-1`).
3. Beri nama database, mis. `pusatperizinan-prod` → Create. Database siap dalam hitungan detik.

> ⚠️ Hindari tergoda `npx create-db` tanpa akun: database itu terhapus dalam 72 jam kalau tidak di-claim lewat akun. Karena kamu sudah punya akun, buat database langsung dari Console.

### Langkah D — Ambil dua connection string

1. Pada database yang barusan dibuat, klik **"Connect to your database"** (atau "Generate new connection string").
2. Kamu akan mendapat **dua** string, keduanya format `postgresql://…?sslmode=require`:
   - **Pooled** → lewat pooler, maks 500 koneksi; untuk aplikasi dengan trafik besar.
   - **Direct** → langsung ke server, maks 45 koneksi; untuk migrasi, Prisma Studio, `pg_dump`.
3. **Salin keduanya** dan simpan di password manager/catatan aman. Jangan pernah dikirim ke chat publik.

> **Rekomendasi untuk aplikasi ini:** pakai **DIRECT** string sebagai `DATABASE_URL` untuk semua keperluan (app + CLI Prisma). Alasannya: perintah Prisma CLI (`db:init`, `db:verify`) dan backup sebaiknya lewat direct, 45 koneksi jauh lebih dari cukup untuk satu aplikasi pada satu VPS, dan ini menghindari subtleties pooling untuk pemula. Kalau suatu saat trafik naik dan koneksi jadi bottleneck, pindahkan app ke string pooled dan biarkan CLI tetap direct.

### Kompatibilitas — sudah dicek untuk repo ini

`src/prisma/db.ts` memakai driver wire-protocol PostgreSQL standar (`@prisma/orm-postgres`) dan `prisma.config.ts` menuntut URL berawalan `postgres`. String Prisma Postgres berformat `postgresql://…?sslmode=require` → **lolos guard, tanpa ubah kode**. PostgreSQL standar di baliknya berarti seluruh perintah repo (`db:init/sign/verify/backup/restore/smoke`) bekerja normal.

---

## 4. Hilir — memasangkan database ke aplikasi di VPS

Urusan VPS (Node, clone, build) mengikuti [runbook deploy](./HOSTINGER-NODEJS-DEPLOY.md). Di sini hanya langkah yang menyentuh database.

### Langkah E — Buat `.env` di VPS SEBELUM `npm install`

```bash
cd /opt/app/pusatperizinan   # setelah git clone (lihat runbook)
cat > .env <<'EOF'
DATABASE_URL=postgresql://...SALIN-STRING-DIRECT-DARI-CONSOLE...&sslmode=require
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<password-akun-admin-anda>
ADMIN_SEED_PASSWORDS='{"admin":"<password-akun-admin-anda>"}'
ADMIN_SECRET=<32+karakter-acak: openssl rand -hex 24>
CRON_SECRET=<32+karakter-acak-kedua>
PAYMENT_DEMO_MODE=false
FOLLOWUP_SWEEP_MINUTES=15
EOF
chmod 600 .env
```

> Kenapa `.env` dulu? Postinstall `npm install` menjalankan `prisma contract emit` yang menolak berjalan tanpa `DATABASE_URL` (error `CLI.CONFIG_UNREADABLE` — gotcha terverifikasi Task 68). Ini tercatat di [HOSTINGER-NODEJS-DEPLOY.md](./HOSTINGER-NODEJS-DEPLOY.md) langkah 2.
> **Jangan hapus/mengubah `sslmode=require`** — koneksi ke cloud wajib SSL.
> `PAYMENT_DEMO_MODE=false` hanya setelah gateway dipersiapkan; untuk uji awal pakai `true`.

### Langkah F — Install dan inisialisasi skema (database BARU, kosong)

```bash
npm install          # postinstall prisma contract emit → kini lolos karena .env ada
npm run db:init      # SEKALI SAJA untuk database kosong baru — membuat 20 tabel + tanda tangan kontrak
npm run db:verify    # harus PASS: kontrak vs database
npm run db:smoke     # uji CRUD nyata — semua PASS berarti koneksi sehat end-to-end
```

`db:init` adalah inisialisasi, bukan perintah rutin. **Jangan pernah** `db:init` ke database yang sudah berisi data.

### Langkah G — Build & jalankan

```bash
npm run build        # ±12–40 menit; butuh ≥35 GB disk bebas (lihat runbook)
npm run start        # node .next/standalone/server.js (atau systemd — unit siap di runbook)
```

### Langkah H — Verifikasi koneksi nyata dari sisi aplikasi

```bash
curl -s http://127.0.0.1:3000/api/version          # 1.41.0
curl -s http://127.0.0.1:3000/api/stats            # statistik yang membaca database
```

Lalu uji **alur bisnis menulis ke database**: buka situs → isi formulir konsultasi (lead) → cek panel `/admin` → lead muncul. Itu bukti terkuat bahwa prisma.io benar-benar terhubung dari hulu (browser) ke hilir (tabel PostgreSQL).

---

## 5. Memakai "beberapa database" dalam satu workspace Free

Kuota Free memberi hingga **50 database**. Susunan yang disarankan (3 saja sudah sangat aman):

| Database | Fungsi | `DATABASE_URL`-nya dipakai di |
|---|---|---|
| `pusatperizinan-prod` | Data pelanggan sungguhan | `.env` di VPS produksi |
| `pusatperizinan-staging` | Uji build/deploy/restore tanpa menyentuh data asli | `.env` di VPS staging (atau sandbox lokal) |
| `pusatperizinan-restore-test` | Target latihan `db:restore` bulanan | dipakai sementara saat uji |

Cara memilih database mana yang dipakai = cukup **ganti `DATABASE_URL` di `.env` lingkungan terkait**. Semua kuota (operasi, storage) dibagi antar database di workspace — dengan trafik situs saat ini, 200k operasi/bulan longgar: 1 pageview yang menyentuh DB biasanya hanya beberapa operasi.

> Perintah admin/seed demo (`/api/admin/seed`) hanya untuk database uji — jangan dijalankan di produksi.

---

## 6. Pemantauan kuota

1. Console prisma.io → workspace → halaman **Usage** — lihat pemakaian operasi & storage bulan berjalan.
2. Reset kuota tiap **awal bulan kalender**.
3. Bila limit tercapai: database berhenti menerima query (bukan dihapus), ada grace 24 jam sekali per workspace untuk ekspor data — kalau itu terjadi, `npm run db:backup` segera, lalu tunggu reset atau upgrade.
4. Sinyal awal aman: kalau di tengah bulan Usage sudah >50%, mulai evaluasi upgrade Starter $10 (1M operasi + backup otomatis harian).

---

## 7. Rutinitas backup — WAJIB, karena Free tidak punya backup otomatis

**Ini bagian paling penting dari seluruh panduan.** Plan Free tanpa backup: kalau ada kesalahan (mis. migrasi salah, hapus tak sengaja), tidak ada jaring pengaman dari provider.

### Jadwal harian otomatis di VPS (cron)

```bash
sudo crontab -e    # atau crontab -e milik user aplikasi
```

Tambah baris (backup 02:10 setiap hari, hanya menyimpan 14 file terakhir — perilaku bawaan skrip):

```cron
10 2 * * * cd /opt/app/pusatperizinan && /usr/bin/npm run db:backup >> backups/backup.log 2>&1
```

### Salinan off-host (backup di server yang sama bukan backup sejati)

1×sehari (atau tiap backup) salin keluar VPS, mis.:

```bash
rsync -a /opt/app/pusatperizinan/backups/*.ndjson.gz user@server-lain:/secure/path/
# atau scp, atau unduh ke komputermu, atau object storage cloud
```

File backup memuat data pelanggan (leads, order, chat) — **rahasia**: jangan upload ke chat/publik, jangan commit ke Git.

### Uji restore bulanan (backup yang belum pernah direstorasi = tebakan)

```bash
# arahkan DATABASE_URL sementara ke pusatperizinan-restore-test, lalu:
npm run db:init                      # database uji KOSONG — sekali
npm run db:restore -- backups/<file-terbaru>.ndjson.gz
# bandingkan jumlah baris dengan audit produksi, lalu kembalikan .env ke produksi
```

`db:restore` menolak target yang tidak kosong — itulah kenapa database uji restore dibuat terpisah.

---

## 8. Troubleshooting khusus database

| Gejala | Penyebab | Solusi |
|---|---|---|
| `npm install` exit 2, `CLI.CONFIG_UNREADABLE` ("DATABASE_URL harus diisi…") | `.env` belum dibuat saat postinstall prisma | Buat `.env` (langkah E) → `npm install` ulang |
| `DATABASE_URL harus diatur ke PostgreSQL sebelum Prisma ORM 8 diinisialisasi` | URL tidak berawalan `postgres` (mis. tercopy `prisma+postgres://` atau terpotong) | Salin ulang string persis dari Console (pooled/direct keduanya `postgresql://…`) |
| Koneksi timeout / "Connection refused" saat deploy | String salah, IP diblokir, atau jaringan VPS keluar bermasalah | Tes dari VPS: `curl -I https://api.prisma.io` (cek internet keluar); regenerate connection string di Console |
| SSL error saat koneksi | `sslmode=require` hilang dari URL | Pastikan parameter tetap ada di akhir string |
| `db:verify` PASS tapi situs gagal baca data | `.env` tidak terbaca oleh service | Pastikan service systemd/panel benar-benar mewarisi `.env` (lihat runbook §5) dan restart |
| Kuota habis di tengah bulan (query ditolak) | 200k operasi terlampaui | Grace 24 jam → `db:backup` segera; tunggu reset atau upgrade Starter |
| Ingin kepastian data saat berhenti bayar | — | Data di Free tidak dihapus saat kuota habis; tetap jalankan backup rutin (bagian 7) |

---

## 9. Checklist akhir (centang semua sebelum produksi)

- [ ] Akun console.prisma.io dibuat, tanpa kartu kredit
- [ ] Database `pusatperizinan-prod` dibuat di region **Singapore**
- [ ] Dua connection string (direct + pooled) tersimpan aman
- [ ] `.env` di VPS berisi DIRECT string + `sslmode=require` + 6 variabel wajib, chmod 600
- [ ] `npm install` → `db:init` (sekali) → `db:verify` → `db:smoke` semua PASS
- [ ] Build selesai tanpa ENOSPC (disk ≥35 GB), situs hidup di `:3000`
- [ ] Uji bisnis: lead dari formulir muncul di panel admin
- [ ] Cron backup harian aktif + salinan off-host berjalan
- [ ] Database staging dibuat (masih dalam kuota 50)
- [ ] Uji restore pertama berhasil ke database uji

---

## 10. Ringkasan jawaban atas pertanyaan kamu

1. **"Kenapa prisma.io nggak terhubung?"** — Prisma ORM (kode) memang sudah terpasang dan sehat; yang belum ada adalah server database-nya: di VPS bersih belum dibuat, dan di prisma.io akun/database belum dibuat. Sekarang dibuat lewat langkah 3–4 di atas.
2. **"Check semua database, fix!"** — Sudah: verify PASS, smoke 18/18, audit 20/20 model, semua sehat; database sandbox kosong karena memang baru dibuat ulang otomatis (bukan data hilang — data produksi belum pernah ada di sini).
3. **"Yang sudah terhubung berapa database?"** — Aplikasi: tepat 1 (`pusatperizinan`). Instance sandbox menampung itu + database maintenance `postgres` + 2 template bawaan. Di prisma.io nanti kamu bisa buat hingga 50.
4. **"Backup?"** — Mekanisme `db:backup` sudah terbukti (file dibuat). Di Free tier ini jadi SATU-SATUNYA jaring pengaman → rutinitas bagian 7 wajib sejak hari pertama produksi.
5. **"Free tier trial 1 bulan"** — Kabar baik: plan Free bukan trial berbatas waktu; 200k operasi/2 GB/50 DB berlaku terus tanpa kartu kredit. Yang berbatas waktu hanya database tak-ter-claim dari `npx create-db` (72 jam) — tidak relevan kalau kamu buat dari Console.
