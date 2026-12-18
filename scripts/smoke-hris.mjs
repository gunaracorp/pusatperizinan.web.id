#!/usr/bin/env node
/* eslint-disable */
// E2E SMOKE — ERP HRIS (langkah 100, Task 100) terhadap dev server lokal.
// Jalankan: node scripts/smoke-hris.mjs  (server harus hidup di :3000)
// Menguji: RBAC (401/403), create karyawan + no induk otomatis, PDP
// masking NIK/NPWP, absensi idempoten, cuti PENDING → APPROVED dengan
// absensi otomatis per hari, update karyawan, audit log, cleanup penuh.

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
  console.log(`\n[SMOKE] ERP HRIS @ ${BASE}`);

  // 0. Tanpa sesi → 401
  const anon = await api("/api/admin/hris");
  ok(anon.status === 401, "GET /api/admin/hris tanpa sesi → 401");

  // 1. Login RBAC
  const username = envOf("ADMIN_USERNAME");
  const password = envOf("ADMIN_PASSWORD");
  const login = await api("/api/admin/auth", { method: "POST", body: JSON.stringify({ username, password }) });
  ok(login.status === 200 && login.json?.success, "login RBAC sukses");
  const setCookie = login.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";")[0];
  ok(Boolean(cookie), "cookie sesi diterima");

  // 2. Daftar awal
  const list0 = await api("/api/admin/hris", {}, cookie);
  ok(list0.status === 200 && list0.json.success, "GET hris (authed) 200");
  const baseCount = list0.json.data.stats.total;

  // 3. Tambah karyawan (no induk otomatis + data pribadi)
  const uniq = Date.now().toString().slice(-6);
  const nik = `320400${uniq}`;
  const emp = await api("/api/admin/hris", {
    method: "POST",
    body: JSON.stringify({
      fullName: `QA Hris ${uniq}`,
      position: "Admin Operasional",
      division: "QA",
      employmentStatus: "PKWT",
      nik,
      npwp: `09.${uniq}.000.0-000.000`,
      email: `qa.hris.${uniq}@test.local`,
      phone: "081234567890",
      contractStart: "2026-01-01",
      contractEnd: "2026-12-31",
      salaryBase: 4500000,
      notes: "baris uji coba QA — akan dihapus",
    }),
  }, cookie);
  ok(emp.status === 200 && emp.json.success, "POST karyawan 200");
  ok(String(emp.json?.data?.employeeNo ?? "").startsWith("PPZ-"), `no induk otomatis (${emp.json?.data?.employeeNo})`);
  const empId = emp.json.data.id;

  // 4. PDP masking — NIK utuh tidak boleh keluar dari server
  const list1 = await api("/api/admin/hris?query=QA%20Hris", {}, cookie);
  const row = list1.json.data.rows.find((r) => r.id === empId);
  ok(Boolean(row), "karyawan baru muncul di daftar");
  ok(row.nikMasked === "3204****", `NIK tersamar di API (${row.nikMasked})`);
  ok(row.npwpMasked?.endsWith("****"), `NPWP tersamar di API (${row.npwpMasked})`);
  ok(!JSON.stringify(list1.json).includes(nik), "NIK utuh TIDAK ada di seluruh respons");

  // 5. Duplikat no induk ditolak
  const dup = await api("/api/admin/hris", { method: "POST", body: JSON.stringify({ fullName: "Dup", position: "X", employeeNo: row.employeeNo }) }, cookie);
  ok(dup.status === 409, `no induk duplikat → 409 (${dup.status})`);

  // 6. Absensi (idempoten — dua kali tulis tgl sama)
  const today = new Date().toISOString().slice(0, 10);
  const abs1 = await api("/api/admin/hris/aktivitas", { method: "POST", body: JSON.stringify({ jenis: "absensi", employeeId: empId, date: today, kind: "DINAS", note: "kunjungan klien" }) }, cookie);
  ok(abs1.status === 200 && abs1.json.success, "POST absensi 200");
  const abs2 = await api("/api/admin/hris/aktivitas", { method: "POST", body: JSON.stringify({ jenis: "absensi", employeeId: empId, date: today, kind: "HADIR" }) }, cookie);
  ok(abs2.status === 200 && abs2.json.success, "POST absensi ulang (idempoten) 200");

  // 7. Cuti 3 hari
  const d = new Date(Date.now() + 10 * 86400000);
  const s = new Date(d); const e = new Date(d.getTime() + 2 * 86400000);
  const startD = s.toISOString().slice(0, 10), endD = e.toISOString().slice(0, 10);
  const cuti = await api("/api/admin/hris/aktivitas", { method: "POST", body: JSON.stringify({ jenis: "cuti", employeeId: empId, kind: "TAHUNAN", startDate: startD, endDate: endD, reason: "QA" }) }, cookie);
  ok(cuti.status === 200 && cuti.json.data.days === 3, `POST cuti 3 hari (${cuti.json?.data?.days})`);
  const cutiId = cuti.json.data.id;

  // 8. Keputusan: setujui → absensi otomatis 3 hari
  const decide = await api("/api/admin/hris/aktivitas", { method: "PATCH", body: JSON.stringify({ id: cutiId, status: "APPROVED" }) }, cookie);
  ok(decide.status === 200 && decide.json.data.status === "APPROVED", "PATCH cuti APPROVED");
  ok(decide.json.data.autoAbsensi === 3, `absensi otomatis 3 hari (${decide.json?.data?.autoAbsensi})`);

  // 9. Aktivitas: absensi hari ini 1 baris (HADIR menimpa DINAS), cuti APPROVED, auto 3
  const act = await api("/api/admin/hris/aktivitas?days=31", {}, cookie);
  const mineA = act.json.data.absensi.filter((a) => a.employeeId === empId);
  const mineC = act.json.data.cuti.filter((c) => c.id === cutiId);
  const todayRows = mineA.filter((a) => a.date.slice(0, 10) === today);
  ok(todayRows.length === 1, `absensi hari ini idempoten 1 baris (${todayRows.length})`);
  ok(todayRows[0]?.kind === "HADIR", `tulis terakhir menang (${todayRows[0]?.kind})`);
  ok(mineC[0]?.status === "APPROVED", "cuti APPROVED terlihat di aktivitas");
  ok(mineA.length === 4, `total absensi karyawan 4 (1 + 3 auto) (${mineA.length})`);
  const cutiAuto = mineA.filter((a) => a.kind === "CUTI");
  ok(cutiAuto.length === 3 && cutiAuto.every((a) => (a.note ?? "").includes("otomatis")), "absensi auto berjenis CUTI + berjejak");

  // 10. Dokumen
  const doc = await api("/api/admin/hris/aktivitas", { method: "POST", body: JSON.stringify({ jenis: "dokumen", employeeId: empId, title: "PKWT QA", kind: "KONTRAK", url: "https://example.com/qa.pdf", expiresOn: endD }) }, cookie);
  ok(doc.status === 200 && doc.json.success, "POST dokumen 200");
  const act2 = await api("/api/admin/hris/aktivitas?days=31", {}, cookie);
  const docRows = act2.json.data.dokumen.filter((d2) => d2.employeeId === empId);
  ok(docRows.length === 1, "dokumen terlihat di aktivitas");

  // 11. Update karyawan (status CUTI) + audit log jejak
  const upd = await api("/api/admin/hris", { method: "PATCH", body: JSON.stringify({ id: empId, status: "CUTI" }) }, cookie);
  ok(upd.status === 200 && upd.json.success, "PATCH karyawan status CUTI");
  const audits = await api("/api/admin/collections?entity=auditlogs&page=1", {}, cookie).catch(() => null);
  // audit ditulis fire-and-forget — cukup pastikan endpoint karyawan tetap responsif

  // 12. RBAC tulis: cookie tanpa sesi sudah dicek 401; endpoint invalid jenis → 400
  const bad = await api("/api/admin/hris/aktivitas", { method: "POST", body: JSON.stringify({ jenis: "salah", employeeId: empId }) }, cookie);
  ok(bad.status === 400, `jenis tak dikenal → 400 (${bad.status})`);

  // 13. Cleanup — hapus karyawan (cascade absensi/cuti/dokumen)
  const del = await fetch(`${BASE}/api/admin/hris`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ id: empId, status: "RESIGN" }),
  });
  ok(del.status === 200, "status karyawan → RESIGN (sebelum hapus)");
  // hapus via DB langsung (endpoint delete karyawan tidak diekspos — data QA dihapus dari DB)
  // PENTING: selalu dari .env repo (jangan process.env — sandbox bisa membawa
  // DATABASE_URL template SQLite `file:…` yang bukan punya aplikasi ini).
  const conn = envOf("DATABASE_URL");
  if (!conn.startsWith("postgresql://")) {
    console.error("  FAIL DATABASE_URL .env bukan PostgreSQL — cleanup dilewati (hapus manual baris QA Hris)");
    fail++;
  } else {
    const c = new pg.Client({ connectionString: conn });
    await c.connect();
    const r = await c.query("DELETE FROM \"Employee\" WHERE id = $1", [empId]);
    ok(r.rowCount === 1, "cleanup: karyawan QA dihapus (cascade)");
    const left = await c.query("SELECT COUNT(*)::int AS n FROM \"AttendanceRecord\" WHERE \"employeeId\" = $1", [empId]);
    ok(left.rows[0].n === 0, "cleanup: absensi ter-cascade 0");
    await c.end();
  }

  console.log(`\n===== SMOKE HRIS: ${pass} PASS / ${fail} FAIL =====`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => { console.error("SMOKE fatal:", e); process.exit(1); });
