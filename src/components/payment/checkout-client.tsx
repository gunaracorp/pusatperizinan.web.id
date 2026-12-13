"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck, Clock, BadgeCheck, Loader2, ChevronRight, Users,
  Wallet, Landmark, QrCode, Store, Sparkles, Lock, ShoppingCart, Trash2, Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PACKAGES, getPackage, fmtRupiah, PAKET_LABEL, type PaketLayanan } from "@/lib/pricing";
import { socialProofFor } from "@/lib/social-proof";
import { useCartStore, cartTotal, type CartItem } from "@/lib/cart";

// ============================================================
// CHECKOUT CLIENT — pilih paket → isi data → bayar
// Jalur otomatis: Midtrans / Tripay (QRIS, VA, e-wallet, retail)
// Jalur cadangan: Mode Uji Coba (simulasi) / Transfer manual + WA
// ============================================================

interface CfgResponse {
  ok: boolean;
  provider: "midtrans" | "tripay" | "demo" | "manual";
  mode: string;
  label: string;
  methods: { code: string; label: string; group: string }[];
  manualInfo: string | null;
  whatsapp: string;
}

interface CreateResponse {
  ok: boolean;
  orderNo?: string;
  statusUrl?: string;
  redirectUrl?: string | null;
  manualMode?: boolean;
  demoMode?: boolean;
  error?: string;
}

const CATEGORY_ORDER: PaketLayanan["category"][] = ["kepatuhan", "konsultasi", "izin", "legalitas", "sertifikasi"];

/** Layanan katalog yang di-resolve via API (kode item v1/v2/v3). */
interface ResolvedService {
  id: string; name: string; price: number; strike: number | null;
  duration: string; categoryLabel: string; features: string[]; detailUrl: string;
}

/**
 * Bridge client untuk ?paket=xxx — memungkinkan /checkout di-prerender
 * statis (output:"export"): halaman server tidak lagi `await searchParams`.
 * Wajib dibungkus <Suspense> di halaman (kontrak useSearchParams).
 */
export function CheckoutFromQuery() {
  const sp = useSearchParams();
  return <CheckoutClient initialPaket={sp.get("paket") ?? ""} />;
}

export function CheckoutClient({ initialPaket }: { initialPaket: string }) {
  const [cfg, setCfg] = useState<CfgResponse | null>(null);
  const [catalogSvc, setCatalogSvc] = useState<ResolvedService | null>(null);
  const [selectedId, setSelectedId] = useState<string>(
    getPackage(initialPaket) ? initialPaket : initialPaket || PACKAGES.find((p) => p.popular)?.id || PACKAGES[0].id
  );
  const [method, setMethod] = useState<string>("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateResponse | null>(null);
  const [createdMulti, setCreatedMulti] = useState<{ ok: { res: CreateResponse; item: CartItem }[]; failed: CartItem[]; total: number } | null>(null);
  const [agreedRefund, setAgreedRefund] = useState(false);

  // ROADMAP-99 langkah 10 — keranjang multi-layanan. Item disimpan
  // localStorage (zustand persist); harga tampilan saja — server selalu
  // me-resolve ulang saat order dibuat (anti-manipulasi pricing.ts).
  const cartItems = useCartStore((s) => s.items);
  const cartHydrated = useCartStore((s) => s.hydrated);
  const cartAdd = useCartStore((s) => s.add);
  const cartRemove = useCartStore((s) => s.remove);
  const cartClear = useCartStore((s) => s.clear);

  useEffect(() => {
    fetch("/api/payment/config")
      .then((r) => r.json())
      .then((j: CfgResponse) => {
        setCfg(j);
        if (j.methods.length > 0) setMethod(j.methods[0].code);
      })
      .catch(() => setError("Gagal memuat konfigurasi pembayaran"));
  }, []);

  // Kode katalog (bukan paket siap-jual) → resolve via API (display)
  const isCatalogCode = Boolean(initialPaket) && !getPackage(initialPaket);
  useEffect(() => {
    if (!isCatalogCode || !initialPaket) return;
    let alive = true;
    fetch(`/api/payment/service-resolve?code=${encodeURIComponent(initialPaket)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not-found"))))
      .then((j: { ok: boolean; service: ResolvedService }) => {
        if (alive && j.ok) setCatalogSvc(j.service);
      })
      .catch(() => {
        if (alive) setCatalogSvc(null);
      });
    return () => {
      alive = false;
    };
  }, [isCatalogCode, initialPaket]);

  const paket = useMemo<PaketLayanan>(() => {
    const std = getPackage(selectedId);
    if (std) return std;
    if (catalogSvc && selectedId === catalogSvc.id) {
      return {
        id: catalogSvc.id,
        name: catalogSvc.name,
        tagline: catalogSvc.categoryLabel,
        price: catalogSvc.price,
        strike: catalogSvc.strike ?? undefined,
        duration: catalogSvc.duration,
        category: "izin",
        features: catalogSvc.features,
        nextSteps: [
          "Tim menghubungi WhatsApp-mu maks. 15 menit (jam kerja)",
          "Check-list dokumen disesuaikan kasusmu",
          "Pengurusan dimulai setelah data & dokumen lengkap",
        ],
      };
    }
    return PACKAGES[0];
  }, [selectedId, catalogSvc]);

  // ROADMAP-99 langkah 8 — social proof per layanan; angka identik dengan
  // halaman detail (sumber tunggal social-proof.ts, deterministik per bulan)
  const proof = useMemo(() => socialProofFor(paket.id), [paket.id]);

  // Layanan yang AKAN dipesan = item terpilih + seluruh isi keranjang
  // (tanpa duplikat). Urutan: terpilih dulu (jadi nomor invoice pertama).
  const orderItems = useMemo<CartItem[]>(() => {
    const current: CartItem = {
      id: paket.id,
      name: paket.name,
      price: paket.price,
      strike: paket.strike,
      duration: paket.duration,
    };
    return cartItems.some((i) => i.id === current.id)
      ? cartItems
      : [current, ...cartItems];
  }, [paket.id, paket.name, paket.price, paket.strike, paket.duration, cartItems]);

  const orderTotal = useMemo(() => cartTotal(orderItems), [orderItems]);

  async function submit() {
    setError(null);
    if (name.trim().length < 3) return setError("Mohon isi nama lengkap (min. 3 huruf).");
    const digits = phone.replace(/[^0-9]/g, "");
    if (digits.length < 10) return setError("Nomor WhatsApp belum benar (contoh: 081234567890).");

    setSubmitting(true);
    // Keranjang multi-layanan: satu pesanan RESMI per layanan (harga tetap
    // di-resolve server per item). Berurutan agar aman terhadap rate-limit;
    // kegagalan satu item tidak membatalkan yang sudah berhasil.
    const ok: { res: CreateResponse; item: CartItem }[] = [];
    const failed: CartItem[] = [];
    for (const item of orderItems) {
      try {
        const res = await fetch("/api/payment/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paketId: item.id,
            name: name.trim(),
            phone,
            email: email.trim() || undefined,
            notes: notes.trim() || undefined,
            method: method || undefined,
          }),
        });
        const json: CreateResponse = await res.json();
        if (json.ok) {
          ok.push({ res: json, item });
        } else {
          failed.push(item);
        }
      } catch {
        failed.push(item);
      }
    }

    if (ok.length === 0) {
      setError("Gagal membuat pesanan. Periksa koneksi lalu coba lagi.");
      setSubmitting(false);
      return;
    }

    // Redirect provider (Midtrans Snap / Tripay) hanya untuk pesanan pertama;
    // pesanan lain punya halaman status & link bayar sendiri.
    const first = ok[0]?.res ?? null;
    if (ok.length === 1 && first?.redirectUrl) {
      window.location.href = first.redirectUrl;
      return;
    }

    // Total gabungan DIKUNCI saat submit — keranjang dikosongkan setelah ini
    // sehingga memo orderTotal tak lagi merepresentasikan pesanan.
    const totalAtSubmit = orderTotal;
    if (first) setCreated(first);
    setCreatedMulti({ ok, failed, total: totalAtSubmit });
    cartClear();
    setSubmitting(false);
  }

  // ---------- Panel setelah order dibuat (demo / manual) ----------
  if (created) {
    const waText = encodeURIComponent(
      `Halo, saya ${name} sudah membuat pesanan ${created.orderNo} untuk ${paket.name}. Mohon informasi pembayarannya.`
    );
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card className="border-primary/30 shadow-xl">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              {created.demoMode ? <Sparkles className="h-8 w-8" /> : <Wallet className="h-8 w-8" />}
            </div>
            <h1 className="text-2xl font-extrabold">
              {created.demoMode ? "Pesanan Uji Coba Dibuat!" : "Pesanan Dibuat!"}
            </h1>
            <p className="text-muted-foreground">
              Nomor pesanan: <span className="font-mono font-bold text-foreground">{created.orderNo}</span>
            </p>

            {/* ROADMAP-99 langkah 10 — konfirmasi keranjang multi-layanan:
                daftar seluruh pesanan yang dibuat + total gabungan */}
            {createdMulti && createdMulti.ok.length > 1 && (
              <div className="rounded-xl border bg-muted/40 p-4 text-sm text-left space-y-2">
                <p className="font-semibold">
                  {createdMulti.ok.length} pesanan dibuat (1 layanan = 1 pesanan):
                </p>
                <ul className="divide-y">
                  {createdMulti.ok.map(({ res, item }) => (
                    <li key={res.orderNo} className="flex items-center justify-between gap-2 py-1.5">
                      <Link
                        href={res.statusUrl || "#"}
                        className="min-w-0 flex-1 truncate text-xs text-primary hover:underline"
                      >
                        {item.name}
                      </Link>
                      <span className="font-mono text-[11px] text-muted-foreground shrink-0">{res.orderNo}</span>
                    </li>
                  ))}
                </ul>
                <p className="flex items-center justify-between border-t pt-2 font-bold">
                  <span>Total gabungan</span>
                  <span className="text-primary">{fmtRupiah(createdMulti.total)}</span>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Klik nama layanan di atas untuk membuka halaman status & link pembayaran
                  masing-masing pesanan.
                </p>
              </div>
            )}

            {createdMulti && createdMulti.failed.length > 0 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm text-left">
                <p className="font-semibold text-amber-700 text-xs">
                  {createdMulti.failed.length} layanan belum terbuat pesanan:
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                  {createdMulti.failed.map((f) => (
                    <li key={f.id}>• {f.name}</li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Coba ulangi dari halaman checkout untuk layanan tersebut.
                </p>
              </div>
            )}

            {created.demoMode && (
              <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 text-sm text-left space-y-3">
                <p className="font-semibold text-primary">🧪 MODE UJI COBA</p>
                <p className="text-muted-foreground">
                  Pembayaran disimulasikan — tidak ada uang sungguhan. Lanjut ke halaman status untuk
                  menekan tombol simulasi bayar, lalu lihat alur konfirmasi otomatisnya.
                </p>
                <Link href={created.statusUrl || "#"}>
                  <Button className="w-full rounded-xl font-bold">
                    Buka Halaman Status Pesanan <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}

            {!created.demoMode && (
              <div className="rounded-xl border bg-muted/40 p-4 text-sm text-left space-y-3">
                <p className="font-semibold">Cara membayar (transfer manual):</p>
                {cfg?.manualInfo ? (
                  <pre className="whitespace-pre-wrap font-sans text-foreground/80">{cfg.manualInfo}</pre>
                ) : (
                  <p className="text-muted-foreground">
                    Info rekening akan dikirim admin ke WhatsApp-mu sekarang juga.
                  </p>
                )}
                <a href={`https://wa.me/${cfg?.whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">
                  <Button className="w-full rounded-xl font-bold">Konfirmasi via WhatsApp</Button>
                </a>
                <Link href={created.statusUrl || "#"} className="block text-center text-xs text-primary hover:underline">
                  Lihat status pesanan →
                </Link>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Simpan nomor pesanan ini. Tim kami menghubungi kamu maksimal 15 menit di jam kerja
              (08.00–20.00 WIB).
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---------- Form utama ----------
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <Badge variant="outline" className="rounded-full border-primary/30 bg-primary/5 text-primary font-semibold px-4 py-1">
          <Lock className="h-3 w-3 mr-1.5" /> Checkout Aman
        </Badge>
        <h1 className="mt-4 text-3xl md:text-4xl font-extrabold tracking-tight">
          Pesan & <span className="text-gradient-brand">Bayar Langsung</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Pilih layanan, isi data singkat, selesaikan pembayaran — dokumen diproses otomatis setelah
          bayar terkonfirmasi.
        </p>
      </div>

      {/* Strip kepercayaan */}
      <div className="mt-8 grid grid-cols-3 gap-3 text-center">
        {[
          { icon: QrCode, label: "QRIS & e-wallet" },
          { icon: Landmark, label: "VA semua bank" },
          { icon: Store, label: "Alfamart/Indomaret" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="rounded-xl border bg-card p-3">
            <Icon className="mx-auto h-5 w-5 text-primary" aria-hidden />
            <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid lg:grid-cols-5 gap-6 items-start">
        {/* KIRI: pilih paket */}
        <div className="lg:col-span-3 space-y-4">
          <h2 className="font-bold text-lg">1. Pilih layanan</h2>
          {catalogSvc && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                {catalogSvc.categoryLabel}
              </p>
              <button
                type="button"
                onClick={() => setSelectedId(catalogSvc.id)}
                aria-pressed={selectedId === catalogSvc.id}
                className={`w-full text-left rounded-xl border p-4 transition-all ${
                  selectedId === catalogSvc.id
                    ? "border-primary ring-2 ring-primary/30 bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/40 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm">{catalogSvc.name}</span>
                      <Badge className="rounded-full bg-emerald-600 text-white text-[9px] font-bold px-2 py-0">
                        PILIHAN ANDA
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      Kode item {catalogSvc.id} — dari katalog resmi PusatPerizinan.com
                    </p>
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" /> {catalogSvc.duration}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-extrabold text-sm ${selectedId === catalogSvc.id ? "text-primary" : ""}`}>
                      {fmtRupiah(catalogSvc.price)}
                    </p>
                    {catalogSvc.strike && (
                      <p className="text-[11px] text-muted-foreground line-through">{fmtRupiah(catalogSvc.strike)}</p>
                    )}
                  </div>
                </div>
              </button>
            </div>
          )}
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1 pay-scroll">
            {CATEGORY_ORDER.map((cat) => {
              const items = PACKAGES.filter((p) => p.category === cat);
              if (!items.length) return null;
              return (
                <div key={cat}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    {PAKET_LABEL[cat]}
                  </p>
                  <div className="space-y-2.5">
                    {items.map((p) => {
                      const active = p.id === selectedId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          aria-pressed={active}
                          className={`w-full text-left rounded-xl border p-4 transition-all ${
                            active
                              ? "border-primary ring-2 ring-primary/30 bg-primary/5 shadow-md"
                              : "border-border hover:border-primary/40 hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm">{p.name}</span>
                                {p.popular && (
                                  <Badge className="rounded-full bg-gold text-gold-foreground text-[9px] font-bold px-2 py-0">
                                    TERLARIS
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{p.tagline}</p>
                              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Clock className="h-3 w-3" /> {p.duration}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className={`font-extrabold text-sm ${active ? "text-primary" : ""}`}>
                                {fmtRupiah(p.price)}
                              </p>
                              {p.strike && (
                                <p className="text-[11px] text-muted-foreground line-through">{fmtRupiah(p.strike)}</p>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* KANAN: data + ringkasan */}
        <div className="lg:col-span-2 space-y-4 lg:sticky lg:top-24">
          <h2 className="font-bold text-lg">2. Data pemesan</h2>
          <Card className="border-border/70 shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ck-name">Nama lengkap *</Label>
                <Input
                  id="ck-name"
                  placeholder="Nama sesuai KTP"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ck-phone">Nomor WhatsApp *</Label>
                <Input
                  id="ck-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="0812xxxxxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
                <p className="text-[11px] text-muted-foreground">
                  Dokumen & konfirmasi dikirim ke nomor ini.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ck-email">Email (opsional)</Label>
                <Input
                  id="ck-email"
                  type="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ck-notes">Catatan (opsional)</Label>
                <Textarea
                  id="ck-notes"
                  rows={2}
                  placeholder="cth: usaha kopi kecil di Bandung, mau NIB dulu"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Metode Tripay */}
              {cfg?.provider === "tripay" && cfg.methods.length > 0 && (
                <div className="space-y-2">
                  <Label>3. Metode pembayaran</Label>
                  <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1 pay-scroll">
                    {cfg.methods.map((m) => (
                      <button
                        key={m.code}
                        type="button"
                        onClick={() => setMethod(m.code)}
                        aria-pressed={method === m.code}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-all ${
                          method === m.code
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {cfg && cfg.provider !== "tripay" && (
                <div className="rounded-lg bg-muted/50 border px-3 py-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Pembayaran:</span> {cfg.label}
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-lg bg-destructive/10 text-destructive text-xs font-semibold px-3 py-2">
                  {error}
                </p>
              )}

              {/* Persetujuan Ketentuan Refund — PP 80/2019 Pasal 71 & UU 8/1999 Pasal 18:
                  syarat refund harus terlihat & disetujui SEBELUM pembayaran */}
              <label
                htmlFor="agree-refund"
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-muted/30 px-3 py-3 text-[11px] leading-relaxed text-foreground/85"
              >
                <input
                  id="agree-refund"
                  type="checkbox"
                  checked={agreedRefund}
                  onChange={(e) => setAgreedRefund(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                />
                <span>
                  Saya telah membaca dan menyetujui{" "}
                  <Link href="/ketentuan-refund" target="_blank" className="font-semibold text-primary hover:underline">
                    Ketentuan Refund
                  </Link>{" "}
                  dan{" "}
                  <Link href="/garansi" target="_blank" className="font-semibold text-primary hover:underline">
                    Ketentuan Garansi
                  </Link>
                  : garansi 100% uang kembali berlaku bila izin gagal terbit karena
                  kesalahan PusatPerizinan.com; pembatalan atau penghentian oleh saya di
                  tengah pekerjaan dihitung dengan Skema Refund Berjenjang T0–T5
                  (100%/80%/50%/25%/0% dana jasa) dikurangi biaya pihak ketiga yang terbukti
                  keluar dan tidak dapat dipulihkan.
                </span>
              </label>

              <Button
                className="w-full rounded-xl font-extrabold text-base h-12 shadow-lg shadow-primary/20"
                onClick={submit}
                disabled={submitting || !agreedRefund}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Menyiapkan pembayaran…
                  </>
                ) : (
                  <>
                    {cartHydrated && cartItems.length > 0 && <ShoppingCart className="h-4 w-4" />}
                    Bayar Sekarang — {fmtRupiah(orderTotal)}
                  </>
                )}
              </Button>
              {!agreedRefund && (
                <p className="text-center text-[11px] text-muted-foreground">
                  Centang persetujuan ketentuan refund di atas untuk mengaktifkan tombol pembayaran.
                </p>
              )}

              {/* ROADMAP-99 langkah 8 — social proof per layanan (angka sama
                  dgn halaman detail: sumber social-proof.ts bersumber
                  TRUST_METRICS, deterministik per bulan) */}
              <p className="flex items-center justify-center gap-1.5 rounded-lg bg-primary/5 px-3 py-2 text-[11px] font-semibold text-primary">
                <Users className="h-3.5 w-3.5" aria-hidden /> ±{proof.label}
              </p>

              {/* ROADMAP-99 langkah 48 — badge Garansi 100% uang kembali
                  (revisi dewan pakar v3.0: + rujukan Ketentuan Refund) */}
              <Link
                href="/garansi"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-[11px] font-semibold text-foreground transition hover:bg-primary/10"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden /> Garansi 100% uang kembali — bila gagal karena kesalahan kami ·{" "}
                <span className="text-primary">Skema refund pembatalan klien: T0–T5</span>
              </Link>

              <div className="flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Terenkripsi
                </span>
                <span className="inline-flex items-center gap-1">
                  <BadgeCheck className="h-3.5 w-3.5 text-primary" /> Dokumen resmi
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" /> Diproses hari ini
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Ringkasan harga */}
          <Card className="border-primary/25 bg-primary/5">
            <CardContent className="p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Ringkasan</p>
              <p className="mt-1 font-bold text-sm">{paket.name}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <div>
                  {paket.strike && (
                    <span className="mr-2 text-xs text-muted-foreground line-through">{fmtRupiah(paket.strike)}</span>
                  )}
                  <span className="text-2xl font-extrabold text-primary">{fmtRupiah(paket.price)}</span>
                </div>
                {paket.strike && (
                  <Badge className="rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    Hemat {fmtRupiah(paket.strike - paket.price)}
                  </Badge>
                )}
              </div>
              <ul className="mt-3 space-y-1.5">
                {paket.features.slice(0, 3).map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-foreground/75">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" /> {f}
                  </li>
                ))}
              </ul>

              {/* ROADMAP-99 langkah 10 — keranjang multi-layanan: tambah layanan,
                  hapus, dan total gabungan. Hanya dirender setelah rehidrasi
                  persist (anti flash SSR). */}
              {cartHydrated && (
                <div className="mt-4 border-t border-primary/20 pt-3 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <ShoppingCart className="mr-1 inline h-3.5 w-3.5" aria-hidden /> Keranjang ({cartItems.length})
                  </p>
                  {cartItems.length > 0 ? (
                    <ul className="space-y-1.5">
                      {cartItems.map((i) => (
                        <li key={i.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0 flex-1 truncate text-foreground/80">{i.name}</span>
                          <span className="font-semibold shrink-0">{fmtRupiah(i.price)}</span>
                          <button
                            type="button"
                            onClick={() => cartRemove(i.id)}
                            aria-label={`Hapus ${i.name} dari keranjang`}
                            className="text-muted-foreground hover:text-destructive shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Belum ada. Tambah layanan lain untuk dibayar sekaligus satu data pemesan.
                    </p>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      cartAdd({
                        id: paket.id,
                        name: paket.name,
                        price: paket.price,
                        strike: paket.strike,
                        duration: paket.duration,
                      })
                    }
                    disabled={cartItems.some((i) => i.id === paket.id)}
                    className="w-full rounded-lg text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {cartItems.some((i) => i.id === paket.id) ? "Sudah ada di keranjang" : "Tambah layanan ini ke keranjang"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Catatan bawah */}
      <p className="mt-10 text-center text-xs text-muted-foreground max-w-2xl mx-auto">
        Harga adalah jasa konsultan PusatPerizinan.com. Biaya resmi negara/notaris (bila ada)
        ditagihkan terpisah sesuai zonasi wilayah & jenis usaha — selalu diinformasikan lebih dulu,
        tidak pernah ada biaya kejutan.
      </p>
    </div>
  );
}
