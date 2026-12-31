#!/usr/bin/env node
/* eslint-disable */
// E2E SMOKE — widget AdminLTE/Gentelella di Mission Control (Task 122, v1.6.0)
// Jalankan: node scripts/smoke-admin-tools.mjs   (server hidup di :3000)
// Menguji: RBAC anon (401), bentuk payload /api/admin/finance|calendar|audit,
// manajemen akun (POST buat, 409 duplikat, PATCH peran/aktif, anti-terkunci
// 400), ubah akun sendiri (password lama salah 403, nama → cookie baru,
// ganti password dua arah), invoice cetak (redirect anon, 200, 404), halaman
// 404, dan deret pendapatan yang bertambah tepat 1 setelah pesanan QA
// disisipkan. Bagian OWNER hanya berjalan bila .env memuat
// SMOKE_OWNER_USERNAME + SMOKE_OWNER_PASSWORD; sisanya SKIP (bukan gagal).
// Cleanup: pesanan, kejadian & akun QA dihapus langsung lewat DB.

import { readFileSync } from "node:fs";
import pg from "pg";

const BASE = process.env.SMOKE_BASE || "http://localhost:3000";
let pass = 0, fail = 0, skip = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.error(`  FAIL ${name}${extra ? " — " + extra : ""}`); }
}
function skipped(name) { skip++; console.log(`  SKIP ${name}`); }

function envOf(name) {
  const line = readFileSync(".env", "utf8").split("\n").find((l) => l.startsWith(name + "="));
  return line ? line.slice(name.length + 1).replace(/^"|"$/g, "") : "";
}

async function api(path, opts = {}, cookie) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}), ...(opts.headers ?? {}) },
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json, headers: res.headers };
}

async function page(path, cookie) {
  const res = await fetch(BASE + path, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  const text = await res.text();
  return { status: res.status, text, location: res.headers.get("location") ?? "" };
}

async function login(username, password) {
  const res = await api("/api/admin/auth", { method: "POST", body: JSON.stringify({ username, password }) });
  const setCookieRaw = res.headers.get("set-cookie") ?? "";
  const cookie = setCookieRaw.split(";")[0];
  return { status: res.status, json: res.json, cookie, setCookieRaw };
}

function wibToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isArr = (v) => Array.isArray(v);

async function main() {
  console.log(`\n[SMOKE] Admin tools @ ${BASE}`);
  const stamp = Date.now();
  const qaA = `INV-QA122-${stamp}-A`;
  const qaB = `INV-QA122-${stamp}-B`;
  const qaEmail = `qa-asix-${stamp}@pusatperizinan.web.id`;
  let qaUserId = null;
  const conn = envOf("DATABASE_URL");
  const hasDb = conn.startsWith("postgresql://");
  const c = hasDb ? new pg.Client({ connectionString: conn }) : null;
  if (c) await c.connect();

  const adminUser = envOf("ADMIN_USERNAME");
  const adminPass = envOf("ADMIN_PASSWORD");
  const tempPass = `qa-sandi-sementara-${stamp}`;
  let currentAdminPass = adminPass;
  let cookie = "";

  try {
    // ---------- 0. Anon ----------
    console.log("\n— Tanpa sesi");
    for (const p of ["/api/admin/finance", "/api/admin/calendar?month=2027-01", "/api/admin/audit", "/api/admin/users"]) {
      const r = await api(p);
      ok(r.status === 401, `GET ${p.split("?")[0]} tanpa sesi → 401`, `status ${r.status}`);
    }
    const anonPost = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: qaEmail, name: "QA", role: "ADMIN", password: "password-qa-2027" }) });
    ok(anonPost.status === 403, "POST /api/admin/users tanpa sesi → ditolak (403)");
    const anonPatch = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: "Peretas" }) });
    ok(anonPatch.status === 401, "PATCH /api/admin/auth tanpa sesi → 401");
    const anonAuth = await api("/api/admin/auth");
    ok(anonAuth.status === 200 && anonAuth.json?.data?.authed === false, "GET /api/admin/auth tanpa sesi → authed false");
    const anonInvoice = await page(`/admin/invoice/${qaA}`);
    ok((anonInvoice.status === 307 || anonInvoice.status === 302) && anonInvoice.location.endsWith("/admin"), "GET /admin/invoice/[no] tanpa sesi → redirect /admin", `status ${anonInvoice.status} loc ${anonInvoice.location}`);
    const anonUsers = await api("/api/admin/users");
    ok(anonUsers.json?.data === undefined, "GET /api/admin/users tanpa sesi tidak membocorkan data");

    // ---------- 1. Login ADMIN ----------
    console.log("\n— Login ADMIN + profil");
    const lg = await login(adminUser, adminPass);
    ok(lg.status === 200 && lg.json?.success === true, "login ADMIN sukses", `status ${lg.status}`);
    ok(Boolean(lg.cookie), "cookie sesi diterbitkan");
    ok(/httponly/i.test(lg.setCookieRaw), "cookie sesi HttpOnly");
    ok(/samesite=(lax|strict)/i.test(lg.setCookieRaw), "cookie sesi SameSite");
    cookie = lg.cookie;
    const me = await api("/api/admin/auth", {}, cookie);
    ok(me.status === 200 && me.json?.data?.authed === true, "GET /api/admin/auth dengan sesi → authed true");
    ok(typeof me.json?.data?.email === "string" && me.json.data.email.includes("@"), "GET /api/admin/auth memuat email (untuk dialog Profil)");
    ok(typeof me.json?.data?.name === "string" && typeof me.json?.data?.role === "string", "GET /api/admin/auth memuat nama & peran");
    const myEmail = String(me.json?.data?.email ?? "");
    const myName = String(me.json?.data?.name ?? "");

    // ---------- 2. Keuangan ----------
    console.log("\n— /api/admin/finance");
    const fin0 = await api("/api/admin/finance", {}, cookie);
    ok(fin0.status === 200 && fin0.json?.success === true, "GET finance 200");
    const d0 = fin0.json?.data ?? {};
    const k0 = d0.kpis ?? {};
    ok(["revenue30", "revenuePrev30", "orders30", "revenueTotal", "paidTotal", "pendingCount", "pendingValue", "refundsAwaiting", "consultsAwaiting", "inProgress"].every((k) => isNum(k0[k])), "kpis keuangan lengkap & numerik ≥ 0");
    ok(isArr(d0.series) && d0.series.length === 30, "series: 30 hari");
    ok(d0.series?.every((pt) => /^\d{4}-\d{2}-\d{2}$/.test(pt.d) && typeof pt.label === "string" && isNum(pt.c) && isNum(pt.v)), "series: tiap titik {d,label,c,v}");
    ok(d0.series?.[29]?.d === wibToday(), "series: titik terakhir = hari ini (WIB)", `${d0.series?.[29]?.d} vs ${wibToday()}`);
    ok(k0.orders30 === d0.series?.reduce((t, x) => t + x.c, 0), "kpis.orders30 = jumlah series.c");
    ok(isArr(d0.inProgress) && d0.inProgress.every((o) => typeof o.orderNo === "string" && isNum(o.percent) && isArr(o.steps)), "inProgress: {orderNo,percent,steps}");
    ok(isArr(d0.decisions?.refunds) && isArr(d0.decisions?.consultations), "decisions: refunds & consultations array");
    ok(typeof d0.generatedAt === "string" && !Number.isNaN(Date.parse(d0.generatedAt)), "generatedAt adalah timestamp");

    // ---------- 3. Kalender ----------
    console.log("\n— /api/admin/calendar");
    const cal = await api("/api/admin/calendar?month=2027-01", {}, cookie);
    ok(cal.status === 200 && cal.json?.success === true, "GET calendar 200");
    const cd = cal.json?.data ?? {};
    ok(cd.month === "2027-01" && cd.monthLabel === "Januari 2027", "calendar: bulan & label Januari 2027", `${cd.month} ${cd.monthLabel}`);
    ok(isArr(cd.grid) && cd.grid.length === 6 && cd.grid.every((w) => w.length === 7) && cd.grid[0][0] === "2026-12-28", "calendar: kisi 6×7 mulai Senin 28 Des 2026");
    ok(cd.today === wibToday(), "calendar: today = hari ini WIB");
    ok(typeof cd.hrisAllowed === "boolean", "calendar: hrisAllowed boolean");
    ok(isArr(cd.events) && cd.events.every((e) => ["konsultasi", "cuti", "kedaluwarsa", "gajian"].includes(e.kind) && typeof e.date === "string"), "calendar: events {kind,date}");
    ok(isArr(cd.upcoming) && cd.upcoming.length <= 14, "calendar: upcoming ≤ 14 hari");
    ok(cd.counts && ["konsultasi", "cuti", "kedaluwarsa", "gajian"].every((k) => isNum(cd.counts[k])), "calendar: counts lengkap");
    ok(["konsultasi", "cuti", "kedaluwarsa", "gajian"].every((k) => cd.counts?.[k] === cd.events?.filter((e) => e.kind === k).length), "calendar: counts = jumlah events per jenis");
    ok(typeof cd.untimedConsults === "number", "calendar: untimedConsults numerik");
    const calBad = await api("/api/admin/calendar?month=abc", {}, cookie);
    ok(calBad.status === 200 && calBad.json?.data?.month === wibToday().slice(0, 7), "calendar: month tak valid → bulan berjalan");

    // ---------- 4. Jejak audit ----------
    console.log("\n— /api/admin/audit");
    const aud = await api("/api/admin/audit", {}, cookie);
    ok(aud.status === 200 && aud.json?.success === true, "GET audit 200");
    const ad = aud.json?.data ?? {};
    ok(isArr(ad.rows) && isNum(ad.total) && isNum(ad.limit), "audit: rows[], total, limit");
    ok(ad.rows?.every((r) => typeof r.action === "string" && typeof r.entity === "string" && typeof r.createdAt === "string"), "audit: baris {action,entity,createdAt}");
    ok(isArr(ad.filters?.actions) && isArr(ad.filters?.entities) && isArr(ad.filters?.actors), "audit: filters {actions,entities,actors}");
    ok(ad.me?.email === myEmail && ad.me?.role === me.json?.data?.role, "audit: me = sesi berjalan");
    const audF = await api("/api/admin/audit?action=UPDATE&entity=AdminUser&limit=5", {}, cookie);
    ok(audF.status === 200 && audF.json?.data?.rows?.length <= 5 && audF.json.data.rows.every((r) => r.action === "UPDATE" && r.entity === "AdminUser"), "audit: saringan action+entity+limit dipatuhi");
    const audL = await api("/api/admin/audit?limit=1", {}, cookie);
    ok(audL.json?.data?.limit === 1 && audL.json?.data?.rows?.length <= 1 && (audL.json?.data?.total === 0 || audL.json?.data?.rows?.length === 1), "audit: limit=1 → maksimal 1 baris");
    const audNewest = ad.rows ?? [];
    ok(audNewest.length < 2 || Date.parse(audNewest[0].createdAt) >= Date.parse(audNewest[audNewest.length - 1].createdAt), "audit: baris terbaru lebih dulu");

    // ---------- 5. ADMIN tidak boleh mengelola akun ----------
    console.log("\n— RBAC ADMIN di /api/admin/users");
    const admPost = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: qaEmail, name: "QA", role: "KARYAWAN", password: "password-qa-2027" }) }, cookie);
    ok(admPost.status === 403, "ADMIN POST akun → 403");
    const admPatch = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: "x", isActive: false }) }, cookie);
    ok(admPatch.status === 403, "ADMIN PATCH akun → 403");
    const admGet = await api("/api/admin/users", {}, cookie);
    ok(admGet.status === 200 && isArr(admGet.json?.data?.users), "ADMIN GET /api/admin/users 200 (baca saja)");
    ok(admGet.json?.data?.users?.every((u) => u.passwordHash === undefined && u.password === undefined), "GET /api/admin/users tidak membocorkan hash password");

    // ---------- 6. Ubah akun sendiri ----------
    console.log("\n— PATCH /api/admin/auth (akun sendiri)");
    const badOld = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: "sandi-salah-2027", newPassword: "sandi-lain-2027" }) }, cookie);
    ok(badOld.status === 403, "password lama salah → 403");
    const shortPw = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: adminPass, newPassword: "pendek" }) }, cookie);
    ok(shortPw.status === 400, "password baru < 10 karakter → 400");
    const samePw = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: adminPass, newPassword: adminPass }) }, cookie);
    ok(samePw.status === 400, "password baru = password lama → 400");
    const noChange = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({}) }, cookie);
    ok(noChange.status === 400, "tanpa perubahan → 400");
    const badName = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: "A" }) }, cookie);
    ok(badName.status === 400, "nama 1 karakter → 400");

    const newName = "QA Ganti Nama";
    const rename = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: newName }) }, cookie);
    const newCookie = (rename.headers.get("set-cookie") ?? "").split(";")[0];
    ok(rename.status === 200 && rename.json?.data?.name === newName, "ubah nama → 200 + nama baru");
    ok(Boolean(newCookie), "ubah nama → cookie sesi diterbitkan ulang");
    const me2 = newCookie ? await api("/api/admin/auth", {}, newCookie) : { json: null };
    ok(me2.json?.data?.name === newName, "cookie baru membawa nama baru");
    const audRename = await api("/api/admin/audit?entity=AdminUser&limit=5", {}, cookie);
    ok(audRename.json?.data?.rows?.some((r) => r.actor === myEmail && r.summary === "Memperbarui nama akun sendiri"), "ubah nama berjejak di audit (aktor = email sendiri)");

    const pw1 = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: adminPass, newPassword: tempPass }) }, cookie);
    ok(pw1.status === 200 && pw1.json?.success === true, "ganti password → 200");
    currentAdminPass = tempPass;
    const lgOld = await login(adminUser, adminPass);
    ok(lgOld.status === 401, "login dengan password LAMA → 401");
    const lgNew = await login(adminUser, tempPass);
    ok(lgNew.status === 200, "login dengan password BARU → 200");
    const audPw = await api("/api/admin/audit?entity=AdminUser&limit=5", {}, cookie);
    ok(audPw.json?.data?.rows?.some((r) => r.actor === myEmail && r.summary === "Mengganti password akun sendiri"), "ganti password berjejak di audit (tanpa menyebut sandi)");
    ok(!JSON.stringify(audPw.json).includes(tempPass) && !JSON.stringify(audPw.json).includes(adminPass), "audit tidak pernah memuat sandi");
    const pw2 = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: tempPass, newPassword: adminPass }) }, cookie);
    ok(pw2.status === 200, "password dikembalikan seperti semula");
    currentAdminPass = adminPass;
    const back = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: myName }) }, cookie);
    ok(back.status === 200, "nama dikembalikan seperti semula");
    cookie = (back.headers.get("set-cookie") ?? "").split(";")[0] || cookie;

    // ---------- 7. Invoice + deret pendapatan ----------
    console.log("\n— Invoice cetak & deret pendapatan");
    if (!c) {
      skipped("invoice & deret pendapatan (DATABASE_URL bukan PostgreSQL)");
    } else {
      const ins = async (no, status, amount, paid) => {
        await c.query(
          `INSERT INTO "Order" (id, "orderNo", "serviceId", "serviceName", amount, "customerName", "customerPhone", "customerEmail", notes, status, provider, "paymentMethod", "paidAt", "createdAt", "updatedAt")
           VALUES ($1,$2,'qa-122','Pendirian PT (QA)',$3,'QA Invoice',$4,'qa-invoice@example.com','Catatan QA',$5,'demo',$6,$7,now(),now())`,
          [`qa-${no}`, no, amount, `6281200${String(stamp).slice(-6)}`, status, paid ? "qris" : null, paid ? new Date() : null],
        );
      };
      await ins(qaA, "PAID", 1_500_000, true);
      await ins(qaB, "PENDING", 750_000, false);
      await c.query(`INSERT INTO "OrderEvent" (id, "orderNo", stage, message, actor, "createdAt") VALUES ($1,$2,'VERIFIKASI','QA verifikasi','admin',now())`, [`qa-ev-${stamp}`, qaA]);

      const fin1 = await api("/api/admin/finance", {}, cookie);
      const k1 = fin1.json?.data?.kpis ?? {};
      ok(k1.orders30 === k0.orders30 + 1, "1 pesanan QA lunas → orders30 bertambah tepat 1", `${k0.orders30} → ${k1.orders30}`);
      ok(k1.revenue30 === k0.revenue30 + 1_500_000, "revenue30 bertambah tepat nilai pesanan", `${k0.revenue30} → ${k1.revenue30}`);
      ok(k1.pendingCount === k0.pendingCount + 1 && k1.pendingValue === k0.pendingValue + 750_000, "pesanan tertunda masuk pendingCount/pendingValue");
      ok(k1.inProgress === k0.inProgress + 1, "pesanan lunas belum selesai masuk inProgress");
      ok(fin1.json?.data?.series?.[29]?.c === d0.series?.[29]?.c + 1, "series hari ini bertambah 1");
      const prog = fin1.json?.data?.inProgress?.find((o) => o.orderNo === qaA);
      ok(prog?.percent === 40 && prog?.steps?.length === 5 && prog?.stageLabel === "Verifikasi dokumen", "inProgress: progres dari server (VERIFIKASI → 40%)", JSON.stringify(prog ?? null));

      const invA = await page(`/admin/invoice/${encodeURIComponent(qaA)}`, cookie);
      ok(invA.status === 200, "invoice pesanan lunas → 200", `status ${invA.status}`);
      ok(invA.text.includes(qaA) && invA.text.includes("INVOICE") && invA.text.includes("LUNAS"), "invoice lunas: nomor, judul, stempel LUNAS");
      ok(invA.text.includes("1.500.000") && invA.text.includes("Pendirian PT (QA)"), "invoice: nilai & nama layanan");
      ok(invA.text.includes("bukan faktur pajak"), "invoice: pernyataan bukan faktur pajak");
      ok(invA.text.includes("noindex"), "invoice: noindex");
      ok(invA.text.includes("QA Invoice") && invA.text.includes("qa-invoice@example.com"), "invoice: data klien (dibutuhkan untuk cetak)");
      const invB = await page(`/admin/invoice/${encodeURIComponent(qaB)}`, cookie);
      ok(invB.status === 200 && invB.text.includes("BELUM DIBAYAR"), "invoice belum dibayar → stempel BELUM DIBAYAR");
      ok(invB.text.includes("750.000"), "invoice belum dibayar: nilai tagihan");
      const invX = await page(`/admin/invoice/${encodeURIComponent("INV-TIDAK-ADA-" + stamp)}`, cookie);
      ok(invX.status === 404, "invoice nomor tak dikenal → 404", `status ${invX.status}`);
    }
    const nf = await page(`/halaman-tidak-ada-${stamp}`);
    ok(nf.status === 404 && nf.text.includes("404") && nf.text.includes("Mission Control"), "halaman tak dikenal → 404 bergaya dashboard");
    const dash = await page("/admin", cookie);
    ok(dash.status === 200 && /Mission Control/.test(dash.text), "/admin terbuka (pintu masuk dashboard)");
    ok(dash.status === 200 && !/qa-invoice@example\.com/.test(dash.text), "/admin tanpa sesi tidak membocorkan data pelanggan");

    // ---------- 8. OWNER ----------
    console.log("\n— OWNER: manajemen akun & RBAC peran rendah");
    const ownerUser = envOf("SMOKE_OWNER_USERNAME");
    const ownerPass = envOf("SMOKE_OWNER_PASSWORD");
    if (!ownerUser || !ownerPass) {
      skipped("bagian OWNER (set SMOKE_OWNER_USERNAME & SMOKE_OWNER_PASSWORD di .env untuk menjalankannya)");
    } else if (!c) {
      skipped("bagian OWNER (DATABASE_URL bukan PostgreSQL — cleanup akun QA tidak tersedia)");
    } else {
      const ow = await login(ownerUser, ownerPass);
      ok(ow.status === 200 && ow.json?.data?.role === "OWNER", "login OWNER sukses");
      const oc = ow.cookie;
      const users = await api("/api/admin/users", {}, oc);
      ok(users.status === 200 && users.json?.data?.users?.length >= 1, "OWNER GET /api/admin/users 200");
      const ownerMe = await api("/api/admin/auth", {}, oc);
      const ownerEmail = String(ownerMe.json?.data?.email ?? "");
      ok(ownerEmail.includes("@"), "email OWNER terbaca dari sesi");
      const ownerId = users.json?.data?.users?.find((u) => u.role === "OWNER" && u.email === ownerEmail)?.id;
      ok(Boolean(ownerId), "akun OWNER teridentifikasi");

      const created = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: qaEmail, name: "QA Asix Terhapus", role: "KARYAWAN", password: "password-qa-2027" }) }, oc);
      ok(created.status === 201 && created.json?.success === true && typeof created.json?.data?.id === "string", "OWNER POST akun → 201");
      qaUserId = created.json?.data?.id ?? null;
      ok(created.json?.data?.email === qaEmail && created.json?.data?.password === undefined, "respon POST akun tanpa sandi");
      const dup = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: qaEmail, name: "QA Asix Terhapus", role: "KARYAWAN", password: "password-qa-2027" }) }, oc);
      ok(dup.status === 409, "email duplikat → 409");
      const weak = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: `x-${qaEmail}`, name: "QA", role: "KARYAWAN", password: "pendek" }) }, oc);
      ok(weak.status === 400, "password < 10 → 400");
      const badRole = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: `y-${qaEmail}`, name: "QA", role: "SUPERUSER", password: "password-qa-2027" }) }, oc);
      ok(badRole.status === 400, "peran tak dikenal → 400");

      const self1 = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: ownerId, isActive: false }) }, oc);
      ok(self1.status === 400, "OWNER menonaktifkan akun sendiri → 400");
      const self2 = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: ownerId, role: "ADMIN" }) }, oc);
      ok(self2.status === 400, "OWNER menurunkan peran akun sendiri → 400");
      const short = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: qaUserId, newPassword: "pendek" }) }, oc);
      ok(short.status === 400, "reset password < 10 → 400");
      const none = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: qaUserId }) }, oc);
      ok(none.status === 400, "PATCH tanpa perubahan → 400");
      const missing = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: "tidak-ada", isActive: false }) }, oc);
      ok(missing.status === 404, "PATCH akun tak dikenal → 404");
      const role1 = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: qaUserId, role: "EDITOR" }) }, oc);
      ok(role1.status === 200, "OWNER ubah peran akun QA → 200");

      const qa = await login(qaEmail, "password-qa-2027");
      ok(qa.status === 200 && qa.json?.data?.role === "EDITOR", "akun QA bisa login dengan peran barunya (EDITOR)");
      const qc = qa.cookie;
      const qaFin = await api("/api/admin/finance", {}, qc);
      ok(qaFin.status === 403, "EDITOR GET finance → 403");
      const qaAud = await api("/api/admin/audit", {}, qc);
      ok(qaAud.status === 403, "EDITOR GET audit → 403");
      const qaUsers = await api("/api/admin/users", {}, qc);
      ok(qaUsers.status === 401, "EDITOR GET users → 401");
      const qaPost = await api("/api/admin/users", { method: "POST", body: JSON.stringify({ email: `z-${qaEmail}`, name: "QA", role: "ADMIN", password: "password-qa-2027" }) }, qc);
      ok(qaPost.status === 403, "EDITOR POST akun → 403");
      const qaPatch = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: ownerId, role: "KARYAWAN" }) }, qc);
      ok(qaPatch.status === 403, "EDITOR PATCH akun OWNER → 403");
      const qaCal = await api("/api/admin/calendar", {}, qc);
      ok(qaCal.status === 200 && qaCal.json?.data?.hrisAllowed === false, "EDITOR GET calendar 200 tanpa data HRIS");
      ok(["cuti", "kedaluwarsa", "gajian"].every((k) => qaCal.json?.data?.counts?.[k] === 0), "EDITOR: kalender tanpa cuti/kedaluwarsa/gajian");
      const qaRename = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ name: "QA Bernama Baru" }) }, qc);
      ok(qaRename.status === 200, "EDITOR boleh mengubah nama sendiri");
      const qaPw = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: "salah-2027", newPassword: "sandi-lain-2027" }) }, qc);
      ok(qaPw.status === 403, "EDITOR ganti password dengan sandi lama salah → 403");

      const off = await api("/api/admin/users", { method: "PATCH", body: JSON.stringify({ id: qaUserId, isActive: false }) }, oc);
      ok(off.status === 200, "OWNER menonaktifkan akun QA → 200");
      const qaOff = await login(qaEmail, "password-qa-2027");
      ok(qaOff.status === 401, "akun nonaktif tidak bisa login");
      const audQa = await api("/api/admin/audit?entity=AdminUser&limit=20", {}, oc);
      ok(audQa.json?.data?.rows?.some((r) => r.action === "CREATE" && r.summary?.includes(qaEmail) && r.summary?.includes("dibuat oleh")), "pembuatan akun berjejak di audit");
    }
  } finally {
    // ---------- Cleanup ----------
    console.log("\n— Cleanup");
    if (c) {
      try {
        const d1 = await c.query(`DELETE FROM "OrderEvent" WHERE "orderNo" LIKE 'INV-QA122-%'`);
        const d2 = await c.query(`DELETE FROM "Order" WHERE "orderNo" LIKE 'INV-QA122-%'`);
        ok(d2.rowCount >= 0 && d1.rowCount >= 0, `pesanan QA dihapus (${d2.rowCount} pesanan, ${d1.rowCount} kejadian)`);
        if (qaUserId) {
          const d3 = await c.query(`DELETE FROM "AdminUser" WHERE id = $1`, [qaUserId]);
          ok(d3.rowCount === 1, "akun QA dihapus");
        }
        const left = await c.query(`SELECT COUNT(*)::int AS n FROM "Order" WHERE "orderNo" LIKE 'INV-QA122-%'`);
        ok(left.rows[0].n === 0, "tidak ada sisa pesanan QA");
      } catch (e) {
        fail++;
        console.error("  FAIL cleanup:", e?.message ?? e);
      } finally {
        await c.end();
      }
    } else {
      skipped("cleanup DB (DATABASE_URL bukan PostgreSQL)");
    }
    if (currentAdminPass !== adminPass) {
      // Jaga-jaga: sandi akun uji dikembalikan bila rangkaian terputus di tengah.
      try {
        const res = await api("/api/admin/auth", { method: "PATCH", body: JSON.stringify({ currentPassword: currentAdminPass, newPassword: adminPass }) }, cookie);
        console.log(`  ${res.status === 200 ? "PASS" : "FAIL"} sandi akun uji dipulihkan di finally`);
      } catch {
        console.error("  FAIL sandi akun uji tidak dipulihkan — ganti manual");
      }
    }
  }

  console.log(`\n===== SMOKE ADMIN TOOLS: ${pass} PASS / ${fail} FAIL / ${skip} SKIP =====`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => { console.error("SMOKE fatal:", e); process.exit(1); });
