import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, verifyToken } from "@/lib/admin-auth";
import {
  MONTHS_ID, addDaysKey, dateKeyWib, monthGrid, monthKey, parseDay, parseMonth, canSeeFinance,
} from "@/lib/admin/tools";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET /api/admin/calendar?month=YYYY-MM (Task 122)
// KALENDER OPERASIONAL — padanan halaman "Calendar" AdminLTE v4 &
// Gentelella calendar.html. Acara dari data nyata:
//   konsultasi  ← Consultation.preferredDate (bukan CANCELLED)
//   cuti        ← LeaveRequest APPROVED (rentang tanggal)
//   kedaluwarsa ← Employee.contractEnd (karyawan AKTIF) & EmployeeDocument.expiresOn
//   gajian      ← PayrollPeriod (awal bulan periode)
// Data HRIS (cuti/kedaluwarsa/gajian) hanya untuk OWNER/ADMIN/MANAGER.
// ============================================================

type Row = Record<string, unknown>;

function iso(v: unknown): string | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString();
  if (typeof v === "string" && v) return v;
  return null;
}

export async function GET(req: NextRequest) {
  const store = await cookies();
  const me = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  if (!me) return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });

  try {
    const today = dateKeyWib(new Date());
    const target = parseMonth(req.nextUrl.searchParams.get("month")) ?? (() => {
      const [y, m] = today.split("-").map(Number);
      return { year: y, month: m };
    })();
    const grid = monthGrid(target.year, target.month);
    const start = grid[0][0];
    const end = grid[grid.length - 1][6];
    const winStart = new Date(`${start}T00:00:00+07:00`);
    const winEnd = new Date(`${end}T23:59:59.999+07:00`);
    const hrisAllowed = canSeeFinance(me.role);

    const [consultRows, leaveRows, employees, documentRows, periodRows] = await Promise.all([
      db.consultation.findMany({
        where: { status: { notIn: ["CANCELLED"] } },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: { id: true, name: true, topic: true, preferredDate: true, preferredTime: true, method: true, status: true },
      }) as unknown as Row[],
      hrisAllowed
        ? (db.leaveRequest.findMany({
            where: { status: "APPROVED", startDate: { lte: winEnd }, endDate: { gte: winStart } },
            select: { id: true, kind: true, startDate: true, endDate: true, days: true, employeeId: true },
            take: 500,
          }) as unknown as Promise<Row[]>)
        : Promise.resolve([] as Row[]),
      hrisAllowed
        ? (db.employee.findMany({ select: { id: true, fullName: true, employeeNo: true, contractEnd: true, status: true } }) as unknown as Promise<Row[]>)
        : Promise.resolve([] as Row[]),
      hrisAllowed
        ? (db.employeeDocument.findMany({
            where: { expiresOn: { gte: winStart, lte: winEnd } },
            select: { id: true, title: true, kind: true, expiresOn: true, employeeId: true },
            take: 300,
          }) as unknown as Promise<Row[]>)
        : Promise.resolve([] as Row[]),
      hrisAllowed
        ? (db.payrollPeriod.findMany({
            where: { year: target.year, month: target.month },
            select: { id: true, status: true, year: true, month: true },
          }) as unknown as Promise<Row[]>)
        : Promise.resolve([] as Row[]),
    ]);

    type Ev = { id: string; kind: "konsultasi" | "cuti" | "kedaluwarsa" | "gajian"; date: string; endDate: string; title: string; sub: string; status: string };
    const events: Ev[] = [];
    let untimedConsults = 0;

    for (const c of consultRows) {
      const day = parseDay(c.preferredDate);
      if (day === null) {
        untimedConsults += 1;
        continue;
      }
      if (day < start || day > end) continue;
      const time = String(c.preferredTime ?? "");
      events.push({
        id: `c-${String(c.id)}`, kind: "konsultasi", date: day, endDate: day,
        title: `Konsultasi: ${String(c.name)}`,
        sub: `${String(c.topic)}${time ? ` · ${time}` : ""} · ${String(c.method ?? "WA")}`,
        status: String(c.status ?? "PENDING"),
      });
    }

    const employeeName = new Map(employees.map((e) => [String(e.id), String(e.fullName)]));
    for (const l of leaveRows) {
      const from = parseDay(l.startDate);
      const to = parseDay(l.endDate);
      if (from === null) continue;
      const last = to === null ? from : (to < from ? from : to);
      // Rentang panjang dipotong agar tetap masuk jendela kisi.
      const clippedStart = from < start ? start : from;
      const clippedEnd = last > end ? end : last;
      if (clippedStart > clippedEnd) continue;
      events.push({
        id: `l-${String(l.id)}`, kind: "cuti", date: clippedStart, endDate: clippedEnd,
        title: `Cuti ${String(l.kind ?? "").toLowerCase()}: ${employeeName.get(String(l.employeeId)) ?? "karyawan"}`,
        sub: `${Number(l.days) || 1} hari · disetujui`,
        status: "APPROVED",
      });
    }

    for (const e of employees) {
      if (String(e.status ?? "") !== "AKTIF") continue;
      const day = parseDay(e.contractEnd);
      if (day === null || day < start || day > end) continue;
      events.push({
        id: `k-${String(e.id)}`, kind: "kedaluwarsa", date: day, endDate: day,
        title: `Kontrak habis: ${String(e.fullName)}`,
        sub: `No. induk ${String(e.employeeNo)} — siapkan perpanjangan`,
        status: "AKTIF",
      });
    }
    for (const d of documentRows) {
      const day = parseDay(d.expiresOn);
      if (day === null) continue;
      events.push({
        id: `d-${String(d.id)}`, kind: "kedaluwarsa", date: day, endDate: day,
        title: `Dokumen kedaluwarsa: ${String(d.title)}`,
        sub: `${employeeName.get(String(d.employeeId)) ?? "karyawan"} · ${String(d.kind ?? "")}`,
        status: "AKTIF",
      });
    }
    for (const p of periodRows) {
      events.push({
        id: `p-${String(p.id)}`, kind: "gajian", date: `${target.year}-${String(target.month).padStart(2, "0")}-01`,
        endDate: `${target.year}-${String(target.month).padStart(2, "0")}-01`,
        title: `Periode gajian ${MONTHS_ID[target.month - 1]} ${target.year}`,
        sub: `Status: ${String(p.status ?? "DRAFT")}`,
        status: String(p.status ?? "DRAFT"),
      });
    }

    events.sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title, "id") : a.date < b.date ? -1 : 1));
    // Agenda 14 hari ke depan (dibatasi akhir kisi bulan tampil).
    const upcomingEnd = addDaysKey(today, 14) > end ? end : addDaysKey(today, 14);

    const inWindow = (e: Ev) => e.endDate >= start && e.date <= end;
    const visible = events.filter(inWindow);
    const upcoming = events.filter((e) => e.endDate >= today && e.date <= upcomingEnd).slice(0, 20);

    return NextResponse.json({
      success: true,
      data: {
        month: monthKey(target.year, target.month),
        monthLabel: `${MONTHS_ID[target.month - 1]} ${target.year}`,
        today,
        grid,
        hrisAllowed,
        events: visible,
        upcoming,
        counts: {
          konsultasi: visible.filter((e) => e.kind === "konsultasi").length,
          cuti: visible.filter((e) => e.kind === "cuti").length,
          kedaluwarsa: visible.filter((e) => e.kind === "kedaluwarsa").length,
          gajian: visible.filter((e) => e.kind === "gajian").length,
        },
        untimedConsults,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (e) {
    console.error("[admin/calendar] GET error:", e);
    return NextResponse.json({ success: false, error: "Kesalahan server" }, { status: 500 });
  }
}
