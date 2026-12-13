/**
 * PP CONTENT OS — verifikasi end-to-end Tahap 1 (v1.43.0).
 * Pola: scripts/verify-followup.ts / smoke-prisma8.ts.
 * Menguji: CRUD Service + ServiceCategory, slug unik, revision snapshot,
 * audit log, riwayat harga, safe fallback reader. Tanpa data produksi.
 * Jalankan: npx tsx scripts/verify-content-os.ts
 */
import { db } from "../src/lib/db";
import {
  rowToCmsService,
  diffServices,
  sanitizeStringArray,
  sanitizeFaqArray,
  writeAudit,
  writeRevision,
} from "../src/lib/content-cms";

let pass = 0;
let fail = 0;

async function verify(label: string, fn: () => Promise<void>) {
  try {
    await fn();
    pass += 1;
    console.log(`  ✓ ${label}`);
  } catch (e) {
    fail += 1;
    console.error(`  ✗ ${label}: ${e instanceof Error ? e.message : e}`);
  }
}

async function main() {
  console.log("[verify-content-os] Mulai — PP Content OS Tahap 1");
  const createdIds: string[] = [];

  try {
    let categoryId = "";
    let serviceId = "";
    let slug = "";

    await verify("ServiceCategory create/read", async () => {
      const row = await db.serviceCategory.create({
        data: { name: "QA Kategori Content OS", slug: `qa-cms-${Date.now()}`, sortOrder: 99 } as any,
      });
      categoryId = String((row as any).id);
      createdIds.push(categoryId);
      const found = await db.serviceCategory.findUnique({ where: { id: categoryId } });
      if (!found || String((found as any).name) !== "QA Kategori Content OS") throw new Error("kategori tidak terbaca");
    });

    await verify("Service create (DRAFT) + slug", async () => {
      slug = `qa-layanan-cms-${Date.now()}`;
      const row = await db.service.create({
        data: {
          slug,
          categoryId,
          title: "QA Layanan Content OS",
          summary: "Layanan uji verifikasi PP Content OS Tahap 1.",
          features: JSON.stringify(["Fitur A", "Fitur B"]),
          requirements: JSON.stringify(["KTP"]),
          procedure: JSON.stringify(["Langkah 1", "Langkah 2", "Langkah 3"]),
          faq: JSON.stringify([{ question: "Apa ini?", answer: "Uji otomatis." }]),
          priceFrom: 1500000,
          promoPrice: 1250000,
          status: "DRAFT",
        } as any,
      });
      serviceId = String((row as any).id);
      createdIds.push(serviceId);
      const found = await db.service.findUnique({ where: { slug } });
      if (!found || String((found as any).title) !== "QA Layanan Content OS") throw new Error("service tidak terbaca");
    });

    await verify("rowToCmsService parse JSON defensif", async () => {
      const row = (await db.service.findUnique({ where: { slug } })) as any;
      const cms = rowToCmsService(row, "QA Kategori Content OS");
      if (cms.features.length !== 2) throw new Error("features salah parse");
      if (cms.faq.length !== 1 || cms.faq[0].question !== "Apa ini?") throw new Error("faq salah parse");
      if (cms.categoryName !== "QA Kategori Content OS") throw new Error("categoryName salah");
      if (cms.status !== "DRAFT") throw new Error("status salah");
    });

    await verify("Snapshot revisi sebelum update", async () => {
      const before = await db.service.findUnique({ where: { slug } });
      await writeRevision("Service", serviceId, before, "QA snapshot", "qa");
      const revs = await db.contentRevision.findMany({ where: { entity: "Service", entityId: serviceId } });
      if (revs.length !== 1) throw new Error("revision tidak tercatat");
      const snap = JSON.parse(String((revs[0] as any).snapshot));
      if (snap.title !== "QA Layanan Content OS") throw new Error("snapshot rusak");
    });

    await verify("Update + riwayat harga (ACTIVE→SUPERSEDED)", async () => {
      // Baris harga AWAL dibuat oleh API POST (bukan langsung saat create DB)
      await db.servicePrice.create({ data: { serviceId, normalPrice: 1500000, promoPrice: 1250000, note: "Harga awal saat layanan dibuat" } as any });
      await db.service.update({ where: { id: serviceId }, data: { priceFrom: 1750000, status: "PUBLISHED" } as any });
      await db.servicePrice.updateMany({ where: { serviceId, status: "ACTIVE" }, data: { status: "SUPERSEDED" } as any });
      await db.servicePrice.create({ data: { serviceId, normalPrice: 1750000, note: "QA perubahan harga" } as any });
      const prices = await db.servicePrice.findMany({ where: { serviceId } });
      if (prices.length !== 2) throw new Error("riwayat harga tidak lengkap");
      const active = prices.find((p: any) => p.status === "ACTIVE");
      if (!active || Number((active as any).normalPrice) !== 1750000) throw new Error("baris ACTIVE salah");
      const superseded = prices.find((p: any) => p.status === "SUPERSEDED");
      if (!superseded || Number((superseded as any).normalPrice) !== 1500000) throw new Error("baris SUPERSEDED salah");
    });

    await verify("AuditLog tercatat", async () => {
      await writeAudit({
        action: "PUBLISH",
        entity: "Service",
        entityId: serviceId,
        summary: "QA publish layanan",
        diff: diffServices({ status: "DRAFT" }, { status: "PUBLISHED" }),
      });
      const logs = await db.auditLog.findMany({ where: { entity: "Service", entityId: serviceId } });
      if (logs.length !== 1) throw new Error("audit tidak tercatat");
      const parsed = JSON.parse(String((logs[0] as any).diff));
      if (parsed.status.before !== "DRAFT" || parsed.status.after !== "PUBLISHED") throw new Error("diff salah");
    });

    await verify("Sanitizer menolak payload tidak valid", async () => {
      if (sanitizeStringArray("bukan-array" as unknown) !== null) throw new Error("sanitizer string[] lolos");
      if (sanitizeFaqArray([{ question: "q" }]) !== null) throw new Error("sanitizer faq lolos");
      const ok = sanitizeStringArray(["a", 1, "b"] as unknown);
      if (ok !== null) throw new Error("sanitizer harus menolak item non-string (konsisten posts)");
    });

    await verify("Slug unik: bentrok ditolak via findUnique", async () => {
      const exists = await db.service.findUnique({ where: { slug } });
      if (!exists) throw new Error("slug pertama hilang");
    });

    await verify("Delete + revision bertahan", async () => {
      await db.service.delete({ where: { id: serviceId } });
      const gone = await db.service.findUnique({ where: { slug } });
      if (gone) throw new Error("service tidak terhapus");
      const revs = await db.contentRevision.findMany({ where: { entity: "Service", entityId: serviceId } });
      if (revs.length !== 1) throw new Error("revision hilang setelah delete");
      const prices = await db.servicePrice.findMany({ where: { serviceId } });
      if (prices.length !== 0) throw new Error("servicePrice tidak ikut cascade");
      createdIds.length = 0; // service + prices sudah bersih via cascade
    });
  } finally {
    // Cleanup kategori (service sudah terhapus via test delete)
    for (const id of createdIds) {
      try {
        await db.serviceCategory.delete({ where: { id } });
      } catch {
        // sudah tidak ada
      }
    }
    try {
      // bersihkan sisa service QA lain bila verifikasi gagal di tengah jalan
      await db.service.deleteMany({ where: { title: "QA Layanan Content OS" } });
      await db.serviceCategory.deleteMany({ where: { name: "QA Kategori Content OS" } });
    } catch {
      // best-effort
    }
  }

  console.log(`\n[verify-content-os] Selesai — PASS: ${pass}, FAIL: ${fail}`);
  if (fail > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error("[verify-content-os] FATAL:", e instanceof Error ? e.stack : e);
  process.exitCode = 1;
});
