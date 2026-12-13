"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft, Building2, CheckCircle2, CircleDashed, ExternalLink, Eye, Loader2,
  Pencil, Plus, Save, Search, Trash2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { EmptyState, SkeletonRows, relativeTime, useAdminData, formatRp } from "@/components/admin/shared";
import type { CmsService, CmsServiceCategory } from "@/lib/content-cms";

// ============================================================
// MISSION CONTROL — Tab "Layanan (CMS)" — PP Content OS Tahap 1
// Kelola layanan katalog dari database: muncul di /layanan &
// /layanan/{slug} TANPA rebuild. Konten statis repo tidak disentuh.
// ============================================================

interface ServicesData {
  services: CmsService[];
  categories: CmsServiceCategory[];
  stats: { total: number; published: number; draft: number; archived: number };
}

interface StringListEditorProps {
  label: string;
  hint?: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}

/** Editor daftar string sederhana (fitur / syarat / langkah proses) */
function StringListEditor({ label, hint, items, onChange, placeholder }: StringListEditorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-stone-300">{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 border-stone-700 text-xs text-stone-300 hover:bg-stone-800"
          onClick={() => onChange([...items, ""])}
        >
          <Plus aria-hidden className="mr-1 h-3 w-3" /> Tambah
        </Button>
      </div>
      {hint && <p className="text-[11px] text-stone-500">{hint}</p>}
      {items.length === 0 && <p className="text-xs text-stone-600">Belum ada item.</p>}
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex gap-2">
            <Input
              value={item}
              placeholder={placeholder}
              onChange={(e) => {
                const next = [...items];
                next[i] = e.target.value;
                onChange(next);
              }}
              className="border-stone-700 bg-stone-900/60 text-stone-100"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus item ${i + 1}`}
              className="shrink-0 text-stone-500 hover:text-rose-300"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              <Trash2 aria-hidden className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

interface FaqEditorProps {
  items: { question: string; answer: string }[];
  onChange: (items: { question: string; answer: string }[]) => void;
}

/** Editor FAQ (pasangan tanya-jawab) */
function FaqEditor({ items, onChange }: FaqEditorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-stone-300">FAQ Layanan</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 border-stone-700 text-xs text-stone-300 hover:bg-stone-800"
          onClick={() => onChange([...items, { question: "", answer: "" }])}
        >
          <Plus aria-hidden className="mr-1 h-3 w-3" /> Tambah
        </Button>
      </div>
      {items.length === 0 && <p className="text-xs text-stone-600">Belum ada FAQ.</p>}
      <div className="space-y-3">
        {items.map((f, i) => (
          <div key={i} className="rounded-lg border border-stone-800 bg-stone-900/40 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                FAQ {i + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Hapus FAQ ${i + 1}`}
                className="h-7 w-7 text-stone-500 hover:text-rose-300"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <X aria-hidden className="h-4 w-4" />
              </Button>
            </div>
            <Input
              value={f.question}
              placeholder="Pertanyaan"
              onChange={(e) => {
                const next = [...items];
                next[i] = { ...next[i], question: e.target.value };
                onChange(next);
              }}
              className="mb-2 border-stone-700 bg-stone-900/60 text-stone-100"
            />
            <Textarea
              value={f.answer}
              placeholder="Jawaban"
              rows={2}
              onChange={(e) => {
                const next = [...items];
                next[i] = { ...next[i], answer: e.target.value };
                onChange(next);
              }}
              className="border-stone-700 bg-stone-900/60 text-stone-100"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ServiceFormState {
  id: string | null;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  description: string;
  categoryId: string;
  features: string[];
  requirements: string[];
  procedure: string[];
  faq: { question: string; answer: string }[];
  timeline: string;
  authority: string;
  priceFrom: string;
  promoPrice: string;
  promoUntil: string;
  ctaText: string;
  ctaAnchor: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  noindex: boolean;
  featured: boolean;
  sortOrder: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
}

function emptyForm(): ServiceFormState {
  return {
    id: null,
    slug: "",
    title: "",
    subtitle: "",
    summary: "",
    description: "",
    categoryId: "",
    features: [],
    requirements: [],
    procedure: [],
    faq: [],
    timeline: "",
    authority: "",
    priceFrom: "",
    promoPrice: "",
    promoUntil: "",
    ctaText: "Konsultasi Sekarang",
    ctaAnchor: "#konsultasi",
    metaTitle: "",
    metaDescription: "",
    keywords: "",
    noindex: false,
    featured: false,
    sortOrder: "0",
    status: "DRAFT",
  };
}

function serviceToForm(s: CmsService): ServiceFormState {
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    subtitle: s.subtitle,
    summary: s.summary,
    description: s.description,
    categoryId: s.categoryId ?? "",
    features: s.features,
    requirements: s.requirements,
    procedure: s.procedure,
    faq: s.faq,
    timeline: s.timeline,
    authority: s.authority,
    priceFrom: s.priceFrom === null ? "" : String(s.priceFrom),
    promoPrice: s.promoPrice === null ? "" : String(s.promoPrice),
    promoUntil: s.promoUntil ? s.promoUntil.slice(0, 10) : "",
    ctaText: s.ctaText,
    ctaAnchor: s.ctaAnchor,
    metaTitle: s.metaTitle === s.title ? "" : s.metaTitle,
    metaDescription: s.metaDescription === s.summary ? "" : s.metaDescription,
    keywords: s.keywords,
    noindex: s.noindex,
    featured: s.featured,
    sortOrder: String(s.sortOrder),
    status: s.status,
  };
}

const STATUS_BADGE: Record<string, string> = {
  PUBLISHED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  DRAFT: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  ARCHIVED: "bg-stone-500/15 text-stone-400 border-stone-500/30",
};

export function ServicesTab() {
  const { toast } = useToast();
  const { data, loading, error, reload } = useAdminData<ServicesData>("/api/admin/services");
  const [form, setForm] = useState<ServiceFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [catFilter, setCatFilter] = useState<string>("ALL");

  const filtered = useMemo(() => {
    const list = data?.services ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (catFilter !== "ALL" && s.categoryId !== catFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q)
      );
    });
  }, [data, search, statusFilter, catFilter]);

  function startNew() {
    setForm(emptyForm());
  }

  function startEdit(s: CmsService) {
    setForm(serviceToForm(s));
  }

  function set<K extends keyof ServiceFormState>(key: K, value: ServiceFormState[K]) {
    setForm((f) => (f ? { ...f, [key]: value } : f));
  }

  function formPayload(state: ServiceFormState) {
    return {
      slug: state.slug,
      title: state.title,
      subtitle: state.subtitle,
      summary: state.summary,
      description: state.description,
      categoryId: state.categoryId || null,
      features: state.features.map((x) => x.trim()).filter(Boolean),
      requirements: state.requirements.map((x) => x.trim()).filter(Boolean),
      procedure: state.procedure.map((x) => x.trim()).filter(Boolean),
      faq: state.faq.filter((f) => f.question.trim() && f.answer.trim()),
      timeline: state.timeline,
      authority: state.authority,
      priceFrom: state.priceFrom,
      promoPrice: state.promoPrice,
      promoUntil: state.promoUntil,
      ctaText: state.ctaText,
      ctaAnchor: state.ctaAnchor,
      metaTitle: state.metaTitle,
      metaDescription: state.metaDescription,
      keywords: state.keywords,
      noindex: state.noindex,
      featured: state.featured,
      sortOrder: Number(state.sortOrder) || 0,
      status: state.status,
    };
  }

  async function save() {
    if (!form) return;
    if (!form.title.trim() || !form.summary.trim()) {
      toast({ title: "Lengkapi dulu", description: "Judul dan ringkasan wajib diisi.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch(isEdit ? `/api/admin/services/${form.id}` : "/api/admin/services", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formPayload(form)),
      });
      const json = await res.json();
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      if (!json.success) {
        toast({ title: "Gagal menyimpan", description: json.error, variant: "destructive" });
        return;
      }
      toast({
        title: isEdit ? "Layanan diperbarui" : "Layanan dibuat",
        description:
          form.status === "PUBLISHED"
            ? `Tampil langsung di /layanan/${json.data?.slug ?? form.slug} tanpa deploy.`
            : "Tersimpan sebagai draft — belum tampil di publik.",
      });
      setForm(null);
      reload();
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(s: CmsService) {
    const nextStatus = s.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = await res.json();
    if (!json.success) {
      toast({ title: "Gagal", description: json.error, variant: "destructive" });
      return;
    }
    toast({
      title: nextStatus === "PUBLISHED" ? "Layanan terbit" : "Layanan diturunkan ke draft",
      description:
        nextStatus === "PUBLISHED"
          ? `Tampil di /layanan/${s.slug} — ping IndexNow dikirim otomatis.`
          : "Halaman tidak lagi tampil di katalog.",
    });
    reload();
  }

  async function remove(s: CmsService) {
    if (!confirm(`Hapus layanan "${s.title}"? Snapshot revisi tetap tersimpan untuk pemulihan.`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!json.success) {
      toast({ title: "Gagal menghapus", description: json.error, variant: "destructive" });
      return;
    }
    toast({ title: "Layanan dihapus", description: `Snapshot revisi "${s.title}" tersimpan.` });
    reload();
  }

  // ---------- FORM VIEW ----------
  if (form) {
    const metaLen = form.metaTitle.trim() || form.title;
    const descLen = form.metaDescription.trim() || form.summary;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setForm(null)}
            className="border-stone-700 text-stone-300 hover:bg-stone-800"
          >
            <ArrowLeft aria-hidden className="mr-2 h-4 w-4" /> Kembali ke daftar
          </Button>
          <div className="flex items-center gap-2">
            <Select value={form.status} onValueChange={(v) => set("status", v as ServiceFormState["status"])}>
              <SelectTrigger className="w-44 border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Status publikasi">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PUBLISHED">Terbit (Publish)</SelectItem>
                <SelectItem value="ARCHIVED">Arsip</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={save}
              disabled={saving}
              className="bg-emerald-600 text-white hover:bg-emerald-500"
            >
              {saving ? <Loader2 aria-hidden className="mr-2 h-4 w-4 animate-spin" /> : <Save aria-hidden className="mr-2 h-4 w-4" />}
              {form.id ? "Simpan Perubahan" : "Buat Layanan"}
            </Button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Kolom utama */}
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
              <h3 className="mb-4 text-sm font-bold text-stone-200">Identitas Layanan</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Judul *</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    placeholder="mis. Pengurusan NIB Usaha Mikro"
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Slug URL (kosongkan = dari judul)</Label>
                  <Input
                    value={form.slug}
                    onChange={(e) => set("slug", e.target.value)}
                    placeholder="pengurusan-nib-usaha-mikro"
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                  <p className="text-[11px] text-stone-500">
                    Halaman: <code className="text-stone-400">pusatperizinan.com/layanan/{form.slug || "…"}</code> — tampil tanpa deploy setelah terbit.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Subjudul</Label>
                  <Input
                    value={form.subtitle}
                    onChange={(e) => set("subtitle", e.target.value)}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Ringkasan * (kartu katalog, 1–2 kalimat)</Label>
                  <Textarea
                    value={form.summary}
                    onChange={(e) => set("summary", e.target.value)}
                    rows={2}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Deskripsi Panjang (paragraf dipisah baris kosong)</Label>
                  <Textarea
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    rows={6}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
              <h3 className="mb-4 text-sm font-bold text-stone-200">Detail Layanan</h3>
              <div className="space-y-5">
                <StringListEditor
                  label="Fitur / Keuntungan"
                  items={form.features}
                  onChange={(v) => set("features", v)}
                  placeholder="mis. NIB terbit 1 hari kerja"
                />
                <StringListEditor
                  label="Syarat / Dokumen"
                  items={form.requirements}
                  onChange={(v) => set("requirements", v)}
                  placeholder="mis. KTP & NPWP pemilik"
                />
                <StringListEditor
                  label="Langkah Proses (≥3 langkah → JSON-LD HowTo otomatis)"
                  items={form.procedure}
                  onChange={(v) => set("procedure", v)}
                  placeholder="mis. Konsultasi kebutuhan usaha"
                />
                <FaqEditor items={form.faq} onChange={(v) => set("faq", v)} />
              </div>
            </div>

            <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
              <h3 className="mb-4 text-sm font-bold text-stone-200">SEO</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-stone-300">
                    Meta Title <span className={`ml-2 text-[11px] ${metaLen.length > 60 ? "text-amber-400" : "text-stone-500"}`}>{metaLen.length}/60</span>
                  </Label>
                  <Input
                    value={form.metaTitle}
                    onChange={(e) => set("metaTitle", e.target.value)}
                    placeholder={form.title || "Fallback: judul layanan"}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">
                    Meta Description <span className={`ml-2 text-[11px] ${descLen.length > 160 ? "text-amber-400" : descLen.length < 110 ? "text-stone-500" : "text-emerald-400"}`}>{descLen.length}/160</span>
                  </Label>
                  <Textarea
                    value={form.metaDescription}
                    onChange={(e) => set("metaDescription", e.target.value)}
                    rows={2}
                    placeholder="Fallback: ringkasan layanan"
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Keywords (dipisah koma)</Label>
                  <Input
                    value={form.keywords}
                    onChange={(e) => set("keywords", e.target.value)}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-6">
                  <label className="flex items-center gap-2 text-sm text-stone-300">
                    <Switch checked={form.noindex} onCheckedChange={(v) => set("noindex", v)} /> noindex (sembunyikan dari Google)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-stone-300">
                    <Switch checked={form.featured} onCheckedChange={(v) => set("featured", v)} /> Tampilkan sebagai unggulan di hub
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom samping */}
          <div className="space-y-5">
            <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
              <h3 className="mb-4 text-sm font-bold text-stone-200">Kategori & Harga</h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Kategori</Label>
                  <Select value={form.categoryId || "NONE"} onValueChange={(v) => set("categoryId", v === "NONE" ? "" : v)}>
                    <SelectTrigger className="border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Kategori layanan">
                      <SelectValue placeholder="Tanpa kategori" />
                    </SelectTrigger>
                    <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
                      <SelectItem value="NONE">Tanpa kategori</SelectItem>
                      {(data?.categories ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Harga Mulai (Rp)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={form.priceFrom}
                      onChange={(e) => set("priceFrom", e.target.value)}
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Harga Promo (Rp)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={form.promoPrice}
                      onChange={(e) => set("promoPrice", e.target.value)}
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Promo Berlaku Sampai</Label>
                  <Input
                    type="date"
                    value={form.promoUntil}
                    onChange={(e) => set("promoUntil", e.target.value)}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                  <p className="text-[11px] text-stone-500">
                    Harga di sini untuk tampilan katalog — harga checkout tetap ditentukan server (Tahap 4).
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Estimasi Proses</Label>
                    <Input
                      value={form.timeline}
                      onChange={(e) => set("timeline", e.target.value)}
                      placeholder="3–5 hari kerja"
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Instansi Penerbit</Label>
                    <Input
                      value={form.authority}
                      onChange={(e) => set("authority", e.target.value)}
                      placeholder="OSS / Dinkes / …"
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-stone-800 bg-stone-900/40 p-4 md:p-5">
              <h3 className="mb-4 text-sm font-bold text-stone-200">CTA & Urutan</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Teks CTA</Label>
                    <Input
                      value={form.ctaText}
                      onChange={(e) => set("ctaText", e.target.value)}
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-stone-300">Anchor CTA</Label>
                    <Input
                      value={form.ctaAnchor}
                      onChange={(e) => set("ctaAnchor", e.target.value)}
                      className="border-stone-700 bg-stone-900/60 text-stone-100"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-stone-300">Urutan Tampil (kecil = atas)</Label>
                  <Input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => set("sortOrder", e.target.value)}
                    className="border-stone-700 bg-stone-900/60 text-stone-100"
                  />
                </div>
                {form.id && form.status === "PUBLISHED" && (
                  <a
                    href={`/layanan/${form.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-emerald-300 hover:underline"
                  >
                    <ExternalLink aria-hidden className="h-3.5 w-3.5" /> Buka halaman live
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- LIST VIEW ----------
  const stats = data?.stats;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={startNew}
          className="bg-emerald-600 text-white hover:bg-emerald-500"
        >
          <Plus aria-hidden className="mr-2 h-4 w-4" /> Layanan Baru
        </Button>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search aria-hidden className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul / slug…"
            className="border-stone-700 bg-stone-900/60 pl-8 text-stone-100"
            aria-label="Cari layanan"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
            <SelectItem value="ALL">Semua status</SelectItem>
            <SelectItem value="PUBLISHED">Terbit</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="ARCHIVED">Arsip</SelectItem>
          </SelectContent>
        </Select>
        <Select value={catFilter} onValueChange={setCatFilter}>
          <SelectTrigger className="w-44 border-stone-700 bg-stone-900/60 text-stone-100" aria-label="Filter kategori">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-stone-800 bg-stone-900 text-stone-100">
            <SelectItem value="ALL">Semua kategori</SelectItem>
            {(data?.categories ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {stats && (
          <div className="ml-auto flex items-center gap-2 text-xs text-stone-400">
            <Badge variant="outline" className="border-stone-700 text-stone-300">{stats.total} total</Badge>
            <Badge variant="outline" className={STATUS_BADGE.PUBLISHED}>{stats.published} terbit</Badge>
            <Badge variant="outline" className={STATUS_BADGE.DRAFT}>{stats.draft} draft</Badge>
          </div>
        )}
      </div>

      <p className="text-xs text-stone-500">
        Layanan yang dikelola di sini tersimpan di database dan tampil di katalog publik tanpa rebuild. Konten layanan statis repo tidak terpengaruh.
      </p>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : error ? (
        <EmptyState title="Gagal memuat layanan" sub={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Belum ada layanan CMS"
          sub="Buat layanan pertama — akan langsung tersedia di /layanan/{slug} tanpa deploy setelah status Terbit."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-stone-800">
          <table className="w-full text-sm">
            <thead className="bg-stone-900/60 text-left text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Layanan</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold hidden md:table-cell">Kategori</th>
                <th className="px-3 py-2.5 font-semibold hidden lg:table-cell">Harga</th>
                <th className="px-3 py-2.5 font-semibold hidden md:table-cell">Diubah</th>
                <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {filtered.map((s) => (
                <tr key={s.id} className="bg-stone-950/40 hover:bg-stone-900/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-100">
                      {s.title}
                      {s.featured && <span className="ml-2 text-[10px] font-semibold text-amber-300">★ Unggulan</span>}
                    </p>
                    <p className="text-xs text-stone-500">/layanan/{s.slug}</p>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={STATUS_BADGE[s.status] ?? STATUS_BADGE.DRAFT}>
                      {s.status === "PUBLISHED" ? "Terbit" : s.status === "DRAFT" ? "Draft" : "Arsip"}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-stone-400 hidden md:table-cell">{s.categoryName ?? "—"}</td>
                  <td className="px-3 py-3 text-stone-300 hidden lg:table-cell">
                    {s.priceFrom !== null ? formatRp(s.priceFrom) : "—"}
                  </td>
                  <td className="px-3 py-3 text-xs text-stone-500 hidden md:table-cell">{relativeTime(s.updatedAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {s.status === "PUBLISHED" ? (
                        <a
                          href={`/layanan/${s.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Buka halaman ${s.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-stone-800 hover:text-emerald-300"
                        >
                          <Eye aria-hidden className="h-4 w-4" />
                        </a>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => togglePublish(s)}
                        className={`h-8 px-2 text-xs ${
                          s.status === "PUBLISHED" ? "text-stone-400 hover:text-amber-300" : "text-stone-400 hover:text-emerald-300"
                        }`}
                      >
                        {s.status === "PUBLISHED" ? (
                          <><CircleDashed aria-hidden className="mr-1 h-3.5 w-3.5" /> Draft</>
                        ) : (
                          <><CheckCircle2 aria-hidden className="mr-1 h-3.5 w-3.5" /> Terbitkan</>
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => startEdit(s)}
                        aria-label={`Edit ${s.title}`}
                        className="h-8 w-8 text-stone-400 hover:text-stone-100"
                      >
                        <Pencil aria-hidden className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(s)}
                        aria-label={`Hapus ${s.title}`}
                        className="h-8 w-8 text-stone-500 hover:text-rose-300"
                      >
                        <Trash2 aria-hidden className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (data?.categories.length ?? 0) === 0 && (
        <p className="text-xs text-stone-600">
          Tip: kategori bersifat opsional — kategori baru dapat dikelola via API kategori (UI kategori menyusul Tahap berikutnya).
        </p>
      )}

      <div className="flex items-center gap-2 pt-2 text-xs text-stone-600">
        <Building2 aria-hidden className="h-3.5 w-3.5" />
        PP Content OS Tahap 1 — riwayat revisi & audit otomatis per perubahan.
      </div>
    </div>
  );
}
