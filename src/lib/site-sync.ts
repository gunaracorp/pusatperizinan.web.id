// ============================================================
// PUSATPERIZINAN.WEB.ID — Site Sync (Task 75, hardening Task 77)
// Jalur "saling terhubung" dashboard ↔ situs publik:
// saat konten diterbitkan di web.id, webhook memicu revalidatePath
// di pusatperizinan.com (POST /api/internal/revalidate, Bearer).
// Non-blocking — kegagalan webhook tidak membatalkan publish
// (ISR 300 s di situs publik tetap menangkap perubahan).
//
// HARDENING (Task 77, v1.2.0 — temuan I-04 audit):
//   1. BATCHING — dulu slice(0, 50): path ke-51+ dibuang TANPA pesan
//      (cache halaman itu basi sampai ISR menangkapnya). Kini path
//      dipecah batch 50 dan SEMUA dikirim.
//   2. TIDAK DIAM LAGI — secret kosong / kegagalan fetch dicatat
//      console.warn (terlihat di log Vercel), bukan ditelan.
//   3. Timeout 5 s per batch dipertahankan (urut, anti thundering herd).
// ============================================================

// Host kanonik situs publik adalah APEX tanpa "www" (src/lib/site.ts: varian www
// di-301 ke apex). Task 122: bawaan diperbaiki dari www → apex, karena POST yang
// di-redirect 301 diulang browser/fetch sebagai GET → 405 → revalidate gagal diam-diam.
const MAIN_ORIGIN = process.env.PUSATPERIZINAN_ORIGIN || "https://pusatperizinan.com";
const BATCH_SIZE = 50; // kontrak endpoint publik: paths wajib array 1–50

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Kirim path ke situs publik untuk direvalidate (fire-and-forget).
 * Semua path dikirim (dipecah batch 50); kegagalan dicatat di log
 * tapi TIDAK melempar — publish konten tidak boleh gagal karenanya. */
export function pingMainRevalidate(paths: string[]): void {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    console.warn(
      `[site-sync] REVALIDATE_SECRET kosong — ${paths.length} path TIDAK direvalidate di situs publik. ` +
        `Fallback: ISR 300 s. Set REVALIDATE_SECRET (nilai sama dgn .env pusatperizinan.com) agar tampil instan.`
    );
    return;
  }
  const clean = paths.filter((p) => typeof p === "string" && p.startsWith("/") && !p.includes(".."));
  if (!clean.length) return;

  const batches = chunk(clean, BATCH_SIZE);
  const url = `${MAIN_ORIGIN}/api/internal/revalidate`;

  const run = async (): Promise<void> => {
    const failed: string[] = [];
    for (const batch of batches) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
          body: JSON.stringify({ paths: batch }),
          // jangan biarkan webhook menggantung proses
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          failed.push(...batch);
          console.warn(`[site-sync] revalidate HTTP ${res.status} untuk ${batch.length} path — fallback ISR 300 s`);
        }
      } catch (err) {
        failed.push(...batch);
        console.warn(`[site-sync] revalidate gagal (jaringan/timeout) untuk ${batch.length} path: ${String(err)}`);
      }
    }
    if (failed.length) {
      console.warn(`[site-sync] TOTAL gagal ${failed.length}/${clean.length} path — ISR 300 s di situs publik menyegarkan otomatis: ${failed.slice(0, 10).join(", ")}${failed.length > 10 ? " …" : ""}`);
    } else {
      console.log(`[site-sync] revalidate OK ${clean.length} path ke ${MAIN_ORIGIN}`);
    }
  };

  run().catch(() => {
    /* terakhir pertahanan — tidak pernah melempar ke alur publish */
  });
}
