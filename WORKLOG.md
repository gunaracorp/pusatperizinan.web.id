# WORKLOG — pusatperizinan.web.id

---
Task ID: 1
Agent: main (mandat owner Task 75: pisahkan dashboard ke pusatperizinan.web.id, 6 pengguna RBAC, Master Operations, saling terhubung dengan situs publik)
Task: Rilis perdana dashboard admin terpisah.

Work Log:
- Basis: salinan terkontrol repo pusatperizinan (f465043) → strip seluruh halaman publik + API non-admin; restore src/app/api/admin + src/components/admin dari git.
- RBAC: admin-auth.ts (scrypt node:crypto, token b64+HMAC, cek isActive), login username/password (6 akun default, seed otomatis idempoten), NAV per role, guard tulis server-side, /api/admin/users (OWNER), audit log.
- Master Operations: 17 register dari workbook (gen-mo-registers.py → mo-registers.ts), model MoEntry (kontrak kanonik di repo situs publik), API CRUD generik /api/admin/mo + tab UI dengan ekspor CSV.
- Sinkron konten: site-sync.pingMainRevalidate → webhook revalidate situs publik saat layanan terbit (fallback ISR 300s).
- Dokumen: README (arsitektur, 6 akun, env, deploy Hostinger + DNS), STATE.md, CHANGELOG.

Stage Summary:
- v1.0.0 — dashboard admin berdiri sendiri di pusatperizinan.web.id, satu database dengan situs publik, siap deploy.

---
Task ID: 76
Agent: main (mode god tier max — mandat owner: fix semua bug di kedua repo, README web.id disetaraikan bahkan lebih lengkap dari README pusatperizinan.com, naikkan versi setiap update, worklog updates, super tutorial lengkap)
Task: Perisai Mission Control — audit keamanan dashboard + perbaikan seluruh bug + sinkronisasi versi total (v1.1.0).

Work Log:
- AUDIT menyeluruh oleh 2 agent paralel (pemetaan 26 titik verifyToken, 24 API route, konfigurasi, env, kontrak prisma, tests, dokumen) + audit repo saudara — temuan: 2 gate auth mati, scheduler liar, config warisan, versi 3 sumber tak sinkron, tests mati, tanpa .env.example, duplikasi utilitas, komentar kontrak basi.
- FIX KRITIS #1: src/app/admin/page.tsx — `verifyToken` async TIDAK di-await → Promise selalu truthy → gate login mati (dashboard ter-serve ke pengunjung anonim) + client dashboard.tsx terjebak reload loop tak berujung. Kini `await verifyToken(...)`.
- FIX KRITIS #2: src/app/api/admin/followup/route.ts:13 & api/admin/recovery/route.ts:14 pola `!verifyToken(...)` tanpa await → guard selalu lolos → antrean PII (nama lead, WhatsApp, nilai kontrak, link pembayaran; orderNo, kontak customer, nominal) bisa ditarik ANONIM. Kini `!(await verifyToken(...))` → 401.
- FIX KRITIS #3 (ditemukan CI smoke): jalur login legacy transisi MATI — verifyToken re-check DB menolak sesi id "legacy" (tidak punya baris AdminUser) sehingga 401 setelah login sukses; kini dikecualikan dari re-check (dicek dari env saat login; memalsukan butuh ADMIN_SECRET). Bug lama tertutupi gate bocor — setelah FIX #1 CI langsung menampakkan gejala.
- FIX #4 (ditemukan CI run 2): smoke recovery masih memanggil /api/cron/recovery (tidak ada di dashboard — sisa salinan Task 75) → 404 HTML → SyntaxError; verify-recovery.ts kini mengetes kontrak arsitektur: endpoint cron harus 404 di dashboard + nol RecoveryLog (sweep = monopoli situs publik).
- FIX #5 (ditemukan CI run 3): smoke wilayah masih mengetes 41 halaman publik /layanan/* yang milik situs publik → 404 semua; verify-wilayah-schema.ts diadaptasi: integritas data library (38 provinsi ↔ PROVINCE_GEO) + kontrak pemisahan (halaman publik sampel WAJIB 404 di dashboard) + /api/version hidup dgn versi terbaca. Smoke CI kini mengetes KONTRAK, bukan halaman yang tidak ada.
- HARDENING: src/lib/login-throttle.ts baru (rate limit login per IP+username, sliding window 10 menit, 5 gagal → kunci 10 menit, 429 + Retry-After, GC anti-bocor memori) — di-wire ke POST /api/admin/auth (cek sebelum DB, catat gagal, reset saat sukses). Klaim README lama "rate terbatas" kini nyata.
- SCHEDULER: startFollowUpScheduler() DIHAPUS dari src/instrumentation.ts — dulu menyala tiap 15 menit (default FOLLOWUP_SWEEP_MINUTES) menyapu FollowUpLog/RecoveryLog pada DB BERSAMA situs publik → risiko dobel-kirim pesan WA/Telegram (log idempotensi ditulis SETELAH kirim). Antrean tetap terlihat read-only via API admin; sweep = monopoli situs publik.
- CONFIG: next.config.ts — rewrite /sitemap.xml → /api/sitemap-index (route tidak ada → 404) dan 12 redirect /lowongan-kerja/* warisan situs publik dihapus; redirects() kini kosong.
- VERSIONING: version.ts DIREWRITE untuk dashboard (APP_VERSION 1.1.0 "Perisai Mission Control — Hardening Keamanan & Sinkronisasi", RELEASES = riwayat dashboard sendiri 1.1.0 + 1.0.0 — 67 entri warisan situs publik tidak lagi mengacaukan identitas; PLATFORM_STATS kini statistik dashboard + angka platform konsisten utk komponen warisan; NEXT_RELEASE_NOTE anti-stale) · package.json 1.1.0 · scripts/ver.json REGENERASI (dulu warisan situs publik 1.43.0/67 entri/prismaModels 29) · /api/version nextRelease turunan konstanta (dulu hardcode "v1.42.0") · CHANGELOG v1.1.0 lengkap · STATE.md (§ identitas + seksi status Task 76) · README epik (banner animasi, 16+ seksi, mermaid, tutorial super lengkap).
- HOUSEKEEPING: .env.example BARU (25+ variabel, 6 kategori — dulu nol dokumentasi env); 3 tests shell warisan dihapus (merujuk .zscripts yang tidak ada — gagal 100%); duplikasi normalizeWaDigits/brand/SWEEP_BATCH disatukan ke src/lib/wa-utils.ts (re-export menjaga import lama); komentar contract.prisma dikoreksi (role AdminUser + 17 register MoEntry).
- QA BUKTI: prisma contract emit ✓ (30 model) · tsc --noEmit 0 error full project · eslint 0 temuan · 26 titik verifyToken seluruhnya di-await (grep terverifikasi) · ver.json mirror 1:1 version.ts.

Stage Summary:
- v1.1.0 — Mission Control berlapis perisai: gate login & 2 endpoint PII ditutup, login ber-throttle, scheduler liar dimatikan (anti dobel-kirim lintas-app), config bersih dari warisan, tiga sumber versi kini satu kebenaran (version.ts → ver.json → /api/version), env terdokumentasi penuh. Owner WAJIB: (1) revoke token GitHub yang dibagikan di percakapan, (2) set ADMIN_SECRET ≥ 32 karakter + REVALIDATE_SECRET sama dengan repo publik, (3) ganti 6 password default setelah login pertama.

---

Task ID: 77
Agent: Z.ai Code (main agent — Master Polymath mode)
Task: Eksekusi RENCANA ARSITEKTUR sisi dashboard (disetujui owner) — P3 sender (webhook blog + batch revalidate), P5 kredensial (nol password di repo), P6 gate kontrak & lockfile. Sinkron 1:1 dengan rilis v1.46.0 repo publik.

Work Log:
- I-03 WEBHOOK BLOG: /api/admin/posts (create-PUBLISHED) & /api/admin/posts/[id] (update apapun termasuk unpublish + delete dgn slug diambil sebelum hapus) kini memanggil pingMainRevalidate(["/blog", "/blog/<slug>"]) via after() — dulu HANYA IndexNow sehingga cache /blog/<slug> di pusatperizinan.com basi sampai ISR 300 s (pengunjung lihat artikel basi/hilang ±5 menit)
- I-04 SITE-SYNC REWRITE: batching chunk 50 (dulu slice(0,50) membuang path ke-51+ diam-diam — cache halaman itu basi); secret kosong → console.warn eksplisit (fallback ISR tetap disebut); HTTP gagal / jaringan gagal → warn per batch + total; sukses → log jumlah path; tetap non-blocking (publish tidak pernah gagal karenanya), timeout 5 s/batch dipertahankan
- I-01 KREDENSIAL: DEFAULT_ADMIN_USERS TIDAK lagi memuat password (struktur akun saja); resolveSeedPasswords() — env ADMIN_SEED_PASSWORDS (JSON per username, min 8 karakter, direkomendasikan) atau crypto.randomBytes base64url dicetak SEKALI ke log [ADMIN-SEED]; ensureAdminUsersSeeded memakai resolver itu; akun lama di DB TIDAK terpengaruh (seed hanya saat tabel kosong); README (§ setup, §05, langkah RBAC) dibersihkan dari 6 password literal; .env.example +ADMIN_SEED_PASSWORDS + catatan REVALIDATE_SECRET
- P6 CONTRACT: sinkron 1:1 dengan publik (hash 299751c7... sama di kedua repo); CI workflow + step "Cross-repo contract hash gate" (bandingkan sha256 vs repo kanonik publik; beda = gagal) + fix YAML pull_request.branches rusak ("ain]" → "[main]")
- P0 LOCKFILE: .gitignore tidak lagi menolak package-lock.json — lockfile riil ikut commit (build Vercel/CI reproducible)
- VERSIONING 6 titik sinkron v1.2.0 "Sinkron Penuh": version.ts (APP_VERSION, RELEASE_NAME, RELEASE_DATE 2026-12-14, +entri Task 77) · package.json 1.2.0 · scripts/ver.json (current 1.2.0, history +entri, total 3) · CHANGELOG seksi [1.2.0] · WORKLOG (entri ini) · STATE.md
- QA BUKTI: tsc --noEmit 0 error full project · eslint . 0 temuan · npm install + prisma contract emit OK (30 model) · ver.json mirror version.ts · CI GitHub Actions SUCCESS (hash gate kontrak dua arah lolos — kontrak identik kedua repo) · hasil terukur CI repo publik (pasangan): 4.633 halaman diprerender & .next 14,7 GB (dulu ±13.700 hal / 25-29 GB) — situs publik berjalan ringan, webhook blog siap mengonsumsinya
- fix lanjutan: nama step CI hash gate dikutip (dulu 'kanonik: repo' di nama step memecah parse YAML — workflow invalid tanpa job; ditemukan via runs API jobs=0)

Stage Summary:
- v1.2.0 — Mission Control menutup rantai konten penuh: edit blog di dashboard kini tampil instan di situs publik (webhook + batch 50), pengirim webhook bicara (warn di log, bukan diam), nol kredensial di repo (bootstrap env/log), kontrak database ber-gate hash dua arah, build reproducible via lockfile. Owner WAJIB: (1) set ADMIN_SEED_PASSWORDS baru ATAU catat password [ADMIN-SEED] dari log bila meng-bootstrap akun baru, (2) ROTASI 6 password lama di menu Pengguna (dulu ter-commit — dianggap terkatahui publik), (3) revoke token GitHub dari percakapan.

---

Task ID: 78
Agent: Z.ai Code (main agent — Master Polymath mode)
Task: Eksekusi P5 TINGKAT LANJUT rencana arsitektur (sisa fase kode, perintah owner "lanjut p5") — hasRole server-side di SELURUH endpoint tulis dashboard + penghapusan total jalur login legacy ADMIN_PASSWORD. Rilis v1.3.0.

Work Log:
- RBAC TOTAL: 17 endpoint / 23 method tulis yang dulu hanya cek "sudah login" kini ber-gate hasRole per method tulis — consultations PATCH, orders PATCH, orders/events POST, services POST/PATCH/DELETE, service-categories POST/PATCH, seed POST/DELETE, editorial PATCH/POST, posts POST, posts/[id] PUT/DELETE, collections PATCH, notifications PUT/POST, signatures POST, checks PATCH, leads PATCH, refunds POST, refunds/[id] PATCH; ditolak 403 dengan pesan "Role <role> tidak diizinkan ..." (pola konsisten dgn mo/users dari Task 75). Bersama gate lama: cakupan 19 endpoint / 27 method tulis — nol kecuali.
- MATRIKS ROLE = NAV UI: Pesanan/Refund/Tanda-tangan OWNER/ADMIN/MANAGER; Konten/Blog/Editorial OWNER/ADMIN/EDITOR/SEO; Layanan/Kategori OWNER/ADMIN/EDITOR/CATALOG; Leads/Konsultasi +KARYAWAN; Checker OWNER/ADMIN/KARYAWAN; Database +MANAGER/CATALOG; Notifikasi & alat demo OWNER/ADMIN; Pengguna OWNER. GET tetap cukup sesi aktif (kontrak "guard tulis" Task 75).
- LEGACY DIHAPUS: adminPassword() + verifyTokenLegacyHmac + cabang token expiry.hmac + fallback {password} di auth route — login WAJIB username (400 bila kosong); cookie sesi format lama gugur di verifyToken (semua sesi kini wajib baris AdminUser aktif — pengecualian id "legacy" dihapus karena tak lagi tercipta).
- UI: login.tsx menonaktifkan tombol Masuk sampai username+password terisi (server juga 400); dashboard.tsx menyembunyikan tombol Isi/Hapus Data Demo untuk non-OWNER/ADMIN (canSeed) — server tetap 403 sbg jaring pengaman; footer sidebar v1.3.0.
- CI & SMOKE: workflow +ADMIN_USERNAME +ADMIN_SEED_PASSWORDS (seed akun "admin" dgn password CI — dulu login smoke bergantung jalur legacy yang baru dihapus → pasti merah); verify-followup.ts & verify-recovery.ts & test-onpublish-hook.mjs login {username,password}; makna ADMIN_PASSWORD = password akun RBAC.
- DOKUMENTASI: .env.example (LOGIN RBAC + 3 variabel), README §05 (guard total + login wajib username) + tabel variabel (+ADMIN_USERNAME/PASSWORD/SEED_PASSWORDS), PRISMA-POSTGRES-GRATIS.md, HOSTINGER-NODEJS-DEPLOY.md, remote-setup.sh, ensure-pg.sh.
- VERSIONING 6 titik v1.3.0 "Gerbang Tertutup — RBAC Server-Side Total & Jalur Legacy Mati": version.ts (+entri Task 78, 4 rilis) · package.json 1.3.0 · scripts/ver.json mirror · CHANGELOG [1.3.0] · WORKLOG (entri ini) · STATE.md.
- QA BUKTI: grep nol referensi guard()/authed() yatim (chats & overview tetap guard lokal utk endpoint baca) · tsc --noEmit 0 error · eslint . 0 temuan · 27/27 method tulis ber-gate hasRole (rg terverifikasi).

Stage Summary:
- v1.3.0 — Mission Control menutup fase terakhir rencana arsitektur: role APA PUN yang sudah login tidak lagi bisa menulis di modul di luar jatahnya (403 server-side, bukan sekadar menu disembunyikan), dan pintu belakang password-tunggal sudah dibongkar total — setiap sesi kini milik satu akun RBAC yang ter-audit. Owner WAJIB: (1) rotasi password 6 akun lama di menu Pengguna bila belum (Task 77), (2) siapkan ADMIN_SEED_PASSWORDS ATAU catat [ADMIN-SEED] dari log bila suatu saat bootstrap akun dari tabel kosong, (3) revoke token GitHub yang pernah dibagikan di percakapan.

---
Task ID: 79
Agent: Z.ai Code (main agent — Master Polymath mode)
Task: Perintah owner "push dl amankan perubahan dan fix bug yang ada" — rekonsiliasi pasca-recycle sandbox (lokal tertinggal 5–7 commit dari remote; perubahan "belum commit" = noise mode-file), audit bug menyeluruh kedua repo, perbaikan bug bash nyata di ensure-pg.sh web.id. Rilis v1.3.1.

Work Log:
- REKONSILIASI: recycle sandbox mengembalikan kedua repo ke checkpoint lama (web.id fa73c62 7 commit di belakang, publik 9f0d98c 5 commit di belakang) — origin/main tetap memuat seluruh kerja Task 77/78 (push aman); ff-merge ulang ke 3ef5ae3/78a4fd6; 93/67 file "modified" ternyata murni flip mode 644→755 (0 insertions, 0 deletions — noise restore sandbox, di-discard) dan core.fileMode=false dipasang agar noise itu tak pernah lolos ke commit lagi.
- AUDIT BUG: CI GitHub kedua repo HIJAU di commit terbaru (Prisma 8 production validation @ 3ef5ae3 & 78a4fd6) · mirror versi konsisten (version.ts ↔ ver.json ↔ package.json kedua repo) · contract.prisma byte-identik antar-repo (sha256 299751c7...) · nol TODO/FIXME/XXX/HACK di src+scripts.
- BUG #1 (SATU-SATUNYA, nyata & kritis): bash -n atas seluruh skrip shell ter-track kedua repo (15 file) menemukan pusatperizinan.web.id/scripts/ensure-pg.sh PATAH SINTAKS — baris ADMIN_SEED_PASSWORDS tambahan Task 78 memakai escape \' di dalam format-string printf single-quote → "line 27: unexpected EOF while looking for matching '''" → guard predev/bootstrap web.id MATI TOTAL sejak Task 78 (npm run dev di sandbox ikut mati). FIX: blok penulisan .env ditulis ulang via heredoc (bebas escape kutip); +koreksi komentar stale "skema 14 model" → 30 model + header file menyebut web.id.
- QA BUKTI: bash -n lolos; skrip dijalankan penuh di sandbox (initdb + pg_ctl start + .env dipulihkan + prisma contract emit OK 30 model); QA basis kode v1.3.0 @ 78a4fd6 dgn node_modules lengkap: tsc --noEmit 0 error, eslint . 0 temuan (web.id), tsc 0 error (publik — eslint publik terputus gangguan sandbox, CI GitHub publik tetap hijau); review manual file berisiko tinggi Task 77/78: /api/internal/revalidate (whitelist + batas 1–50 = kontrak sender batch 50), site-sync.ts (batching + tidak diam), admin-auth.ts (timing-safe + length-check + seed idempoten) — nol temuan baru.
- VERSIONING 6 titik sinkron v1.3.1 "Guard Sandbox Pulih — ensure-pg.sh Hidup Kembali": version.ts (APP_VERSION 1.3.1 patch, entri rilis Task 79, 5 rilis) · package.json 1.3.1 · package-lock.json (2 titik root, baris 8410/11564 = versi pustaka pihak ketiga tidak disentuh) · scripts/ver.json mirror 1:1 · CHANGELOG [1.3.1] · WORKLOG (entri ini) · STATE.md §2.

Stage Summary:
- v1.3.1 — satu-satunya bug nyata pada basis terbaru kedua repo ditemukan, diperbaiki, dan diverifikasi: guard sandbox web.id hidup kembali, kelas bug "escape kutip di printf" dihapus permanen lewat heredoc. Owner WAJIB (berlaku sejak Task 77/78): (1) revoke token GitHub yang dibagikan di percakapan, (2) rotasi password akun lama di menu Pengguna bila belum, (3) pantau deploy Vercel pasca-push ini.

---

Task ID: 100
Agent: Z.ai Code (main agent — Master Polymath mode)
Task: Eksekusi ROADMAP-99 langkah 100 — ERP Modul HRIS & Organisasi (modul pertama FASE 13 "ERP & CRM Seluruh Karyawan") di dashboard pusatperizinan.web.id — rilis v1.4.0 "Company OS Fase 1 — ERP HRIS & Organisasi".

Work Log:
- Kontrak skema disinkronkan dari repo saudara (pola Task 77): contract.prisma +4 model ERP HRIS — Employee (employeeNo unique, profil/kontrak/jabatan/divisi/employmentStatus, contractEnd pengingat perpanjangan, salaryBase prasyarat Payroll langkah 101; NIK & NPWP berkomentar data pribadi sensitif UU PDP) · AttendanceRecord (@@unique employee+date, 6 jenis) · LeaveRequest (5 jenis, PENDING→APPROVED/REJECTED/CANCELLED, decidedBy/decidedAt) · EmployeeDocument (6 jenis, url tautan, expiresOn) — 30→35 model, byte-identik kedua repo (sha256 diverifikasi); contract emit + db init + db sign + db verify PASS (35 tabel nyata)
- Facade src/lib/db.ts: +4 delegasi (employee, attendanceRecord, leaveRequest, employeeDocument) + 12 field tanggal di DATETIME_FIELDS (birthDate/contractStart/contractEnd/joinedAt/date/checkIn/checkOut/startDate/endDate/decidedAt/issuedOn/expiresOn)
- API baru /api/admin/hris (route.ts): GET ringkasan (5 statistik: aktif, cutiHariIni, kontrakHabis ≤30 hari, absensiHariIni, pendingCuti) + daftar dgn search/status/divisi/paginasi + daftar divisi distinct; POST karyawan (no induk otomatis PPZ-<tahun>-NNN, duplikat 409); PATCH update field-level; RBAC tulis OWNER/ADMIN/MANAGER via hasRole (pola Task 78); PDP: NIK/NPWP SELALU tersamar maskSensitive() — utuh tak pernah keluar dari server; AuditLog fire-and-forget di tiap tulis (actor/action/entity/summary/ip/UA)
- API baru /api/admin/hris/aktivitas (route.ts): GET log gabungan (absensi 1-31 hari, cuti PENDING dulu, dokumen terbaru) dgn proyeksi identitas ringan PDP-aman (relasi employee TIDAK dikirim utuh); POST 3 jenis (absensi upsert idempoten per employee+date — tulis terakhir menang; cuti hitung days server-side; dokumen metadata+tautan); PATCH keputusan cuti — APPROVED mengisi absensi hari cuti otomatis kind=CUTI via upsert idempoten (kap 60 hari pengaman)
- UI baru src/components/admin/hris.tsx: notice kepatuhan UU 13/2003 & UU PDP · 5 kartu statistik · toolbar (search, filter status/divisi, aksi Absensi/Cuti/Dokumen/Karyawan/CSV) · tabel karyawan (no induk mono, nama+jabatan+NIK tersamar, divisi, badge status kerja, kontrak + peringatan ≤30 hari, badge status) · dialog karyawan 12 field · dialog aktivitas 3 jenis dgn pilih karyawan · 3 panel aktivitas dgn tombol keputusan cuti · paginasi · ekspor CSV (NIK versi tersamar)
- Nav dashboard.tsx: TabId + NAV {id:"hris", label:"ERP · HRIS", icon Network, roles OWNER/ADMIN/MANAGER} tepat di bawah Mission Control + render <HrisTab role={role} />; footer sidebar v1.3.0 → v1.4.0
- QA smoke E2E scripts/smoke-hris.mjs (npm run test:hris): 28 asersi PASS / 0 FAIL — 401 anonim · login RBAC · create + no induk otomatis · PDP masking (NIK utuh absen dari seluruh respons) · duplikat 409 · absensi idempoten (tulis terakhir menang, 1 baris/hari) · cuti 3 hari → APPROVED → absensi otomatis 3 hari kind=CUTI berjejak · dokumen · update status · jenis tak dikenal 400 · cascade delete bersih
- FIX QA nyata saat smoke: (1) include nested-object tak didukung facade Prisma 8 (diam-abaikan → employee undefined → 500) — diganti include:{employee:true} + proyeksi PDP-aman, bonus: memastikan NIK utuh tak mungkin bocor via relasi; (2) skrip smoke kini membaca DATABASE_URL dari .env repo (bukan process.env sandbox yang berisi template SQLite file:…); (3) toast sukses tanpa variant (konvensi repo)
- QA browser (agent-browser): login RBAC → tab "ERP · HRIS" render (notice + 5 kartu + toolbar + empty state) → dialog Tambah Karyawan → isi form (nama/jabatan/divisi/NIK) → simpan → tabel menampilkan PPZ-2026-001 "NIK 3204****" → console/errors BERSIH → data uji dihapus (11 jejak audit Employee tetap tercatat sbg bukti)
- QA standar: tsc --noEmit 0 error · eslint . 0 temuan · contract emit/db verify PASS · dev.log bersih (semua request 200)
- VERSIONING 6 titik v1.4.0: version.ts (APP_VERSION 1.4.0 + RELEASE_NAME + RELEASES entri Task 100 + stats adminTabs 13/apiRoutes 26/prismaModels 35) · package.json 1.4.0 (+ script test:hris) · package-lock.json 2 titik root · scripts/ver.json mirror 6 rilis · CHANGELOG [1.4.0] · WORKLOG (entri ini) · STATE.md · README (kontrak 35 model, daftar model +baris ERP HRIS, baris versi)

Stage Summary:
- v1.4.0 — FASE 13 dimulai: modul ERP pertama hidup di dashboard. Master karyawan, absensi & cuti, arsip dokumen — dengan kepatuhan UU 13/2003 & UU PDP sebagai fitur (masking server-side, RBAC, audit trail), bukan sekadar label. Kontrak 35 model byte-identik kedua repo; payroll (langkah 101) kini tinggal menyala di atas kolom salaryBase yang sudah tersedia. Nol perubahan URL publik.
