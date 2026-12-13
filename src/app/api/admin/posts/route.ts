import { NextRequest, NextResponse, after } from "next/server";
import { SITE_URL } from "@/lib/site";
import { submitIndexNow, markPinged } from "@/lib/seo-ping-core.mjs";
import { pingMainRevalidate } from "@/lib/site-sync";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import {
  getAllCmsPosts,
  ensureUniqueSlug,
  rowToCmsPost,
} from "@/lib/blog-cms";
import { normalizeSlug, sanitizeFaq, sanitizeSections } from "./helpers";

// ============================================================
// GET  /api/admin/posts — daftar seluruh post CMS (+ draft)
// POST /api/admin/posts — buat post baru
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — sesuai
// NAV UI: OWNER/ADMIN/EDITOR/SEO (modul Konten & SEO — blog).
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "EDITOR", "SEO"] as const;

export async function GET() {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const posts = await getAllCmsPosts();
    return NextResponse.json({
      success: true,
      data: {
        posts,
        stats: {
          total: posts.length,
          published: posts.filter((p) => p.status === "PUBLISHED").length,
          draft: posts.filter((p) => p.status === "DRAFT").length,
          noindex: posts.filter((p) => p.noindex).length,
        },
      },
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memuat post" },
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
      { success: false, error: `Role ${me.role} tidak diizinkan membuat artikel.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json();
    const title = String(body.title ?? "").trim();
    const excerpt = String(body.excerpt ?? "").trim();
    if (!title) {
      return NextResponse.json({ success: false, error: "Judul wajib diisi" }, { status: 400 });
    }
    if (!excerpt) {
      return NextResponse.json({ success: false, error: "Ringkasan wajib diisi" }, { status: 400 });
    }

    const slug = await ensureUniqueSlug(normalizeSlug(String(body.slug ?? "") || title));
    const sections = sanitizeSections(body.sections);
    if (sections === null) {
      return NextResponse.json(
        { success: false, error: "Format sections tidak valid" },
        { status: 400 }
      );
    }
    const faq = sanitizeFaq(body.faq);
    if (faq === null) {
      return NextResponse.json({ success: false, error: "Format FAQ tidak valid" }, { status: 400 });
    }

    const wordCount =
      title.split(/\s+/).length +
      excerpt.split(/\s+/).length +
      sections.split(/\s+/).length;
    const readMinutes =
      typeof body.readMinutes === "number" && body.readMinutes > 0
        ? Math.round(body.readMinutes)
        : Math.max(1, Math.round(wordCount / 200));

    const created = await db.post.create({
      data: {
        slug,
        title,
        metaTitle: String(body.metaTitle ?? "").trim() || null,
        metaDescription: String(body.metaDescription ?? "").trim() || null,
        focusKeyword: String(body.focusKeyword ?? "").trim() || null,
        keywords: String(body.keywords ?? "").trim() || null,
        category: String(body.category ?? "Panduan").trim() || "Panduan",
        excerpt,
        readMinutes,
        author: String(body.author ?? "").trim() || "Tim PusatPerizinan",
        authorRole: String(body.authorRole ?? "").trim() || "Konsultan Perizinan",
        sections,
        faq,
        cta: JSON.stringify({
          text: String(body.ctaText ?? "Konsultasi Sekarang").trim() || "Konsultasi Sekarang",
          anchor: String(body.ctaAnchor ?? "#konsultasi").trim() || "#konsultasi",
        }),
        relatedArticles: JSON.stringify(
          Array.isArray(body.relatedArticles) ? body.relatedArticles.map(String).filter(Boolean) : []
        ),
        relatedGuides: JSON.stringify(
          Array.isArray(body.relatedGuides) ? body.relatedGuides.map(String).filter(Boolean) : []
        ),
        status: body.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        noindex: Boolean(body.noindex),
      },
    });

    // SEO auto-ping: post dibuat langsung terbit → ping instan IndexNow via after() — non-blocking
    if (created.status === "PUBLISHED" && !created.noindex) {
      const pingUrls = [`${SITE_URL}/blog/${created.slug}`, `${SITE_URL}/blog`];
      after(async () => {
        try {
          const key = process.env.INDEXNOW_KEY || "";
          const res = await submitIndexNow(pingUrls, {
            key,
            host: new URL(SITE_URL).host,
            keyLocation: `${SITE_URL}/${key}.txt`,
          });
          if (res.ok) markPinged(process.cwd(), pingUrls);
        } catch {
          // ping gagal — create tetap sukses; cron harian (auto-ping) mengejar
        }
      });
    }

    // I-03 (Task 77, v1.2.0): post langsung terbit → revalidate cache situs
    // publik via webhook (dulu hanya IndexNow — cache /blog/<slug> di
    // pusatperizinan.com basi sampai ISR 300 s menangkapnya).
    if (created.status === "PUBLISHED") {
      after(() => {
        pingMainRevalidate(["/blog", `/blog/${created.slug}`]);
      });
    }

    return NextResponse.json({ success: true, data: rowToCmsPost(created) }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal membuat post" },
      { status: 500 }
    );
  }
}
