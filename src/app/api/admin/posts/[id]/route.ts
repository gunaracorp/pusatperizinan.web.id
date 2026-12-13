import { NextRequest, NextResponse, after } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import { submitIndexNow, markPinged } from "@/lib/seo-ping-core.mjs";
import { pingMainRevalidate } from "@/lib/site-sync";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import {
  getAllCmsPosts,
  ensureUniqueSlug,
  rowToCmsPost,
} from "@/lib/blog-cms";
import { syncSlotForPost } from "@/lib/editorial";
import { normalizeSlug, sanitizeFaq, sanitizeSections } from "../helpers";

// ============================================================
// GET    /api/admin/posts/[id] — detail post
// PUT    /api/admin/posts/[id] — update post
// DELETE /api/admin/posts/[id] — hapus post
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — sesuai
// NAV UI: OWNER/ADMIN/EDITOR/SEO (modul Konten & SEO — blog).
// ============================================================

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "EDITOR", "SEO"] as const;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  const { id } = await params;
  const row = await db.post.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ success: false, error: "Post tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: rowToCmsPost(row) });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengubah artikel.` },
      { status: 403 }
    );
  }
  try {
    const { id } = await params;
    const existing = await db.post.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Post tidak ditemukan" }, { status: 404 });
    }
    const body = await req.json();

    const title = String(body.title ?? "").trim();
    const excerpt = String(body.excerpt ?? "").trim();
    if (!title) {
      return NextResponse.json({ success: false, error: "Judul wajib diisi" }, { status: 400 });
    }
    if (!excerpt) {
      return NextResponse.json({ success: false, error: "Ringkasan wajib diisi" }, { status: 400 });
    }

    // Slug boleh diubah — tetap dijamin unik terhadap post lain
    const requestedSlug = normalizeSlug(String(body.slug ?? "") || title);
    const slug =
      requestedSlug === existing.slug
        ? existing.slug
        : await ensureUniqueSlug(requestedSlug, id);

    const sections = sanitizeSections(body.sections);
    if (sections === null) {
      return NextResponse.json({ success: false, error: "Format sections tidak valid" }, { status: 400 });
    }
    const faq = sanitizeFaq(body.faq);
    if (faq === null) {
      return NextResponse.json({ success: false, error: "Format FAQ tidak valid" }, { status: 400 });
    }

    const updated = await db.post.update({
      where: { id },
      data: {
        slug,
        title,
        metaTitle: String(body.metaTitle ?? "").trim() || null,
        metaDescription: String(body.metaDescription ?? "").trim() || null,
        focusKeyword: String(body.focusKeyword ?? "").trim() || null,
        keywords: String(body.keywords ?? "").trim() || null,
        category: String(body.category ?? existing.category).trim() || existing.category,
        excerpt,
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

    // Kalender editorial: status slot ikut status post (PUBLISHED ⇄ DRAFTED)
    try {
      await syncSlotForPost({ id: updated.id, status: updated.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT" });
    } catch {
      // kalender gagal sinkron — penyimpanan post tetap sukses
    }

    // SEO auto-ping: post terbit → ping instan IndexNow (Bing/Yandex/Seznam/...) via after() — non-blocking
    if (updated.status === "PUBLISHED" && !updated.noindex) {
      const pingUrls = [`${SITE_URL}/blog/${updated.slug}`, `${SITE_URL}/blog`];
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
          // ping gagal — terbit tetap sukses; cron harian (auto-ping) mengejar
        }
      });
    }

    // I-03 (Task 77, v1.2.0): publish / update / unpublish post → revalidate
    // cache situs publik via webhook (dulu HANYA IndexNow — halaman
    // /blog/<slug> di pusatperizinan.com bisa basi sampai ISR 300 s).
    // Selalu dikirim termasuk unpublish, agar cache halaman lama drop.
    after(() => {
      pingMainRevalidate(["/blog", `/blog/${updated.slug}`]);
    });

    return NextResponse.json({ success: true, data: rowToCmsPost(updated) });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: e instanceof Error ? e.message : "Gagal memperbarui post" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan menghapus artikel.` },
      { status: 403 }
    );
  }
  try {
    const { id } = await params;
    // I-03 (Task 77): ambil slug dulu untuk revalidate cache situs publik
    const existing = await db.post.findUnique({ where: { id }, select: { slug: true } });
    await db.post.delete({ where: { id } });
    // Kalender editorial: slot yang tadinya tertaut kembali jadi rencana
    try {
      await db.editorialSlot.updateMany({ where: { postId: id }, data: { status: "PLANNED", postId: null } });
    } catch {
      // kalender gagal sinkron — penghapusan post tetap sukses
    }
    if (existing) {
      after(() => {
        pingMainRevalidate(["/blog", `/blog/${existing.slug}`]);
      });
    }
    return NextResponse.json({ success: true, data: { id } });
  } catch {
    return NextResponse.json(
      { success: false, error: "Post tidak ditemukan / sudah terhapus" },
      { status: 404 }
    );
  }
}
