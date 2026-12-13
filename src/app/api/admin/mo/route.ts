import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import { getMoRegister, MO_ROLE_WRITE } from "@/lib/mo-registers";
import { writeAudit } from "@/lib/content-cms";

// ============================================================
// PUSATPERIZINAN.WEB.ID — /api/admin/mo (Task 75, Master Operations)
// CRUD generik 17 register operasional (tabel MoEntry, data JSON
// per register dengan schema di mo-registers.ts).
// GET    ?register=key — daftar + statistik semua register
// POST   {register,title,data,status,tags,dueDate}   (OWNER/ADMIN/MANAGER)
// PATCH  {id,...}                                   (OWNER/ADMIN/MANAGER)
// DELETE {id}                                       (OWNER/ADMIN/MANAGER)
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

function sanitizeData(registerKey: string, raw: unknown): string | null {
  const def = getMoRegister(registerKey);
  if (!def) return null;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const allowed = new Set(def.cols.map((c) => c.key));
  const out: Record<string, string | number | null> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.has(k)) continue;
    if (v === undefined || v === null) { out[k] = null; continue; }
    if (typeof v === "string") out[k] = v.trim().slice(0, 500) || null;
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else return null;
  }
  return JSON.stringify(out);
}

const STATUS_VALUES = ["AKTIF", "SELESAI", "BATAL", "ARSIP"];

export async function GET(req: NextRequest) {
  if (!(await session())) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const register = req.nextUrl.searchParams.get("register") || "";
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    if (register) {
      const rows = await db.moEntry.findMany({
        where: { register },
        orderBy: [{ updatedAt: "desc" }],
        take: 300,
      });
      return NextResponse.json({ success: true, data: { rows, register } });
    }
    // statistik semua register
    const [byRegister, byStatus] = await Promise.all([
      db.moEntry.groupBy({ by: ["register"], _count: { _all: true } } as any),
      db.moEntry.groupBy({ by: ["register", "status"], _count: { _all: true } } as any),
    ]);
    const counts: Record<string, number> = {};
    for (const r of byRegister as any[]) counts[r.register] = r._count?._all ?? 0;
    const statusBy: Record<string, Record<string, number>> = {};
    for (const r of byStatus as any[]) {
      statusBy[r.register] = statusBy[r.register] ?? {};
      statusBy[r.register][r.status] = r._count?._all ?? 0;
    }
    void q;
    return NextResponse.json({ success: true, data: { counts, statusBy } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat register" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const me = await session();
  if (!hasRole(me, MO_ROLE_WRITE)) {
    return NextResponse.json({ success: false, error: "Role Anda tidak diizinkan menulis register." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const register = String(body.register ?? "");
    const title = String(body.title ?? "").trim();
    if (!title) return NextResponse.json({ success: false, error: "Kolom utama wajib diisi." }, { status: 400 });
    const data = sanitizeData(register, body.data);
    if (data === null) return NextResponse.json({ success: false, error: "Format data register tidak valid." }, { status: 400 });
    const status = STATUS_VALUES.includes(String(body.status)) ? String(body.status) : "AKTIF";
    let tags = "[]";
    if (Array.isArray(body.tags)) {
      tags = JSON.stringify(body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 10));
    }
    let dueDate: Date | null = null;
    if (typeof body.dueDate === "string" && body.dueDate.trim()) {
      const d = new Date(body.dueDate);
      if (!isNaN(d.getTime())) dueDate = d;
    }
    const row = await db.moEntry.create({
      data: { register, title: title.slice(0, 200), status, data, tags, dueDate, createdBy: me?.email ?? "admin" } as any,
    });
    await writeAudit({
      action: "CREATE",
      entity: `MoEntry:${register}`,
      entityId: String((row as any).id),
      summary: `Register ${register}: "${title}" dibuat oleh ${me?.email ?? "admin"}`,
    });
    return NextResponse.json({ success: true, data: { id: (row as any).id } }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal membuat entri" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const me = await session();
  if (!hasRole(me, MO_ROLE_WRITE)) {
    return NextResponse.json({ success: false, error: "Role Anda tidak diizinkan menulis register." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    const before = await db.moEntry.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ success: false, error: "Entri tidak ditemukan" }, { status: 404 });
    const data: Record<string, unknown> = {};
    if (typeof body.title === "string" && body.title.trim()) data.title = body.title.trim().slice(0, 200);
    if (body.status !== undefined && STATUS_VALUES.includes(String(body.status))) data.status = String(body.status);
    if (body.data !== undefined) {
      const sanitized = sanitizeData(String((before as any).register), body.data);
      if (sanitized === null) return NextResponse.json({ success: false, error: "Format data register tidak valid." }, { status: 400 });
      data.data = sanitized;
    }
    if (Array.isArray(body.tags)) {
      data.tags = JSON.stringify(body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 10));
    }
    if (body.dueDate !== undefined) {
      data.dueDate = typeof body.dueDate === "string" && body.dueDate.trim() && !isNaN(new Date(body.dueDate).getTime())
        ? new Date(body.dueDate) : null;
    }
    if (!Object.keys(data).length) return NextResponse.json({ success: false, error: "Tidak ada perubahan" }, { status: 400 });
    await db.moEntry.update({ where: { id }, data: data as any });
    await writeAudit({
      action: "UPDATE",
      entity: `MoEntry:${(before as any).register}`,
      entityId: id,
      summary: `Register ${(before as any).register}: "${(before as any).title}" diperbarui oleh ${me?.email ?? "admin"}`,
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui entri" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const me = await session();
  if (!hasRole(me, MO_ROLE_WRITE)) {
    return NextResponse.json({ success: false, error: "Role Anda tidak diizinkan menulis register." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    const before = await db.moEntry.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ success: false, error: "Entri tidak ditemukan" }, { status: 404 });
    await db.moEntry.delete({ where: { id } });
    await writeAudit({
      action: "DELETE",
      entity: `MoEntry:${(before as any).register}`,
      entityId: id,
      summary: `Register ${(before as any).register}: "${(before as any).title}" dihapus oleh ${me?.email ?? "admin"}`,
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal menghapus entri" },
      { status: 500 }
    );
  }
}
