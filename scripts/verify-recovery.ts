import { db } from "../src/lib/db";

// ============================================================
// QA E2E — MESIN PEMULIHAN CHECKOUT (langkah 12 ROADMAP-99)
// Menjalankan: seed order PENDING due → antrean admin → prefill
// wa.me + link bayar → sweep via cron (tanpa kanal = skipped) →
// 401 tanpa auth → respons tanpa PII → cleanup.
// Jalankan: ADMIN_USERNAME=<user> ADMIN_PASSWORD=<pw> bunx tsx scripts/verify-recovery.ts
// (Task 78: login kini lewat akun RBAC — username wajib.)
// ============================================================

const baseUrl = process.env.BASE_URL || "http://127.0.0.1:3000";
const password = process.env.ADMIN_PASSWORD;
const username = process.env.ADMIN_USERNAME || "admin";
if (!password) throw new Error("ADMIN_PASSWORD wajib diset untuk recovery smoke test.");

const stamp = `recovery-prisma8-${Date.now()}`;
let orderId: string | undefined;

async function main() {
  try {
    // 1) Seed order PENDING berumur 2 jam (due step 1) — nilai tinggi
    const order = await db.order.create({
      data: {
        orderNo: `INV-QA-${Date.now()}`,
        serviceId: "QA-RECOVERY",
        serviceName: "QA Pemulihan Checkout",
        amount: 2_500_000,
        customerName: "QA Recovery Tester",
        customerPhone: "6281200000001",
        provider: "demo",
        status: "PENDING",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      },
    });
    orderId = order.id;
    console.log("[recovery-smoke] PASS create due PENDING order");

    // 2) Login admin
    const login = await fetch(`${baseUrl}/api/admin/auth`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // Task 78 (v1.3.0): jalur legacy password-tunggal dihapus — login
      // kini WAJIB username akun RBAC (password akun = ADMIN_PASSWORD).
      body: JSON.stringify({ username, password }),
    });
    const rawCookie = login.headers.get("set-cookie") || "";
    const cookie = rawCookie.split(";")[0];
    if (!login.ok || !cookie.startsWith("pp_admin_token=")) {
      throw new Error(`Admin login failed: HTTP ${login.status}`);
    }
    console.log("[recovery-smoke] PASS admin login");

    // 3) Antrean admin memuat order + prefill + payUrl + step benar
    const response = await fetch(`${baseUrl}/api/admin/recovery`, { headers: { cookie } });
    const body = await response.json();
    if (!response.ok || body.success !== true) {
      throw new Error(`Recovery API failed: HTTP ${response.status}`);
    }
    const candidate = body.data?.candidates?.find((item: any) => item.orderNo === order.orderNo);
    if (!candidate) throw new Error("Due order not found in recovery queue");
    if (candidate.nextStep !== 1) throw new Error(`Expected step 1, got ${candidate.nextStep}`);
    if (!String(candidate.prefill || "").startsWith("https://wa.me/6281200000001?text=")) {
      throw new Error("Recovery WhatsApp prefill URL is invalid");
    }
    if (!String(candidate.payUrl || "").includes(`/payment/${order.orderNo}`)) {
      throw new Error("Payment URL is invalid");
    }
    console.log("[recovery-smoke] PASS due queue, step, wa.me prefill, and payment URL");

    // 4) Tanpa auth → 401
    const denied = await fetch(`${baseUrl}/api/admin/recovery`);
    if (denied.status !== 401) {
      throw new Error(`Unauthenticated admin route should return 401, got ${denied.status}`);
    }
    console.log("[recovery-smoke] PASS unauthenticated request denied");

    // 5) KONTRAK ARSITEKTUR (Task 76): endpoint cron sweep TIDAK BOLEH ADA di
    //    dashboard — sweep recovery = monopoli situs publik (anti dobel-kirim
    //    pesan pada satu database bersama). Dulu: smoke memanggil /api/cron/
    //    recovery yang tidak ada di repo ini (sisa salinan Task 75) → 404 HTML
    //    → SyntaxError parse JSON (ditemukan CI). Kini 404 justru diharapkan.
    const cron = await fetch(`${baseUrl}/api/cron/recovery`, { method: "POST", headers: { cookie } });
    if (cron.ok) {
      throw new Error("Dashboard must NOT expose /api/cron/recovery (sweep = monopoli situs publik)");
    }
    console.log(`[recovery-smoke] PASS cron sweep correctly absent in dashboard (HTTP ${cron.status})`);

    // 6) KONTRAK ANTI-DOBEL-KIRIM: dashboard tidak menyapu → nol RecoveryLog
    //    untuk order uji ini (pengiriman & pencatatan log = situs publik).
    const logs = await db.recoveryLog.findMany({ where: { orderId } });
    if (logs.length !== 0) {
      throw new Error("Dashboard must not sweep recovery — found RecoveryLog entries");
    }
    console.log("[recovery-smoke] PASS dashboard tidak menyapu (nol RecoveryLog)");
  } finally {
    if (orderId) {
      await db.recoveryLog.deleteMany({ where: { orderId } });
      await db.order.deleteMany({ where: { id: orderId } });
      console.log("[recovery-smoke] Cleaned temporary test records");
    }
  }
}

main().catch((error) => {
  console.error("[recovery-smoke] FAIL:", error instanceof Error ? error.stack : error);
  process.exitCode = 1;
});
