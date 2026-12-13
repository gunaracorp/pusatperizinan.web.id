"use client";

import { useEffect, useRef } from "react";

/**
 * ============================================================
 * SISTEM MOTION SERAGAM — PusatPerizinan.com (Task 6-a)
 * ============================================================
 * Bahasa gerak tunggal untuk seluruh landing page:
 *  - Durasi masuk 0.6s, ease custom cubic-bezier(0.22, 1, 0.36, 1)
 *    (cepat di awal, melunak presisi di akhir — "signature ease")
 *  - Stagger 0.08s antar item dalam satu koreografi
 *  - Rise distance default 24px (rentang aman 20–28px)
 *  - Terpicu sekali saja saat elemen masuk viewport (IO, once)
 *  - HANYA properti compositor: transform & opacity → nol layout
 *    thrashing, nol jank, 60fps bahkan di perangkat kelas bawah.
 *  - Hormati prefers-reduced-motion (media query di globals.css).
 *
 * PERF-10 (v1.35.0): Implementasi diganti dari framer-motion
 * → IntersectionObserver + animasi CSS murni (~1KB vs ~100KB).
 * API publik tidak berubah, sehingga semua pemanggil
 * <Reveal>/<RevealScale> tetap bekerja tanpa penyesuaian.
 *
 * Progressive enhancement: tanpa JS, kelas `js` tidak pernah
 * dipasang di <html> (script inline satu baris di layout), jadi
 * `.io-reveal` selalu terlihat — konten SEO & reader tetap utuh.
 * ============================================================
 */

/** Signature easing studio — referensi bahasa gerak (kini di CSS). */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Jeda antar item dalam satu koreografi (detik). */
export const STAGGER = 0.08;

/** Elemen HTML yang didukung sebagai wadah Reveal. */
const MOTION_TAGS = {
  div: "div",
  li: "li",
  article: "article",
  section: "section",
  figure: "figure",
} as const;

export type RevealTag = keyof typeof MOTION_TAGS;

interface RevealProps {
  children: React.ReactNode;
  /** Delay masuk dalam detik — gunakan kelipatan STAGGER. */
  delay?: number;
  /** Jarak rise (px). Rentang bahasa gerak: 20–28. Default 24. */
  y?: number;
  className?: string;
  /** Tag semantik output; gunakan "li"/"article"/"figure" di dalam list. */
  as?: RevealTag;
}

/** Shared IO — satu observer untuk seluruh halaman (hemat memori). */
let sharedIO: IntersectionObserver | null = null;
function getSharedIO(): IntersectionObserver {
  if (!sharedIO) {
    sharedIO = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            sharedIO!.unobserve(entry.target);
          }
        }
      },
      // Mulai saat elemen mendekat 64px ke dalam viewport ( perilaku
      // identik viewport { once: true, margin: "-64px" } versi lama ).
      { rootMargin: "-64px 0px -64px 0px" }
    );
  }
  return sharedIO;
}

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reduced-motion: CSS media query sudah menampilkan elemen statis —
    // cukup tandai masuk agar tidak bergantung pada JS lebih lanjut.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-in");
      return;
    }
    const io = getSharedIO();
    io.observe(el);
    return () => io.unobserve(el);
  }, []);
  return ref;
}

/**
 * Reveal — entrance seragam pengganti hand-rolled variants:
 * fade + rise (opacity 0→1, y→0) saat elemen masuk viewport.
 */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = "div",
}: RevealProps) {
  const ref = useReveal<HTMLElement>();
  const Tag = MOTION_TAGS[as] as "div";
  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`io-reveal ${className ?? ""}`}
      style={{ "--d": `${delay}s`, "--rise": `${y}px` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}

/**
 * RevealScale — varian untuk kartu: rise 20px + scale 0.97→1.
 * Memberi kedalaman "zoom lembut" tanpa pernah menyentuh layout.
 */
export function RevealScale({
  children,
  delay = 0,
  y = 20,
  className,
  as = "div",
}: RevealProps) {
  const ref = useReveal<HTMLElement>();
  const Tag = MOTION_TAGS[as] as "div";
  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`io-reveal ${className ?? ""}`}
      style={
        { "--d": `${delay}s`, "--rise": `${y}px`, "--pop": "0.97" } as React.CSSProperties
      }
    >
      {children}
    </Tag>
  );
}
