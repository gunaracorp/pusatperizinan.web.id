// ============================================================
// PUSATPERIZINAN.WEB.ID — skrip seed 6 akun RBAC (Task 75)
// Idempoten: hanya mengisi bila tabel AdminUser kosong.
// Jalankan: npx tsx scripts/seed-admin-users.ts
// Password default tercantum di README.md — WAJIB diganti setelah
// login pertama (OWNER bisa ganti via /api/admin/users PATCH).
// ============================================================
import { ensureAdminUsersSeeded } from "../src/lib/admin-auth";
import { db } from "../src/lib/db";

async function main() {
  const before = await db.adminUser.count({});
  await ensureAdminUsersSeeded();
  const after = await db.adminUser.count({});
  const users = await db.adminUser.findMany({
    select: { email: true, role: true, isActive: true },
    orderBy: { email: "asc" },
  });
  console.log(`[seed-admin-users] sebelum: ${before} → sesudah: ${after}`);
  for (const u of users) console.log(`  ${u.email} · ${u.role} · ${u.isActive ? "aktif" : "nonaktif"}`);
  if (after < 6) {
    console.error("[seed-admin-users] jumlah akun < 6 — periksa database");
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error("[seed-admin-users] FATAL:", e instanceof Error ? e.stack : e);
  process.exitCode = 1;
});
