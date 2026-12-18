import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// ERP — Modul HRIS & Organisasi (ROADMAP-99 langkah 100, Task 100)
// GET   /api/admin/hris — ringkasan + daftar karyawan (search/filter)
// POST  /api/admin/hris — tambah karyawan
// PATCH /api/admin/hris — update karyawan (status/kontrak/jabatan/dll)
//
// Patuh UU 13/2003 (Ketenagakerjaan) + UU PDP 27/2022: NIK & NPWP
// diperlakukan sebagai data pribadi sensitif — SELALU tersamar di
// seluruh respons API (4 karakter pertama + ****), tidak pernah
// dikirim utuh ke client. Akses tulis ber-gate RBAC server-side
// (OWNER/ADMIN/MANAGER — sesuai NAV UI modul HRIS, pola Task 78).
// Tiap tulis → AuditLog (mandat PP Content OS #9).
// ============================================================

const STATUSES = ["AKTIF", "CUTI", "RESIGN", "PENSIONED", "TERMINATED"];
const EMPLOYMENT = ["PKWT", "PKWTT", "PERCOBAAN", "MAGANG", "PROYEK"];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

/** Samarkan data pribadi sensitif (UU PDP) — nilai utuh tak pernah keluar dari server. */
function maskSensitive(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = String(v).trim();
  if (!t) return null;
  return t.length <= 4 ? "****" : `${t.slice(0, 4)}****`;
}

function audit(
  me: { email?: string; name?: string } | null,
  action: string,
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
        entity: "Employee",
        entityId,
        summary: summary.slice(0, 400),
        ip: req.headers.get("x-forwarded-for") ?? null,
        userAgent: (req.headers.get("user-agent") ?? "").slice(0, 200),
      },
    })
    .catch((e) => console.error("[hris] audit gagal:", e));
}

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("query")?.trim() || "";
    const status = sp.get("status") || "";
    const division = sp.get("division") || "";
    const page = Math.max(1, Number(sp.get("page") || 1));
    const perPage = Math.min(100, Math.max(1, Number(sp.get("perPage") || 20)));

    const where = {
      ...(q && {
        OR: [
          { fullName: { contains: q } },
          { employeeNo: { contains: q } },
          { position: { contains: q } },
          { division: { contains: q } },
        ],
      }),
      ...(status && STATUSES.includes(status) ? { status } : {}),
      ...(division ? { division } : {}),
    };

    const now = new Date();
    const in30 = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0));

    const [total, rows, aktif, cutiHariIni, kontrakHabis, absensiHariIni, pendingCuti] = await Promise.all([
      db.employee.count({ where }),
      db.employee.findMany({
        where,
        orderBy: [{ status: "asc" }, { fullName: "asc" }],
        take: perPage,
        skip: (page - 1) * perPage,
      }),
      db.employee.count({ where: { status: "AKTIF" } }),
      db.leaveRequest.count({
        where: { status: "APPROVED", startDate: { lte: todayStart }, endDate: { gte: todayStart } },
      }),
      db.employee.count({
        where: { status: "AKTIF", contractEnd: { not: null, lte: in30 } },
      }),
      db.attendanceRecord.count({ where: { date: { gte: todayStart, lt: new Date(todayStart.getTime() + 86_400_000) } } }),
      db.leaveRequest.count({ where: { status: "PENDING" } }),
    ]);

    // PDP: NIK/NPWP utuh tak pernah keluar dari server — selalu tersamar
    const employees = rows.map((r) => ({
      id: r.id,
      employeeNo: r.employeeNo,
      fullName: r.fullName,
      nikMasked: maskSensitive(r.nik),
      npwpMasked: maskSensitive(r.npwp),
      email: r.email,
      phone: r.phone,
      position: r.position,
      division: r.division,
      employmentStatus: r.employmentStatus,
      contractStart: r.contractStart,
      contractEnd: r.contractEnd,
      joinedAt: r.joinedAt,
      salaryBase: r.salaryBase,
      status: r.status,
      notes: r.notes,
      createdAt: r.createdAt,
    }));

    const divisions = await db.employee.findMany({
      distinct: ["division"],
      select: { division: true },
      orderBy: { division: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: {
        rows: employees,
        total,
        page,
        perPage,
        pages: Math.max(1, Math.ceil(total / perPage)),
        stats: { aktif, cutiHariIni, kontrakHabis, absensiHariIni, pendingCuti, total },
        divisions: divisions.map((d) => d.division),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat HRIS" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan menambah karyawan.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const fullName = String(b.fullName ?? "").trim();
    const position = String(b.position ?? "").trim();
    if (!fullName || !position) {
      return NextResponse.json(
        { success: false, error: "Nama lengkap dan jabatan wajib diisi." },
        { status: 400 }
      );
    }
    const employeeNo = String(b.employeeNo ?? "").trim() || await generateEmployeeNo();
    const exists = await db.employee.findUnique({ where: { employeeNo } });
    if (exists) {
      return NextResponse.json(
        { success: false, error: `Nomor induk ${employeeNo} sudah dipakai.` },
        { status: 409 }
      );
    }
    const row = await db.employee.create({
      data: {
        employeeNo,
        fullName,
        nik: strOrNull(b.nik),
        npwp: strOrNull(b.npwp),
        email: strOrNull(b.email),
        phone: strOrNull(b.phone),
        address: strOrNull(b.address),
        birthDate: dateOrNull(b.birthDate),
        gender: strOrNull(b.gender),
        position,
        division: String(b.division ?? "Umum").trim() || "Umum",
        employmentStatus: EMPLOYMENT.includes(String(b.employmentStatus)) ? String(b.employmentStatus) : "PKWT",
        contractStart: dateOrNull(b.contractStart),
        contractEnd: dateOrNull(b.contractEnd),
        joinedAt: dateOrNull(b.joinedAt) ?? new Date(),
        salaryBase: intOrNull(b.salaryBase),
        bankAccount: strOrNull(b.bankAccount),
        status: STATUSES.includes(String(b.status)) ? String(b.status) : "AKTIF",
        notes: strOrNull(b.notes),
        createdBy: me.email ?? me.name ?? "admin",
      },
    });
    audit(me, "CREATE", row.id, `Karyawan baru: ${row.fullName} (${row.employeeNo}) — ${row.position}/${row.division}`, req);
    return NextResponse.json({ success: true, data: { id: row.id, employeeNo: row.employeeNo } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal menambah karyawan" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah data karyawan.` },
      { status: 403 }
    );
  }
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const id = String(b.id ?? "");
    if (!id) return NextResponse.json({ success: false, error: "id wajib" }, { status: 400 });
    const before = await db.employee.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ success: false, error: "Karyawan tidak ditemukan" }, { status: 404 });

    const data: Record<string, unknown> = {};
    if (typeof b.fullName === "string" && b.fullName.trim()) data.fullName = b.fullName.trim();
    if (typeof b.position === "string" && b.position.trim()) data.position = b.position.trim();
    if (typeof b.division === "string" && b.division.trim()) data.division = b.division.trim();
    if (typeof b.status === "string" && STATUSES.includes(b.status)) data.status = b.status;
    if (typeof b.employmentStatus === "string" && EMPLOYMENT.includes(b.employmentStatus)) data.employmentStatus = b.employmentStatus;
    if ("nik" in b) data.nik = strOrNull(b.nik);
    if ("npwp" in b) data.npwp = strOrNull(b.npwp);
    if ("email" in b) data.email = strOrNull(b.email);
    if ("phone" in b) data.phone = strOrNull(b.phone);
    if ("address" in b) data.address = strOrNull(b.address);
    if ("birthDate" in b) data.birthDate = dateOrNull(b.birthDate);
    if ("gender" in b) data.gender = strOrNull(b.gender);
    if ("contractStart" in b) data.contractStart = dateOrNull(b.contractStart);
    if ("contractEnd" in b) data.contractEnd = dateOrNull(b.contractEnd);
    if ("joinedAt" in b) data.joinedAt = dateOrNull(b.joinedAt);
    if ("salaryBase" in b) data.salaryBase = intOrNull(b.salaryBase);
    if ("bankAccount" in b) data.bankAccount = strOrNull(b.bankAccount);
    if ("notes" in b) data.notes = strOrNull(b.notes);

    const row = await db.employee.update({ where: { id }, data });
    const changed = Object.keys(data)
      .map((k) => `${k}: ${JSON.stringify((before as Record<string, unknown>)[k] ?? null)} → ${JSON.stringify(data[k] ?? null)}`)
      .join("; ");
    audit(me, "UPDATE", id, `Update karyawan ${row.fullName} (${row.employeeNo}): ${changed.slice(0, 300)}`, req);
    return NextResponse.json({ success: true, data: { id: row.id } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal mengubah karyawan" },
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
function intOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
async function generateEmployeeNo(): Promise<string> {
  const year = new Date().getUTCFullYear();
  const count = await db.employee.count();
  return `PPZ-${year}-${String(count + 1).padStart(3, "0")}`;
}
