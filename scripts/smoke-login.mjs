#!/usr/bin/env node
/* eslint-disable */
// E2E SMOKE — GERBANG LOGIN Mission Control (Task 123, v1.6.1 "Gembok Hidup")
// Jalankan: node scripts/smoke-login.mjs   (server hidup di :3000; lihat SMOKE_BASE)
//
// Menguji SELURUH permukaan login /api/admin/auth + halaman /admin:
//   0. Halaman & header    — / → /admin, /admin anonim menampilkan form, header
//                            keamanan (CSP, X-Frame-Options DENY), Cache-Control
//                            no-store pada API admin (endpoint sesi tak boleh dicache)
//   1. Kredensial          — 6 akun seed (peran masing-masing), login via email,
//                            huruf besar/spasi, password persis (tanpa trim), salah
//                            password & user tak dikenal → 401 pesan identik
//   2. Validasi masukan    — body kosong/array/string/null/angka/objek/JSON rusak →
//                            400 (tak pernah 500), karakter kontrol dibersihkan,
//                            masukan di luar batas ditolak tanpa kueri DB
//   3. Anti lintas-situs   — login CSRF: Origin asing / Sec-Fetch-Site cross-site →
//                            403 tanpa cookie; same-origin & klien tanpa Origin → 200
//   4. Anti enumerasi      — durasi "user tak dikenal" ≈ "password salah" (scrypt umpan)
//   5. Token               — signature dipalsukan/kunci salah/id palsu/kedaluwarsa/sampah → gugur
//   6. Sesi IKUT basis data— perubahan peran & nonaktifasi berlaku SEKETIKA pada sesi hidup
//                            (bug "sesi beku" 12 jam — lesi Task 123)
//   7. Logout              — cookie dikosongkan (Max-Age=0)
//   8. Throttle            — 5 gagal → 429 + Retry-After; username lain tak terdampak;
//                            login sukses mereset hitungan
//
// Prasyarat .env: DATABASE_URL (PostgreSQL), ADMIN_SEED_PASSWORDS (6 akun),
// ADMIN_SECRET (untuk menempa token dalam uji negatif).
// Throttle in-memory per proses → tiap bagian memakai X-Forwarded-For sendiri
// agar tidak saling mengunci. Perubahan peran/aktif di pengujian SELALU dipulihkan.

import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import pg from "pg";

const BASE = process.env.SMOKE_BASE || "http://localhost:3000";
let pass = 0, fail = 0, skip = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.error(`  FAIL ${name}${extra ? " — " + extra : ""}`); }
}
function skipped(name) { skip++; console.log(`  SKIP ${name}`); }

// Sumber konfigurasi: file .env repo BERWENANG bila ada (seperti prisma.config.ts —
// shell sandbox bisa mewarisi DATABASE_URL template SQLite yang keliru), lalu fallback
// ke process.env (CI menyuntik variabel lewat workflow, tanpa file .env).
function envOf(name) {
  let text = "";
  try { text = readFileSync(".env", "utf8"); } catch { /* tanpa .env (CI) */ }
  const line = text.split("\n").find((l) => l.startsWith(name + "=")) ?? "";
  if (line) return line.slice(name.length + 1).trim().replace(/^(['"])([\s\S]*)\1$/, "$2");
  return process.env[name] ?? "";
}

async function api(path, opts = {}, cookie, headers = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    redirect: "manual",
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}), ...headers },
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json, headers: res.headers };
}

async function login(username, password, ip, extraHeaders = {}) {
  const r = await api("/api/admin/auth", { method: "POST", body: JSON.stringify({ username, password }) }, null, {
    "x-forwarded-for": ip, ...extraHeaders,
  });
  const setCookie = r.headers.get("set-cookie") ?? "";
  return { status: r.status, json: r.json, headers: r.headers, setCookie, cookie: setCookie.split(";")[0] };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const ROLE_OF = { ceo: "OWNER", admin: "ADMIN", manager: "MANAGER", editor: "EDITOR", seo: "SEO", karyawan: "KARYAWAN" };

async function main() {
  console.log(`\n[SMOKE] Gerbang login @ ${BASE}`);
  const SEED = JSON.parse(envOf("ADMIN_SEED_PASSWORDS") || "{}");
  const SECRET = envOf("ADMIN_SECRET");
  const ADMIN_PASS = SEED.admin;
  const CEO_PASS = SEED.ceo;
  if (!ADMIN_PASS) throw new Error(".env harus memuat ADMIN_SEED_PASSWORDS untuk akun admin");
  // Bagian tertentu opsional: tanpa akun ceo / tanpa ADMIN_SECRET → SKIP (bukan gagal),
  // agar skrip tetap berguna di CI minimal maupun sandbox tanpa OWNER.
  const hasCeo = Boolean(CEO_PASS), hasSecret = Boolean(SECRET);
  if (!hasCeo) console.log("  (ADMIN_SEED_PASSWORDS.ceo kosong — bagian perubahan peran akan di-SKIP)");
  if (!hasSecret) console.log("  (ADMIN_SECRET kosong — uji token ber-kunci rahasia akan di-SKIP)");
  const c = new pg.Client({ connectionString: envOf("DATABASE_URL") });
  await c.connect();
  let ceoCookie = "", adminCookie = "", adminId = "", adminRole0 = "";
  try {
    // ---------- 0. Halaman & header ----------
    console.log("\n— Halaman & header");
    const root = await fetch(BASE + "/", { redirect: "manual" });
    ok(root.status === 307 && (root.headers.get("location") ?? "").endsWith("/admin"), "/ → 307 /admin", `status ${root.status}`);
    const page = await fetch(BASE + "/admin", { redirect: "manual" });
    const html = await page.text();
    ok(page.status === 200 && /id="admin-username"/.test(html) && /id="admin-password"/.test(html) && /Masuk Mission Control/.test(html), "/admin anonim → 200 form login");
    ok(page.headers.get("x-frame-options") === "DENY", "/admin punya X-Frame-Options DENY (anti clickjacking)");
    ok((page.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'none'"), "/admin CSP frame-ancestors 'none'");
    ok((page.headers.get("cache-control") ?? "").includes("no-store"), "/admin Cache-Control no-store");
    ok(/autoFocus|autofocus/i.test(html) && (() => { const u = html.indexOf('id="admin-username"'); const p = html.indexOf('id="admin-password"'); const a = html.toLowerCase().lastIndexOf("autofocus", p); return a > u && a < p; })(),
      "fokus awal berada di kolom USERNAME (bukan password)");
    const anon = await api("/api/admin/auth");
    ok(anon.status === 200 && anon.json?.data?.authed === false, "GET /api/admin/auth anonim → authed false");
    ok((anon.headers.get("cache-control") ?? "").includes("no-store"), "GET /api/admin/auth Cache-Control no-store");
    const anonApi = await api("/api/admin/overview");
    ok(anonApi.status === 401, "GET /api/admin/overview anonim → 401");
    ok((anonApi.headers.get("cache-control") ?? "").includes("no-store"), "API admin Cache-Control no-store (aturan global /api/admin/*)");
    const ver = await api("/api/version");
    ok(!(ver.headers.get("cache-control") ?? "").includes("no-store"), "/api/version tidak terpengaruh aturan no-store admin");
    // Task 125 (v1.7.1): pemeriksaan kesehatan untuk pemilik — satu alamat untuk
    // tahu mengapa login bisa gagal di sebuah deployment (tanpa rahasia).
    const health = await api("/api/health");
    ok(health.status === 200 && health.json?.success === true && health.json?.data?.ok === true, "/api/health → ok true (database & ADMIN_SECRET siap)", `status ${health.status} ${JSON.stringify(health.json?.data)}`);
    ok(health.json?.data?.checks?.database === "ok" && health.json?.data?.checks?.adminSecret === "ok", "/api/health checks.database & checks.adminSecret = ok");
    ok((health.headers.get("cache-control") ?? "").includes("no-store") && ![SECRET, ...Object.values(SEED)].filter(Boolean).some((v) => JSON.stringify(health.json).includes(v)), "/api/health no-store & tidak memuat nilai rahasia (ADMIN_SECRET / password akun)");
    ok(health.json?.data?.version === ver.json?.version?.current, "/api/health menyebut versi yang sama dgn /api/version");

    // ---------- 1. Kredensial ----------
    console.log("\n— Kredensial");
    let admin = null;
    for (const [u, role] of Object.entries(ROLE_OF)) {
      if (!SEED[u]) { skipped(`login ${u} (tidak ada di ADMIN_SEED_PASSWORDS)`); continue; }
      const r = await login(u, SEED[u], "10.123.1.10");
      ok(r.status === 200 && r.json?.data?.role === role && r.cookie.startsWith("pp_admin_token="), `login ${u} → 200 peran ${role}`, `status ${r.status} peran ${r.json?.data?.role}`);
      if (u === "admin") admin = r;
      if (u === "ceo") ceoCookie = r.cookie;
    }
    adminCookie = admin?.cookie ?? "";
    ok(/;\s*HttpOnly/i.test(admin?.setCookie ?? ""), "cookie sesi HttpOnly");
    ok(/;\s*SameSite=lax/i.test(admin?.setCookie ?? ""), "cookie sesi SameSite=Lax");
    ok(/;\s*Path=\//i.test(admin?.setCookie ?? ""), "cookie sesi Path=/");
    ok(/;\s*Max-Age=43200/i.test(admin?.setCookie ?? ""), "cookie sesi Max-Age=43200 (12 jam)");
    if (process.env.SMOKE_EXPECT_SECURE) ok(/;\s*Secure/i.test(admin?.setCookie ?? ""), "cookie sesi Secure (produksi)");
    else skipped("cookie sesi Secure (set SMOKE_EXPECT_SECURE=1 pada server produksi)");
    ok((await login("  ADMIN  ", ADMIN_PASS, "10.123.1.11")).status === 200, "username huruf besar + spasi → 200 (dinormalisasi)");
    ok((await login("Admin@PusatPerizinan.WEB.ID", ADMIN_PASS, "10.123.1.11")).status === 200, "login via email huruf besar → 200");
    ok((await login("admin", ADMIN_PASS + " ", "10.123.1.12")).status === 401, "password TIDAK di-trim (spasi akhir = password lain) → 401");
    ok((await login("", ADMIN_PASS, "10.123.1.12")).status === 400, "username kosong → 400");
    ok((await login("admin", "", "10.123.1.12")).status === 400, "password kosong → 400");
    const wrong = await login("admin", "password-salah-2027", "10.123.1.13");
    const unknown = await login("pengguna-tidak-ada", "password-salah-2027", "10.123.1.13");
    ok(wrong.status === 401 && !wrong.setCookie, "password salah → 401 tanpa cookie");
    ok(unknown.status === 401 && !unknown.setCookie, "user tak dikenal → 401 tanpa cookie");
    ok(wrong.json?.error === unknown.json?.error && typeof wrong.json?.error === "string", "pesan 401 identik untuk user tak dikenal & password salah (anti enumerasi)");
    const me = await api("/api/admin/auth", {}, adminCookie);
    ok(me.status === 200 && me.json?.data?.authed === true && me.json?.data?.role === "ADMIN" && typeof me.json?.data?.email === "string", "GET /api/admin/auth dengan sesi → identitas lengkap");
    const dash = await fetch(BASE + "/admin", { headers: { cookie: adminCookie }, redirect: "manual" });
    const dashHtml = await dash.text();
    ok(dash.status === 200 && !/id="admin-password"/.test(dashHtml), "/admin dengan sesi → dashboard (form login hilang)");

    // ---------- 2. Validasi masukan ----------
    console.log("\n— Validasi masukan");
    const IP2 = "10.123.2.1";
    for (const [name, payload] of [["objek kosong", {}], ["array", []], ["string", "x"], ["null", null], ["username angka", { username: 123, password: "x" }], ["password objek", { username: "admin", password: { a: 1 } }]]) {
      const r = await api("/api/admin/auth", { method: "POST", body: JSON.stringify(payload) }, null, { "x-forwarded-for": IP2 });
      ok(r.status === 400, `body ${name} → 400`, `status ${r.status}`);
    }
    const broken = await fetch(BASE + "/api/admin/auth", { method: "POST", body: "{bukan json", headers: { "content-type": "application/json", "x-forwarded-for": IP2 } });
    ok(broken.status === 400, "JSON rusak → 400");
    const nul = await login("ad\0min", ADMIN_PASS, IP2);
    ok(nul.status === 200 || nul.status === 400, "karakter kontrol (NUL) di username dibersihkan → bukan 500", `status ${nul.status}`);
    ok((await api("/api/admin/auth", { method: "PUT", body: "{}" }, null, { "x-forwarded-for": IP2 })).status === 405, "PUT /api/admin/auth → 405");
    const opt = await fetch(BASE + "/api/admin/auth", { method: "OPTIONS", headers: { origin: "https://evil.example", "access-control-request-method": "POST", "access-control-request-headers": "content-type" } });
    ok(opt.headers.get("access-control-allow-origin") === null, "tidak ada CORS origin asing yang diizinkan");
    ok((await login("a".repeat(121), "x", IP2)).status === 401, "username > 120 karakter → 401");
    ok((await login("admin", "x".repeat(513), IP2)).status === 401, "password > 512 karakter → 401");

    // ---------- 3. Anti lintas-situs (login CSRF) ----------
    console.log("\n— Anti lintas-situs");
    const IP3 = "10.123.3.1";
    const csrf1 = await login("admin", ADMIN_PASS, IP3, { origin: "https://evil.example" });
    ok(csrf1.status === 403 && !csrf1.setCookie, "Origin asing → 403 tanpa cookie", `status ${csrf1.status}`);
    const csrf2 = await login("admin", ADMIN_PASS, IP3, { "sec-fetch-site": "cross-site", origin: BASE.replace(/^http/, "https").replace(/:\d+$/, "") });
    ok(csrf2.status === 403 && !csrf2.setCookie, "Sec-Fetch-Site: cross-site → 403");
    const csrfNull = await login("admin", ADMIN_PASS, IP3, { origin: "null" });
    ok(csrfNull.status === 403 && !csrfNull.setCookie, "Origin: null (iframe sandbox / file://) → 403", `status ${csrfNull.status}`);
    const csrf3 = await fetch(BASE + "/api/admin/auth", { method: "POST", body: JSON.stringify({ username: "admin", password: ADMIN_PASS }), headers: { "content-type": "text/plain", origin: "https://evil.example", "sec-fetch-site": "cross-site", "x-forwarded-for": IP3 } });
    ok(csrf3.status === 403 && !csrf3.headers.get("set-cookie"), "fetch no-cors text/plain lintas situs → 403");
    const same1 = await login("admin", ADMIN_PASS, IP3, { origin: new URL(BASE).origin, "sec-fetch-site": "same-origin" });
    ok(same1.status === 200, "Origin sesuai host + Sec-Fetch-Site same-origin → 200", `status ${same1.status}`);
    const same2 = await login("admin", ADMIN_PASS, IP3, { "sec-fetch-site": "same-origin" });
    ok(same2.status === 200, "Sec-Fetch-Site same-origin tanpa Origin → 200");
    ok((await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: "Peretas" }) }, adminCookie, { origin: "https://evil.example", "x-forwarded-for": IP3 })).status === 403, "PATCH lintas situs → 403");
    ok((await api("/api/admin/auth", { method: "DELETE" }, adminCookie, { "sec-fetch-site": "cross-site", "x-forwarded-for": IP3 })).status === 403, "DELETE lintas situs → 403 (sesi tidak dimatikan dari luar)");

    // ---------- 4. Anti enumerasi timing ----------
    // IP unik per permintaan: throttle (per IP+username) tidak boleh mengganggu
    // pengukuran — respons 429 memang cepat karena scrypt tidak dijalankan.
    console.log("\n— Anti enumerasi (timing)");
    let ipSeq = 0;
    const freshIp = () => `10.123.4.${100 + ipSeq++}`;
    for (let i = 0; i < 3; i++) { await login("pengguna-tidak-ada", "x", freshIp()); await login("editor", "x", freshIp()); }
    const tUnknown = [], tWrong = [];
    for (let i = 0; i < 7; i++) {
      let t = performance.now(); const a = await login("pengguna-tidak-ada", "password-salah-2027", freshIp()); if (a.status !== 401) throw new Error(`timing: status tak terduga ${a.status}`); tUnknown.push(performance.now() - t);
      t = performance.now(); const b = await login("editor", "password-salah-2027", freshIp()); if (b.status !== 401) throw new Error(`timing: status tak terduga ${b.status}`); tWrong.push(performance.now() - t);
    }
    const mU = median(tUnknown), mW = median(tWrong);
    console.log(`  (median user tak dikenal ${mU.toFixed(1)} ms · password salah ${mW.toFixed(1)} ms)`);
    ok(mU >= 8 && mW >= 8, "kedua jalur menjalankan scrypt (≥ 8 ms)", `${mU.toFixed(1)} / ${mW.toFixed(1)} ms`);
    ok(Math.max(mU, mW) / Math.min(mU, mW) < 3, "durasi user tak dikenal ≈ password salah (rasio < 3)");

    // ---------- 5. Token ----------
    console.log("\n— Token sesi");
    const [body, sig] = adminCookie.split("=")[1].split(".");
    const sign = (b, key) => crypto.createHmac("sha256", key).update(b).digest("hex");
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const send = (tok) => api("/api/admin/auth", {}, `pp_admin_token=${tok}`);
    ok((await send(`${body}.${sig.slice(0, -1)}${sig.endsWith("a") ? "b" : "a"}`)).json?.data?.authed === false, "signature diubah → gugur");
    ok((await send(`${body}.${sign(body, "kunci-salah")}`)).json?.data?.authed === false, "signature kunci salah → gugur");
    if (hasSecret) ok((await send(`${b64({ e: Date.now() + 36e5, s: { id: "999999", email: "x@x", name: "x", role: "OWNER" } })}.${sign(b64({ e: Date.now() + 36e5, s: { id: "999999", email: "x@x", name: "x", role: "OWNER" } }), SECRET)}`)).json?.data?.authed === false,
      "kunci benar tetapi id tak ada di DB → gugur (identitas wajib ada di basis data)");
    else skipped("kunci benar + id palsu (ADMIN_SECRET kosong)");
    if (hasSecret) {
      const expBody = b64({ e: Date.now() - 1000, s: { id: "1", email: "x@x", name: "x", role: "OWNER" } });
      ok((await send(`${expBody}.${sign(expBody, SECRET)}`)).json?.data?.authed === false, "token kedaluwarsa → gugur");
    } else skipped("token kedaluwarsa (ADMIN_SECRET kosong)");
    const g = await send("abc.def");
    ok(g.status === 200 && g.json?.data?.authed === false, "token sampah → 200 authed false (tanpa crash)");
    const g2 = await send(hasSecret ? `!!!!.${sign("!!!!", SECRET)}` : "!!!!.abc");
    ok(g2.status === 200 && g2.json?.data?.authed === false, "base64 rusak → 200 authed false");

    // ---------- 6. Sesi mengikuti basis data ----------
    console.log("\n— Sesi mengikuti basis data (bug 'sesi beku')");
    if (!hasCeo) {
      skipped("perubahan peran & nonaktifasi pada sesi hidup (butuh ADMIN_SEED_PASSWORDS.ceo)");
    } else {
    const users = await api("/api/admin/users", {}, ceoCookie);
    const row = users.json?.data?.users?.find((u) => u.email === "admin@pusatperizinan.web.id");
    adminId = row?.id ?? ""; adminRole0 = row?.role ?? "";
    ok(Boolean(adminId) && adminRole0 === "ADMIN", "akun admin ditemukan (OWNER membaca daftar pengguna)");
    ok((await api("/api/admin/users", {}, adminCookie)).status === 200, "sebelum: sesi ADMIN membaca /api/admin/users → 200");
    const demote = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: adminId, role: "KARYAWAN" }) }, ceoCookie, { "x-forwarded-for": "10.123.6.1" });
    ok(demote.status === 200, "OWNER menurunkan admin → KARYAWAN");
    ok((await api("/api/admin/users", {}, adminCookie)).status === 401, "sesi LAMA langsung kehilangan hak ADMIN → 401 (sebelumnya 200 hingga 12 jam)");
    ok((await api("/api/admin/auth", {}, adminCookie)).json?.data?.role === "KARYAWAN", "GET /api/admin/auth melaporkan peran BARU");
    const promote = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: adminId, role: "ADMIN" }) }, ceoCookie, { "x-forwarded-for": "10.123.6.1" });
    ok(promote.status === 200 && (await api("/api/admin/users", {}, adminCookie)).status === 200, "peran dipulihkan → hak kembali tanpa login ulang");
    await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: adminId, isActive: false }) }, ceoCookie, { "x-forwarded-for": "10.123.6.1" });
    ok((await api("/api/admin/auth", {}, adminCookie)).json?.data?.authed === false, "akun dinonaktifkan → sesi gugur");
    ok((await login("admin", ADMIN_PASS, "10.123.6.2")).status === 401, "akun nonaktif tidak bisa login → 401");
    await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: adminId, isActive: true }) }, ceoCookie, { "x-forwarded-for": "10.123.6.1" });
    ok((await api("/api/admin/auth", {}, adminCookie)).json?.data?.authed === true, "akun diaktifkan kembali → sesi valid lagi");
    }

    // ---------- 7. Logout ----------
    console.log("\n— Logout");
    const out = await api("/api/admin/auth", { method: "DELETE" }, adminCookie, { "x-forwarded-for": "10.123.7.1" });
    ok(out.status === 200 && /pp_admin_token=;\s*Path=\/;\s*Max-Age=0/i.test(out.headers.get("set-cookie") ?? ""), "DELETE → cookie dikosongkan (Max-Age=0)");
    ok((await api("/api/admin/auth", { method: "DELETE" }, null, { "x-forwarded-for": "10.123.7.1" })).status === 200, "DELETE tanpa sesi → 200 (idempoten)");

    // ---------- 8. Throttle ----------
    console.log("\n— Throttle");
    const IP8 = `10.123.8.${Math.floor(Math.random() * 200) + 1}`;
    const seq = [];
    for (let i = 0; i < 6; i++) { const r = await login("admin", "password-salah-2027", IP8); seq.push(`${r.status}${r.headers.get("retry-after") ? "(RA=" + r.headers.get("retry-after") + ")" : ""}`); }
    ok(seq.slice(0, 5).every((s) => s === "401"), `5 percobaan gagal → 401`, seq.join(" "));
    const ra = Number(seq[5].match(/RA=(\d+)/)?.[1] ?? 0);
    ok(seq[5].startsWith("429") && ra >= 1 && ra <= 600, `percobaan ke-6 → 429 + Retry-After 1..600`, seq[5]);
    ok((await login("admin", ADMIN_PASS, IP8)).status === 429, "password BENAR saat terkunci → tetap 429");
    // Username lain (bukan admin) yang passwordnya diketahui — bila tidak ada di env, cukup
    // pastikan ia TIDAK terkunci (401 = kredensial diproses, bukan 429).
    const other = Object.keys(ROLE_OF).find((u) => u !== "admin" && SEED[u]);
    ok((await login(other ?? "editor", other ? SEED[other] : "password-salah-2027", IP8)).status === (other ? 200 : 401), "username LAIN dari IP yang sama tidak terkunci");
    if (other) {
      const IP8b = IP8 + "b";
      for (let i = 0; i < 4; i++) await login(other, "password-salah-2027", IP8b);
      ok((await login(other, SEED[other], IP8b)).status === 200, "4 gagal lalu sukses → 200");
      for (let i = 0; i < 4; i++) await login(other, "password-salah-2027", IP8b);
      ok((await login(other, "password-salah-2027", IP8b)).status === 401, "hitungan direset oleh login sukses (4 gagal lagi belum terkunci)");
    } else {
      skipped("reset hitungan throttle oleh login sukses (hanya akun admin yang dikonfigurasi)");
    }
    const IP8c = IP8 + "c";
    const csrfLock = await login("admin", ADMIN_PASS, IP8c, { origin: "https://evil.example" });
    ok(csrfLock.status === 403, "request lintas situs ditolak SEBELUR throttle (tidak mengunci siapa pun)");
  } finally {
    // ---------- Cleanup ----------
    console.log("\n— Cleanup");
    try {
      if (adminId) {
        await c.query("UPDATE \"AdminUser\" SET role = $1, \"isActive\" = true WHERE id = $2", [adminRole0 || "ADMIN", adminId]);
        const r = await c.query("SELECT role, \"isActive\" FROM \"AdminUser\" WHERE id = $1", [adminId]);
        ok(r.rows[0]?.role === (adminRole0 || "ADMIN") && r.rows[0]?.isActive === true, "akun admin dipulihkan (peran & aktif)");
      }
    } catch (e) { ok(false, "cleanup akun admin", e?.message); }
    await c.end();
  }
  console.log(`\n===== SMOKE LOGIN: ${pass} PASS / ${fail} FAIL / ${skip} SKIP =====`);
  if (fail) process.exit(1);
}

main().catch((e) => { console.error("SMOKE fatal:", e); process.exit(1); });
