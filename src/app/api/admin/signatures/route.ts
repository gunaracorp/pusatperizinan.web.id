import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { ADMIN_COOKIE, hasRole, verifyToken } from "@/lib/admin-auth";
import { appUrlFromHeaders } from "@/lib/payment/orders";

// ============================================================
// POST /api/admin/signatures — admin buat permintaan tanda tangan
// GET  /api/admin/signatures — daftar permintaan terbaru
// (langkah 14 ROADMAP-99 — e-signature dokumen kuasa)
//
// Admin mengisi data klien → dapat link unik /tanda-tangan/[id]
// (id cuid2 = token akses unguessable) untuk dikirim via WA/email.
// ============================================================

const ROLES = ["Pemohon", "Penanggung Jawab", "Pemilik Usaha"];

// Task 78 (v1.3.0): tulis ber-gate role server-side (RBAC) — permintaan
// tanda tangan dokumen kuasa = aksi operasional pesanan (OWNER/ADMIN/MANAGER).
async function session() {
  const store = await cookies();
  return await verifyToken(store.get(ADMIN_COOKIE)?.value);
}

const WRITE_ROLES = ["OWNER", "ADMIN", "MANAGER"] as const;

export async function POST(req: NextRequest) {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  if (!hasRole(me, WRITE_ROLES)) {
    return NextResponse.json(
      { success: false, error: `Role ${me.role} tidak diizinkan membuat permintaan tanda tangan.` },
      { status: 403 }
    );
  }
  try {
    const body = await req.json().catch(() => null);
    const orderNo = String(body?.orderNo || "").trim() || null;
    const signerName = String(body?.signerName || "").trim();
    const signerPhone = String(body?.signerPhone || "").trim() || null;
    const signerRole = String(body?.signerRole || "Pemohon").trim();
    const docTitle = String(body?.docTitle || "").trim() || "Surat Kuasa Pengurusan Perizinan";
    const note = String(body?.note || "").trim() || null;

    if (signerName.length < 3) {
      return NextResponse.json({ success: false, error: "Nama penanda tangan wajib (min. 3 huruf)" }, { status: 400 });
    }
    if (!ROLES.includes(signerRole)) {
      return NextResponse.json({ success: false, error: `Peran harus salah satu dari: ${ROLES.join(", ")}` }, { status: 400 });
    }
    if (orderNo) {
      const order = await db.order.findUnique({ where: { orderNo } });
      if (!order) {
        return NextResponse.json({ success: false, error: "Pesanan tidak ditemukan" }, { status: 404 });
      }
    }

    const created = await db.signatureRequest.create({
      data: { orderNo, signerName, signerPhone, signerRole, docTitle, note },
    });

    const link = `${appUrlFromHeaders(req.headers)}/tanda-tangan/${created.id}`;
    return NextResponse.json({ success: true, data: { id: created.id, link } });
  } catch (e) {
    console.error("[admin/signatures] POST error:", e);
    return NextResponse.json({ success: false, error: "Gagal membuat permintaan tanda tangan" }, { status: 500 });
  }
}

export async function GET() {
  const me = await session();
  if (!me) {
    return NextResponse.json({ success: false, error: "Tidak terautentikasi" }, { status: 401 });
  }
  try {
    const rows = await db.signatureRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({
      success: true,
      data: {
        rows: rows.map((r) => ({
          id: r.id,
          orderNo: r.orderNo,
          docTitle: r.docTitle,
          signerName: r.signerName,
          signerRole: r.signerRole,
          status: r.status,
          signedAt: r.signedAt,
          createdAt: r.createdAt,
        })),
      },
    });
  } catch (e) {
    console.error("[admin/signatures] GET error:", e);
    return NextResponse.json({ success: false, error: "Gagal memuat daftar tanda tangan" }, { status: 500 });
  }
}
