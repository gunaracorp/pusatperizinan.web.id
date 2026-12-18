import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// ERP HRIS — AKTIVITAS KARYAWAN (langkah 100, Task 100)
// GET   /api/admin/hris/aktivitas — absensi 7 hari + cuti + dokumen
// POST  /api/admin/hris/aktivitas — jenis: absensi | cuti | dokumen
// PATCH /api/admin/hris/aktivitas — keputusan cuti (APPROVED/REJECTED/
//         CANCELLED) — bila APPROVED, absensi hari cuti terisi otomatis
//         kind=CUTI (idempoten upsert per hari).
// RBAC tulis: OWNER/ADMIN/MANAGER (sesuai NAV modul HRIS) — pola Task 78.
// Tiap tulis → AuditLog (mandat PP Content OS #9).
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

const ABSEN_KINDS = ["HADIR", "IZIN", "SAKIT", "CUTI", "DINAS", "ALPHA"];
const LEAVE_KINDS = ["TAHUNAN", "SAKIT", "MELAHIRKAN", "PENTING", "LAINNYA"];
const DOC_KINDS = ["KONTRAK", "SK", "SERTIFIKAT", "IDENTITAS", "PAJAK", "LAINNYA"];
const DECISIONS = ["APPROVED", "REJECTED", "CANCELLED"];

function audit(
  me: { email?: string; name?: string } | null,
  action: string,
  entity: string,
  entityId: string,
  summary: string,
  req: NextRequest
): void {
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
    .catch((e) => console.error("[hris/aktivitas] audit gagal:", e));
}

function dayBounds(date: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0));
  return { start, end: new Date(start.getTime() + 86_400_000) };
}

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const sp = req.nextUrl.searchParams;
    const days = Math.min(31, Math.max(1, Number(sp.get("days") || 7)));
    const since = new Date(Date.now() - days * 86_400_000);

    const [absensi, cuti, dokumen] = await Promise.all([
      db.attendanceRecord.findMany({
        where: { date: { gte: since } },
        orderBy: { date: "desc" },
        take: 200,
        include: { employee: true },
      }),
      db.leaveRequest.findMany({
        orderBy: [{ status: "asc" }, { startDate: "desc" }],
        take: 100,
        include: { employee: true },
      }),
      db.employeeDocument.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { employee: true },
      }),
    ]);

    // PDP: relasi employee TIDAK ikut dikirim utuh — diproyeksikan ke
    // identitas ringan (nama, no induk, divisi); NIK/NPWP utuh tidak
    // pernah keluar dari server.
    const lite = (emp: { fullName: string; employeeNo: string; division: string } | null | undefined) => ({
      fullName: emp?.fullName ?? "(karyawan terhapus)",
      employeeNo: emp?.employeeNo ?? "—",
      division: emp?.division ?? "—",
    });

    return NextResponse.json({
      success: true,
      data: {
        absensi: absensi.map((a) => {
          const e = lite(a.employee);
          return {
            id: a.id,
            employeeId: a.employeeId,
            employeeName: e.fullName,
            employeeNo: e.employeeNo,
            division: e.division,
            date: a.date,
            kind: a.kind,
            checkIn: a.checkIn,
            checkOut: a.checkOut,
            note: a.note,
          };
        }),
        cuti: cuti.map((c) => {
          const e = lite(c.employee);
          return {
            id: c.id,
            employeeId: c.employeeId,
            employeeName: e.fullName,
            employeeNo: e.employeeNo,
            division: e.division,
            kind: c.kind,
            startDate: c.startDate,
            endDate: c.endDate,
            days: c.days,
            reason: c.reason,
            status: c.status,
            decidedBy: c.decidedBy,
            decidedAt: c.decidedAt,
            createdAt: c.createdAt,
          };
        }),
        dokumen: dokumen.map((d) => {
          const e = lite(d.employee);
          return {
            id: d.id,
            employeeId: d.employeeId,
            employeeName: e.fullName,
            employeeNo: e.employeeNo,
            division: e.division,
            title: d.title,
            kind: d.kind,
            url: d.url,
            issuedOn: d.issuedOn,
            expiresOn: d.expiresOn,
            note: d.note,
            createdAt: d.createdAt,
          };
        }),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat aktivitas HRIS" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan mencatat aktivitas HRIS.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const jenis = String(b.jenis ?? "");
    const employeeId = String(b.employeeId ?? "");
    if (!employeeId) return NextResponse.json({ success: false, error: "employeeId wajib" }, { status: 400 });
    const employee = await db.employee.findUnique({ where: { id: employeeId } });
    if (!employee) return NextResponse.json({ success: false, error: "Karyawan tidak ditemukan" }, { status: 404 });

    if (jenis === "absensi") {
      const kind = String(b.kind ?? "HADIR");
      if (!ABSEN_KINDS.includes(kind)) {
        return NextResponse.json({ success: false, error: `kind harus salah dari ${ABSEN_KINDS.join("/")}` }, { status: 400 });
      }
      const date = dateOrNull(b.date);
      if (!date) return NextResponse.json({ success: false, error: "date wajib (YYYY-MM-DD)" }, { status: 400 });
      const { start } = dayBounds(date);
      const row = await db.attendanceRecord.upsert({
        where: { employeeId_date: { employeeId, date: start } },
        create: {
          employeeId,
          date: start,
          kind,
          checkIn: dateOrNull(b.checkIn),
          checkOut: dateOrNull(b.checkOut),
          note: strOrNull(b.note),
          createdBy: me.email ?? "admin",
        },
        update: {
          kind,
          checkIn: dateOrNull(b.checkIn),
          checkOut: dateOrNull(b.checkOut),
          note: strOrNull(b.note),
        },
      });
      audit(me, "UPDATE", "AttendanceRecord", row.id, `Absensi ${employee.fullName} (${employee.employeeNo}) tgl ${start.toISOString().slice(0, 10)} = ${kind}`, req);
      return NextResponse.json({ success: true, data: { id: row.id } });
    }

    if (jenis === "cuti") {
      const kind = String(b.kind ?? "TAHUNAN");
      if (!LEAVE_KINDS.includes(kind)) {
        return NextResponse.json({ success: false, error: `kind harus salah dari ${LEAVE_KINDS.join("/")}` }, { status: 400 });
      }
      const startD = dateOrNull(b.startDate);
      const endD = dateOrNull(b.endDate);
      if (!startD || !endD) {
        return NextResponse.json({ success: false, error: "startDate & endDate wajib" }, { status: 400 });
      }
      const days = Math.floor((endD.getTime() - startD.getTime()) / 86_400_000) + 1;
      if (days < 1) {
        return NextResponse.json({ success: false, error: "endDate tidak boleh sebelum startDate" }, { status: 400 });
      }
      const row = await db.leaveRequest.create({
        data: {
          employeeId,
          kind,
          startDate: startD,
          endDate: endD,
          days,
          reason: strOrNull(b.reason),
          status: "PENDING",
        },
      });
      audit(me, "CREATE", "LeaveRequest", row.id, `Pengajuan cuti ${employee.fullName} (${employee.employeeNo}): ${kind} ${days} hari (${startD.toISOString().slice(0, 10)} s.d. ${endD.toISOString().slice(0, 10)})`, req);
      return NextResponse.json({ success: true, data: { id: row.id, days } });
    }

    if (jenis === "dokumen") {
      const title = String(b.title ?? "").trim();
      if (!title) return NextResponse.json({ success: false, error: "title dokumen wajib" }, { status: 400 });
      const kind = String(b.kind ?? "LAINNYA");
      if (!DOC_KINDS.includes(kind)) {
        return NextResponse.json({ success: false, error: `kind harus salah dari ${DOC_KINDS.join("/")}` }, { status: 400 });
      }
      const row = await db.employeeDocument.create({
        data: {
          employeeId,
          title,
          kind,
          url: strOrNull(b.url),
          issuedOn: dateOrNull(b.issuedOn),
          expiresOn: dateOrNull(b.expiresOn),
          note: strOrNull(b.note),
          createdBy: me.email ?? "admin",
        },
      });
      audit(me, "CREATE", "EmployeeDocument", row.id, `Dokumen "${row.title}" (${row.kind}) diarsipkan utk ${employee.fullName} (${employee.employeeNo})`, req);
      return NextResponse.json({ success: true, data: { id: row.id } });
    }

    return NextResponse.json({ success: false, error: "jenis harus absensi | cuti | dokumen" }, { status: 400 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal mencatat aktivitas" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan memutus cuti.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = String(b.id ?? "");
    const status = String(b.status ?? "");
    if (!id || !DECISIONS.includes(status)) {
      return NextResponse.json(
        { success: false, error: `id + status (APPROVED/REJECTED/CANCELLED) wajib` },
        { status: 400 }
      );
    }
    const cuti = await db.leaveRequest.findUnique({ where: { id } });
    if (!cuti) return NextResponse.json({ success: false, error: "Pengajuan cuti tidak ditemukan" }, { status: 404 });

    const row = await db.leaveRequest.update({
      where: { id },
      data: { status, decidedBy: me.email ?? "admin", decidedAt: new Date() },
    });

    // Bila APPROVED → absensi hari cuti terisi otomatis kind=CUTI (idempoten).
    // Pengaman: kap 60 hari kalender agar pengajuan salah tidak menghujani DB.
    let autoAbsensi = 0;
    if (status === "APPROVED" && cuti.days <= 60) {
      const cur = new Date(Date.UTC(cuti.startDate.getUTCFullYear(), cuti.startDate.getUTCMonth(), cuti.startDate.getUTCDate(), 0, 0, 0));
      const end = Date.UTC(cuti.endDate.getUTCFullYear(), cuti.endDate.getUTCMonth(), cuti.endDate.getUTCDate(), 0, 0, 0);
      while (cur.getTime() <= end) {
        await db.attendanceRecord.upsert({
          where: { employeeId_date: { employeeId: cuti.employeeId, date: cur } },
          create: {
            employeeId: cuti.employeeId,
            date: new Date(cur),
            kind: "CUTI",
            note: `Cuti ${cuti.kind} (otomatis dari keputusan cuti ${row.id})`,
            createdBy: me.email ?? "admin",
          },
          update: { kind: "CUTI" },
        });
        autoAbsensi += 1;
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    }

    const emp = await db.employee.findUnique({ where: { id: cuti.employeeId }, select: { fullName: true, employeeNo: true } });
    audit(me, "UPDATE", "LeaveRequest", id, `Keputusan cuti ${emp?.fullName ?? cuti.employeeId}: ${cuti.kind} ${cuti.days} hari → ${status}${autoAbsensi ? ` (absensi ${autoAbsensi} hari terisi otomatis)` : ""}`, req);
    return NextResponse.json({ success: true, data: { id: row.id, status: row.status, autoAbsensi } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memutus cuti" },
      { status: 500 }
    );
  }
}

// ---------- util kecil ----------
function strOrNull(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s || null;
}
function dateOrNull(v: unknown): Date | null {
  if (!v || typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
