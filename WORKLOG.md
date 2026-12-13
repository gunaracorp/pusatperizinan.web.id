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
