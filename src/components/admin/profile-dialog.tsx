"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, Loader2, UserRound } from "lucide-react";
import { timeWIB, triggerRefresh } from "@/components/admin/shared";
import { ADMIN_PASSWORD_MIN, ROLE_LABEL } from "@/lib/admin/tools";
import { cn } from "@/lib/utils";

// ============================================================
// PROFIL SAYA — dialog untuk semua peran (Task 122, v1.6.0)
// Padanan halaman "Profile" AdminLTE v4 / Gentelella profile.html:
// lihat identitas akun, ubah nama, ganti password SENDIRI
// (password saat ini wajib — diverifikasi server). Melunasi backlog
// "ganti password dari UI" (Task 75).
// ============================================================

interface Me {
  name: string;
  role: string;
  email?: string;
}

const FIELD = "mt-1.5 border-stone-700 bg-stone-950/60 text-stone-100 placeholder:text-stone-600";

export function ProfileDialog({ me, open, onOpenChange }: { me: Me | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busy, setBusy] = useState<"save" | "pw" | null>(null);
  const [error, setError] = useState("");

  // Isi ulang setiap kali dialog dibuka (identitas dari sesi terbaru).
  useEffect(() => {
    if (!open) return;
    setError("");
    setCurrent("");
    setNext("");
    setConfirmPw("");
    setName(me?.name ?? "");
  }, [open, me?.name]);

  async function saveName() {
    if (!name.trim() || name.trim() === me?.name) return;
    setBusy("save");
    setError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error ?? "Gagal menyimpan nama.");
        return;
      }
      toast({ title: "Nama diperbarui", description: "Nama baru tersimpan untuk akun ini." });
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("Jaringan bermasalah — coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  async function changePassword() {
    setError("");
    if (next.length < ADMIN_PASSWORD_MIN) {
      setError(`Password baru minimal ${ADMIN_PASSWORD_MIN} karakter.`);
      return;
    }
    if (next !== confirmPw) {
      setError("Konfirmasi password belum sama.");
      return;
    }
    setBusy("pw");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error ?? "Gagal mengganti password.");
        return;
      }
      setCurrent("");
      setNext("");
      setConfirmPw("");
      toast({ title: "Password diganti", description: "Gunakan password baru saat login berikutnya." });
      triggerRefresh();
    } catch {
      setError("Jaringan bermasalah — coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  const checks: { label: string; ok: boolean }[] = [
    { label: `Minimal ${ADMIN_PASSWORD_MIN} karakter`, ok: next.length >= ADMIN_PASSWORD_MIN },
    { label: "Ada huruf besar dan huruf kecil", ok: /[a-z]/.test(next) && /[A-Z]/.test(next) },
    { label: "Ada angka atau simbol", ok: /[0-9]/.test(next) || /[^A-Za-z0-9]/.test(next) },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-stone-800 bg-stone-950 text-stone-100 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-stone-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10">
              <UserRound className="h-4 w-4 text-emerald-300" aria-hidden />
            </span>
            Profil Saya
          </DialogTitle>
          <DialogDescription className="text-stone-400">Identitas akun Anda dan pengaturan keamanan.</DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-3 gap-2 text-sm">
          <Info label="Peran"><Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">{ROLE_LABEL[me?.role ?? ""] ?? me?.role}</Badge></Info>
          <Info label="Email">{me?.email || "—"}</Info>
          <Info label="Sesi">12 jam</Info>
        </dl>

        <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/40 p-4">
          <h3 className="text-sm font-semibold text-stone-200">Nama tampilan</h3>
          <div>
            <Label htmlFor="pp-me-name" className="text-xs text-stone-400">Nama</Label>
            <Input id="pp-me-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={FIELD} autoComplete="name" />
          </div>
          <Button size="sm" onClick={saveName} disabled={busy !== null || name.trim().length < 2 || name.trim() === me?.name}
            className="bg-emerald-600 text-white hover:bg-emerald-500">
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Simpan nama
          </Button>
        </section>

        <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/40 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-200"><KeyRound className="h-4 w-4 text-emerald-300" aria-hidden /> Ganti password</h3>
          <div>
            <Label htmlFor="pp-me-current" className="text-xs text-stone-400">Password saat ini</Label>
            <Input id="pp-me-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" className={FIELD} />
          </div>
          <div>
            <Label htmlFor="pp-me-new" className="text-xs text-stone-400">Password baru</Label>
            <Input id="pp-me-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className={FIELD} />
            <ul className="mt-2 space-y-1 text-xs">
              {checks.map((c) => (
                <li key={c.label} className={cn("flex items-center gap-1.5", c.ok ? "text-emerald-300" : "text-stone-500")}>
                  <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold", c.ok ? "bg-emerald-500 text-stone-950" : "border border-stone-700")} aria-hidden>
                    {c.ok ? "✓" : ""}
                  </span>
                  {c.label}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Label htmlFor="pp-me-confirm" className="text-xs text-stone-400">Ulangi password baru</Label>
            <Input id="pp-me-confirm" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" className={FIELD} />
          </div>
          <Button size="sm" onClick={changePassword} disabled={busy !== null || !current || next.length < ADMIN_PASSWORD_MIN || next !== confirmPw}
            className="bg-emerald-600 text-white hover:bg-emerald-500">
            {busy === "pw" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <KeyRound className="h-4 w-4" aria-hidden />} Ganti password
          </Button>
        </section>

        {error && (
          <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200">{error}</p>
        )}

        <DialogFooter className="text-[11px] text-stone-500 sm:justify-between sm:space-x-0">
          <span>{me?.name} · pusatperizinan.web.id</span>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="bg-stone-900/60 border-stone-700 text-stone-300 hover:bg-stone-800">Tutup</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-stone-800 bg-stone-900/40 px-3 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">{label}</dt>
      <dd className="mt-0.5 truncate text-xs font-semibold text-stone-200" title={typeof children === "string" ? children : undefined}>{children}</dd>
    </div>
  );
}

/** Waktu login terakhir dalam format dashboard (dipakai tabel Pengguna). */
export function lastLoginText(iso: string | null | undefined): string {
  return iso ? timeWIB(iso) : "belum pernah";
}
