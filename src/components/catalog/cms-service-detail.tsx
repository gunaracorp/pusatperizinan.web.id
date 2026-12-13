import Link from "next/link";
import {
  BadgeCheck, ChevronRight, CheckCircle2, Clock, Landmark, ListChecks,
  MessageCircleQuestion, PhoneCall, ShieldCheck, Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import type { CmsService } from "@/lib/content-cms";
import { WHATSAPP_NUMBER } from "@/lib/landing-data";
import { SITE_URL } from "@/lib/site";

// ============================================================
// PUSATPERIZINAN.COM — CmsServiceDetail (PP Content OS Tahap 1)
// Renderer halaman /layanan/{slug} untuk layanan yang dikelola
// Mission Control (database). Pola visual konsisten dengan
// halaman detail katalog: JSON-LD lengkap, CTA WhatsApp, FAQ.
// Server component — tanpa state client.
// ============================================================

const fmtIdr = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

function waHref(service: CmsService): string {
  const text = `Halo, saya tertarik dengan layanan ${service.title} (pusatperizinan.com/layanan/${service.slug}). Bisa dibantu?`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** JSON-LD: BreadcrumbList + Service/Offer + HowTo + FAQPage (bila ada datanya) */
export function CmsServiceJsonLd({ service }: { service: CmsService }) {
  const jsonLd: unknown[] = [];

  jsonLd.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Layanan", item: `${SITE_URL}/layanan` },
      { "@type": "ListItem", position: 3, name: service.title, item: `${SITE_URL}/layanan/${service.slug}` },
    ],
  });

  if (service.priceFrom !== null) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: service.title,
      description: service.metaDescription,
      serviceType: service.categoryName ?? "Konsultan Perizinan",
      provider: { "@type": "Organization", name: "PusatPerizinan.com", url: SITE_URL },
      areaServed: "Indonesia",
      offers: {
        "@type": "Offer",
        price: service.priceFrom,
        priceCurrency: "IDR",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/layanan/${service.slug}`,
      },
    });
  }

  if (service.procedure.length >= 3) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: `Cara Mengurus ${service.title}`,
      description: service.metaDescription,
      step: service.procedure.map((st, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: st.split(/[.:—–]/)[0].slice(0, 80) || `Langkah ${i + 1}`,
        text: st,
      })),
    });
  }

  if (service.faq.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: service.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export function CmsServiceDetail({ service }: { service: CmsService }) {
  const paragraphs = (service.description ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hasPromo =
    service.promoPrice !== null &&
    service.priceFrom !== null &&
    service.promoPrice < service.priceFrom;

  return (
    <main className="min-h-screen bg-background">
      <CmsServiceJsonLd service={service} />

      {/* Header mini (konsisten dengan situs) */}
      <div className="border-b bg-card/50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Kembali ke beranda">
            <img src="/logo-icon.png" alt="Logo PusatPerizinan.com" className="h-8 w-8" />
            <span className="font-bold text-[15px] tracking-tight">
              Pusat<span className="text-primary">Perizinan</span>
              <span className="text-gold">.com</span>
            </span>
          </Link>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Halo, saya ingin konsultasi layanan PusatPerizinan.com")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:shadow-md"
          >
            <PhoneCall className="h-4 w-4" aria-hidden /> Konsultasi Gratis
          </a>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">Beranda</Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" aria-hidden />
          <Link href="/layanan" className="hover:text-primary transition-colors">Layanan</Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" aria-hidden />
          <span className="font-medium text-foreground" aria-current="page">{service.title}</span>
        </nav>

        {/* Hero layanan */}
        <header className="mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {service.categoryName && (
              <Badge variant="outline" className="border-primary/25 bg-primary/5 text-primary">
                {service.categoryName}
              </Badge>
            )}
            {service.timeline && (
              <Badge variant="outline" className="border-muted-foreground/20 text-muted-foreground">
                <Clock className="mr-1 h-3 w-3" aria-hidden /> {service.timeline}
              </Badge>
            )}
            {service.authority && (
              <Badge variant="outline" className="border-muted-foreground/20 text-muted-foreground">
                <Landmark className="mr-1 h-3 w-3" aria-hidden /> {service.authority}
              </Badge>
            )}
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-balance leading-tight">
            {service.title}
          </h1>
          {service.subtitle && (
            <p className="mt-2 text-lg text-muted-foreground">{service.subtitle}</p>
          )}
          <p className="mt-4 text-base md:text-lg text-muted-foreground leading-relaxed max-w-3xl">
            {service.summary}
          </p>
        </header>

        {/* Harga + CTA */}
        {service.priceFrom !== null && (
          <section aria-label="Harga layanan" className="mb-8 rounded-2xl border-2 border-primary/15 bg-gradient-to-br from-primary/5 to-gold/5 p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Mulai dari</p>
                <div className="flex items-baseline gap-3">
                  <p className="text-2xl md:text-3xl font-extrabold text-primary">
                    {hasPromo ? fmtIdr(service.promoPrice as number) : fmtIdr(service.priceFrom)}
                  </p>
                  {hasPromo && (
                    <p className="text-base text-muted-foreground line-through">{fmtIdr(service.priceFrom)}</p>
                  )}
                </div>
                {hasPromo && service.promoUntil && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Promo berlaku hingga {new Date(service.promoUntil).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  Biaya resmi negara/notaris ditagihkan terpisah sesuai zona wilayah.
                </p>
              </div>
              <Button asChild size="lg" className="min-h-[44px]">
                <a href={waHref(service)} target="_blank" rel="noopener noreferrer">
                  <PhoneCall className="mr-2 h-4 w-4" aria-hidden /> {service.ctaText}
                </a>
              </Button>
            </div>
          </section>
        )}

        {/* Deskripsi */}
        {paragraphs.length > 0 && (
          <section className="mb-8 space-y-4">
            {paragraphs.map((p, i) => (
              <p key={i} className="text-base leading-relaxed text-foreground/90">{p}</p>
            ))}
          </section>
        )}

        {/* Fitur */}
        {service.features.length > 0 && (
          <section aria-labelledby="fitur" className="mb-8">
            <h2 id="fitur" className="mb-4 flex items-center gap-2 text-xl font-bold">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden /> Keuntungan Layanan
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {service.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-xl border bg-card/50 p-3.5 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Syarat */}
        {service.requirements.length > 0 && (
          <section aria-labelledby="syarat" className="mb-8">
            <h2 id="syarat" className="mb-4 flex items-center gap-2 text-xl font-bold">
              <ListChecks className="h-5 w-5 text-primary" aria-hidden /> Syarat & Dokumen
            </h2>
            <ul className="space-y-2.5">
              {service.requirements.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Proses */}
        {service.procedure.length > 0 && (
          <section aria-labelledby="proses" className="mb-8">
            <h2 id="proses" className="mb-4 flex items-center gap-2 text-xl font-bold">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden /> Alur Proses
            </h2>
            <ol className="space-y-3">
              {service.procedure.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* FAQ */}
        {service.faq.length > 0 && (
          <section aria-labelledby="faq" className="mb-8">
            <h2 id="faq" className="mb-4 flex items-center gap-2 text-xl font-bold">
              <MessageCircleQuestion className="h-5 w-5 text-primary" aria-hidden /> Pertanyaan Umum
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {service.faq.map((f, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left text-sm font-semibold">{f.question}</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                    {f.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}

        {/* CTA penutup */}
        <section className="rounded-2xl border-2 border-primary/15 bg-gradient-to-br from-primary/5 to-gold/5 p-6 md:p-8 text-center">
          <h2 className="text-xl md:text-2xl font-bold">Siap urus {service.title}?</h2>
          <p className="mt-2 text-sm md:text-base text-muted-foreground max-w-xl mx-auto">
            Konsultasi gratis — tim PusatPerizinan.com memandu dari dokumen awal sampai terbit, dengan garansi 100% bila gagal karena kesalahan proses kami.
          </p>
          <Button asChild size="lg" className="mt-5 min-h-[44px]">
            <a href={waHref(service)} target="_blank" rel="noopener noreferrer">
              <PhoneCall className="mr-2 h-4 w-4" aria-hidden /> {service.ctaText}
            </a>
          </Button>
        </section>
      </div>
    </main>
  );
}
