// Task 69 — Audit koneksi database dari aplikasi (bukan CLI):
// hitung baris per model + baca 1 record terbaru sebagai bukti read nyata.
import { db } from "../src/lib/db";

const MODELS = [
  "lead", "consultation", "chatMessage", "licenseCheck", "subscriber",
  "testimonial", "documentCheck", "roadmapRequest", "notificationSetting",
  "order", "post", "followUpLog", "recoveryLog", "notificationLog",
  "editorialSlot", "currencyRate", "orderEvent", "signatureRequest",
  "refundTicket", "finalTestSubmission",
] as const;

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  console.log(`[audit] DATABASE_URL → host=${url.host} database=${url.pathname.replace("/", "") || "(root)"}`);

  const counts: Record<string, number> = {};
  let failed = 0;
  for (const m of MODELS) {
    try {
      counts[m] = await (db as any)[m].count();
    } catch (e: any) {
      console.error(`[audit] FAIL ${m}: ${e.message}`);
      counts[m] = -1;
      failed++;
    }
  }
  for (const [m, c] of Object.entries(counts)) {
    console.log(`[audit] ${m.padEnd(22)} ${c >= 0 ? c + " baris" : "GAGAL"}`);
  }
  const total = Object.values(counts).reduce((a, b) => a + Math.max(b, 0), 0);
  const okModels = Object.values(counts).filter((v) => v >= 0).length;
  console.log(`[audit] MODELS OK: ${okModels}/${MODELS.length} — total ${total} baris`);

  // Bukti read nyata: record terbaru dari dua model kunci bisnis
  const newestLead = await db.lead.findFirst({ orderBy: { createdAt: "desc" } });
  console.log("[audit] lead terbaru:", newestLead ? `${newestLead.name} (${newestLead.createdAt})` : "(tabel kosong)");
  const newestOrder = await db.order.findFirst({ orderBy: { createdAt: "desc" } });
  console.log("[audit] order terbaru:", newestOrder ? `#${newestOrder.id}` : "(tabel kosong)");

  if (failed) throw new Error(`${failed} model gagal dihitung — koneksi bermasalah`);
  console.log("[audit] KESIMPULAN: KONEKSI SEHAT — semua model dapat di-query.");
}

main().catch((e) => { console.error("[audit] GAGAL:", e.message); process.exit(1); });
