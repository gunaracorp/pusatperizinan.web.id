import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import { getAllServiceCategories, writeAudit } from "@/lib/content-cms";

// ============================================================
// PP CONTENT OS — API Kategori Layanan CMS (Tahap 1, v1.43.0)
// GET   /api/admin/service-categories — daftar kategori
// POST  /api/admin/service-categories — buat kategori
// PATCH /api/admin/service-categories — ubah kategori (id + field)
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — sesuai
// NAV UI: OWNER/ADMIN/EDITOR/CATALOG (modul Layanan CMS).
const WRITE_ROLES = ["OWNER", "ADMIN", "EDITOR", "CATALOG"] as const;

function normalizeCategorySlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
}

async function uniqueCategorySlug(base: string): Promise<string> {
  let candidate = base || "kategori";
  let n = 2;
  while (true) {
    const exists = await db.serviceCategory.findUnique({ where: { slug: candidate } });
    if (!exists) return candidate;
    candidate = `${base}-${n}`;
    n += 1;
  }
}

export async function GET() {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const categories = await getAllServiceCategories();
    return NextResponse.json({ success: true, data: { categories } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat kategori" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan membuat kategori.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json({ success: false, error: "Nama kategori wajib diisi" }, { status: 400 });
    }
    const slug = await uniqueCategorySlug(
      normalizeCategorySlug(String(body.slug ?? "") || name)
    );
    const row = await db.serviceCategory.create({
      data: {
        name: name.slice(0, 120),
        slug,
        description: String(body.description ?? "").trim().slice(0, 500) || null,
        icon: /^[\w-]+$/.test(String(body.icon ?? "")) ? String(body.icon).slice(0, 40) : null,
        sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.floor(Number(body.sortOrder)) : 0,
        isActive: body.isActive === undefined ? true : Boolean(body.isActive),
      } as any,
    });
    await writeAudit({
      action: "CREATE",
      entity: "ServiceCategory",
      entityId: String((row as any).id),
      summary: `Kategori layanan "${name}" (${slug}) dibuat`,
      ip: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });
    try {
      revalidatePath("/layanan");
    } catch {
      // best-effort
    }
    return NextResponse.json(
      { success: true, data: { id: (row as any).id, slug } },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal membuat kategori" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah kategori.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "id wajib diisi" }, { status: 400 });
    }
    const before = await db.serviceCategory.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ success: false, error: "Kategori tidak ditemukan" }, { status: 404 });
    }
    const data: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim().slice(0, 120);
    if (body.description !== undefined) {
      data.description = typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 500)
        : null;
    }
    if (body.icon !== undefined) {
      data.icon = typeof body.icon === "string" && /^[\w-]+$/.test(body.icon) ? body.icon.slice(0, 40) : null;
    }
    if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) {
      data.sortOrder = Math.floor(Number(body.sortOrder));
    }
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (typeof body.slug === "string" && body.slug.trim()) {
      data.slug = normalizeCategorySlug(body.slug);
    }
    const updated = await db.serviceCategory.update({ where: { id }, data: data as any });
    await writeAudit({
      action: "UPDATE",
      entity: "ServiceCategory",
      entityId: id,
      summary: `Kategori layanan "${(updated as any).name}" diperbarui`,
      ip: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });
    try {
      revalidatePath("/layanan");
    } catch {
      // best-effort
    }
    return NextResponse.json({ success: true, data: { id } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui kategori" },
      { status: 500 }
    );
  }
}
