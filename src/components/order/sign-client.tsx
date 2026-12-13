"use client";

// ============================================================
// PUSATPERIZINAN.COM — SIGN CLIENT (langkah 14 ROADMAP-99)
// Canvas tanda tangan (pointer events: mouse, stylus, sentuh) →
// PNG dataURL → POST /api/signature/[id] → status SIGNED.
// Risiko yang dijaga: drawing di-offset oleh scroll (pakai
// getBoundingClientRect setiap stroke), canvas blur di layar
// retina (kalikan devicePixelRatio), scroll saat menandatangani
// di HP (touch-action: none).
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Eraser, FileSignature, Loader2, PenLine, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CONTACT } from "@/lib/site";

interface SigData {
  id: string;
  orderNo: string | null;
  docTitle: string;
  signerName: string;
  signerRole: string;
  note: string | null;
  status: string;
  signedAt: string | null;
  signatureData: string | null;
}

function wib(date: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(date));
  } catch {
    return date;
  }
}

export function SignClient({ id }: { id: string }) {
  const [data, setData] = useState<SigData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);

  // ---------- Muat data ----------
  useEffect(() => {
    fetch(`/api/signature/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 404) throw new Error("not-found");
        return res.json();
      })
      .then((j: { success: boolean; data?: SigData }) => {
        if (j.success && j.data) setData(j.data);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  // ---------- Inisialisasi canvas (retina-sharp) ----------
  useEffect(() => {
    if (!data || data.status !== "PENDING") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [data]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastRef.current = pos(e);
  };

  const move = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const p = pos(e);
    const l = lastRef.current ?? p;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastRef.current = p;
    setHasInk(true);
  }, []);

  const end = () => {
    drawingRef.current = false;
    lastRef.current = null;
  };

  function clearCanvas() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHasInk(false);
  }

  async function submit() {
    setError(null);
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) {
      setError("Tanda tangan masih kosong — tulis tanda tangan Anda di kotak putih.");
      return;
    }
    if (!consent) {
      setError("Centang persetujuan sebelum menandatangani.");
      return;
    }
    setSubmitting(true);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const res = await fetch(`/api/signature/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signatureData: dataUrl, consent: true }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!json.success) {
        setError(json.error || "Gagal menyimpan tanda tangan. Coba lagi.");
      } else {
        // Muat ulang → status jadi SIGNED, tampil panel konfirmasi
        const fresh = await fetch(`/api/signature/${encodeURIComponent(id)}`, { cache: "no-store" });
        const fj = (await fresh.json()) as { success: boolean; data?: SigData };
        if (fj.success && fj.data) setData(fj.data);
      }
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- Loading / 404 ----------
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Memuat dokumen…</p>
        </div>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <XCircle className="mx-auto h-12 w-12 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-bold">Dokumen tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tautan tidak valid atau sudah kedaluwarsa. Hubungi admin PusatPerizinan.com untuk tautan baru.
        </p>
        <Link href="/">
          <Button className="mt-6 rounded-xl font-bold">Kembali ke Beranda</Button>
        </Link>
      </div>
    );
  }

  // ---------- Sudah ditandatangani ----------
  if (data.status === "SIGNED") {
    const waText = encodeURIComponent(
      `Halo PusatPerizinan.com, saya ${data.signerName} sudah menandatangani dokumen "${data.docTitle}"${data.orderNo ? ` untuk pesanan ${data.orderNo}` : ""}. Terima kasih.`
    );
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 md:py-16">
        <Card className="border-emerald-500/40 shadow-xl">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 animate-in zoom-in-50 duration-500">
              <Check className="h-10 w-10" />
            </div>
            <h1 className="text-2xl font-extrabold">Tanda tangan tersimpan!</h1>
            <p className="text-sm text-muted-foreground">
              Dokumen <span className="font-semibold text-foreground">{data.docTitle}</span> telah ditandatangani
              oleh <span className="font-semibold text-foreground">{data.signerName}</span> ({data.signerRole})
              pada {data.signedAt ? wib(data.signedAt) : ""} WIB.
            </p>
            {data.signatureData && (
              <div className="mx-auto max-w-sm rounded-xl border bg-white p-3">
                <img src={data.signatureData} alt={`Tanda tangan ${data.signerName}`} className="h-auto w-full" />
              </div>
            )}
            <a href={`https://wa.me/${CONTACT.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer" className="block">
              <Button className="w-full rounded-xl font-bold">Kabari Admin via WhatsApp</Button>
            </a>
            <p className="text-xs text-muted-foreground">
              Salinan tanda tangan otomatis tersimpan di sistem kami dan dapat dilihat admin kapan saja.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---------- VOID ----------
  if (data.status === "VOID") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <XCircle className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-4 text-xl font-bold">Permintaan dibatalkan</h1>
        <p className="mt-2 text-sm text-muted-foreground">Hubungi admin untuk permintaan tanda tangan baru.</p>
      </div>
    );
  }

  // ---------- Form tanda tangan ----------
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:py-16">
      <div className="text-center">
        <Badge variant="outline" className="rounded-full border-primary/30 bg-primary/5 text-primary font-semibold px-4 py-1">
          <FileSignature className="h-3 w-3 mr-1.5" /> Tanda Tangan Elektronik
        </Badge>
        <h1 className="mt-4 text-2xl md:text-3xl font-extrabold tracking-tight">{data.docTitle}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Untuk: <span className="font-semibold text-foreground">{data.signerName}</span> · {data.signerRole}
          {data.orderNo && (
            <>
              {" "}· Pesanan <span className="font-mono">{data.orderNo}</span>
            </>
          )}
        </p>
        {data.note && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs text-foreground/80">
            <span className="font-bold text-amber-700">Catatan admin: </span>
            {data.note}
          </p>
        )}
      </div>

      <Card className="mt-8 border-border/70 shadow-lg">
        <CardContent className="p-6 space-y-5">
          <div>
            <p className="text-sm font-bold flex items-center gap-1.5">
              <PenLine className="h-4 w-4 text-primary" /> Tanda tangan di kotak putih
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Gunakan jari (layar sentuh) atau mouse. Tanda tangan valid sebagai persetujuan elektronik
              atas dokumen di atas (UU ITE No. 11/2008 &amp; PP No. 71/2019).
            </p>
          </div>

          <div className="relative">
            <canvas
              ref={canvasRef}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={end}
              onPointerLeave={end}
              className="h-[200px] w-full touch-none rounded-xl border-2 border-dashed border-border bg-white"
              aria-label="Area tanda tangan"
            />
            <div className="pointer-events-none absolute bottom-2 left-3 right-3 border-b border-border/60" />
            <button
              type="button"
              onClick={clearCanvas}
              className="absolute right-2 top-2 flex items-center gap-1 rounded-lg border bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-destructive"
            >
              <Eraser className="h-3.5 w-3.5" /> Hapus
            </button>
          </div>

          <label
            htmlFor="agree-esign"
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-muted/30 px-3 py-3 text-[11px] leading-relaxed text-foreground/85"
          >
            <input
              id="agree-esign"
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />
            <span>
              Saya, <strong>{data.signerName}</strong>, menandatangani dokumen di atas secara sadar tanpa
              paksaan dan menyetujui seluruh isinya, serta mengizinkan PusatPerizinan.com mengurus
              perizinan terkait atas nama saya.
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 text-destructive text-xs font-semibold px-3 py-2">
              {error}
            </p>
          )}

          <Button
            onClick={submit}
            disabled={submitting || !hasInk || !consent}
            className="w-full h-12 rounded-xl font-extrabold text-base"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan…
              </>
            ) : (
              <>
                <ShieldCheck className="h-5 w-5" /> Tanda Tangani &amp; Kirim
              </>
            )}
          </Button>
          {!hasInk && (
            <p className="text-center text-[11px] text-muted-foreground">
              Tulis tanda tangan Anda terlebih dulu untuk mengaktifkan tombol.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
