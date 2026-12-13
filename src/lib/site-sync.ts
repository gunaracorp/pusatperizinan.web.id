// ============================================================
// PUSATPERIZINAN.WEB.ID — Site Sync (Task 75)
// Jalur "saling terhubung" dashboard ↔ situs publik:
// saat konten diterbitkan di web.id, webhook memicu revalidatePath
// di pusatperizinan.com (POST /api/internal/revalidate, Bearer).
// Non-blocking — kegagalan webhook tidak membatalkan publish
// (ISR 5 menit di situs publik tetap menangkap perubahan).
// ============================================================

const MAIN_ORIGIN = process.env.PUSATPERIZINAN_ORIGIN || "https://www.pusatperizinan.com";

export function pingMainRevalidate(paths: string[]): void {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !paths.length) return;
  const url = `${MAIN_ORIGIN}/api/internal/revalidate`;
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ paths: paths.slice(0, 50) }),
    // jangan biarkan webhook menggantung proses
    signal: AbortSignal.timeout(5000),
  }).catch(() => {
    // gagal → ISR 300s di situs publik tetap menyegarkan
  });
}
