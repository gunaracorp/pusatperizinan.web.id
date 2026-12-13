import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";

// ============================================================
// PATCH /api/admin/refunds/[id] — ubah status / biaya terpakai
// (Dashboard ACC sistem-refund.html). Riwayat `hist` di-append
// server-side; penolakan (TJ) WAJIB beralasan; transisi dibatasi
// status enum AJ|KT|ST|PC|DB|TJ.
// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — refund
// = uang kembali ke klien: OWNER/ADMIN/MANAGER (modul Pesanan).
// ============================================================

const STATUS_LIST = ["AJ", "KT", "ST", "PC", "DB", "TJ"];
const STATUS_LABEL: Record<string, string> = {
  AJ: "Diajukan",
  KT: "Putusan Tertulis Terkirim",
  ST: "Disetujui (ACC)",
  PC: "Dalam Pencairan",
  DB: "Dibayar — Selesai",
  TJ: "Ditolak",
};

async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan memutus refund.` },
      { status: 403 }
    );
  }
  try {
    const { id } = await params;
    const row = await db.refundTicket.findUnique({ where: { id } });
    if (!row) {
      return NextResponse.json({ success: false, error: "Pengajuan tidak ditemukan" }, { status: 404 });
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const nextStatus = String(body?.status || "").trim();
    const note = String(body?.note || "").trim().slice(0, 500);
    const biayaRaw = body?.biaya;

    const hist = safeHist(row.hist);
    const updates: Record<string, unknown> = {};

    // --- Perubahan status ---
    if (nextStatus) {
      if (!STATUS_LIST.includes(nextStatus)) {
        return NextResponse.json(
          { success: false, error: `status harus salah satu dari: ${STATUS_LIST.join(", ")}` },
          { status: 400 }
        );
      }
      if (nextStatus === "TJ" && !note) {
        return NextResponse.json({ success: false, error: "Alasan penolakan wajib diisi" }, { status: 400 });
      }
      updates.status = nextStatus;
      if (nextStatus === "TJ") updates.tolakAlasan = note;
      if (nextStatus !== row.status || note) {
        hist.push({
          ts: new Date().toISOString(),
          aksi: nextStatus !== row.status ? `Status → ${STATUS_LABEL[nextStatus] ?? nextStatus}` : `Catatan pada status ${STATUS_LABEL[nextStatus] ?? nextStatus}`,
          catatan: note,
        });
      }
    }

    // --- Biaya terpakai (admin) ---
    if (biayaRaw !== undefined && biayaRaw !== null && biayaRaw !== "") {
      const n = parseInt(String(biayaRaw).replace(/[^\d]/g, ""), 10);
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ success: false, error: "Biaya terpakai tidak valid" }, { status: 400 });
      }
      if (n !== row.biaya) {
        updates.biaya = n;
        hist.push({
          ts: new Date().toISOString(),
          aksi: `Biaya Terpakai diisi admin → Rp ${new Intl.NumberFormat("id-ID").format(n)}`,
          catatan: note,
        });
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: "Tidak ada perubahan (status/catatan/biaya kosong)" }, { status: 400 });
    }

    updates.hist = JSON.stringify(hist.slice(-100));
    const updated = await db.refundTicket.update({ where: { id }, data: updates });

    return NextResponse.json({
      success: true,
      data: {
        id: updated.id,
        ticket: updated.ticket,
        status: updated.status,
        biaya: updated.biaya,
        tolakAlasan: updated.tolakAlasan,
        hist: safeHist(updated.hist),
      },
    });
  } catch (e) {
    console.error("[admin/refunds] PATCH error:", e);
    return NextResponse.json({ success: false, error: "Gagal memperbarui pengajuan" }, { status: 500 });
  }
}

function safeHist(raw: string | null): { ts: string; aksi: string; catatan: string }[] {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
