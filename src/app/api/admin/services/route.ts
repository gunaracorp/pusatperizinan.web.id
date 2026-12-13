import { NextRequest, NextResponse, after } from "next/server";
import { SITE_URL } from "@/lib/site";
import { submitIndexNow, markPinged } from "@/lib/seo-ping-core.mjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import {
  ensureUniqueServiceSlug,
  getAllCmsServices,
  getAllServiceCategories,
  sanitizeFaqArray,
  sanitizeStringArray,
  writeAudit,
  diffServices,
} from "@/lib/content-cms";
import { normalizeSlug } from "../posts/helpers";
import { collidesWithStaticLayanan } from "@/lib/layanan-static-slugs";
import { pingMainRevalidate } from "@/lib/site-sync";

// ============================================================
// PP CONTENT OS — API Layanan CMS (Tahap 1, v1.43.0)
// GET  /api/admin/services — daftar layanan + kategori + statistik
// POST /api/admin/services — buat layanan baru (audit + riwayat harga)
// Terbit → revalidatePath /layanan + ping IndexNow via after().
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — sesuai
// NAV UI: OWNER/ADMIN/EDITOR/CATALOG (modul Layanan CMS).
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "EDITOR", "CATALOG"] as const;

function intOrNull(v: unknown): number | null | "INVALID" {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return "INVALID";
  return Math.floor(n);
}

export async function GET() {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const [services, categories] = await Promise.all([
      getAllCmsServices(),
      getAllServiceCategories(),
    ]);
    return NextResponse.json({
      success: true,
      data: {
        services,
        categories,
        stats: {
          total: services.length,
          published: services.filter((s) => s.status === "PUBLISHED").length,
          draft: services.filter((s) => s.status === "DRAFT").length,
          archived: services.filter((s) => s.status === "ARCHIVED").length,
        },
      },
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat layanan" },
      { status: 500 }
    );
  }
}

/** Payload POST/PATCH → data Prisma tervalidasi (tanpa field tak dikenal). */
function buildServiceData(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim();
  const summary = String(body.summary ?? "").trim();
  if (!title) return { error: "Judul wajib diisi" as const };
  if (!summary) return { error: "Ringkasan wajib diisi" as const };

  const features = sanitizeStringArray(body.features);
  const requirements = sanitizeStringArray(body.requirements);
  const procedure = sanitizeStringArray(body.procedure);
  const faq = sanitizeFaqArray(body.faq);
  if (features === null || requirements === null || procedure === null || faq === null) {
    return { error: "Format fitur/syarat/proses/FAQ tidak valid" as const };
  }

  const priceFrom = intOrNull(body.priceFrom);
  if (priceFrom === "INVALID") return { error: "priceFrom tidak valid" as const };
  const promoPrice = intOrNull(body.promoPrice);
  if (promoPrice === "INVALID") return { error: "promoPrice tidak valid" as const };
  if (
    typeof priceFrom === "number" &&
    typeof promoPrice === "number" &&
    promoPrice >= priceFrom
  ) {
    return { error: "Harga promo harus lebih kecil dari harga normal" as const };
  }

  const status = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(String(body.status))
    ? String(body.status)
    : "DRAFT";

  let promoUntil: Date | null = null;
  if (typeof body.promoUntil === "string" && body.promoUntil.trim()) {
    const d = new Date(body.promoUntil);
    if (isNaN(d.getTime())) return { error: "promoUntil tidak valid" as const };
    promoUntil = d;
  }

  return {
    data: {
      title: title.slice(0, 200),
      subtitle: String(body.subtitle ?? "").trim().slice(0, 200) || null,
      summary: summary.slice(0, 500),
      description: String(body.description ?? "").trim().slice(0, 20000) || null,
      features: JSON.stringify(features),
      requirements: JSON.stringify(requirements),
      procedure: JSON.stringify(procedure),
      faq: JSON.stringify(faq),
      timeline: String(body.timeline ?? "").trim().slice(0, 120) || null,
      authority: String(body.authority ?? "").trim().slice(0, 120) || null,
      priceFrom: priceFrom ?? null,
      promoPrice: promoPrice ?? null,
      promoUntil,
      ctaText: String(body.ctaText ?? "").trim().slice(0, 60) || "Konsultasi Sekarang",
      ctaAnchor: String(body.ctaAnchor ?? "").trim().startsWith("#")
        ? String(body.ctaAnchor).trim().slice(0, 60)
        : "#konsultasi",
      metaTitle: String(body.metaTitle ?? "").trim().slice(0, 70) || null,
      metaDescription: String(body.metaDescription ?? "").trim().slice(0, 170) || null,
      keywords: String(body.keywords ?? "").trim().slice(0, 300) || null,
      noindex: Boolean(body.noindex),
      status,
      featured: Boolean(body.featured),
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.floor(Number(body.sortOrder)) : 0,
    },
  };
}

export async function POST(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  // Task 78 (v1.3.0): gate role tulis — MANAGER/KARYAWAN/SEO ditolak 403.
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan membuat layanan.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json();
    const built = buildServiceData(body);
    if ("error" in built) {
      return NextResponse.json({ success: false, error: built.error }, { status: 400 });
    }
    const data = built.data;

    // categoryId opsional — wajib kategori yang benar-benar ada
    let categoryId: string | null = null;
    if (typeof body.categoryId === "string" && body.categoryId.trim()) {
      const cat = await db.serviceCategory.findUnique({ where: { id: body.categoryId.trim() } });
      if (!cat) {
        return NextResponse.json({ success: false, error: "Kategori tidak ditemukan" }, { status: 400 });
      }
      categoryId = body.categoryId.trim();
    }

    const slug = await ensureUniqueServiceSlug(
      normalizeSlug(String(body.slug ?? "") || String(body.title ?? ""))
    );
    // Proteksi URL terindeks (mandat #4): slug CMS tidak boleh menabrak
    // halaman statis /layanan — tolak dengan pesan jelas, BUKAN menimpa.
    if (collidesWithStaticLayanan(slug)) {
      return NextResponse.json(
        { success: false, error: `Slug "${slug}" sudah dipakai halaman layanan statis situs. Pilih slug lain agar URL terindeks Google tidak berubah.` },
        { status: 409 }
      );
    }
    const status = data.status;
    const row = await db.service.create({
      data: {
        ...data,
        slug,
        categoryId,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      } as any,
    });

    // Riwayat harga awal (mandat C — riwayat perubahan sejak lahir)
    if (data.priceFrom !== null && data.priceFrom !== undefined) {
      try {
        await db.servicePrice.create({
          data: {
            serviceId: String((row as any).id),
            normalPrice: data.priceFrom,
            promoPrice: data.promoPrice ?? null,
            promoUntil: data.promoUntil,
            note: "Harga awal saat layanan dibuat",
          } as any,
        });
      } catch {
        // riwayat harga best-effort
      }
    }

    await writeAudit({
      action: status === "PUBLISHED" ? "PUBLISH" : "CREATE",
      entity: "Service",
      entityId: String((row as any).id),
      summary: `Layanan "${data.title}" (${slug}) dibuat status ${status}`,
      diff: diffServices({}, { ...data, slug }),
      ip: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });

    // Cache & SEO: publish → revalidate lokal + webhook situs publik (Task 75)
    if (status === "PUBLISHED") {
      try {
        revalidatePath("/layanan");
        revalidatePath(`/layanan/${slug}`);
      } catch {
        // revalidate best-effort (dev)
      }
      pingMainRevalidate(["/layanan", `/layanan/${slug}`]);
      // SEO auto-ping: ikut pola /api/admin/posts — non-blocking via after()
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
          // ping gagal — terbit tetap sukses; cron harian (auto-ping) mengejar
        }
      });
    }

    return NextResponse.json({ success: true, data: { id: (row as any).id, slug } }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal membuat layanan" },
      { status: 500 }
    );
  }
}
