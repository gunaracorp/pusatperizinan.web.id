# PP CONTENT OS — AUDIT TERSTRUKTUR & BACKLOG IMPLEMENTASI

> **STATUS: TAHAP 1 TEREALISASI (v1.43.0, Task 74 — 2026-12-13).**
> Skema 9 model, facade, lib, API admin, tab Mission Control "Layanan (CMS)",
> integrasi publik (resolver DB + hub ISR + sitemap seksi) dan verifikasi
> end-to-end (`scripts/verify-content-os.ts` 9/9 PASS, E2E QA 11/11 PASS)
> sudah diimplementasikan sesuai proposal §9 di dokumen ini.
> Backlog Tahap 2–9 di §8 tetap menjadi peta kerja berikutnya.

> **Task 74 · v1.43.0** · Audit mandat "PP Content Operating System" atas repo
> `gunaracorp/pusatperizinan` @ `e9c5f7b` (v1.42.0).
> Mandat: menjadi CMS + Business Management System kelas enterprise tanpa rebuild
> untuk perubahan konten, tanpa merusak URL terindeks, tanpa merusak fungsi produksi.
> **Prinsip audit: evaluasi & kembangkan CMS eksisting — BUKAN membangun CMS kedua.**

---

## 1. EXISTING MODULE INVENTORY

### 1.1 Ringkasan teknis

| Atribut | Nilai |
|---|---|
| Versi | v1.42.0 "Benchmark Harga Pasar Perizinan" (WORKLOG Task 73) |
| Stack | Next.js 16.4.1 (build `--webpack`, output `standalone`) · React 19 · TypeScript 5.9.3 · Tailwind 4 · shadcn/ui · Prisma ORM 8 RC (`@prisma/orm-postgres 8.0.0-rc.20`) · PostgreSQL |
| Skala kode | 177 file `.ts` + 229 file `.tsx`; `src/lib` ±85 modul data/layanan; komponen admin ±4.700 baris |
| Skala situs | ±12.053 halaman prerender; sitemap 15 seksi ≈ 11.897 URL (1.559 kode KBLI 2025, ±9 ribu halaman layanan, glosarium, hub wilayah, dll.) |
| Dev DB | Embedded PostgreSQL (`@embedded-postgres/linux-x64`), bootstrap idempoten `scripts/ensure-pg.sh` via `predev` |
| Produksi | Hostinger Node.js standalone (`docs/HOSTINGER-NODEJS-DEPLOY.md`); CI GitHub `prisma8-migration.yml` (PG 16 disposible + smoke + build) |
| Workflow | ROADMAP-99 (peta, bukan auto-eksekusi) · WORKLOG per task · CHANGELOG + versioning 5 titik sinkron |

### 1.2 Modul publik (routing `src/app`)

| Grup | Rute | Sumber data | Catatan |
|---|---|---|---|
| Katalog KBLI | `/kbli`, `/kbli/[...slug]`, `/kbli/benchmark-harga` | `src/lib/kbli-catalog.ts` (generator 1.559 halaman + harga tier) + `kbli-harga-pasar.ts` | SEO paling agresif: JSON-LD Offer/FAQ/Breadcrumb/HowTo, `priceValidUntil` |
| Layanan | `/layanan`, `/layanan/[...slug]` | resolver chain: `catalog` (v1) → `katalog-v2` (PP-XXX) → `katalog-v3` (PP3-XXX) | 8.873+ slug; dev-guard `generateStaticParams` → on-demand di dev |
| SEO expansion | `/biaya/[slug]`, `/syarat/[slug]`, `/industri/[slug]/[service]`, `/bandingkan/[slug]`, `/glosarium/[slug]`, `/katalog/[kategori]` | `src/lib/seo-pages`, `comparisons*`, `glosarium`, `katalog-lengkap` | programatik |
| Blog | `/blog`, `/blog/[slug]` | **DB `Post` + statis `blog-content.ts`** — "DB menang bila slug sama" | satu-satunya konten yang sudah DB-driven penuh |
| Konversi | `/checkout`, `/payment/[orderNo]`, `/lacak`, `/paket`, `/paket-usaha`, `/konsultasi` | `pricing.ts` (server-side source of truth) + DB `Order`/`OrderEvent` | harga TIDAK pernah dari client |
| CRM publik | form lead/chat/cek-izin/cek-dokumen/roadmap/tanda-tangan/refund | DB 10+ model operasional | berjalan |
| SEO infra | `/sitemap.xml` → `/api/sitemap-index`, `/sitemap/[id]`, `/feed.xml`, `/llms-full.txt`, `/api/indexnow`, `/api/cron/seo-ping` | `sitemap-sections.ts` (15 seksi, `safeGetPublishedPosts` sudah ada) | IndexNow + rotasi GSC + hook on-publish |

### 1.3 Modul admin (Mission Control `/admin`)

Entry `src/app/admin/page.tsx` (force-dynamic, noindex) → `AdminLogin` / `AdminDashboard`
(`src/components/admin/dashboard.tsx`, NAV 10 tab). Komponen: `overview`, `cms` (793 brs —
editor blog + kalender editorial), `orders`, `leads`, `pipeline`, `consult`, `chats`,
`checks`, `collections`, `notifications`, `editorial` (400 brs), `login`, `shared`.

API admin (semua di-guard cookie `pp_admin_token`): `/api/admin/auth` (POST/GET/DELETE),
`/api/admin/posts` + `/posts/[id]` (blog CRUD + publish + hook IndexNow via `after()`),
`/api/admin/collections` (subscriber/roadmap/testimonial), `consultations`, `editorial`,
`followup`, `leads`, `notifications`, `orders` + `/orders/events`, `overview`, `refunds/[id]`,
`seed`, `signatures`. API publik/cron: `chat`, `leads`, `order`, `payment/*` (webhook
Midtrans/Tripay, demo mode), `document-checker`, `license-checker`, `rekrutmen/final-test`,
`signature`, `refund`, `subscribe`, `cron/followup`, `cron/recovery`, `cron/seo-ping`, `stats`.

### 1.4 Modul pendukung

- **SEO engine**: `sitemap-sections.ts`, `seo-policy.ts` (tier index/noindex), `internal-links.ts`
  (silo wilayah + rotasi FNV-1a), `seo-ping-core.mjs` (IndexNow + snapshot diff), robots RFC 9309,
  `llms.txt`/`llms-full.txt`, `webmaster-tools.ts`.
- **Sumber konten statis** (±85 modul `src/lib`): `kbli-catalog` (1.559), `layanan-500`, `katalog-v2/v3`,
  `glosarium`, `seo-pages`, `comparisons*`, `pricing.ts` (PAKET checkout), `iata*`, `faq-data.ts`,
  `landing-data`, `testimonials*`, `wilayah`, `coverage-data`, dst.

---

## 2. EXISTING DATABASE MODEL INVENTORY (20 model, `src/prisma/contract.prisma`)

| Model | Fungsi | Kategori |
|---|---|---|
| `Lead` | prospek + pipeline status + estimasi nilai | CRM |
| `Consultation` | booking konsultasi | CRM |
| `ChatMessage` | log chat AI consultant | CRM |
| `LicenseCheck` | log Cek Izin AI (lead magnet T1) | CRM |
| `Subscriber` | kursus email 7 hari (nurturing) | CRM |
| `DocumentCheck` | log AI cek dokumen (T2) | CRM |
| `RoadmapRequest` | AI Roadmap 12 bln (lead premium) | CRM |
| `Testimonial` | testimoni + flag `published` | Konten (parsial) |
| `NotificationSetting` | kanal Telegram/WA (token, template) | Ops |
| `Order` | pesanan + pembayaran (amount server-side) | Transaksi |
| `OrderEvent` | timeline progres pesanan | Transaksi |
| `RecoveryLog` | pemulihan checkout terbengkalai (idempoten) | Transaksi |
| `RefundTicket` | refund terpadu (REF-YYYY-NNN, hist JSON) | Transaksi |
| `SignatureRequest` | kuasa elektronik + PNG base64 | Transaksi |
| `Post` | **artikel blog CMS** (sections/faq/cta JSON, DRAFT/PUBLISHED, noindex) | **Konten CMS** |
| `EditorialSlot` | kalender editorial 3 slot/minggu (PLANNED→DRAFTED→PUBLISHED) | **Konten CMS** |
| `FollowUpLog` | follow-up lead 24/48/72 jam (idempoten) | Ops |
| `NotificationLog` | riwayat kirim notifikasi | Ops |
| `CurrencyRate` | kurs tampilan multi-currency (DB-driven ✓) | **Konten CMS** |
| `FinalTestSubmission` | rekrutmen WFH (autosave/submit) | Ops |

Fakta penting: runtime = facade `src/lib/db.ts` (delegasi generik di atas Prisma ORM 8 —
**menambah model = 1 entri di `MODEL_NAMES`**), skema kanonik `contract.prisma` →
artefak `generated/prisma8/`, workflow `db:init`/`db:sign`/`db:verify` (BUKAN `db push`),
backup NDJSON `db:backup` (simpan 3 terbaru di `clean:deep`).

---

## 3. EXISTING CMS CAPABILITY MATRIX

| Kemampuan (mandat A–H) | Status | Catatan |
|---|---|---|
| Blog + artikel DB | ✅ Ada | `Post` + Mission Control tab "Konten & SEO" |
| Draft / publish | ✅ Ada | status DRAFT/PUBLISHED |
| Preview draft | ✅ Ada (parsial) | hanya blog: admin cookie di `/blog/[slug]` |
| Editorial calendar | ✅ Ada | `EditorialSlot` (PLANNED/DRAFTED/PUBLISHED/SKIPPED) |
| Skor SEO live | ✅ Ada | CMS blog (fokus keyword, panjang meta) |
| Rich text/block editor | ⚠️ Parsial | sections/FAQ/CTA terstruktur (bukan WYSIWYG; `@mdxeditor/editor` sudah terpasang tapi belum dipakai) |
| **Revision history + rollback** | ❌ Tidak ada | tak ada snapshot sebelum edit |
| **Approval workflow** | ❌ Tidak ada | publish langsung tanpa review |
| **Scheduled publishing** | ❌ Tidak ada | slot kalender tidak auto-publish |
| Service Manager (katalog DB) | ❌ | layanan digenerate dari TS lib |
| Pricing Manager DB | ❌ | harga di `pricing.ts` + `kbli-catalog` (server-side ✓ tapi butuh rebuild) |
| Visual Page Builder | ❌ | tidak ada model blok |
| SEO Manager per-halaman | ⚠️ Parsial | meta per Post ✓; per layanan/hub = lib |
| Redirect DB (301/308) | ❌ | hanya array statis di `next.config.ts` (12 entri) |
| KBLI Manager (override) | ❌ | 1.559 dari generator; override editorial tidak ada |
| Media Library | ❌ | tidak ada upload sama sekali (hanya analyzer dokumen AI) |
| Multi-user + RBAC | ❌ | 1 password bersama (`ADMIN_PASSWORD`) |
| Audit trail | ❌ | tidak ada log aksi admin |
| CMS lain (tanpa rebuild) | ✅ hanya blog | sisanya wajib rebuild |

---

## 4. STATIC VS DATABASE-DRIVEN CONTENT MAP

| Konten | Sumber | Ubah tanpa deploy? |
|---|---|---|
| Artikel blog | DB `Post` (+ statis fallback) | ✅ Ya |
| Kurs tampilan | DB `CurrencyRate` | ✅ Ya |
| Status testimoni | DB `Testimonial.published` | ⚠️ toggle di admin; render publik masih lib statis |
| Lead/order/pipeline | DB 10+ model | ✅ (operasional, bukan konten) |
| KBLI 1.559 + harga tier | `kbli-catalog.ts` (generator) | ❌ rebuild |
| Layanan v1/v2/v3 (±9 ribu) | `catalog/`, `layanan-500`, `katalog-v2/v3` | ❌ rebuild |
| Harga checkout | `pricing.ts` (server-side, anti-manipulasi ✓) | ❌ rebuild |
| Glosarium/biaya/syarat/industri/bandingkan | lib statis | ❌ rebuild |
| FAQ situs | `faq-data.ts` | ❌ rebuild |
| Redirect | `next.config.ts` | ❌ rebuild |
| Sitemap | `sitemap-sections.ts` (statis + blog DB safe) | ⚠️ blog ya; sisanya rebuild |

**Kesimpulan**: ±99% konten publik butuh rebuild. Fondasi pola "DB menang + safe fallback"
sudah terbukti di blog & sitemap — Tahap 1 menggeneralisasi pola ini ke layanan.

---

## 5. DYNAMIC ROUTE & PRERENDER ANALYSIS

- 21 route memakai `generateStaticParams`; produksi prerender penuh ±12.053 halaman
  (butuh ±29 GB → **hanya mungkin di CI**, bukan sandbox/hosting disk kecil — insiden EDQUOT Task 70).
- `revalidate` hanya di 4 route handler (`llms-full.txt` 86400, `feed.xml` 3600, 2 API 0).
- **Tidak ada satu pun `revalidatePath`/`revalidateTag`** di seluruh codebase.
- `/blog/[slug]` memanggil `cookies()` (preview admin) → dirender per-request (selalu segar).
- `/layanan/[...slug]`: `dynamicParams = true` + dev-guard; slug di luar dataset statis
  dirender on-demand → **slug DB baru otomatis tanpa rebuild**; slug statis lama tetap prerendered.
- Implikasi arsitektur (diikuti Tahap 1): konten DB baru = slug baru (on-demand, selalu segar);
  halaman hub yang perlu daftar segar diberi ISR selektif (`revalidate` kecil) +
  `revalidatePath` terarah saat publish — BUKAN force-dynamic global (larang mandat §5).

---

## 6. DISK/BUILD OPTIMIZATION PLAN

Sudah diimplementasikan repo (Task 70–71, tetap dipertahankan):
`prebuild-clean.mjs` (hapus `.next` lama, fail-fast bila bebas <10 GB, escape `PP_SKIP_DISK_GUARD=1`),
`postbuild.mjs` (hapus `.next/cache` pasca standalone tervalidasi), `clean:deep` satu perintah
(proteksi runtime hidup, backup 3 terbaru selamat), guard CPU worker `NEXT_CPU_COUNT` clamp 1–4.

Sisa rekomendasi (Tahap lanjutan, tanpa mendesak):
1. **Build di CI + rsync `.next/standalone`** ke hosting (nol-build di server) — sudah jadi
   jalur permanen Task 70 untuk akun <40 GB; tinggal dimatangkan sebagai default deploy.
2. Node_modules sandbox ±1,2 GB — pakai `npm ci` saat fresh clone; jangan commit artefak.
3. Ukuran bundle sudah dioptimalkan (PERF-10/11: inlineCss, optimizePackageImports, zero-JS motion)
   — tidak perlu aksi baru di Tahap 1.
4. `.pgdata` embedded hanya untuk dev — pastikan tidak pernah ikut artefak deploy (sudah `.gitignore`).

---

## 7. SECURITY GAP ASSESSMENT

### Kekuatan (dipertahankan)
CSP ketat + header keamanan lengkap (`next.config.ts`), `poweredByHeader:false`, cookie admin
httpOnly+secure+SameSite=lax (mitigasi CSRF lintas situs), `timingSafeEqual` pada verifikasi token,
password/secret production di-force env (`ADMIN_SECRET ≥32 char`), harga checkout SELALU server-side
(`pricing.ts` — anti manipulasi ✓ mandat #7), Prisma = aman SQL injection, `sanitizeSections/Faq`
di API posts, admin noindex, `/api/` & `/admin` diblokir di robots untuk semua crawler AI.

### Gap (urut risiko)
1. **Tidak ada RBAC/multi-user** — satu password bersama; tidak bisa prinsip least-privilege
   untuk editor/SEO/katalog (mandat H). → `AdminUser` + role dimodelkan Tahap 1; switchover auth
   bertahap Tahap 2 (tanpa mematikan jalur lama sebelum akun terisi).
2. **Tidak ada audit trail** — aksi admin tidak tercatat. → `AuditLog` Tahap 1 (semua aksi CMS baru
   tercatat; aksi lama menyusul).
3. **Tanpa rate limit** `/api/admin/auth` — brute-force password tunggal mungkin. → throttle
   in-memory sederhana Tahap 2 (bersama RBAC).
4. **Tanpa revision history** — salah simpan tak bisa di-rollback. → `ContentRevision` Tahap 1.
5. Password dibandingkan `!==` (bukan constant-time) di login — risiko rendah, dibereskan
   bersama RBAC Tahap 2.
6. `CRON_SECRET` via query param (bisa tersangkut di log akses) — alternatif header Bearer sudah
   didukung; disarankan pindah ke header saat rotasi secret berikutnya.
7. Upload media: belum ada (aman); saat Media Library dibangun wajib penyimpanan eksternal
   (mandat #10) + whitelist MIME + batas ukuran.
8. `AdminUser.passwordHash`: scrypt node:crypto + salt per-user (tanpa dependency baru).

---

## 8. PRIORITIZED IMPLEMENTATION BACKLOG (PP Content OS)

Skor = dampak buat editor tanpa deploy × keamanan produksi. Urutan dikerjakan bertahap,
satu tahap = satu rilis versi (aturan versioning repo).

| # | Tahap | Isi | Modul mandat | Risk |
|---|---|---|---|---|
| 1 | **T1 — Fondasi + Service Manager (rilis ini)** | 9 model baru; API admin Service/Category; tab "Layanan" Mission Control; resolver DB di `/layanan` ("DB menang, fallback statis"); revisi + audit log otomatis; revalidate selektif; sitemap seksi DB | §4 (parsial), §B, fondasi H | Rendah — additive, pola blog yang sudah terbukti |
| 2 | T2 — RBAC & Audit penuh | Switchover login ke `AdminUser` (scrypt) + 5 role + rate limit; AuditLog utk semua endpoint admin lama; UI manajemen user untuk OWNER | H | Sedang — sentuh auth produksi; perlu akun owner dulu |
| 3 | T3 — Revision & Workflow | UI history + rollback/diff; approval workflow (REVIEW→PUBLISHED); scheduled publishing (cron + `publishedAt` masa depan); preview halaman draft terstruktur | A | Sedang |
| 4 | T4 — Pricing Manager | `ServicePrice` ACTIVE/SUPERSEDED + approval; checkout membaca harga DB (server-side tetap) + fallback `pricing.ts`; riwayat perubahan harga | C | Sedang-tinggi — uang; uji webhook end-to-end |
| 5 | T5 — SEO Manager | Meta override per layanan/hub dari DB; Redirect DB + handler dinamis (308) + UI; IndexNow hook semua entitas; SEO live audit umum | E | Sedang |
| 6 | T6 — Media Library | Integrasi penyimpanan eksternal (R2/S3/OSS, env-gated); upload + konversi WebP/AVIF (sharp sudah ada); alt text wajib; pemilihan di editor | G | Sedang |
| 7 | T7 — Page Builder + FAQ global | `ContentPage.blocks` (schema + validator zod); renderer blok (hero/richtext/image/features/pricing/steps/faq/testimonial/cta/related); FAQ global DB meng-override `faq-data.ts` | D | Tinggi (renderer besar) |
| 8 | T8 — KBLI Manager | Lapisan override editorial atas 1.559 generator (provenance, verifikasi status, anotasi regulasi, audit) | F | Tinggi — jangan sentuh generator |
| 9 | T9 — Migrasi konten sisa | glosarium/biaya/syarat/landing → DB bertahap; dashboard statistik konten | A–E | Sedang |

**Non-goals yang dijaga**: Mission Control & semua fitur CRM/transaksi tetap; URL terindeks
tidak berubah (slug DB = slug baru; tidak ada slug statis yang diganti); harga checkout tetap
server-side; tidak ada perubahan cache global (ISR hanya di halaman yang disebut eksplisit).

---

## 9. FILE-BY-FILE IMPLEMENTATION PROPOSAL — TAHAP 1

| File | Aksi | Isi |
|---|---|---|
| `src/prisma/contract.prisma` | EDIT (additive) | +9 model: `AdminUser`, `AuditLog`, `ServiceCategory`, `Service`, `ServicePrice`, `ContentPage`, `ContentRevision`, `MediaAsset`, `Redirect` |
| `src/lib/db.ts` | EDIT | +9 entri `MODEL_NAMES`; +4 field datetime di `DATETIME_FIELDS` |
| `src/lib/content-cms.ts` | NEW | Tipe + safe reader (DB menang, fallback statis, tak pernah crash build) + writer (snapshot revision + audit log + slug unik) |
| `src/app/api/admin/services/route.ts` | NEW | GET/POST (guard, validasi manual konsisten `posts`, revision, audit, revalidatePath, IndexNow on-publish) |
| `src/app/api/admin/services/[id]/route.ts` | NEW | GET/PATCH/DELETE (revision sebelum update, audit, revalidate) |
| `src/app/api/admin/service-categories/route.ts` | NEW | GET/POST/PATCH kategori (ringkas) |
| `src/components/admin/services.tsx` | NEW | Tab "Layanan": daftar + search/filter + form lengkap + publish/unpublish + hapus (confirm) + live link |
| `src/components/admin/dashboard.tsx` | EDIT | +1 NAV item + render tab |
| `src/app/layanan/page.tsx` | EDIT | Gabung layanan DB (safe) ke browser; `export const revalidate = 300` (ISR selektif, 1 halaman, ter-audit) |
| `src/app/layanan/[...slug]/page.tsx` | EDIT | Resolver DB sebagai simpul pertama chain (metadata + render); slug DB dirender on-demand — tanpa ubah prerender statis lama |
| `src/lib/sitemap-sections.ts` | EDIT | Seksi `layanan-cms` (safe DB read — ikut pola `safeGetPublishedPosts`) |
| `scripts/verify-content-os.ts` | NEW | Verifikasi end-to-end schema+CRUD+revision+audit (pola `db:smoke`/`verify-*`) |
| `src/lib/version.ts`, `package.json`, `scripts/ver.json`, `CHANGELOG.md`, `WORKLOG.md`, `README.md` | EDIT | Rilis v1.43.0 — 5 titik sinkronisasi versioning |
| `docs/PP-CONTENT-OS-AUDIT.md` | NEW | Dokumen ini |

**Jaminan produksi**: semua perubahan additive (tanpa ubah tabel/model lama, tanpa ubah
auth, tanpa ubah harga checkout, tanpa ubah URL statis); bila DB kosong/tak tersedia,
seluruh halaman tetap render dari data statis (safe fallback) — build tak pernah gagal
karena konten.

---

## 10. KEBIJAKAN KEAMANAN TOKEN (catatan sesi)

Token GitHub yang dipakai sesi ini dipakai transient via URL sekali-pakai (pola resmi
Task 43/47/70) dan TIDAK disimpan di file/repo/`remote.origin.url`. **Owner wajib revoke**
token tersebut di GitHub → Settings → Developer settings → PAT setelah sesi berakhir.
