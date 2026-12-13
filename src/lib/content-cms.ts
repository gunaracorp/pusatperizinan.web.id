import { db } from "@/lib/db";

// ============================================================
// PUSATPERIZINAN.COM — Content CMS Bridge Tahap 1 (v1.43.0)
// Layanan katalog yang dikelola Mission Control → database.
// Pola identik blog-cms.ts yang terbukti: parse JSON defensif,
// DB menang untuk slug baru, konten statis repo TIDAK diganti,
// build TIDAK PERNAH crash karena DB (safe fallback kosong).
// Setiap tulis otomatis: snapshot ContentRevision + AuditLog.
// ============================================================

/** Baris mentah Service sesuai skema Prisma (field JSON masih string) */
export interface ServiceRow {
  id: string;
  slug: string;
  categoryId: string | null;
  title: string;
  subtitle: string | null;
  summary: string;
  description: string | null;
  features: string;
  requirements: string;
  procedure: string;
  faq: string;
  timeline: string | null;
  authority: string | null;
  priceFrom: number | null;
  promoPrice: number | null;
  promoUntil: Date | string | null;
  ctaText: string;
  ctaAnchor: string;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  noindex: boolean;
  status: string; // DRAFT | PUBLISHED | ARCHIVED
  featured: boolean;
  sortOrder: number;
  publishedAt: Date | string | null;
  createdBy: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/** CmsService: Service setelah JSON di-parse — bentuk yang dipakai UI & renderer */
export interface CmsService {
  id: string;
  slug: string;
  categoryId: string | null;
  categoryName: string | null;
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  features: string[];
  requirements: string[];
  procedure: string[];
  faq: { question: string; answer: string }[];
  timeline: string;
  authority: string;
  priceFrom: number | null;
  promoPrice: number | null;
  promoUntil: string | null; // ISO
  ctaText: string;
  ctaAnchor: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  noindex: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  sortOrder: number;
  publishedAt: string | null; // ISO
  createdAt: string;
  updatedAt: string;
}

/** Kategori layanan CMS setelah konversi */
export interface CmsServiceCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const v = JSON.parse(raw);
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/** Konversi nilai DateTime apa pun → string ISO, tanpa pernah melempar error
 * (jebakan Prisma 7/8 terdokumentasi di blog-cms.ts toIsoSafe). */
function toIsoSafe(v: unknown, fallback?: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) return v.toISOString();
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  if (fallback !== undefined) return toIsoSafe(fallback);
  return null;
}

/** Sanitasi JSON string[] — item non-string / kosong dibuang (server-side wajib) */
export function sanitizeStringArray(value: unknown, maxItems = 40): string[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return null;
    const t = item.trim().slice(0, 400);
    if (t) out.push(t);
    if (out.length >= maxItems) break;
  }
  return out;
}

/** Sanitasi JSON FAQ — ikut pola sanitizeFaq /api/admin/posts */
export function sanitizeFaqArray(value: unknown, maxItems = 30): { question: string; answer: string }[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  const out: { question: string; answer: string }[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const q = typeof (item as any).question === "string" ? (item as any).question.trim().slice(0, 300) : "";
    const a = typeof (item as any).answer === "string" ? (item as any).answer.trim().slice(0, 2000) : "";
    if (!q || !a) return null;
    out.push({ question: q, answer: a });
    if (out.length >= maxItems) break;
  }
  return out;
}

/** Konversi baris DB → CmsService (defensif: field rusak → nilai aman) */
export function rowToCmsService(r: ServiceRow, categoryName?: string | null): CmsService {
  return {
    id: r.id,
    slug: r.slug,
    categoryId: r.categoryId ?? null,
    categoryName: categoryName ?? null,
    title: r.title,
    subtitle: r.subtitle ?? "",
    summary: r.summary,
    description: r.description ?? "",
    features: safeParse<string[]>(r.features, []).filter((s) => typeof s === "string"),
    requirements: safeParse<string[]>(r.requirements, []).filter((s) => typeof s === "string"),
    procedure: safeParse<string[]>(r.procedure, []).filter((s) => typeof s === "string"),
    faq: safeParse<{ question: string; answer: string }[]>(r.faq, []).filter(
      (f) => f && typeof f.question === "string" && typeof f.answer === "string"
    ),
    timeline: r.timeline ?? "",
    authority: r.authority ?? "",
    priceFrom: typeof r.priceFrom === "number" ? r.priceFrom : null,
    promoPrice: typeof r.promoPrice === "number" ? r.promoPrice : null,
    promoUntil: toIsoSafe(r.promoUntil),
    ctaText: r.ctaText || "Konsultasi Sekarang",
    ctaAnchor: r.ctaAnchor || "#konsultasi",
    metaTitle: r.metaTitle || r.title,
    metaDescription: r.metaDescription || r.summary,
    keywords: r.keywords || "",
    noindex: Boolean(r.noindex),
    status: r.status === "PUBLISHED" ? "PUBLISHED" : r.status === "ARCHIVED" ? "ARCHIVED" : "DRAFT",
    featured: Boolean(r.featured),
    sortOrder: Number.isFinite(r.sortOrder) ? r.sortOrder : 0,
    publishedAt: toIsoSafe(r.publishedAt),
    createdAt: toIsoSafe(r.createdAt, new Date()) as string,
    updatedAt: toIsoSafe(r.updatedAt, new Date()) as string,
  };
}

// ------------------------------------------------------------
// READER — publik (hanya PUBLISHED)
// ------------------------------------------------------------

/** Semua layanan CMS PUBLISHED (hub katalog + sitemap). Sortir: sortOrder lalu updatedAt. */
export async function getPublishedCmsServices(): Promise<CmsService[]> {
  const rows = await db.service.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return (rows as ServiceRow[]).map((r) => rowToCmsService(r));
}

/** Satu layanan CMS berdasar slug (semua status — validasi status di pemanggil) */
export async function getCmsServiceBySlug(slug: string): Promise<CmsService | null> {
  const row = await db.service.findUnique({ where: { slug } });
  if (!row) return null;
  const r = row as ServiceRow;
  let categoryName: string | null = null;
  if (r.categoryId) {
    try {
      const cat = await db.serviceCategory.findUnique({ where: { id: r.categoryId } });
      categoryName = cat ? String((cat as any).name ?? null) : null;
    } catch {
      categoryName = null;
    }
  }
  return rowToCmsService(r, categoryName);
}

// ------------------------------------------------------------
// READER — admin (semua status)
// ------------------------------------------------------------

export async function getAllCmsServices(): Promise<CmsService[]> {
  const rows = await db.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return (rows as ServiceRow[]).map((r) => rowToCmsService(r));
}

export async function getCmsServiceById(id: string): Promise<CmsService | null> {
  const row = await db.service.findUnique({ where: { id } });
  return row ? rowToCmsService(row as ServiceRow) : null;
}

/** Kategori (admin) */
export async function getAllServiceCategories(): Promise<CmsServiceCategory[]> {
  const rows = await db.serviceCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return (rows as any[]).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description ?? "",
    icon: c.icon ?? "",
    sortOrder: Number.isFinite(c.sortOrder) ? c.sortOrder : 0,
    isActive: Boolean(c.isActive),
  }));
}

// ------------------------------------------------------------
// WRITER — slug unik, revisi, audit
// ------------------------------------------------------------

/** Slug unik layanan CMS: bentrok → tambah -2, -3, ... */
export async function ensureUniqueServiceSlug(
  slug: string,
  excludeId?: string
): Promise<string> {
  let candidate = slug;
  let n = 2;
  while (true) {
    const exists = await db.service.findUnique({ where: { slug: candidate } });
    if (!exists || exists.id === excludeId) return candidate;
    candidate = `${slug}-${n}`;
    n += 1;
  }
}

/** Tulis AuditLog — TIDAK PERNAH melempar (audit gagal tak boleh mematikan aksi) */
export async function writeAudit(entry: {
  actor?: string;
  action: string;
  entity: string;
  entityId?: string | null;
  summary?: string;
  diff?: Record<string, { before: unknown; after: unknown }>;
  ip?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actor: entry.actor || "admin",
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        summary: entry.summary ?? null,
        diff: entry.diff ? JSON.stringify(entry.diff) : null,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
      },
    });
  } catch {
    // audit best-effort
  }
}

/** Snapshot revisi sebelum perubahan — TIDAK PERNAH melempar */
export async function writeRevision(
  entity: string,
  entityId: string,
  snapshot: unknown,
  note?: string,
  actor: string = "admin"
): Promise<void> {
  try {
    await db.contentRevision.create({
      data: {
        entity,
        entityId,
        snapshot: JSON.stringify(snapshot),
        note: note ?? null,
        createdBy: actor,
      },
    });
  } catch {
    // revision best-effort
  }
}

const SERVICE_DIFF_FIELDS = [
  "title", "summary", "status", "priceFrom", "promoPrice", "featured",
  "metaTitle", "metaDescription", "noindex", "slug",
] as const;

/** Diff ringkas hanya field penting (audit mudah dibaca) */
export function diffServices(before: Record<string, unknown>, after: Record<string, unknown>) {
  const out: Record<string, { before: unknown; after: unknown }> = {};
  for (const f of SERVICE_DIFF_FIELDS) {
    if (JSON.stringify(before[f]) !== JSON.stringify(after[f])) {
      out[f] = { before: before[f], after: after[f] };
    }
  }
  return out;
}

// ------------------------------------------------------------
// READER "aman" — halaman publik / build environment:
// DB belum siap / tabel belum dibuat → fallback kosong, halaman
// tetap tampil dengan konten statis repo (build tak pernah crash).
// Pola persis safeGetPublishedPosts / safeGetCmsPostBySlug.
// ------------------------------------------------------------

export async function safeGetPublishedServices(): Promise<CmsService[]> {
  try {
    return await getPublishedCmsServices();
  } catch {
    return [];
  }
}

export async function safeGetCmsServiceBySlug(slug: string): Promise<CmsService | null> {
  try {
    return await getCmsServiceBySlug(slug);
  } catch {
    return null;
  }
}

export async function safeGetAllServiceCategories(): Promise<CmsServiceCategory[]> {
  try {
    return await getAllServiceCategories();
  } catch {
    return [];
  }
}
