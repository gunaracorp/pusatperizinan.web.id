import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import { AUDIT_ACTIONS } from "@/lib/admin/tools";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET /api/admin/audit (Task 122, v1.6.0)
// JEJAK AUDIT — bahan tab "Jejak Audit" (padanan Timeline + Data
// Tables AdminLTE v4). Membaca tabel AuditLog yang ditulis setiap
// aksi admin (writeAudit). Hanya-baca.
// ?action=&entity=&actor=&q=&limit=  (limit 1–200, default 50)
// Akses: OWNER/ADMIN/MANAGER (berisi alamat IP & jejak aksi staf).
// ============================================================

export async function GET(req: NextRequest) {
  const store = await cookies();
  const me = await verifyToken(store.get(ADMIN_COOKIE)?.value);
  if (!me) return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  if (!hasRole(me, ["OWNER", "ADMIN", "MANAGER"])) {
    return NextResponse.json({ success: false, error: "Peran Anda tidak berhak melihat jejak audit." }, { status: 403 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const action = String(sp.get("action") ?? "").slice(0, 20);
    const entity = String(sp.get("entity") ?? "").slice(0, 60);
    const actor = String(sp.get("actor") ?? "").slice(0, 120);
    const q = String(sp.get("q") ?? "").trim().slice(0, 80);
    const limit = Math.max(1, Math.min(200, Number(sp.get("limit")) || 50));

    const where: Record<string, unknown> = {};
    if ((AUDIT_ACTIONS as readonly string[]).includes(action)) where.action = action;
    if (entity) where.entity = entity;
    if (actor) where.actor = actor;
    if (q) where.OR = [{ summary: { contains: q } }, { entityId: { contains: q } }, { actor: { contains: q } }];

    const [rows, total, recent] = await Promise.all([
      db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: limit }),
      db.auditLog.count({ where }),
      db.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 1000,
        select: { action: true, entity: true, actor: true },
      }),
    ]);

    const uniq = (values: unknown[]) => Array.from(new Set(values.map((v) => String(v ?? "")).filter(Boolean))).sort((a, b) => a.localeCompare(b, "id"));

    return NextResponse.json({
      success: true,
      data: {
        rows: rows.map((r) => ({
          id: String(r.id),
          actor: String(r.actor ?? "admin"),
          action: String(r.action ?? ""),
          entity: String(r.entity ?? ""),
          entityId: r.entityId === null ? null : String(r.entityId),
          summary: r.summary === null ? null : String(r.summary),
          diff: r.diff === null || r.diff === undefined ? null : String(r.diff).slice(0, 400),
          ip: r.ip === null || r.ip === undefined ? null : String(r.ip),
          userAgent: r.userAgent === null || r.userAgent === undefined ? null : String(r.userAgent).slice(0, 120),
          createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt ?? ""),
        })),
        total,
        limit,
        filters: {
          actions: uniq(recent.map((r) => r.action)),
          entities: uniq(recent.map((r) => r.entity)),
          actors: uniq(recent.map((r) => r.actor)),
        },
        me: { email: me.email, role: me.role },
      },
    });
  } catch (e) {
    console.error("[admin/audit] GET error:", e);
    return NextResponse.json({ success: false, error: "Kesalahan server" }, { status: 500 });
  }
}
