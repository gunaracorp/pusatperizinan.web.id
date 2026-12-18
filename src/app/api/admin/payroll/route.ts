import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// ERP — Modul Payroll & Keuangan Internal (ROADMAP-99 langkah 101, Task 101)
// GET    /api/admin/payroll              — ringkasan + periode + biaya + arus kas
// GET    /api/admin/payroll?periode=<id> — detail periode + seluruh slip gaji
// POST   /api/admin/payroll              — jenis: periode | slip-generate | biaya
// PATCH  /api/admin/payroll              — jenis: periode (APPROVE/PAID) | slip | biaya
// DELETE /api/admin/payroll?jenis=…&id=… — hapus periode DRAFT / biaya (ber-audit)
//
// TERPISAH TEGAS dari metrik revenue klien (langkah 67): angka di
// modul ini hanya keuangan INTERNAL (gaji, komisi afiliasi langkah
// 77 & bonus tim, biaya operasional) agar margin operasional
// terlihat jujur. Total slip dihitung SERVER (base + bonus +
// komisi − potongan) — tak pernah dikirim dari client. Siklus
// periode FORWARD-ONLY: DRAFT → APPROVED → PAID (setelah PAID
// terkunci — slip tak bisa diubah). Akses tulis ber-gate RBAC
// server-side (OWNER/ADMIN/MANAGER — pola Task 78) + AuditLog di
// tiap tulis (mandat PP Content OS #9).
// ============================================================

const PERIOD_STATUSES = ["DRAFT", "APPROVED", "PAID"] as const;
const EXPENSE_CATEGORIES = [
  "OPERASIONAL", "SEWA", "UTILITAS", "PAJAK_INTERNAL",
  "MARKETING", "ALAT", "GAJI", "LAINNYA",
] as const;

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

const MONTH_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

function audit(
  me: { email?: string; name?: string } | null,
  action: string,
  entity: string,
  entityId: string,
  summary: string,
  req: NextRequest
): void {
  // fire-and-forget — kegagalan audit tidak boleh menggagalkan operasi
  db.auditLog
    .create({
      data: {
        actor: me?.email ?? me?.name ?? "admin",
        action,
        entity,
        entityId,
        summary: summary.slice(0, 400),
        ip: req.headers.get("x-forwarded-for") ?? null,
        userAgent: (req.headers.get("user-agent") ?? "").slice(0, 200),
      },
    })
    .catch((e) => console.error("[payroll] audit gagal:", e));
}

/** Total slip dihitung SERVER — kontrak: base + bonus + komisi − potongan. */
function computeTotal(base: number, bonus: number, commission: number, deduction: number): number {
  return Math.max(0, base + bonus + commission - deduction);
}

function monthLabel(year: number, month: number): string {
  return `${MONTH_ID[Math.min(12, Math.max(1, month)) - 1]} ${year}`;
}

/** Rentang UTC [awal, akhir) untuk satu bulan. */
function monthRange(year: number, month: number): { start: Date; end: Date } {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  return { start, end };
}

function intAmount(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

function dateOrNull(v: unknown): Date | null {
  if (!v || typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function strOrNull(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}

/** Penomoran slip berurut per periode: PS-<tahun>-<bulan>-NNN (dari slip terbesar). */
function nextSlipNo(existing: Array<Record<string, unknown>>, year: number, month: number): string {
  const prefix = `PS-${year}-${String(month).padStart(2, "0")}-`;
  let max = 0;
  for (const s of existing) {
    const no = String(s.slipNo ?? "");
    if (no.startsWith(prefix)) {
      const n = Number(no.slice(prefix.length));
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const sp = req.nextUrl.searchParams;
    const periodId = sp.get("periode") ?? "";

    // Detail satu periode + seluruh slip (proyeksi ringan — Employee
    // dikirim sebagai identitas kerja saja, bukan baris utuh PDP).
    if (periodId) {
      const period = await db.payrollPeriod.findUnique({ where: { id: periodId } });
      if (!period) {
        return NextResponse.json({ success: false, error: "Periode tidak ditemukan" }, { status: 404 });
      }
      const slips = await db.payslip.findMany({
        where: { periodId },
        include: { employee: true },
        orderBy: { slipNo: "asc" },
      });
      const payslips = slips.map((s) => ({
        id: s.id,
        slipNo: s.slipNo,
        employeeId: s.employeeId,
        employeeName: s.employee.fullName,
        employeeNo: s.employee.employeeNo,
        division: s.employee.division,
        position: s.employee.position,
        baseAmount: s.baseAmount,
        bonusAmount: s.bonusAmount,
        commissionAmount: s.commissionAmount,
        deductionAmount: s.deductionAmount,
        totalAmount: s.totalAmount,
        note: s.note,
        paidAt: s.paidAt,
      }));
      return NextResponse.json({
        success: true,
        data: { period, payslips },
      });
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    const { start: monthStart, end: monthEnd } = monthRange(year, month);

    // Periode + hitungan (agregat dihitung di JS — volume kecil, deterministik)
    const [periods, expenseRows, activeEmployees, currentPeriod] = await Promise.all([
      db.payrollPeriod.findMany({ orderBy: [{ year: "desc" }, { month: "desc" }], take: 24 }),
      db.internalExpense.findMany({ orderBy: { occurredOn: "desc" }, take: 60 }),
      db.employee.count({ where: { status: "AKTIF" } }),
      db.payrollPeriod.findUnique({ where: { year_month: { year, month } } }),
    ]);

    const slipsOf = await db.payslip.findMany({
      where: { periodId: { in: periods.map((p) => p.id) } },
    });

    const periodsWithTotals = periods.map((p) => {
      const ps = slipsOf.filter((s) => s.periodId === p.id);
      return {
        id: p.id,
        year: p.year,
        month: p.month,
        label: monthLabel(p.year, p.month),
        status: p.status,
        note: p.note,
        slipCount: ps.length,
        totalAll: ps.reduce((acc, s) => acc + s.totalAmount, 0),
        paidCount: ps.filter((s) => s.paidAt).length,
        approvedBy: p.approvedBy,
        approvedAt: p.approvedAt,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      };
    });

    // Arus kas tahun berjalan: gaji dibayar (periode PAID) + biaya internal
    const paidPeriodsThisYear = periodsWithTotals.filter((p) => p.year === year && p.status === "PAID");
    const expensesThisYear = expenseRows.filter(
      (e) => e.occurredOn.getUTCFullYear() === year
    );
    const cashflowRows = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const gaji = paidPeriodsThisYear
        .filter((p) => p.month === m)
        .reduce((acc, p) => acc + p.totalAll, 0);
      const biaya = expensesThisYear
        .filter((e) => e.occurredOn.getUTCMonth() + 1 === m)
        .reduce((acc, e) => acc + e.amount, 0);
      return { month: m, label: MONTH_ID[i], gajiDibayar: gaji, biaya, total: gaji + biaya };
    });

    const slipsCurrent = currentPeriod
      ? slipsOf.filter((s) => s.periodId === currentPeriod.id)
      : [];
    const gajiDibayarBulanIni =
      currentPeriod?.status === "PAID"
        ? slipsCurrent.reduce((acc, s) => acc + s.totalAmount, 0)
        : 0;
    const biayaBulanIni = expensesThisYear
      .filter((e) => e.occurredOn >= monthStart && e.occurredOn < monthEnd)
      .reduce((acc, e) => acc + e.amount, 0);

    const expenses = expenseRows.map((e) => ({
      id: e.id,
      occurredOn: e.occurredOn,
      category: e.category,
      amount: e.amount,
      note: e.note,
      receiptUrl: e.receiptUrl,
      createdAt: e.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          karyawanAktif: activeEmployees,
          periodeAktif: currentPeriod
            ? {
                id: currentPeriod.id,
                label: monthLabel(year, month),
                status: currentPeriod.status,
                slipCount: slipsCurrent.length,
                totalAll: slipsCurrent.reduce((acc, s) => acc + s.totalAmount, 0),
              }
            : null,
          gajiDibayarBulanIni,
          biayaBulanIni,
          arusKeluarTahunIni: cashflowRows.reduce((acc, r) => acc + r.total, 0),
          cashflowYear: year,
        },
        periods: periodsWithTotals,
        expenses,
        cashflow: {
          year,
          rows: cashflowRows,
          totalGaji: cashflowRows.reduce((acc, r) => acc + r.gajiDibayar, 0),
          totalBiaya: cashflowRows.reduce((acc, r) => acc + r.biaya, 0),
          totalKeluar: cashflowRows.reduce((acc, r) => acc + r.total, 0),
        },
        categories: EXPENSE_CATEGORIES,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat Payroll" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan menulis di modul Payroll.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const jenis = String(b.jenis ?? "");

    // ---------- buat periode ----------
    if (jenis === "periode") {
      const year = Number(b.year);
      const month = Number(b.month);
      if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) {
        return NextResponse.json({ success: false, error: "Tahun/bulan tidak valid." }, { status: 400 });
      }
      const exists = await db.payrollPeriod.findUnique({ where: { year_month: { year, month } } });
      if (exists) {
        return NextResponse.json(
          { success: false, error: `Periode ${monthLabel(year, month)} sudah ada.` },
          { status: 409 }
        );
      }
      const row = await db.payrollPeriod.create({
        data: {
          year,
          month,
          note: strOrNull(b.note),
          createdBy: me.email ?? me.name ?? "admin",
        },
      });
      audit(me, "CREATE", "PayrollPeriod", row.id, `Periode payroll ${monthLabel(year, month)} dibuat (DRAFT)`, req);
      return NextResponse.json({ success: true, data: { id: row.id, label: monthLabel(year, month) } });
    }

    // ---------- generate slip dari karyawan AKTIF (idempoten) ----------
    if (jenis === "slip-generate") {
      const periodId = String(b.periodId ?? "");
      const period = await db.payrollPeriod.findUnique({ where: { id: periodId } });
      if (!period) {
        return NextResponse.json({ success: false, error: "Periode tidak ditemukan" }, { status: 404 });
      }
      if (period.status !== "DRAFT") {
        return NextResponse.json(
          { success: false, error: `Periode ${monthLabel(period.year, period.month)} sudah ${period.status} — slip tidak bisa dibuat ulang.` },
          { status: 409 }
        );
      }
      const employees = await db.employee.findMany({
        where: { status: "AKTIF" },
        orderBy: { employeeNo: "asc" },
      });
      const existing = await db.payslip.findMany({ where: { periodId } });
      const existingIds = new Set(existing.map((s) => s.employeeId));
      const toCreate = employees.filter((e) => !existingIds.has(e.id));
      let cursor = existing;
      let created = 0;
      for (const emp of toCreate) {
        const slipNo = nextSlipNo(cursor, period.year, period.month);
        const base = emp.salaryBase ?? 0;
        const row = await db.payslip.create({
          data: {
            periodId,
            employeeId: emp.id,
            slipNo,
            baseAmount: base,
            bonusAmount: 0,
            commissionAmount: 0,
            deductionAmount: 0,
            totalAmount: computeTotal(base, 0, 0, 0),
            note: emp.salaryBase === null ? "Gaji pokok belum di-set di HRIS — atur sebelum persetujuan." : null,
          },
        });
        cursor = [...cursor, { slipNo }];
        created++;
        audit(me, "CREATE", "Payslip", row.id, `Slip ${slipNo} — ${emp.fullName} (${emp.employeeNo}) base Rp ${base.toLocaleString("id-ID")}`, req);
      }
      return NextResponse.json({
        success: true,
        data: {
          created,
          skippedExisting: employees.length - toCreate.length,
          totalEmployees: employees.length,
        },
      });
    }

    // ---------- catat biaya operasional ----------
    if (jenis === "biaya") {
      const occurredOn = dateOrNull(b.occurredOn);
      const amount = intAmount(b.amount);
      const category = String(b.category ?? "OPERASIONAL");
      if (!occurredOn) {
        return NextResponse.json({ success: false, error: "Tanggal biaya wajib diisi." }, { status: 400 });
      }
      if (!amount || amount <= 0) {
        return NextResponse.json({ success: false, error: "Nilai biaya harus lebih dari nol." }, { status: 400 });
      }
      const row = await db.internalExpense.create({
        data: {
          occurredOn,
          category: EXPENSE_CATEGORIES.includes(category as (typeof EXPENSE_CATEGORIES)[number]) ? category : "OPERASIONAL",
          amount,
          note: strOrNull(b.note),
          receiptUrl: strOrNull(b.receiptUrl),
          createdBy: me.email ?? me.name ?? "admin",
        },
      });
      audit(me, "CREATE", "InternalExpense", row.id, `Biaya ${row.category} Rp ${row.amount.toLocaleString("id-ID")} — ${row.note ?? "tanpa catatan"}`, req);
      return NextResponse.json({ success: true, data: { id: row.id } });
    }

    return NextResponse.json({ success: false, error: "jenis tidak dikenal (periode | slip-generate | biaya)" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal menulis Payroll" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah modul Payroll.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const jenis = String(b.jenis ?? "");
    const id = String(b.id ?? "");
    if (!id) return NextResponse.json({ success: false, error: "id wajib" }, { status: 400 });

    // ---------- keputusan periode: APPROVE / PAID (forward-only) ----------
    if (jenis === "periode") {
      const action = String(b.action ?? "");
      const period = await db.payrollPeriod.findUnique({ where: { id } });
      if (!period) {
        return NextResponse.json({ success: false, error: "Periode tidak ditemukan" }, { status: 404 });
      }
      if (!PERIOD_STATUSES.includes(period.status as (typeof PERIOD_STATUSES)[number])) {
        return NextResponse.json({ success: false, error: "Status periode tidak dikenal." }, { status: 500 });
      }
      if (period.status === "PAID") {
        return NextResponse.json(
          { success: false, error: "Periode sudah PAID — terkunci (forward-only)." },
          { status: 409 }
        );
      }
      if (action === "APPROVE") {
        if (period.status !== "DRAFT") {
          return NextResponse.json({ success: false, error: "Hanya periode DRAFT yang bisa disetujui." }, { status: 409 });
        }
        const slipCount = await db.payslip.count({ where: { periodId: id } });
        if (slipCount === 0) {
          return NextResponse.json(
            { success: false, error: "Tidak bisa menyetujui periode tanpa satu pun slip — generate slip dulu." },
            { status: 400 }
          );
        }
        const row = await db.payrollPeriod.update({
          where: { id },
          data: { status: "APPROVED", approvedBy: me.email ?? me.name ?? "admin", approvedAt: new Date() },
        });
        audit(me, "UPDATE", "PayrollPeriod", id, `Periode ${monthLabel(row.year, row.month)} DISETUJUI (${slipCount} slip) oleh ${me.email ?? "admin"}`, req);
        return NextResponse.json({ success: true, data: { id, status: row.status } });
      }
      if (action === "PAID") {
        if (period.status !== "APPROVED") {
          return NextResponse.json({ success: false, error: "Hanya periode APPROVED yang bisa ditandai dibayar." }, { status: 409 });
        }
        const now = new Date();
        const row = await db.payrollPeriod.update({
          where: { id },
          data: { status: "PAID", paidAt: now },
        });
        // Slip yang belum punya paidAt ikut ditandai (transaksi tercatat serentak)
        const slips = await db.payslip.findMany({ where: { periodId: id, paidAt: null } });
        for (const s of slips) {
          await db.payslip.update({ where: { id: s.id }, data: { paidAt: now } });
        }
        audit(me, "UPDATE", "PayrollPeriod", id, `Periode ${monthLabel(row.year, row.month)} DIBAYAR — ${slips.length} slip ditandai paidAt`, req);
        return NextResponse.json({ success: true, data: { id, status: row.status, slipsPaid: slips.length } });
      }
      return NextResponse.json({ success: false, error: "action tidak dikenal (APPROVE | PAID)" }, { status: 400 });
    }

    // ---------- edit slip (hanya periode DRAFT — terkunci setelah APPROVED) ----------
    if (jenis === "slip") {
      const slip = await db.payslip.findUnique({ where: { id } });
      if (!slip) {
        return NextResponse.json({ success: false, error: "Slip tidak ditemukan" }, { status: 404 });
      }
      const period = await db.payrollPeriod.findUnique({ where: { id: slip.periodId } });
      if (!period || period.status !== "DRAFT") {
        return NextResponse.json(
          { success: false, error: "Slip terkunci — hanya periode DRAFT yang bisa diedit." },
          { status: 409 }
        );
      }
      const base = intAmount(b.baseAmount) ?? slip.baseAmount;
      const bonus = intAmount(b.bonusAmount) ?? slip.bonusAmount;
      const commission = intAmount(b.commissionAmount) ?? slip.commissionAmount;
      const deduction = intAmount(b.deductionAmount) ?? slip.deductionAmount;
      const row = await db.payslip.update({
        where: { id },
        data: {
          baseAmount: base,
          bonusAmount: bonus,
          commissionAmount: commission,
          deductionAmount: deduction,
          totalAmount: computeTotal(base, bonus, commission, deduction),
          note: "note" in b ? strOrNull(b.note) : slip.note,
        },
      });
      audit(me, "UPDATE", "Payslip", id, `Slip ${row.slipNo} diperbarui — base ${row.baseAmount} · bonus ${row.bonusAmount} · komisi ${row.commissionAmount} · potongan ${row.deductionAmount} = total Rp ${row.totalAmount.toLocaleString("id-ID")}`, req);
      return NextResponse.json({ success: true, data: { id: row.id, totalAmount: row.totalAmount } });
    }

    // ---------- edit biaya ----------
    if (jenis === "biaya") {
      const before = await db.internalExpense.findUnique({ where: { id } });
      if (!before) {
        return NextResponse.json({ success: false, error: "Biaya tidak ditemukan" }, { status: 404 });
      }
      const data: Record<string, unknown> = {};
      if ("occurredOn" in b) {
        const d = dateOrNull(b.occurredOn);
        if (!d) return NextResponse.json({ success: false, error: "Tanggal tidak valid." }, { status: 400 });
        data.occurredOn = d;
      }
      if (typeof b.category === "string" && EXPENSE_CATEGORIES.includes(b.category as (typeof EXPENSE_CATEGORIES)[number])) {
        data.category = b.category;
      }
      if ("amount" in b) {
        const amount = intAmount(b.amount);
        if (!amount || amount <= 0) return NextResponse.json({ success: false, error: "Nilai biaya harus lebih dari nol." }, { status: 400 });
        data.amount = amount;
      }
      if ("note" in b) data.note = strOrNull(b.note);
      if ("receiptUrl" in b) data.receiptUrl = strOrNull(b.receiptUrl);
      const row = await db.internalExpense.update({ where: { id }, data });
      audit(me, "UPDATE", "InternalExpense", id, `Biaya ${before.category} Rp ${before.amount.toLocaleString("id-ID")} → ${row.category} Rp ${row.amount.toLocaleString("id-ID")}`, req);
      return NextResponse.json({ success: true, data: { id: row.id } });
    }

    return NextResponse.json({ success: false, error: "jenis tidak dikenal (periode | slip | biaya)" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal mengubah Payroll" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan menghapus data Payroll.` },
      { status: 403 }
    );
  }
  try {
    const sp = req.nextUrl.searchParams;
    const jenis = sp.get("jenis") ?? "";
    const id = sp.get("id") ?? "";
    if (!id) return NextResponse.json({ success: false, error: "id wajib" }, { status: 400 });

    if (jenis === "periode") {
      const period = await db.payrollPeriod.findUnique({ where: { id } });
      if (!period) {
        return NextResponse.json({ success: false, error: "Periode tidak ditemukan" }, { status: 404 });
      }
      if (period.status !== "DRAFT") {
        return NextResponse.json(
          { success: false, error: "Hanya periode DRAFT yang bisa dihapus — APPROVED/PAID adalah arsip." },
          { status: 409 }
        );
      }
      await db.payrollPeriod.delete({ where: { id } }); // slip ikut cascade
      audit(me, "DELETE", "PayrollPeriod", id, `Periode DRAFT ${monthLabel(period.year, period.month)} dihapus (slip ikut terhapus)`, req);
      return NextResponse.json({ success: true, data: { id } });
    }

    if (jenis === "biaya") {
      const before = await db.internalExpense.findUnique({ where: { id } });
      if (!before) {
        return NextResponse.json({ success: false, error: "Biaya tidak ditemukan" }, { status: 404 });
      }
      await db.internalExpense.delete({ where: { id } });
      audit(me, "DELETE", "InternalExpense", id, `Biaya ${before.category} Rp ${before.amount.toLocaleString("id-ID")} dihapus`, req);
      return NextResponse.json({ success: true, data: { id } });
    }

    return NextResponse.json({ success: false, error: "jenis tidak dikenal (periode | biaya)" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal menghapus data Payroll" },
      { status: 500 }
    );
  }
}
