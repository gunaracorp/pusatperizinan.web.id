import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// GET    /api/admin/refunds — daftar pengajuan refund (live dari DB)
// POST   /api/admin/refunds — impor tiket lama dari localStorage
//        perangkat admin (migrasi data sebelum era server — tiket
//        lama dipertahankan nomornya; duplikat dilewati)
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — refund
// = uang kembali ke klien: OWNER/ADMIN/MANAGER (modul Pesanan).
// ============================================================

const STATUS_LIST = ["AJ", "KT", "ST", "PC", "DB", "TJ"];

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

export async function GET(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim().toLowerCase() || "";
    const status = sp.get("status")?.trim() || "";
    const tier = sp.get("tier")?.trim() || "";

    const where = {
      ...(status && STATUS_LIST.includes(status) ? { status } : {}),
      ...(tier ? { tier: parseInt(tier, 10) } : {}),
    };

    const rows = await db.refundTicket.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    // Filter teks (tiket/nama/SPK/layanan) di sisi aplikasi — data sudah kecil (≤500)
    const filtered = q
      ? rows.filter((r) =>
          `${r.ticket} ${r.nama} ${r.spk} ${r.layanan} ${r.email}`.toLowerCase().includes(q)
        )
      : rows;

    return NextResponse.json(
      {
        success: true,
        data: {
          rows: filtered.map((r) => ({
            ...r,
            // tgl (format tabel/modal) = waktu masuk server — tak pernah Invalid Date
            tgl: r.createdAt,
            lampiran: safeJson(r.lampiran, [] as string[]),
            hist: safeJson(r.hist, [] as { ts: string; aksi: string; catatan: string }[]),
          })),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("[admin/refunds] GET error:", e);
    return NextResponse.json({ success: false, error: "Gagal memuat pengajuan refund" }, { status: 500 });
  }
}

// Impor data lama (localStorage perangkat admin dari era pra-server).
// Tiket lama dipertahankan; baris dengan tiket sama dilewati (idempoten).
export async function POST(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan mengimpor tiket refund.` },
      { status: 403 }
    );
  }
  try {
    const body = (await req.json().catch(() => null)) as { rows?: Record<string, unknown>[] } | null;
    const rows = Array.isArray(body?.rows) ? body!.rows.slice(0, 200) : [];
    if (!rows.length) {
      return NextResponse.json({ success: false, error: "Tidak ada baris untuk diimpor" }, { status: 400 });
    }

    let imported = 0;
    let skipped = 0;
    for (const r of rows) {
      const ticket = String(r.ticket || "").trim();
      const nama = String(r.nama || "").trim();
      if (!ticket || !nama) { skipped++; continue; }
      const dup = await db.refundTicket.findUnique({ where: { ticket } });
      if (dup) { skipped++; continue; }

      await db.refundTicket.create({
        data: {
          ticket: ticket.slice(0, 40),
          jenis: String(r.jenis || "Perorangan").slice(0, 40),
          nama: nama.slice(0, 150),
          identitas: String(r.identitas || "").slice(0, 100),
          npwp: String(r.npwp || "").slice(0, 100) || null,
          email: String(r.email || "").slice(0, 150) || "tanpa-email@pusatperizinan.com",
          wa: String(r.wa || "").slice(0, 50) || "-",
          alamat: String(r.alamat || "").slice(0, 300) || null,
          layanan: String(r.layanan || "-").slice(0, 250),
          layananId: String(r.layananId || "").slice(0, 40) || null,
          grup: String(r.grup || "").slice(0, 60) || null,
          tier: Math.min(5, Math.max(1, parseInt(String(r.tier || 2), 10) || 2)),
          negara: String(r.negara || "").slice(0, 150) || null,
          mataUang: (String(r.mataUang || "IDR").slice(0, 3) || "IDR").toUpperCase(),
          layananManual: String(r.layananManual || "").slice(0, 250) || null,
          spk: String(r.spk || "-").slice(0, 150),
          tglSpk: String(r.tglSpk || "").slice(0, 20) || null,
          nilai: int0(r.nilai),
          dibayar: int0(r.dibayar),
          metode: String(r.metode || "").slice(0, 60) || null,
          tglBayar: String(r.tglBayar || "").slice(0, 20) || null,
          alasan: String(r.alasan || "-").slice(0, 250),
          tahap: String(r.tahap || "-").slice(0, 200),
          jumlah: int0(r.jumlah),
          jelaskan: String(r.jelaskan || "").slice(0, 2000) || null,
          bankPemilik: String(r.bankPemilik || "-").slice(0, 150),
          bankNama: String(r.bankNama || "-").slice(0, 100),
          bankJenis: String(r.bankJenis || "").slice(0, 40) || null,
          bankNo: String(r.bankNo || "-").slice(0, 50),
          bankCabang: String(r.bankCabang || "").slice(0, 100) || null,
          bankNegara: String(r.bankNegara || "Indonesia").slice(0, 60),
          bankSwift: String(r.bankSwift || "").slice(0, 30) || null,
          lampiran: JSON.stringify(Array.isArray(r.lampiran) ? r.lampiran.map((l) => String(l).slice(0, 80)) : []),
          biaya: int0(r.biaya),
          tolakAlasan: String(r.tolakAlasan || "").slice(0, 500) || null,
          status: STATUS_LIST.includes(String(r.status)) ? String(r.status) : "AJ",
          hist: JSON.stringify(
            Array.isArray(r.hist)
              ? r.hist.slice(0, 100).map((h) => ({
                  ts: String((h as Record<string, unknown>).ts || new Date().toISOString()).slice(0, 40),
                  aksi: String((h as Record<string, unknown>).aksi || "").slice(0, 200),
                  catatan: String((h as Record<string, unknown>).catatan || "").slice(0, 500),
                }))
              : [{ ts: new Date().toISOString(), aksi: "Diimpor dari data lokal perangkat admin (era pra-server)", catatan: "" }]
          ),
        },
      });
      imported++;
    }

    return NextResponse.json({ success: true, data: { imported, skipped } });
  } catch (e) {
    console.error("[admin/refunds] POST import error:", e);
    return NextResponse.json({ success: false, error: "Gagal mengimpor data lama" }, { status: 500 });
  }
}

function int0(v: unknown): number {
  const n = parseInt(String(v ?? "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function safeJson<T>(raw: string | null, fallback: T): T {
  try {
    const v = JSON.parse(raw || "");
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}
