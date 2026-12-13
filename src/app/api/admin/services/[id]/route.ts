import { NextRequest, NextResponse, after } from "next/server";
import { SITE_URL } from "@/lib/site";
import { submitIndexNow, markPinged } from "@/lib/seo-ping-core.mjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import {
  ensureUniqueServiceSlug,
  getCmsServiceById,
  sanitizeStringArray,
  sanitizeFaqArray,
  writeAudit,
  writeRevision,
  diffServices,
} from "@/lib/content-cms";
import { collidesWithStaticLayanan } from "@/lib/layanan-static-slugs";
import { pingMainRevalidate } from "@/lib/site-sync";

// ============================================================
// PP CONTENT OS — API Layanan CMS per-ID (Tahap 1, v1.43.0)
// GET    /api/admin/services/[id] — detail + riwayat revisi + riwayat harga
// PATCH  /api/admin/services/[id] — update (snapshot revisi SEBELUM ubah +
//        audit diff + riwayat harga bila berubah + revalidate + ping)
// DELETE /api/admin/services/[id] — arsipkan snapshot lalu hapus (audit)
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — sesuai
// NAV UI: OWNER/ADMIN/EDITOR/CATALOG (modul Layanan CMS).
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "EDITOR", "CATALOG"] as const;

function clientMeta(req: NextRequest) {
  return { ip: req.headers.get("x-forwarded-for"), userAgent: req.headers.get("user-agent") };
}

/** Publish/unpublish → revalidate lokal + webhook ke situs publik
 * pusatperizinan.com (saling terhubung — Task 75) + best-effort */
function revalidateService(slug: string) {
  try {
    revalidatePath("/layanan");
    revalidatePath(`/layanan/${slug}`);
  } catch {
    // dev / best-effort
  }
  pingMainRevalidate(["/layanan", `/layanan/${slug}`]);
}

function pingService(slug: string) {
  after(async () => {
    try {
      const pingUrls = [`${SITE_URL}/layanan/${slug}`, `${SITE_URL}/layanan`];
      const key = process.env.INDEXNOW_KEY || "";
      const res = await submitIndexNow(pingUrls, {
        key,
        host: new URL(SITE_URL).host,
        keyLocation: `${SITE_URL}/${key}.txt`,
      });
      if (res.ok) markPinged(process.cwd(), pingUrls);
    } catch {
      // ping gagal — cron harian (auto-ping) mengejar
    }
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  const { id } = await params;
  try {
    const service = await getCmsServiceById(id);
    if (!service) {
      return NextResponse.json({ success: false, error: "Layanan tidak ditemukan" }, { status: 404 });
    }
    let revisions: { id: string; createdAt: string; note: string | null }[] = [];
    let prices: unknown[] = [];
    try {
      const revRows = await db.contentRevision.findMany({
        where: { entity: "Service", entityId: id },
        orderBy: [{ createdAt: "desc" }],
        take: 20,
        select: { id: true, createdAt: true, note: true },
      });
      revisions = (revRows as any[]).map((r) => ({
        id: r.id,
        createdAt: new Date(r.createdAt as any).toISOString(),
        note: r.note ?? null,
      }));
    } catch {
      // riwayat best-effort
    }
    try {
      prices = await db.servicePrice.findMany({
        where: { serviceId: id },
        orderBy: [{ effectiveFrom: "desc" }],
        take: 20,
      });
    } catch {
      // riwayat harga best-effort
    }
    return NextResponse.json({ success: true, data: { service, revisions, prices } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat layanan" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — perubahan layanan langsung tampil
  // di situs publik (webhook revalidate); role di luar daftar ditolak 403.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah layanan.` },
      { status: 403 }
    );
  }
  const { id } = await params;
  try {
    const before = await db.service.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ success: false, error: "Layanan tidak ditemukan" }, { status: 404 });
    }
    const body = await req.json();

    // Revisi SEBELUM perubahan — snapshot baris lama utuh (rollback Tahap 3)
    await writeRevision("Service", id, before, `Snapshot otomatis sebelum update`, "admin");

    // Slug: hanya bila dikirim & berubah — cek unik
    let slug = String((before as any).slug);
    if (typeof body.slug === "string" && body.slug.trim()) {
      const newSlug = await ensureUniqueServiceSlug(
        body.slug.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 90),
        id
      );
      // Proteksi URL terindeks (mandat #4): tolak slug yang menabrak statis
      if (newSlug !== slug && collidesWithStaticLayanan(newSlug)) {
        return NextResponse.json(
          { success: false, error: `Slug "${newSlug}" sudah dipakai halaman layanan statis situs. Pilih slug lain agar URL terindeks Google tidak berubah.` },
          { status: 409 }
        );
      }
      if (newSlug !== slug) slug = newSlug;
    }

    // Bidang teks opsional: hanya diubah bila dikirim (partial update)
    const str = (v: unknown, max: number): string | undefined =>
      typeof v === "string" ? v.trim().slice(0, max) : undefined;
    const strNull = (v: unknown, max: number): string | null | undefined =>
      typeof v === "string" ? (v.trim() ? v.trim().slice(0, max) : null) : undefined;

    const data: Record<string, unknown> = { slug };
    const title = str(body.title, 200);
    if (title !== undefined) data.title = title || (before as any).title;
    const summary = str(body.summary, 500);
    if (summary !== undefined) data.summary = summary || (before as any).summary;
    const subtitle = strNull(body.subtitle, 200);
    if (subtitle !== undefined) data.subtitle = subtitle;
    const description = strNull(body.description, 20000);
    if (description !== undefined) data.description = description;
    const timeline = strNull(body.timeline, 120);
    if (timeline !== undefined) data.timeline = timeline;
    const authority = strNull(body.authority, 120);
    if (authority !== undefined) data.authority = authority;
    const ctaText = str(body.ctaText, 60);
    if (ctaText) data.ctaText = ctaText;
    const ctaAnchor = str(body.ctaAnchor, 60);
    if (ctaAnchor && ctaAnchor.startsWith("#")) data.ctaAnchor = ctaAnchor;
    const metaTitle = strNull(body.metaTitle, 70);
    if (metaTitle !== undefined) data.metaTitle = metaTitle;
    const metaDescription = strNull(body.metaDescription, 170);
    if (metaDescription !== undefined) data.metaDescription = metaDescription;
    const keywords = strNull(body.keywords, 300);
    if (keywords !== undefined) data.keywords = keywords;

    // Array JSON — bila dikirim, wajib valid (server-side sanitize)
    const arrays: Array<[string, unknown, (v: unknown) => string | null]> = [
      ["features", body.features, (v) => sanitizeStringArray(v) === null ? null : JSON.stringify(sanitizeStringArray(v))],
      ["requirements", body.requirements, (v) => sanitizeStringArray(v) === null ? null : JSON.stringify(sanitizeStringArray(v))],
      ["procedure", body.procedure, (v) => sanitizeStringArray(v) === null ? null : JSON.stringify(sanitizeStringArray(v))],
      ["faq", body.faq, (v) => sanitizeFaqArray(v) === null ? null : JSON.stringify(sanitizeFaqArray(v))],
    ];
    for (const [field, value, toJson] of arrays) {
      if (value === undefined) continue;
      const json = toJson(value);
      if (json === null) {
        return NextResponse.json({ success: false, error: `Format ${field} tidak valid` }, { status: 400 });
      }
      data[field] = json;
    }

    // Angka & tanggal
    const intOrNull = (v: unknown): number | null | "INVALID" => {
      if (v === undefined || v === null || v === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) return "INVALID";
      return Math.floor(n);
    };
    let priceFrom = typeof body.priceFrom === "undefined" ? undefined : intOrNull(body.priceFrom);
    if (priceFrom === "INVALID") return NextResponse.json({ success: false, error: "priceFrom tidak valid" }, { status: 400 });
    let promoPrice = typeof body.promoPrice === "undefined" ? undefined : intOrNull(body.promoPrice);
    if (promoPrice === "INVALID") return NextResponse.json({ success: false, error: "promoPrice tidak valid" }, { status: 400 });
    if (
      typeof priceFrom === "number" &&
      typeof promoPrice === "number" &&
      promoPrice >= priceFrom
    ) {
      return NextResponse.json({ success: false, error: "Harga promo harus lebih kecil dari harga normal" }, { status: 400 });
    }
    if (priceFrom !== undefined) data.priceFrom = priceFrom;
    if (promoPrice !== undefined) data.promoPrice = promoPrice;
    if (body.promoUntil !== undefined) {
      if (typeof body.promoUntil === "string" && body.promoUntil.trim()) {
        const d = new Date(body.promoUntil);
        if (isNaN(d.getTime())) return NextResponse.json({ success: false, error: "promoUntil tidak valid" }, { status: 400 });
        data.promoUntil = d;
      } else {
        data.promoUntil = null;
      }
    }

    // Status, flag, kategori
    if (body.status !== undefined) {
      if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(String(body.status))) {
        return NextResponse.json({ success: false, error: "status tidak valid" }, { status: 400 });
      }
      data.status = String(body.status);
      if (body.status === "PUBLISHED" && !(before as any).publishedAt) {
        data.publishedAt = new Date();
      }
    }
    if (body.featured !== undefined) data.featured = Boolean(body.featured);
    if (body.noindex !== undefined) data.noindex = Boolean(body.noindex);
    if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) {
      data.sortOrder = Math.floor(Number(body.sortOrder));
    }
    if (body.categoryId !== undefined) {
      if (body.categoryId === null || body.categoryId === "") {
        data.categoryId = null;
      } else if (typeof body.categoryId === "string") {
        const cat = await db.serviceCategory.findUnique({ where: { id: body.categoryId } });
        if (!cat) {
          return NextResponse.json({ success: false, error: "Kategori tidak ditemukan" }, { status: 400 });
        }
        data.categoryId = body.categoryId;
      }
    }

    const updated = await db.service.update({ where: { id }, data: data as any });

    // Riwayat harga (mandat C): bila harga berubah → baris lama SUPERSEDED + baris ACTIVE baru
    const priceChanged =
      (priceFrom !== undefined && (priceFrom ?? null) !== (before as any).priceFrom) ||
      (promoPrice !== undefined && (promoPrice ?? null) !== (before as any).promoPrice);
    if (priceChanged && (updated as any).priceFrom != null) {
      try {
        await db.servicePrice.updateMany({
          where: { serviceId: id, status: "ACTIVE" },
          data: { status: "SUPERSEDED" },
        });
        await db.servicePrice.create({
          data: {
            serviceId: id,
            normalPrice: (updated as any).priceFrom,
            promoPrice: (updated as any).promoPrice ?? null,
            promoUntil: (updated as any).promoUntil ?? null,
            note: str(body.priceNote, 300) || "Perubahan harga via Mission Control",
          } as any,
        });
      } catch {
        // riwayat harga best-effort
      }
    }

    const meta = clientMeta(req);
    await writeAudit({
      action: (data.status === "PUBLISHED" && (before as any).status !== "PUBLISHED") ? "PUBLISH"
        : (data.status && data.status !== "PUBLISHED" && (before as any).status === "PUBLISHED") ? "UNPUBLISH"
        : "UPDATE",
      entity: "Service",
      entityId: id,
      summary: `Layanan "${(updated as any).title}" (${slug}) diperbarui`,
      diff: diffServices(before as any, { ...(before as any), ...data } as any),
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    revalidateService(slug);
    if ((updated as any).status === "PUBLISHED" && !(updated as any).noindex) {
      pingService(slug);
    }

    return NextResponse.json({ success: true, data: { id, slug, status: (updated as any).status } });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui layanan" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — penghapusan layanan = aksi destruktif
  // (masih disnapshot dulu); role di luar daftar ditolak 403.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan menghapus layanan.` },
      { status: 403 }
    );
  }
  const { id } = await params;
  try {
    const before = await db.service.findUnique({ where: { id } });
    if (!before) {
      return NextResponse.json({ success: false, error: "Layanan tidak ditemukan" }, { status: 404 });
    }
    // Snapshot terakhir sebelum hapus — data tidak pernah hilang tanpa jejak
    await writeRevision("Service", id, before, "Snapshot sebelum penghapusan", "admin");
    await db.service.delete({ where: { id } });
    const meta = clientMeta(req);
    await writeAudit({
      action: "DELETE",
      entity: "Service",
      entityId: id,
      summary: `Layanan "${(before as any).title}" (${(before as any).slug}) dihapus`,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    revalidateService(String((before as any).slug));
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal menghapus layanan" },
      { status: 500 }
    );
  }
}
