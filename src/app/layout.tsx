import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// ============================================================
// PUSATPERIZINAN.WEB.ID — Root Layout (Task 75, v1.0.0)
// Dashboard admin terpisah: TANPA halaman publik, TANPA analytics
// publik, noindex total. Satu database dengan pusatperizinan.com.
// ============================================================

export const metadata: Metadata = {
  title: "Mission Control — Dashboard Admin PusatPerizinan",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen bg-stone-950 text-stone-100 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
