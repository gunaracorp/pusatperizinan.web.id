import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminSecretStatus, dbFailureKind, dbFailureInfo } from "@/lib/admin-auth";
import { APP_VERSION } from "@/lib/version";

// ============================================================
// PUSATPERIZINAN.WEB.ID — GET /api/health (Task 125, v1.7.1)
// Pemeriksaan kesehatan untuk PEMILIK: satu alamat yang menjelaskan
// mengapa login bisa gagal di sebuah deployment (Vercel/VPS) — tanpa
// perlu membuka log server. Latar: situs produksi lama memunculkan
// "Request tidak valid" tanpa petunjuk (sebab: database tidak terjangkau
// atau ADMIN_SECRET belum diisi).
//  • Publik & tanpa sesi (dipakai sebelum login) — TIDAK memuat rahasia:
//    hanya status kata ("ok"/"missing"/…) dan versi aplikasi.
//  • Selalu HTTP 200 + Cache-Control: no-store; pembaca melihat field `ok`.
// ============================================================

export const dynamic = "force-dynamic";

export async function GET() {
  let database: "ok" | ReturnType<typeof dbFailureKind> = "ok";
  try {
    await db.adminUser.count({});
  } catch (e) {
    database = dbFailureKind(e);
  }
  const adminSecret = adminSecretStatus();

  const hints: string[] = [];
  if (database !== "ok") hints.push(dbFailureInfo(database).hint);
  if (adminSecret === "missing" || adminSecret === "too_short") {
    hints.push("Isi ADMIN_SECRET minimal 32 karakter acak di environment server (Vercel → Project → Settings → Environment Variables), lalu deploy ulang.");
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        ok: database === "ok" && adminSecret === "ok",
        version: APP_VERSION,
        checks: { database, adminSecret },
        hints,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
