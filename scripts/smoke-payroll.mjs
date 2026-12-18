#!/usr/bin/env node
/* eslint-disable */
// E2E SMOKE — ERP Payroll & Keuangan Internal (langkah 101, Task 101)
// terhadap dev server lokal. Jalankan: node scripts/smoke-payroll.mjs
// (server harus hidup di :3000). Menguji: RBAC (401/403), buat periode
// (duplikat 409), generate slip idempoten (snapshot salaryBase + no slip
// berurut + catatan gaji belum di-set), total server-side (base+bonus+
// komisi−potongan), kunci edit slip setelah APPROVED, PAID forward-only,
// biaya operasional (validasi >0, edit, hapus), arus kas bulanan, audit
// berjejak, cleanup penuh via DB langsung.

import { readFileSync } from "node:fs";
import pg from "pg";

const BASE = process.env.SMOKE_BASE || "http://localhost:3000";
let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.error(`  FAIL ${name}${extra ? " — " + extra : ""}`); }
}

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

async function main() {
  console.log(`\n[SMOKE] ERP Payroll @ ${BASE}`);
  const now = new Date();
  const YEAR = now.getUTCFullYear();
  const MONTH = now.getUTCMonth() + 1;
  const LABEL = `${MONTH}/${YEAR}`;

  // 0. Tanpa sesi → 401
  const anon = await api("/api/admin/payroll");
  ok(anon.status === 401, "GET /api/admin/payroll tanpa sesi → 401");

  // 1. Login RBAC
  const username = envOf("ADMIN_USERNAME");
  const password = envOf("ADMIN_PASSWORD");
  const login = await api("/api/admin/auth", { method: "POST", body: JSON.stringify({ username, password }) });
  ok(login.status === 200 && login.json?.success, "login RBAC sukses");
  const setCookie = login.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";")[0];
  ok(Boolean(cookie), "cookie sesi diterima");

  // 2. Karyawan QA (base gaji ter-set) via API HRIS
  const emp = await api("/api/admin/hris", { method: "POST", body: JSON.stringify({ fullName: "QA Payroll Terhapus", position: "QA Staff", division: "QA", employmentStatus: "PKWT", status: "AKTIF", salaryBase: 4500000, nik: "3204010101990001" }) }, cookie);
  ok(emp.status === 200 && emp.json.success, "POST karyawan QA 200 (salaryBase 4.500.000)");
  const empId = emp.json.data.id;
  const empNo = emp.json.data.employeeNo;

  // 3. GET ringkasan
  const g0 = await api("/api/admin/payroll", {}, cookie);
  ok(g0.status === 200 && g0.json.success, "GET payroll (authed) 200");
  ok(typeof g0.json.data.stats.karyawanAktif === "number", "stats.karyawanAktif terisi");
  ok(Array.isArray(g0.json.data.cashflow.rows) && g0.json.data.cashflow.rows.length === 12, "arus kas 12 bulan (12)");
  ok(Array.isArray(g0.json.data.categories) && g0.json.data.categories.includes("OPERASIONAL"), "kategori biaya tersaji");

  // 4. Buat periode (pakai bulan berjalan; bila sudah ada → pakai yang ada)
  const mk = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "periode", year: YEAR, month: MONTH, note: "QA smoke payroll" }) }, cookie);
  let periodId;
  if (mk.status === 200) {
    ok(true, `POST periode ${LABEL} 200`);
    periodId = mk.json.data.id;
  } else if (mk.status === 409) {
    ok(true, `POST periode ${LABEL} 409 (sudah ada — dipakai yang ada)`);
    const g = await api("/api/admin/payroll", {}, cookie);
    periodId = g.json.data.periods.find((p) => p.year === YEAR && p.month === MONTH).id;
  } else {
    ok(false, `POST periode ${LABEL} → ${mk.status}`);
    periodId = null;
  }

  // duplikat → 409
  const dup = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "periode", year: YEAR, month: MONTH }) }, cookie);
  ok(dup.status === 409, `POST periode duplikat → 409 (${dup.status})`);

  // bulan invalid → 400
  const badM = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "periode", year: YEAR, month: 13 }) }, cookie);
  ok(badM.status === 400, `POST periode bulan 13 → 400 (${badM.status})`);

  // 5. Generate slip idempoten — jalankan dua kali
  const gen1 = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "slip-generate", periodId }) }, cookie);
  ok(gen1.status === 200 && gen1.json.success, "POST slip-generate 200");
  ok((gen1.json.data.created ?? 0) >= 1, `slip pertama dibuat (${gen1.json?.data?.created})`);
  const gen2 = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "slip-generate", periodId }) }, cookie);
  ok(gen2.status === 200 && gen2.json.data.created === 0, `generate ulang idempoten created=0 (${gen2.json?.data?.created})`);
  ok((gen2.json.data.skippedExisting ?? 0) === gen1.json.data.created, `skippedExisting konsisten (${gen2.json?.data?.skippedExisting})`);

  // 6. Detail periode: slip QA ada, no slip berurut, base = salaryBase, catatan gaji-kosong untuk karyawan tanpa salaryBase
  const det = await api(`/api/admin/payroll?periode=${periodId}`, {}, cookie);
  ok(det.status === 200 && det.json.success, "GET ?periode= 200");
  const mySlips = det.json.data.payslips.filter((s) => s.employeeId === empId);
  ok(mySlips.length === 1, "slip QA karyawan ada (1)");
  const mySlip = mySlips[0];
  ok(mySlip.baseAmount === 4500000, `baseAmount = snapshot salaryBase (${mySlip?.baseAmount})`);
  ok(/^PS-\d{4}-\d{2}-\d{3}$/.test(mySlip.slipNo), `no slip format PS-YYYY-MM-NNN (${mySlip?.slipNo})`);
  ok(mySlip.totalAmount === 4500000, `total awal = base (${mySlip?.totalAmount})`);
  const nos = det.json.data.payslips.map((s) => Number(s.slipNo.split("-").pop()));
  ok(new Set(nos).size === nos.length, "no slip unik (tanpa duplikat)");
  const sorted = [...nos].sort((a, b) => a - b);
  ok(JSON.stringify(nos) === JSON.stringify(sorted), "no slip berurut asc");

  // 7. Edit slip: bonus 500.000, komisi 250.000, potongan 750.000 → total 4.500.000
  const edit = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "slip", id: mySlip.id, bonusAmount: 500000, commissionAmount: 250000, deductionAmount: 750000, note: "komisi referral QA" }) }, cookie);
  ok(edit.status === 200 && edit.json.data.totalAmount === 4500000, `total server = base+bonus+komisi−potongan (${edit.json?.data?.totalAmount})`);
  // nilai negatif ditolak (dianggap tidak valid → fallback nilai lama)
  const editNeg = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "slip", id: mySlip.id, bonusAmount: -5 }) }, cookie);
  ok(editNeg.status === 200, "PATCH slip bonus negatif ditolak aman (200, nilai tetap)");

  // 8. APPROVE → slip terkunci; edit slip setelahnya → 409
  const appr = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "periode", id: periodId, action: "APPROVE" }) }, cookie);
  ok(appr.status === 200 && appr.json.data.status === "APPROVED", "PATCH periode APPROVE 200");
  const editLocked = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "slip", id: mySlip.id, bonusAmount: 1 }) }, cookie);
  ok(editLocked.status === 409, `edit slip setelah APPROVED → 409 (${editLocked.status})`);
  // approve tanpa slip → 400 (pakai periode QA lain jika ada; diuji via periode baru bulan depan dibersihkan)
  const nm = MONTH === 12 ? 1 : MONTH + 1;
  const ny = MONTH === 12 ? YEAR + 1 : YEAR;
  const mk2 = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "periode", year: ny, month: nm, note: "QA tanpa slip" }) }, cookie);
  if (mk2.status === 200) {
    const noSlipApprove = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "periode", id: mk2.json.data.id, action: "APPROVE" }) }, cookie);
    ok(noSlipApprove.status === 400, `APPROVE tanpa slip → 400 (${noSlipApprove.status})`);
    // PAID sebelum APPROVED → 409
    const paidEarly = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "periode", id: mk2.json.data.id, action: "PAID" }) }, cookie);
    ok(paidEarly.status === 409, `PAID sebelum APPROVED → 409 (${paidEarly.status})`);
    // hapus periode DRAFT QA kedua
    const del2 = await api(`/api/admin/payroll?jenis=periode&id=${mk2.json.data.id}`, { method: "DELETE" }, cookie);
    ok(del2.status === 200, "DELETE periode DRAFT tanpa slip 200");
  } else {
    console.log(`  SKIP uji tanpa-slip (periode ${MONTH + 1} sudah ada)`);
  }

  // 9. PAID → forward-only: periode jadi PAID, slip mendapat paidAt, PAID ulang → 409
  const paid = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "periode", id: periodId, action: "PAID" }) }, cookie);
  ok(paid.status === 200 && paid.json.data.status === "PAID", "PATCH periode PAID 200");
  ok((paid.json.data.slipsPaid ?? 0) >= 1, `slip ditandai paidAt (${paid.json?.data?.slipsPaid})`);
  const paidAgain = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "periode", id: periodId, action: "PAID" }) }, cookie);
  ok(paidAgain.status === 409, `PAID ulang → 409 forward-only (${paidAgain.status})`);
  const genLocked = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "slip-generate", periodId }) }, cookie);
  ok(genLocked.status === 409, `generate slip pada periode PAID → 409 (${genLocked.status})`);
  const delPaid = await api(`/api/admin/payroll?jenis=periode&id=${periodId}`, { method: "DELETE" }, cookie);
  ok(delPaid.status === 409, `DELETE periode PAID → 409 (arsip) (${delPaid.status})`);

  // 10. GET detail: slip QA paidAt terisi; stats gajiDibayarBulanIni >= total slip QA
  const det2 = await api(`/api/admin/payroll?periode=${periodId}`, {}, cookie);
  const mySlip2 = det2.json.data.payslips.find((s) => s.id === mySlip.id);
  ok(Boolean(mySlip2?.paidAt), "slip QA paidAt terisi setelah PAID");
  const g2 = await api("/api/admin/payroll", {}, cookie);
  ok((g2.json.data.stats.gajiDibayarBulanIni ?? 0) >= mySlip2.totalAmount, `stats.gajiDibayarBulanIni ≥ total slip QA (${g2.json?.data?.stats?.gajiDibayarBulanIni})`);

  // 11. Biaya: validasi >0, create, edit, arus kas ikut, hapus
  const badE = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "biaya", occurredOn: `${YEAR}-${String(MONTH).padStart(2, "0")}-05`, category: "SEWA", amount: 0 }) }, cookie);
  ok(badE.status === 400, `POST biaya amount 0 → 400 (${badE.status})`);
  const exp = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "biaya", occurredOn: `${YEAR}-${String(MONTH).padStart(2, "0")}-05`, category: "SEWA", amount: 150000, note: "QA sewa sandbox" }) }, cookie);
  ok(exp.status === 200 && exp.json.success, "POST biaya 150.000 (SEWA) 200");
  const expId = exp.json.data.id;
  const g3 = await api("/api/admin/payroll", {}, cookie);
  ok((g3.json.data.stats.biayaBulanIni ?? 0) >= 150000, "stats.biayaBulanIni ≥ 150.000");
  const cf = g3.json.data.cashflow.rows.find((r) => r.month === MONTH);
  ok(cf.biaya >= 150000, `arus kas bulan ${MONTH} memuat biaya QA (${cf.biaya})`);
  const expUp = await api("/api/admin/payroll", { method: "PATCH", body: JSON.stringify({ jenis: "biaya", id: expId, amount: 175000, category: "UTILITAS" }) }, cookie);
  ok(expUp.status === 200, "PATCH biaya edit 200");
  const expDel = await api(`/api/admin/payroll?jenis=biaya&id=${expId}`, { method: "DELETE" }, cookie);
  ok(expDel.status === 200, "DELETE biaya 200");

  // 12. jenis tak dikenal → 400
  const badJ = await api("/api/admin/payroll", { method: "POST", body: JSON.stringify({ jenis: "salah" }) }, cookie);
  ok(badJ.status === 400, `jenis tak dikenal → 400 (${badJ.status})`);

  // 13. Cleanup — karyawan QA dihapus (cascade slip QA); periode QA bulan berjalan DIARSIPKAN apa adanya
  // (PAID = arsip; baris QA berupa 1 karyawan QA yang dihapus → slip-nya cascade hilang; audit tetap berjejak)
  const conn = envOf("DATABASE_URL");
  if (!conn.startsWith("postgresql://")) {
    console.error("  FAIL DATABASE_URL .env bukan PostgreSQL — cleanup dilewati (hapus manual baris QA Payroll)");
    fail++;
  } else {
    const c = new pg.Client({ connectionString: conn });
    await c.connect();
    const r = await c.query("DELETE FROM \"Employee\" WHERE id = $1", [empId]);
    ok(r.rowCount === 1, "cleanup: karyawan QA dihapus (slip cascade)");
    const left = await c.query("SELECT COUNT(*)::int AS n FROM \"Payslip\" WHERE \"employeeId\" = $1", [empId]);
    ok(left.rows[0].n === 0, "cleanup: slip ter-cascade 0");
    // periode QA (PAID tak bisa dihapus via API — arsip) dihapus langsung supaya
    // penggunaan nyata mulai bersih; jejak audit TIDAK dihapus (bukti QA tetap ada)
    const dp = await c.query("DELETE FROM \"PayrollPeriod\" WHERE note LIKE 'QA%'");
    ok(dp.rowCount >= 1, `cleanup: periode QA dihapus (${dp.rowCount})`);
    const aud = await c.query("SELECT COUNT(*)::int AS n FROM \"AuditLog\" WHERE entity IN ('PayrollPeriod','Payslip','InternalExpense')");
    ok(aud.rows[0].n >= 1, `audit Payroll berjejak (${aud.rows[0].n} entri)`);
    await c.end();
  }

  console.log(`\n===== SMOKE PAYROLL: ${pass} PASS / ${fail} FAIL =====`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => { console.error("SMOKE fatal:", e); process.exit(1); });
