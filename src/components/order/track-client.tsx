"use client";

// ============================================================
// PUSATPERIZINAN.COM — TRACK CLIENT (langkah 15 ROADMAP-99)
// Timeline progres pesanan dari data server NYATA:
//   dibuat (createdAt) → lunas (paidAt) → deret OrderEvent admin.
// Dipoll tiap 10 detik selama halaman terbuka; nomor pesanan di-URL
// (/lacak?no=...) bisa dibagikan/disimpan ulang klien.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck, ClipboardList, FileCheck2, FileSearch, Loader2, PackageCheck,
  Search, StickyNote, Wallet, XCircle, Clock3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { fmtRupiah } from "@/lib/pricing";

interface TrackEvent {
  stage: string;
  message: string;
  actor: string;
  createdAt: string;
}
interface TrackData {
  order: {
    orderNo: string;
    serviceName: string;
    amount: number;
    customerName: string;
    status: string;
    createdAt: string;
    paidAt: string | null;
  };
  events: TrackEvent[];
}

const STAGE_META: Record<string, { label: string; icon: typeof FileCheck2; color: string }> = {
  VERIFIKASI: { label: "Verifikasi Dokumen", icon: FileSearch, color: "bg-sky-600" },
  DIPROSES: { label: "Diproses", icon: ClipboardList, color: "bg-indigo-600" },
  DOKUMEN: { label: "Dokumen Terbit", icon: FileCheck2, color: "bg-emerald-600" },
  SELESAI: { label: "Selesai", icon: PackageCheck, color: "bg-emerald-700" },
  CATATAN: { label: "Catatan", icon: StickyNote, color: "bg-amber-600" },
};

function wib(date: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(date));
  } catch {
    return date;
  }
}

export function TrackFromQuery() {
  const sp = useSearchParams();
  return <TrackClient initialNo={sp.get("no") ?? ""} />;
}

export function TrackClient({ initialNo }: { initialNo: string }) {
  const [orderNo, setOrderNo] = useState(initialNo);
  const [data, setData] = useState<TrackData | null>(null);
  const [loading, setLoading] = useState(Boolean(initialNo));
  const [notFound, setNotFound] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async (no: string) => {
    if (!no.trim()) return;
    try {
      const res = await fetch(`/api/order/track?no=${encodeURIComponent(no.trim())}`, { cache: "no-store" });
      if (res.status === 404) {
        setData(null);
        setNotFound(true);
        return;
      }
      const json = (await res.json()) as { ok?: boolean; success?: boolean; data?: TrackData; error?: string };
      if (json.success && json.data) {
        setData(json.data);
        setNotFound(false);
      } else {
        setData(null);
        setNotFound(true);
      }
    } catch {
      // polling berikutnya mencoba lagi
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialNo) return;
    void load(initialNo);
    pollRef.current = setInterval(() => void load(initialNo), 10000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [initialNo, load]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!orderNo.trim()) return;
    setLoading(true);
    setData(null);
    setNotFound(false);
    void load(orderNo);
  }

  const order = data?.order;
  const paid = order?.status === "PAID";
  const pendingPayment = order && !paid && ["PENDING", "CHALLENGE"].includes(order.status);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:py-16">
      <div className="text-center max-w-xl mx-auto">
        <Badge variant="outline" className="rounded-full border-primary/30 bg-primary/5 text-primary font-semibold px-4 py-1">
          <PackageCheck className="h-3 w-3 mr-1.5" /> Lacak Progres
        </Badge>
        <h1 className="mt-4 text-3xl md:text-4xl font-extrabold tracking-tight">
          Lacak <span className="text-gradient-brand">Progres Pesanan</span>
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Masukkan nomor pesanan (contoh: INV-20261204-A1B2C3) untuk melihat tahap kerja terbaru —
          halaman ini diperbarui otomatis.
        </p>
      </div>

      <form onSubmit={submit} className="mt-8 flex gap-2">
        <Input
          value={orderNo}
          onChange={(e) => setOrderNo(e.target.value)}
          placeholder="INV-YYYYMMDD-XXXXXX"
          className="h-12 font-mono uppercase"
          aria-label="Nomor pesanan"
        />
        <Button type="submit" className="h-12 px-6 rounded-xl font-extrabold" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Lacak
        </Button>
      </form>

      {notFound && !loading && (
        <Card className="mt-8 border-destructive/30">
          <CardContent className="p-6 text-center space-y-2">
            <XCircle className="mx-auto h-10 w-10 text-destructive" />
            <p className="font-bold">Pesanan tidak ditemukan</p>
            <p className="text-sm text-muted-foreground">
              Periksa kembali nomor pesanan Anda (tersedia di halaman konfirmasi checkout &amp; WhatsApp).
            </p>
          </CardContent>
        </Card>
      )}

      {order && (
        <Card className="mt-8 border-border/70 shadow-lg">
          <CardContent className="p-6 space-y-5">
            {/* Rincian singkat */}
            <div className="rounded-xl border bg-muted/30 p-4 text-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">No. Pesanan</span>
                <span className="font-mono font-bold">{order.orderNo}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Layanan</span>
                <span className="font-semibold text-right">{order.serviceName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Nilai</span>
                <span className="font-bold text-primary">{fmtRupiah(order.amount)}</span>
              </div>
            </div>

            {/* Timeline */}
            <ol className="relative space-y-5 border-l-2 border-border/60 pl-6">
              {/* 1. Dibuat — selalu ada */}
              <li className="relative">
                <span className="absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <BadgeCheck className="h-3.5 w-3.5" />
                </span>
                <p className="text-sm font-bold">Pesanan dibuat</p>
                <p className="text-xs text-muted-foreground">{wib(order.createdAt)} WIB</p>
              </li>

              {/* 2. Pembayaran — dari status nyata */}
              <li className="relative">
                <span
                  className={`absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full text-white ${
                    paid ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                >
                  {paid ? <Wallet className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5 animate-pulse" />}
                </span>
                <p className="text-sm font-bold">{paid ? "Pembayaran diterima" : "Menunggu pembayaran"}</p>
                <p className="text-xs text-muted-foreground">
                  {paid
                    ? `${wib(order.paidAt ?? order.createdAt)} WIB`
                    : "Selesaikan pembayaran agar tim kami mulai bekerja."}
                </p>
              </li>

              {/* 3+. Progres kerja — OrderEvent dari admin (nyata, tidak dibuat-buat) */}
              {data?.events.map((ev, i) => {
                const meta = STAGE_META[ev.stage] ?? STAGE_META.CATATAN;
                const Icon = meta.icon;
                return (
                  <li key={`${ev.createdAt}-${i}`} className="relative">
                    <span className={`absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full text-white ${meta.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-sm font-bold">{meta.label}</p>
                    <p className="text-xs text-foreground/80">{ev.message}</p>
                    <p className="text-xs text-muted-foreground">{wib(ev.createdAt)} WIB</p>
                  </li>
                );
              })}

              {/* Belum ada progres kerja tercatat */}
              {data?.events.length === 0 && paid && (
                <li className="relative">
                  <span className="absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full bg-stone-300 text-white">
                    <Clock3 className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-sm font-bold text-muted-foreground">Pemrosesan disiapkan</p>
                  <p className="text-xs text-muted-foreground">
                    Tim kami sudah menerima pesanan — pembaruan tahap kerja akan tampil di sini.
                  </p>
                </li>
              )}
            </ol>

            {pendingPayment && (
              <Link href={`/payment/${encodeURIComponent(order.orderNo)}`}>
                <Button className="w-full rounded-xl font-bold">
                  <Wallet className="h-4 w-4" /> Buka Halaman Pembayaran
                </Button>
              </Link>
            )}

            <p className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Diperbarui otomatis tiap 10 detik.
            </p>
          </CardContent>
        </Card>
      )}

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Nomor pesanan tidak ada di tangan?{" "}
        <Link href="/checkout" className="text-primary hover:underline">
          Buat pesanan baru
        </Link>{" "}
        atau{" "}
        <Link href="/#layanan" className="text-primary hover:underline">
          lihat layanan
        </Link>
        .
      </p>
    </div>
  );
}
