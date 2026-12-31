// ============================================================
// PUSATPERIZINAN.WEB.ID — uji murni src/lib/admin/tools.ts (Task 122, v1.6.0)
// Jalankan: npm run test:tools   (tsx scripts/verify-admin-tools.ts)
// Tanpa database, tanpa server — menguji logika yang dipakai tab
// Keuangan / Kalender / Audit / Pengguna: aturan peran, tanggal WIB,
// kisi kalender, progres pesanan (stepper), deret pendapatan, dan
// validasi akun (password, nama, peran).
// ============================================================
import {
  ADMIN_PASSWORD_MAX, ADMIN_PASSWORD_MIN, ADMIN_ROLE_LIST, AUDIT_ACTIONS, AUDIT_TONE, DOW_ID_SHORT,
  MONTHS_ID, MONTHS_ID_SHORT, ROLE_LABEL, addDaysKey, canSeeFinance, dateKeyWib, daysBetween,
  deriveOrderProgress, describeAudit, expandRange, monthGrid, monthKey, normalizeYmd, parseDay,
  parseMonth, parseNewAccount, parseOwnAccount, revenueSeries, sumBy, axisRp, niceTicks,
} from "../src/lib/admin/tools";

let pass = 0;
let fail = 0;

function ok(cond: unknown, name: string, extra?: string): void {
  if (cond) {
    pass += 1;
    console.log(`  PASS ${name}`);
  } else {
    fail += 1;
    console.error(`  FAIL ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

function eq(actual: unknown, expected: unknown, name: string): void {
  const same = Object.is(actual, expected) || JSON.stringify(actual) === JSON.stringify(expected);
  ok(same, name, same ? undefined : `dapat ${JSON.stringify(actual)} / harap ${JSON.stringify(expected)}`);
}

function section(title: string): void {
  console.log(`\n— ${title}`);
}

// ---------- Peran ----------
section("Aturan peran (canSeeFinance)");
ok(canSeeFinance("OWNER"), "OWNER boleh melihat keuangan");
ok(canSeeFinance("ADMIN"), "ADMIN boleh melihat keuangan");
ok(canSeeFinance("MANAGER"), "MANAGER boleh melihat keuangan");
ok(!canSeeFinance("EDITOR"), "EDITOR tidak boleh");
ok(!canSeeFinance("KARYAWAN"), "KARYAWAN tidak boleh");
ok(!canSeeFinance(null), "tanpa sesi tidak boleh");
ok(!canSeeFinance(undefined), "peran undefined tidak boleh");
ok(!canSeeFinance("owner"), "peran peka huruf besar-kecil");

// ---------- Tanggal WIB ----------
section("Tanggal WIB");
eq(dateKeyWib(new Date("2027-01-01T17:00:00Z")), "2027-01-02", "17:00Z = tengah malam WIB hari berikutnya");
eq(dateKeyWib(new Date("2027-01-01T16:59:59Z")), "2027-01-01", "16:59:59Z masih hari yang sama di WIB");
eq(dateKeyWib(new Date("2026-12-31T17:00:00Z")), "2027-01-01", "tahun baru WIB");

eq(normalizeYmd("2027-01-05"), "2027-01-05", "normalizeYmd: tanggal valid");
eq(normalizeYmd(" 2027-1-5 ".trim()), null, "normalizeYmd: tanpa padding ditolak (format ketat)");
eq(normalizeYmd("2027-13-01"), null, "normalizeYmd: bulan 13 ditolak");
eq(normalizeYmd("2026-02-31"), null, "normalizeYmd: 31 Februari ditolak");
eq(normalizeYmd("2028-02-29"), "2028-02-29", "normalizeYmd: 29 Februari tahun kabisat diterima");
eq(normalizeYmd("2027-02-29"), null, "normalizeYmd: 29 Februari non-kabisat ditolak");
eq(normalizeYmd("1999-12-31"), null, "normalizeYmd: tahun < 2000 ditolak");
eq(normalizeYmd(20270101), null, "normalizeYmd: angka ditolak");
eq(normalizeYmd("2027-00-10"), null, "normalizeYmd: bulan 0 ditolak");
eq(normalizeYmd("2027-01-00"), null, "normalizeYmd: tanggal 0 ditolak");

eq(parseDay(new Date("2027-01-01T17:00:00Z")), "2027-01-02", "parseDay: Date → kunci WIB");
eq(parseDay("2027-01-01T17:00:00.000Z"), "2027-01-02", "parseDay: string ISO → kunci WIB");
eq(parseDay("2027-06-15"), "2027-06-15", "parseDay: tanggal polos diterima");
eq(parseDay("bukan-tanggal"), null, "parseDay: sampah → null");
eq(parseDay(null), null, "parseDay: null → null");
eq(parseDay(new Date("invalid")), null, "parseDay: Date tidak valid → null");

eq(addDaysKey("2027-01-31", 1), "2027-02-01", "addDaysKey: ganti bulan");
eq(addDaysKey("2027-01-01", -1), "2026-12-31", "addDaysKey: ganti tahun (mundur)");
eq(addDaysKey("2028-03-01", -1), "2028-02-29", "addDaysKey: tahun kabisat");
eq(addDaysKey("2027-03-01", -1), "2027-02-28", "addDaysKey: bukan kabisat");
eq(addDaysKey("2027-12-31", 1), "2028-01-01", "addDaysKey: ganti tahun (maju)");

eq(daysBetween("2027-01-01", "2027-01-31"), 30, "daysBetween: 30 hari");
eq(daysBetween("2027-01-31", "2027-01-01"), -30, "daysBetween: bisa negatif");
eq(daysBetween("2027-01-01", "2027-01-01"), 0, "daysBetween: hari sama = 0");

eq(expandRange("2027-01-30", "2027-02-02").length, 4, "expandRange: 30 Jan–2 Feb = 4 hari");
eq(expandRange("2027-01-30", "2027-02-02")[3], "2027-02-02", "expandRange: tanggal akhir ikut");
eq(expandRange("2027-01-01", "2027-03-31", 3).length, 3, "expandRange: dibatasi cap");
eq(expandRange("2027-02-02", "2027-01-30").length, 0, "expandRange: rentang terbalik = kosong");

// ---------- Kalender ----------
section("Kalender");
eq(MONTHS_ID.length, 12, "MONTHS_ID: 12 nama bulan");
eq(MONTHS_ID_SHORT.length, 12, "MONTHS_ID_SHORT: 12 singkatan");
eq(DOW_ID_SHORT.length, 7, "DOW_ID_SHORT: 7 hari (Senin dulu)");
eq(DOW_ID_SHORT[0], "Sen", "DOW_ID_SHORT: dimulai Senin");
eq(MONTHS_ID[0], "Januari", "MONTHS_ID: Januari di indeks 0");

eq(parseMonth("2027-01"), { year: 2027, month: 1 }, "parseMonth: valid");
eq(parseMonth("2027-12"), { year: 2027, month: 12 }, "parseMonth: Desember valid");
eq(parseMonth("2027-13"), null, "parseMonth: bulan 13 ditolak");
eq(parseMonth("2027-00"), null, "parseMonth: bulan 0 ditolak");
eq(parseMonth("2027-1"), null, "parseMonth: bulan tanpa padding ditolak");
eq(parseMonth("2019-01"), null, "parseMonth: tahun < 2020 ditolak");
eq(parseMonth(null), null, "parseMonth: null");
eq(parseMonth(""), null, "parseMonth: kosong");
eq(monthKey(2027, 3), "2027-03", "monthKey: padding dua digit");

// Januari 2027: tanggal 1 jatuh hari Jumat → kisi dimulai Senin 28 Des 2026.
const grid = monthGrid(2027, 1);
eq(grid.length, 6, "monthGrid: 6 minggu");
ok(grid.every((w) => w.length === 7), "monthGrid: tiap minggu 7 hari");
eq(grid[0][0], "2026-12-28", "monthGrid: sel pertama = Senin sebelum tanggal 1");
eq(grid[0][4], "2027-01-01", "monthGrid: 1 Jan 2027 di kolom Jumat");
eq(grid[0][6], "2027-01-03", "monthGrid: Minggu pertama = 3 Jan");
eq(grid[4][6], "2027-01-31", "monthGrid: 31 Jan di minggu ke-5");
eq(grid[5][6], "2027-02-07", "monthGrid: sel terakhir = Minggu minggu ke-6");
const cells = grid.flat();
eq(new Set(cells).size, 42, "monthGrid: 42 sel unik");
ok(cells.every((c, i) => i === 0 || daysBetween(cells[i - 1], c) === 1), "monthGrid: sel berurutan harian");
ok(grid.every((w) => new Date(`${w[6]}T00:00:00Z`).getUTCDay() === 0), "monthGrid: kolom terakhir selalu Minggu");
ok(grid.every((w) => new Date(`${w[0]}T00:00:00Z`).getUTCDay() === 1), "monthGrid: kolom pertama selalu Senin");
const gridFeb = monthGrid(2027, 2);
ok(gridFeb.flat().includes("2027-02-28"), "monthGrid: Februari 2027 memuat 28 Feb");
ok(!gridFeb.flat().includes("2027-02-29"), "monthGrid: Februari 2027 tanpa 29 Feb");

// ---------- Progres pesanan ----------
section("Progres pesanan (deriveOrderProgress)");
const ev = (stage: string, createdAt: string) => ({ stage, createdAt });

let p = deriveOrderProgress({ status: "PENDING", paidAt: null, events: [] });
eq(p.steps.length, 5, "PENDING: 5 tahap");
eq(p.current, 0, "PENDING: tahap berjalan = pembayaran");
eq(p.stageLabel, "Menunggu pembayaran", "PENDING: label menunggu pembayaran");
eq(p.percent, 0, "PENDING: 0%");
ok(!p.completed && !p.stopped, "PENDING: belum selesai, tidak berhenti");
eq(p.steps[0].state, "current", "PENDING: tahap pembayaran = current");

p = deriveOrderProgress({ status: "CHALLENGE", paidAt: null, events: [] });
eq(p.stageLabel, "Menunggu pembayaran", "CHALLENGE: dianggap menunggu pembayaran");

p = deriveOrderProgress({ status: "FAILED", paidAt: null, events: [] });
ok(p.stopped, "FAILED: berhenti");
eq(p.current, -1, "FAILED: tak ada tahap berjalan");
eq(p.steps.filter((s) => s.state !== "pending").length, 0, "FAILED: semua tahap pending");

p = deriveOrderProgress({ status: "PAID", paidAt: "2027-01-01T02:00:00Z", events: [] });
eq(p.percent, 20, "PAID tanpa kejadian: 20% (pembayaran saja)");
eq(p.current, 1, "PAID tanpa kejadian: berjalan = verifikasi");
eq(p.stageLabel, "Pembayaran diterima", "PAID tanpa kejadian: label pembayaran diterima");
eq(p.steps[0].state, "done", "PAID: tahap pembayaran selesai");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [ev("VERIFIKASI", "2027-01-02T02:00:00Z")] });
eq(p.percent, 40, "PAID + VERIFIKASI: 40%");
eq(p.current, 2, "PAID + VERIFIKASI: berjalan = diproses");
eq(p.stageLabel, "Verifikasi dokumen", "PAID + VERIFIKASI: label verifikasi");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [ev("DIPROSES", "2027-01-03T02:00:00Z"), ev("VERIFIKASI", "2027-01-02T02:00:00Z")] });
eq(p.percent, 60, "PAID + VERIFIKASI + DIPROSES: 60%");
eq(p.current, 3, "PAID + VERIFIKASI + DIPROSES: berjalan = dokumen");
eq(p.stageLabel, "Diproses", "PAID + VERIFIKASI + DIPROSES: label diproses");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [ev("CATATAN", "2027-01-02T02:00:00Z")] });
eq(p.percent, 20, "CATATAN tidak memajukan progres");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [ev("SELESAI", "2027-01-05T02:00:00Z"), ev("DOKUMEN", "2027-01-04T02:00:00Z"), ev("DIPROSES", "2027-01-03T02:00:00Z"), ev("VERIFIKASI", "2027-01-02T02:00:00Z")] });
ok(p.completed, "PAID + semua tahap: selesai");
eq(p.percent, 100, "PAID + semua tahap: 100%");
eq(p.current, -1, "PAID + semua tahap: tak ada tahap berjalan");
eq(p.stageLabel, "Selesai", "PAID + semua tahap: label selesai");
ok(p.steps.every((s) => s.state === "done"), "PAID + semua tahap: semua langkah selesai");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [ev("VERIFIKASI", "bukan-tanggal"), ev("TIDAK-DIKENAL", "2027-01-02T02:00:00Z")] });
eq(p.percent, 20, "Kejadian dengan tanggal/tahap tak valid diabaikan");

p = deriveOrderProgress({ status: "PAID", paidAt: null, events: [{ stage: "SELESAI", createdAt: new Date("2027-01-05T02:00:00Z") }] });
eq(p.stageLabel, "Selesai", "Kejadian dengan Date dikenali (loncat tahap tetap dihitung)");

// ---------- Deret pendapatan ----------
section("Deret pendapatan (revenueSeries)");
const NOW = new Date("2027-01-15T08:00:00Z"); // 15 Jan 2027 15:00 WIB
const s = revenueSeries(
  [
    { paidAt: "2027-01-15T00:30:00Z", amount: 1000 }, // hari ini
    { paidAt: "2027-01-10T02:00:00Z", amount: 2500 }, // 5 hari lalu
    { paidAt: "2026-12-01T02:00:00Z", amount: 9999 }, // di luar jendela
    { paidAt: null, amount: 500 }, // tanpa tanggal
    { paidAt: "2027-01-11T02:00:00Z", amount: "bukan-angka" }, // jumlah tak valid
  ],
  30,
  NOW,
);
eq(s.length, 30, "revenueSeries: 30 titik");
eq(s[29].d, "2027-01-15", "revenueSeries: titik terakhir = hari ini (WIB)");
eq(s[0].d, "2026-12-17", "revenueSeries: titik pertama = 29 hari lalu");
eq(s[29].c, 1, "revenueSeries: pesanan hari ini terhitung (1)");
eq(s[29].v, 1000, "revenueSeries: nilai hari ini 1000");
eq(s[24].d, "2027-01-10", "revenueSeries: indeks 24 = 10 Jan");
eq(s[24].c, 1, "revenueSeries: pesanan 10 Jan terhitung");
eq(s[24].v, 2500, "revenueSeries: nilai 10 Jan 2500");
eq(s.reduce((t, x) => t + x.c, 0), 3, "revenueSeries: total terhitung 3 (yang di luar jendela/tanpa tanggal dibuang)");
eq(s.reduce((t, x) => t + x.v, 0), 3500, "revenueSeries: total nilai 3500 (jumlah tak valid dianggap 0)");
ok(/^[1-9]?\d [A-Z][a-z]{2}$/.test(s[29].label), "revenueSeries: label 'tgl Bulan' singkat", s[29].label);
eq(s[29].label, "15 Jan", "revenueSeries: label 15 Jan");
eq(s[0].label, "17 Des", "revenueSeries: label 17 Des");
eq(revenueSeries([], 500, NOW).length, 120, "revenueSeries: hari dibatasi 120");
eq(revenueSeries([], 0, NOW).length, 1, "revenueSeries: hari minimal 1");
// 17:00Z = tanggal 16 Jan di WIB → masuk titik terakhir? Tidak: titik terakhir adalah 15 Jan.
eq(revenueSeries([{ paidAt: "2027-01-15T17:00:00Z", amount: 7 }], 30, NOW)[29].c, 0, "revenueSeries: pembayaran setelah 'hari ini' WIB tidak masuk hari ini");
eq(revenueSeries([{ paidAt: "2027-01-15T10:00:00Z", amount: 7 }], 30, NOW)[29].c, 1, "revenueSeries: 10:00Z = 17:00 WIB masih hari ini");

section("sumBy");
eq(sumBy([{ a: 1 }, { a: 2 }], (r) => r.a), 3, "sumBy: menjumlahkan");
eq(sumBy([{ a: 1 }, { a: null }], (r) => r.a as number | null), 1, "sumBy: null diabaikan");
eq(sumBy([{}], () => undefined), 0, "sumBy: undefined diabaikan");
eq(sumBy([{}, {}], () => Number.NaN), 0, "sumBy: NaN diabaikan");
eq(sumBy([], () => 1), 0, "sumBy: kosong = 0");

// ---------- Jejak audit ----------
section("Sumbu grafik (niceTicks / axisRp)");
eq(niceTicks(0), [0, 1], "niceTicks: nilai 0 → [0,1]");
eq(niceTicks(4_850_000), [0, 2_000_000, 4_000_000, 6_000_000], "niceTicks: 4,85 jt → langkah 2 jt");
eq(niceTicks(900_000), [0, 500_000, 1_000_000], "niceTicks: 900 rb → langkah 500 rb (1/2/5)");
eq(niceTicks(1_000_000), [0, 500_000, 1_000_000], "niceTicks: 1 jt pas di batas");
eq(niceTicks(1.5), [0, 1, 2], "niceTicks: nilai pecahan → langkah bulat 1");
eq(niceTicks(2_000_000), [0, 500_000, 1_000_000, 1_500_000, 2_000_000], "niceTicks: 2 jt → langkah 500 rb");
eq(niceTicks(7), [0, 2, 4, 6, 8], "niceTicks: 7 → langkah 2");
eq(niceTicks(12), [0, 5, 10, 15], "niceTicks: 12 → langkah 5");
ok(niceTicks(3_333_333).length <= 6, "niceTicks: maksimal ±6 garis");
ok(niceTicks(Number.NaN).length >= 2, "niceTicks: NaN tidak meledak");
ok(niceTicks(-5).length >= 2, "niceTicks: negatif tidak meledak");
const nt = niceTicks(9_999_999);
ok(nt.every((t, i) => i === 0 || t > nt[i - 1]) && nt[0] === 0 && nt[nt.length - 1] >= 9_999_999, "niceTicks: menaik dari 0 dan menutup nilai maksimum");
eq(axisRp(0), "0", "axisRp: 0");
eq(axisRp(500), "500", "axisRp: ratusan");
eq(axisRp(500_000), "500 rb", "axisRp: 500 rb");
eq(axisRp(1_500_000), "1,5 jt", "axisRp: 1,5 jt (koma desimal Indonesia)");
eq(axisRp(6_000_000), "6 jt", "axisRp: 6 jt");
eq(axisRp(250_000), "250 rb", "axisRp: 250 rb");

section("Jejak audit");
ok((AUDIT_ACTIONS as readonly string[]).includes("LOGIN"), "AUDIT_ACTIONS memuat LOGIN");
ok(Object.keys(AUDIT_TONE).every((k) => (AUDIT_ACTIONS as readonly string[]).includes(k)), "AUDIT_TONE: semua kunci adalah aksi resmi");
eq(AUDIT_TONE.DELETE, "danger", "AUDIT_TONE: DELETE = danger");
eq(AUDIT_TONE.CREATE, "success", "AUDIT_TONE: CREATE = success");
eq(describeAudit("CREATE", "Post", "  Menulis artikel baru  "), "Menulis artikel baru", "describeAudit: ringkasan admin menang (dipangkas)");
eq(describeAudit("LOGIN", "Mission Control", null), "masuk ke Mission Control", "describeAudit: kata kerja LOGIN");
eq(describeAudit("DELETE", "Post", undefined), "menghapus Post", "describeAudit: kata kerja DELETE");
eq(describeAudit("ROLLBACK", "Post", ""), "mengembalikan Post", "describeAudit: ringkasan kosong → kata kerja");
eq(describeAudit("XYZ", "Post", null), "melakukan xyz pada Post", "describeAudit: aksi tak dikenal tetap terbaca");
eq(describeAudit("UPDATE", "Post", "   "), "mengubah Post", "describeAudit: ringkasan spasi diabaikan");

// ---------- Validasi akun ----------
section("Validasi akun (parseOwnAccount / parseNewAccount)");
eq(ADMIN_PASSWORD_MIN, 10, "ADMIN_PASSWORD_MIN = 10");
ok(ADMIN_PASSWORD_MAX > ADMIN_PASSWORD_MIN, "ADMIN_PASSWORD_MAX > MIN");

let r = parseOwnAccount(null);
ok(!r.ok, "parseOwnAccount: null ditolak");
r = parseOwnAccount([]);
ok(!r.ok, "parseOwnAccount: array ditolak");
r = parseOwnAccount({});
ok(!r.ok, "parseOwnAccount: tanpa perubahan ditolak");
r = parseOwnAccount({ name: "A" });
ok(!r.ok, "parseOwnAccount: nama 1 karakter ditolak");
r = parseOwnAccount({ name: "x".repeat(81) });
ok(!r.ok, "parseOwnAccount: nama > 80 karakter ditolak");
r = parseOwnAccount({ name: "  Budi   Santoso\u0000  " });
ok(r.ok && r.value.name === "Budi Santoso" && r.value.newPassword === undefined, "parseOwnAccount: nama dirapikan (spasi & karakter kontrol)");
r = parseOwnAccount({ newPassword: "pendek" });
ok(!r.ok, "parseOwnAccount: password < 10 ditolak");
r = parseOwnAccount({ newPassword: "x".repeat(ADMIN_PASSWORD_MAX + 1) });
ok(!r.ok, "parseOwnAccount: password > 128 ditolak");
r = parseOwnAccount({ newPassword: "password-baru-2027" });
ok(!r.ok, "parseOwnAccount: password baru tanpa password lama ditolak");
r = parseOwnAccount({ newPassword: "password-baru-2027", currentPassword: "password-baru-2027" });
ok(!r.ok, "parseOwnAccount: password baru sama dengan lama ditolak");
r = parseOwnAccount({ newPassword: "", currentPassword: "lama" });
ok(!r.ok, "parseOwnAccount: password baru kosong = tanpa perubahan");
r = parseOwnAccount({ name: "Budi Baru", newPassword: "password-baru-2027", currentPassword: "password-lama" });
ok(r.ok && r.value.name === "Budi Baru" && r.value.currentPassword === "password-lama" && r.value.newPassword === "password-baru-2027", "parseOwnAccount: nama + password valid");

let n = parseNewAccount({ email: "QA@PusatPerizinan.web.id", name: "  QA   Asix  ", role: "KARYAWAN", password: "password-qa-2027" });
ok(n.ok && n.value.email === "qa@pusatperizinan.web.id" && n.value.name === "QA Asix" && n.value.role === "KARYAWAN" && n.value.password === "password-qa-2027", "parseNewAccount: valid (email dimiringkan ke huruf kecil, nama dirapikan)");
n = parseNewAccount({ email: "qa@a.bc", name: "QA", role: "karyawan", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: peran huruf kecil ditolak (peka huruf besar-kecil)");
n = parseNewAccount({ email: "bukan-email", name: "QA", role: "ADMIN", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: email tanpa domain ditolak");
n = parseNewAccount({ email: "a@b.co", name: "QA", role: "ADMIN", password: "password-qa-2027" });
ok(n.ok, "parseNewAccount: email a@b.co valid");
n = parseNewAccount({ email: "a@b.c", name: "QA", role: "ADMIN", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: domain 1 huruf ditolak");
n = parseNewAccount({ email: "x".repeat(120) + "@a.bc", name: "QA", role: "ADMIN", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: email > 120 karakter ditolak");
n = parseNewAccount({ email: "qa@a.bc", name: "Q", role: "ADMIN", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: nama 1 karakter ditolak");
n = parseNewAccount({ email: "qa@a.bc", name: "QA", role: "SUPERUSER", password: "password-qa-2027" });
ok(!n.ok, "parseNewAccount: peran tak dikenal ditolak");
n = parseNewAccount({ email: "qa@a.bc", name: "QA", role: "ADMIN" });
ok(!n.ok, "parseNewAccount: tanpa password ditolak");
n = parseNewAccount({ email: "qa@a.bc", name: "QA", role: "ADMIN", password: "pendek" });
ok(!n.ok, "parseNewAccount: password pendek ditolak");
n = parseNewAccount([]);
ok(!n.ok, "parseNewAccount: array ditolak (tak ada email)");
n = parseNewAccount(null);
ok(!n.ok, "parseNewAccount: null ditolak");

section("Label peran");
ok(ADMIN_ROLE_LIST.every((role) => typeof ROLE_LABEL[role] === "string" && ROLE_LABEL[role].length > 0), "ROLE_LABEL: semua peran punya label Indonesia");
eq(ROLE_LABEL.OWNER, "Pemilik", "ROLE_LABEL.OWNER");
eq(ROLE_LABEL.KARYAWAN, "Karyawan", "ROLE_LABEL.KARYAWAN");
eq(ADMIN_ROLE_LIST.length, 7, "ADMIN_ROLE_LIST: 7 peran");
ok(new Set(ADMIN_ROLE_LIST).size === ADMIN_ROLE_LIST.length, "ADMIN_ROLE_LIST: unik");

console.log(`\n===== VERIFY ADMIN TOOLS: ${pass} PASS / ${fail} FAIL =====`);
if (fail > 0) process.exitCode = 1;
