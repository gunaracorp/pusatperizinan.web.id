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

---

Task ID: 101
Agent: Z.ai Code (main agent — Master Polymath mode)
Task: Eksekusi ROADMAP-99 langkah 101 — ERP Modul Payroll & Keuangan Internal (modul kedua FASE 13 "Company OS") di dashboard pusatperizinan.web.id + audit bug menyeluruh kedua repo atas permintaan owner ("sempurnakan batch berikutnya … fix semua bug yang ada") — rilis v1.5.0.

Work Log:
- AUDIT BUG DULU (permintaan owner): seluruh suite QA kedua repo dijalankan atas basis v1.4.0/v1.68.0 — tsc --noEmit 0 error · eslint . 0 temuan (kedua repo) · verify-roadmap PASS (105 langkah) · test:reminders 82 PASS · test:onboarding 118 PASS · test:followup PASS · db:smoke PASS (repo publik) · smoke-hris 28 PASS (dashboard) · kontrak contract.prisma sha256 identik kedua repo — HASIL: NOL bug pada basis berjalan; satu-satunya kegagalan runtime adalah dev server sandbox yang memegang modul facade lama sebelum edit (restart → pulih, bukan bug kode)
- Kontrak skema langkah 101 (sinkron dari repo saudara, pola Task 77): +3 model ERP Payroll — PayrollPeriod (year+month @@unique, siklus DRAFT → APPROVED → PAID, approvedBy/approvedAt/paidAt) · Payslip (periodId+employeeId @@unique, slipNo unique PS-<tahun>-<bulan>-NNN, baseAmount snapshot salaryBase, bonusAmount bonus tim, commissionAmount komisi afiliasi langkah 77, deductionAmount potongan, totalAmount dihitung server, paidAt) · InternalExpense (occurredOn, 8 kategori: OPERASIONAL/SEWA/UTILITAS/PAJAK_INTERNAL/MARKETING/ALAT/GAJI/LAINNYA, amount, receiptUrl tautan bukti) — 35→38 model, semua additive + onDelete Cascade; contract emit + db init + db sign + db verify PASS (38 tabel nyata)
- Facade src/lib/db.ts: +3 delegasi (payrollPeriod, payslip, internalExpense) + 2 field tanggal (approvedAt, occurredOn; paidAt sudah ada)
- API baru /api/admin/payroll (route.ts): GET ringkasan (stats 5: karyawanAktif, periodeAktif ber-label+status+slip+total, gajiDibayarBulanIni, biayaBulanIni, arusKeluarTahunIni) + 24 periode terakhir dgn agregat JS + 60 biaya terakhir + arus kas 12 bulan (gaji periode PAID + biaya internal per bulan) + GET ?periode=<id> detail slip (include employee → proyeksi identitas ringan PDP-aman, pola Task 100) · POST jenis periode (validasi tahun 2000-2100/bulan 1-12, duplikat 409) / slip-generate (idempoten dari karyawan AKTIF — skip yang sudah ber-slip, no slip berurut dari sufiks terbesar, catatan otomatis bila salaryBase kosong) / biaya (wajib tanggal + amount > 0) · PATCH jenis periode (action APPROVE — wajib ≥1 slip, set approvedBy/At; action PAID — paidAt serentak periode + seluruh slip belum-paid) / slip (hanya periode DRAFT — 409 terkunci; nilai negatif ditolak aman via intAmount fallback) / biaya · DELETE jenis periode (DRAFT saja — arsip APPROVED/PAID kekal) / biaya; RBAC hasRole OWNER/ADMIN/MANAGER (pola Task 78) + AuditLog fire-and-forget tiap tulis (entity PayrollPeriod/Payslip/InternalExpense)
- UI baru src/components/admin/payroll.tsx (PayrollTab): notice pemisahan keuangan internal vs revenue klien (langkah 67) · 5 kartu statistik (periode berjalan punya sub-label bulan+slip+total) · toolbar (Periode, Biaya, CSV Slip saat detail terbuka) · tabel periode dgn aksi kontekstual per status (DRAFT: Buka/Slip/Setujui/Hapus · APPROVED: Tandai Dibayar · PAID: arsip) · detail periode: tabel slip (no mono, karyawan+no induk+divisi, pokok/bonus/komisi/potongan/total, ikon gembok saat terkunci) · dialog buat periode (bulan+tahun+catatan) · dialog biaya (tambah/edit: tanggal, kategori, nilai, catatan, tautan bukti) · dialog edit slip (4 nominal + catatan + pratinjau total server live) · panel biaya 60 terakhir · panel arus kas 12 bulan dgn baris Total · ekspor CSV slip (9 kolom)
- Nav dashboard.tsx: TabId + "payroll" · NAV {id:"payroll", label:"ERP · Payroll", icon Banknote, roles OWNER/ADMIN/MANAGER} tepat di bawah ERP · HRIS · render <PayrollTab role={role}/> · footer sidebar v1.4.0 → v1.5.0
- QA smoke E2E baru scripts/smoke-payroll.mjs (npm run test:payroll): 47 asersi PASS / 0 FAIL — RBAC 401 anonim · login RBAC · karyawan QA salaryBase 4.500.000 · GET ringkasan (stats, arus kas 12 bulan, kategori) · periode duplikat 409 · bulan 13 → 400 · generate idempoten 2× (created 2 → 0, skippedExisting konsisten) · slip QA ada · baseAmount = snapshot 4.500.000 · no slip format PS-YYYY-MM-NNN · unik & berurut asc · total server 4.500.000 (base+bonus 500rb+komisi 250rb−potongan 750rb) · bonus negatif ditolak aman · APPROVE 200 · edit slip pasca-APPROVED 409 · APPROVE tanpa slip 400 · PAID sebelum APPROVED 409 · DELETE DRAFT tanpa slip 200 · PAID 200 (slipsPaid≥1) · PAID ulang 409 · generate pada PAID 409 · DELETE PAID 409 (arsip) · paidAt slip terisi · stats gajiDibayarBulanIni ≥ total QA · biaya amount 0 → 400 · biaya 150rb create → stats.biayaBulanIni ≥ → arus kas bulan berjalan memuat → edit 175rb/UTILITAS → hapus · jenis tak dikenal 400 · cleanup cascade (karyawan QA dihapus, slip 0) + periode QA dibersihkan via DB (arsip PAID tak bisa dihapus API — by design) · audit Payroll berjejak (23 entri tetap sebagai bukti)
- FIX QA ditemukan & dibereskan saat QA: (1) TS — nextSlipNo menerima Array<Record<string,unknown>> (cursor findMany facade AnyRecord[]); (2) TS — tipe json callApi diperluas skippedExisting/totalEmployees/slipsPaid; (3) run smoke pertama gagal karena dev server sandbox masih memegang facade lama sebelum delegasi ditambah (restart pulih — bukan bug kode, tercatat agar tak salah diagnosa); (4) artefak QA lintas-run (karyawan + periode PAID bernote QA) dibersihkan penuh + smoke kini menghapus periode QA otomatis di tahap cleanup agar re-run selalu bersih
- E2E browser (agent-browser): login RBAC → NAV menampilkan "ERP · Payroll" (di bawah ERP · HRIS) → tab render (notice + 5 kartu + toolbar + tabel kosong "Belum ada periode payroll") → dialog Buat Periode (bulan Desember, tahun 2026) → periode DRAFT muncul di tabel → Buka detail → tombol "Generate Slip Karyawan Aktif" + state "Belum ada slip" → Hapus periode DRAFT → kembali kosong → console 0 error; bukti: download/bukti-erp-payroll-tab.png
- Bonus infra permanen: scripts/gen-ver-json.ts + npm run ver:gen (pola generator Task 76 repo saudara) — scripts/ver.json kini digenerate mirror 1:1 dari version.ts (7 rilis, stats baru), menghapus kelas drift ver.json manual
- VERSIONING 7 titik v1.5.0: version.ts (APP_VERSION 1.5.0 + RELEASE_NAME "Company OS Fase 2 — ERP Payroll & Keuangan Internal" + RELEASES entri Task 101 + stats adminTabs 14/apiRoutes 27/prismaModels 38) · package.json 1.5.0 (+ script test:payroll + ver:gen) · package-lock.json 2 titik root · scripts/ver.json regen 7 rilis · CHANGELOG [1.5.0] · WORKLOG (entri ini) · STATE.md seksi 2 baru + arsip Task 100 · README (14 tab, kontrak 38 model, daftar model +baris Payroll, baris versi) · sidebar footer v1.5.0

Stage Summary:
- v1.5.0 — modul ERP kedua menyala: payroll bulanan dengan disiplin arsip yang tidak bisa ditembus (DRAFT → APPROVED → PAID forward-only, slip terkunci setelah disetujui, arsip kekal), angka yang tidak bisa dipalsukan dari client (total dihitung server), biaya operasional yang berjejak bukti, dan arus kas keluar yang jujur — terpisah tegas dari metrik revenue klien. Audit atas permintaan owner: nol bug pada basis berjalan kedua repo; smoke 47 PASS baru menjadi pagar regresi modul ini. Prasyarat langkah 102 (Operasi & Dispatch) dan 105 (Company OS) kian matang: AuditLog + hasRole + kontrak 38 model.

---
Task ID: 122
Agent: Z.ai Code (main agent — mode god tier max; mandat owner: "maksimalkan websiteku dengan menambahkan fitur-fitur dari AdminLTE v4 & Gentelella")
Task: Adaptasi widget AdminLTE v4 & Gentelella ke Mission Control (dashboard pusatperizinan.web.id) — rilis v1.6.0 "Menara Kendali"; sekaligus menjawab pertanyaan owner soal dua repo (terhubung atau tidak, digabung atau dipisah, pakai domain web.id & .com).

Work Log:
- KEAMANAN DULU: build dasar (v1.5.0) dihentikan Next.js SecurityFatalError (16.4.1 rentan) → commit terpisah ff14e8a: Next 16.5.2 pinned + lockfile; build pulih.
- src/lib/admin/tools.ts (baru, murni): ADMIN_ROLE_LIST, ADMIN_PASSWORD_MIN=10, canSeeFinance, tanggal WIB (dateKeyWib, normalizeYmd, parseDay, addDaysKey, daysBetween, expandRange), kalender (parseMonth, monthGrid Senin-dulu 6×7, MONTHS_ID), deriveOrderProgress (logika sama dgn portal klien v1.86.0), revenueSeries, sumBy, niceTicks/axisRp (sumbu grafik rapi), describeAudit/AUDIT_TONE, parseOwnAccount, parseNewAccount, ROLE_LABEL.
- API baru: GET /api/admin/finance (kpis, series 30 hari, inProgress dgn steps dari server, decisions) · GET /api/admin/calendar (kisi, events konsultasi/cuti/kedaluwarsa/gajian, upcoming 14 hari, counts; HRIS hanya OWNER/ADMIN/MANAGER) · GET /api/admin/audit (saringan action/entity/actor/q/limit, diff terpotong 400, filters, me). API diubah: /api/admin/users +POST (OWNER, parseNewAccount, 409 duplikat, audit CREATE) & PATCH +role dgn anti-terkunci 400; /api/admin/auth +PATCH akun sendiri (password lama 403, min 10, beda dari lama, cookie diterbitkan ulang saat nama berubah, audit) & GET +email.
- UI baru: widgets.tsx (SmallBox, Callout, Timeline, Stepper) · finance-panels.tsx · calendar.tsx · audit.tsx · profile-dialog.tsx · users.tsx · refunds.tsx · /admin/invoice/[orderNo] (server component, guard verifyToken, noindex, tombol cetak) · error.tsx, not-found.tsx, global-error.tsx · print CSS di globals.css. dashboard.tsx: TabId +calendar/audit/users/refunds, NAV 18 entri, FinancePanels di overview, ProfileDialog, footer v1.6.0. orders.tsx: tombol invoice per baris.
- FIX site-sync.ts: MAIN_ORIGIN default www → non-www (301 mengubah POST webhook menjadi GET → 405).
- QA: scripts/verify-admin-tools.ts 175 PASS/0 FAIL (npm run test:tools) · scripts/smoke-admin-tools.mjs 113 PASS/0 FAIL/0 SKIP (npm run test:admintools; bagian OWNER aktif bila SMOKE_OWNER_USERNAME/SMOKE_OWNER_PASSWORD ada di .env) · tsc 0 · eslint 0 · E2E browser desktop+mobile, console 0 error · invoice PDF 1 halaman.
- FIX saat E2E browser: tombol outline (bg-background putih) di dashboard gelap → ikon tabel Pesanan nyaris tak terlihat; diberi bg-stone-900/60 pada orders.tsx, audit.tsx, users.tsx, refunds.tsx, profile-dialog.tsx. Kartu keuangan 6 kolom sempit → 3 kolom hingga 2xl + label boleh 2 baris di ponsel. Sumbu Y grafik membulatkan tik aneh (1,75 jt → "2 jt") → niceTicks (1/2/5×10ⁿ).
- VERSIONING 7 titik v1.6.0: version.ts (APP_VERSION, RELEASE_NAME, RELEASE_DATE, entri RELEASES Task 122, stats adminTabs 18/adminRoles 7/apiRoutes 31 — dihitung ulang dari kode) · package.json + lockfile · ver.json (npm run ver:gen) · CHANGELOG [1.6.0] · WORKLOG (entri ini) · STATE.md seksi 2 · README.
- Analisis arsitektur untuk owner: kedua repo SATU database PostgreSQL (contract.prisma hash-gate, webhook revalidate, /admin redirect) — diputuskan tetap dua repo + dua domain (.com publik, web.id dashboard).

Stage Summary:
- v1.6.0 — Mission Control naik kelas: kokpit keuangan dgn angka yang dihitung server, kalender operasional, jejak audit yang bisa dicari, pengelolaan akun staf, keputusan refund yang akhirnya punya layar, profil & password mandiri, dan invoice siap cetak — plus satu celah tampilan (ikon tabel Pesanan nyaris tak terlihat) dan koreksi webhook yang ikut tertutup.

---
Task ID: 123
Agent: Z.ai Code (main agent; mandat owner: "install repo pusatperizinan & pusatperizinan.web.id, upgrade apa yang belum di-upgrade, test login pusatperizinan.web.id pastikan tidak ada bug satupun, push ke GitHub")
Task: Audit & perbaikan menyeluruh gerbang login Mission Control + penyegaran dependensi — rilis v1.6.1 "Gembok Hidup".

Work Log:
- Instalasi kedua repo (npm ci, 1.120 paket) + PostgreSQL embedded (scripts/ensure-pg.sh) → baseline diukur dulu sebelum menyentuh apa pun: tsc 0 · eslint 0 · test:tools 175 PASS · admintools 84 PASS (OWNER SKIP) · HRIS 28 · Payroll 47 · db:verify OK.
- Pemrotesan login pada build produksi standalone (skrip HTTP): 6 akun seed login benar; throttle 5 gagal → 429 + Retry-After; token dipalsukan/kunci salah/kedaluwarsa → gugur. TEMUAN: (A) sesi beku — OWNER menurunkan ADMIN → KARYAWAN tetapi sesi lama masih 200 di /api/admin/users & melaporkan peran ADMIN (hingga 12 jam); (B) login CSRF — POST text/plain dengan Origin asing diterima & cookie diterbitkan; (C) enumerasi timing — user tak dikenal ±4 ms vs password salah ±35 ms; (D) respons /api/admin/* tanpa Cache-Control; (E) username berkarakter kontrol → exception DB → 400 "Request tidak valid", outage DB juga 400; (F) autoFocus di kolom password.
- src/lib/admin-auth.ts: verifyToken kini membaca id/email/nama/PERAN dari baris AdminUser pada setiap request (peran tak dikenal → null); + isCrossSiteRequest() (Sec-Fetch-Site cross-site / Origin ≠ host; klien tanpa header tetap dilayani); AdminRole diturunkan dari ADMIN_ROLE_LIST (satu sumber daftar peran).
- src/app/api/admin/auth/route.ts: tolak lintas situs 403 (POST/PATCH/DELETE) · parsing body terpisah (400) · bersihkan karakter kontrol · batas 120/512 karakter (401 tanpa DB) · selalu tepat SATU scrypt (hash umpan bila akun tak ditemukan) · DB gagal → 503 + log · Cache-Control: no-store pada semua respons · lastLoginAt gagal tidak membatalkan login.
- next.config.ts: aturan header Cache-Control: no-store untuk /api/admin/:path* (terverifikasi: /api/version tetap public max-age=300).
- src/components/admin/login.tsx: autoFocus → username; password dikosongkan & difokuskan ulang setelah gagal (passwordRef).
- E2E browser (Chromium 1440×900): TEMUAN (G) tombol "Keluar" berada di y≈1112 — sidebar sticky h-screen tanpa gulir; agent-browser menolak klik "outside the viewport"; staf laptop tidak bisa logout → src/components/admin/dashboard.tsx nav diberi min-h-0 + overflow-y-auto, footer sidebar selalu tampak.
- scripts/smoke-login.mjs BARU + "test:login" di package.json: 79 pemeriksaan (halaman & header, kredensial 6 akun, cookie, 12 muatan tepi, 7 uji anti-CSRF, pemerataan timing, 6 uji token, sesi-ikut-DB, logout, throttle; cleanup memulihkan peran/aktif akun admin). Bug skrip saat pertama (bagian timing memicu throttle sendiri → diukur respons 429) diperbaiki dengan IP unik per permintaan.
- Dependensi: npm update (radix-ui ×20, @sentry/nextjs, @tanstack/react-query, react-hook-form, next-intl, zustand, tsx, bun-types, tw-animate-css, eslint-config-next) + next 16.5.2 → 16.5.3 (pinned) + sharp ^0.35.6 + @types/node 26.6.12 + @types/react 19.3.4 + pg/@types/pg eksplisit. allowScripts disinkronkan (npm 11 menegakkannya: @swc/core@1.16.32 disetujui, entri sharp@0.34.5 & workerd usang dihapus).
- Prisma: dicoba naik ke 8.0.2/8.0.1 stabil → CLI menolak (CONTRACT.FORMAT_VERSION_MISSING: rc memakai "schemaVersion", stabil "formatVersion"; pg/@prisma/orm-* jadi peerDependency) dan panduan resmi (skills/prisma-8/upgrading/app) menetapkan RANTAI 10 LANGKAH rc.20→…→rc.30→8.0 dgn skrip pada basis data + aturan deploy bersama → DIKEMBALIKAN ke pin RC rc.27/rc.20 (db:verify hijau, hash kontrak a99726f5… tidak berubah) dan dicatat sebagai rencana migrasi tersendiri di STATE §2. Folder skills hasil "prisma skills sync" (.agents/.cursor/.devin/.claude) dihapus agar tidak masuk lint/repo.
- Repo saudara gunaracorp/pusatperizinan: dependensi yang sama diterapkan (Task 122 di repo itu, v1.86.1) — tsc 0 · eslint 0 (1 direktif eslint usang di next.config.ts diperbaiki) · db:verify/db:smoke OK · verify-editorial/wilayah/contract OK.
- QA akhir (build produksi v1.6.1): test:login 79 PASS/0 FAIL · test:admintools 113 PASS/0 FAIL/0 SKIP · HRIS 28 · Payroll 47 · editorial PASS · wilayah PASS · tsc 0 · eslint 0 · browser 1440×900, 1366×768, 390×844 console 0 error.
- VERSIONING 8 titik v1.6.1: version.ts · package.json + lockfile (npm version) · ver.json (ver:gen) · /api/version (otomatis) · CHANGELOG [1.6.1] · WORKLOG (entri ini) · STATE.md §1–§2 · README (badge Next 16.5.3, tabel rilis, §05 keamanan, §15 QA).

Stage Summary:
- v1.6.1 "Gembok Hidup" — gerbang login terbukti bersih lewat 78 uji regresi otomatis + E2E browser; satu bug kritis hak akses (peran beku 12 jam), satu bug UX yang membuat staf laptop tak bisa logout, dan lima celah pengerasan ditutup. Dependensi disegarkan; Prisma sengaja tetap di RC karena lompatan ke stabil adalah migrasi basis data produksi 10 langkah (butuh keputusan owner, backup, dan latihan). Token GitHub yang ditempel owner di chat WAJIB di-revoke setelah push.

---
Task ID: 124
Agent: Z.ai Code (main agent; mandat owner: "apa user id dan passwordnya atau kamu buat password default B3rk@h165165 itu … updates ke github" → setelah risiko dijelaskan: "kerjakan")
Task: Password bawaan untuk instalasi baru — rilis v1.7.0 "Kunci Bawaan".

Work Log:
- Dijelaskan dulu ke owner: repo publik → password di kode = terketahui siapa pun; seed hanya berjalan saat tabel AdminUser kosong sehingga akun produksi yang sudah ada TIDAK berubah; repo sejak Task 77 sengaja tanpa password default. Owner memutuskan tetap mau ("kerjakan") → dikerjakan dengan syarat minimal: env ADMIN_SEED_PASSWORDS tetap menimpa per akun, dan peringatan wajib tercetak di log.
- src/lib/admin-auth.ts: + export DEFAULT_SEED_PASSWORD = "B3rk@h165165"; resolveSeedPasswords() kini memakai env per akun bila ada, selain itu password bawaan (menggantikan crypto.randomBytes + log nilai acak); satu console.warn [ADMIN-SEED] berisi nama akun yang memakai bawaan — nilai password tidak dicetak. Dokumentasi blok seed menulis riwayat aturan v1.0 → v1.2 (I-01) → v1.7.
- scripts/seed-admin-users.ts: komentar kepala yang usang ("password default tercantum di README") diganti dengan aturan sebenarnya.
- README: Quick Start, §05 (judul + 3 langkah bootstrap + riwayat), §08 langkah 1, §09 checklist DNS, §11 tabel env, §15 standar mutu, FAQ "Kenapa password default terlihat di source code?" — semua kini menyatakan dengan jujur bahwa password bawaan ada di kode atas mandat owner. .env.example: komentar ADMIN_SEED_PASSWORDS disinkronkan.
- QA INSTALASI BARU: cluster PostgreSQL embedded baru (.pgdata disisihkan, ensure-pg.sh init + db init/sign), .env sementara tanpa ADMIN_SEED_PASSWORDS kecuali {"admin":…} → server produksi standalone v1.7.0: ceo/manager/editor/seo/karyawan + B3rk@h165165 → 200; admin + B3rk@h165165 → 401; admin + nilai env → 200; log memuat peringatan [ADMIN-SEED] untuk 5 akun dan TIDAK memuat nilai password; /api/version → 1.7.0.
- QA REGRESI (sandbox lama dipulihkan): test:login 79 PASS/0 FAIL · test:admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0 · test:tools 175 PASS; akun lama menolak password bawaan (401) dan menerima password lamanya (200) — bukti akun yang sudah ada tidak berubah.
- VERSIONING 8 titik v1.7.0: version.ts (MINOR: perilaku bootstrap baru) · package.json + lockfile (npm version) · ver.json (ver:gen, 10 rilis) · /api/version · CHANGELOG [1.7.0] · WORKLOG (entri ini) · STATE §1–§2 · README.

Stage Summary:
- v1.7.0 "Kunci Bawaan" — instalasi baru bisa masuk dengan user id ceo/admin/manager/editor/seo/karyawan dan password B3rk@h165165; env ADMIN_SEED_PASSWORDS tetap menimpa per akun; akun yang sudah ada tidak berubah. Karena repo publik, password bawaan wajib diganti setelah login pertama. Token GitHub owner yang ditempel di chat WAJIB di-revoke.

---
Task ID: 125
Agent: Z.ai Code (main agent; mandat owner: "Request tidak valid aku login di pusatperizinan.web.id tapi ini yang keluar kenapa ya fix dulu ini biar bisa login aku")
Task: membuat kegagalan login bisa dipahami & diperbaiki pemilik — rilis v1.7.1 "Petunjuk Jelas".

Work Log:
- DIAGNOSIS (tanpa kredensial, hanya permintaan baca): situs langsung dilayani Vercel dgn Security Checkpoint (curl/browser otomatis sempat ditolak 403); GET /api/version produksi → 1.3.1 (2026-12-14), 30 model, 24 API route → deployment LAMA, bukan main (v1.7.0). Pada kode ≤ v1.6.0 seluruh exception di POST /api/admin/auth → 400 "Request tidak valid" (DB tidak terjangkau/tabel belum ada, ADMIN_SECRET tidak valid, body rusak) — itulah yang dilihat owner. Kesimpulan: bukan regresi dari rilis sesi ini (belum terpasang), melainkan kegagalan konfigurasi server yang disembunyikan pesan generik; perbaikan perlu (a) kode yang menjelaskan sebab, (b) deploy ulang, (c) koreksi environment di Vercel oleh owner.
- src/lib/admin-auth.ts: + adminSecretStatus() ("ok"|"missing"|"too_short"), + dbFailureKind(e) ("not_configured"|"schema_missing"|"unreachable"), + dbFailureInfo(kind) → {code, error, hint}.
- src/app/api/admin/auth/route.ts: body tak terbaca → 400 BODY_UNREADABLE (log content-type/length); DB gagal → 503 dgn kode terklasifikasi; createToken gagal (ADMIN_SECRET) → 500 ADMIN_SECRET_INVALID (sebelumnya exception kabur ke 500 tanpa pesan).
- src/app/api/health/route.ts BARU: GET publik, force-dynamic, no-store → { ok, version, checks:{database, adminSecret}, hints }. Tanpa rahasia. README §06 → 32 route; tabel troubleshooting +2 baris ("Request tidak valid", "/api/health").
- scripts/smoke-login.mjs: +4 pemeriksaan health (200, no-store, ok:true dgn kedua check "ok").
- QA disimulasi: PG dihentikan → login 503 DB_UNREACHABLE + health unreachable; NODE_ENV=production tanpa ADMIN_SECRET → login 500 ADMIN_SECRET_INVALID + health adminSecret "missing"; normal → ok:true, login 200. Regresi: test:login PASS/0 FAIL · admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.
- VERSIONING 8 titik v1.7.1 (PATCH): version.ts (+apiRoutes 32) · package.json + lockfile · ver.json (11 rilis) · /api/version · CHANGELOG · WORKLOG · STATE · README.

Stage Summary:
- v1.7.1 "Petunjuk Jelas" — login yang gagal kini menyebut sebabnya (database belum dikonfigurasi / tabel belum dibuat / tidak terjangkau / ADMIN_SECRET tidak valid), dan /api/health memeriksa keduanya dalam satu alamat. Untuk pemilik: deploy ulang main terbaru di Vercel, buka /api/health, ikuti hints; password bawaan B3rk@h165165 hanya berlaku bila tabel akun masih kosong.

---
Task ID: 126
Agent: Z.ai Code (main agent; mandat owner: "tolong brandingkan pasang gambar diatas … gambar resepsionis untuk di pasang login lalu jadikan gambar kedua itu sebagai terserah kamu mau pasang dimana … updates ke github")
Task: Branding PusatPerizinan.com di dashboard — rilis v1.8.0 "Wajah Baru".

Work Log:
- Laporan owner: /api/health produksi → 404 Mission Control. Pemeriksaan: /api/version produksi masih 1.7.0 → v1.7.1 (yang memuat /api/health) BELUM terpasang di Vercel; perlu deploy ulang dari main (dicatat di STATE §2).
- Aset: 2 gambar dari upload (resepsionis 5000×3333 JPG 893 KB; fasad kantor 2000×1333 JPG 534 KB) dioptimasi dgn sharp → public/brand/resepsionis.webp (2000×1333, 152 KB) & public/brand/kantor-fasad.webp (1800×1200, 201 KB). JPG asli tidak di-commit.
- src/components/admin/login.tsx ditulis ulang tata letaknya (logika submit/fokus tidak berubah): main flex-col → lg:flex-row; section brand h-60 di ponsel / lg:w-[55%] min-h-screen; satu <Image fill priority sizes="(min-width:1024px) 55vw, 100vw" object-[55%_center]>; dua tirai gradien; blok brand (logo-icon-white.webp 44 px + nama + tagline + since 2009 + keterangan Mission Control). Formulir lg:w-[45%].
- Halaman error (not-found, error, global-error): latar fasad kantor + tirai (bg-stone-950/50 + gradien) + kartu bg-stone-900/85 backdrop-blur + baris brand di bawah (not-found & error). global-error tetap tanpa dependensi proyek (<img> polos). Iterasi visual: tirai pertama terlalu gelap (gedung nyaris tak terlihat) → diringankan; tirai kiri login 70% → 55%.
- QA browser (Chromium, build produksi): desktop 1440×900 (panel 792 px, varian gambar 792 w), laptop 1366×768, ponsel 390×844 (baner 240 px, varian 390 w, tanpa gulir horizontal); fokus awal admin-username; login salah → alert + password kosong + fokus password; login benar → dashboard; 404 menampilkan latar; console 0 error. Regresi: test:login 83/0 · admintools 113/0/0 SKIP · HRIS 28 · Payroll 47 · tsc 0 · eslint 0.
- VERSIONING 8 titik v1.8.0 (MINOR): version.ts · package.json + lockfile · ver.json (12 rilis) · /api/version · CHANGELOG · WORKLOG · STATE · README (tabel versi & riwayat rilis).

Stage Summary:
- v1.8.0 "Wajah Baru" — halaman login kini berbranding dengan foto lobi PusatPerizinan.com (panel kiri di desktop, baner di ponsel) dan foto fasad kantor menghiasi halaman 404/500; perilaku login tidak berubah. Pemilik perlu deploy ulang di Vercel agar v1.7.1 (diagnosis /api/health) dan v1.8.0 ini aktif.
