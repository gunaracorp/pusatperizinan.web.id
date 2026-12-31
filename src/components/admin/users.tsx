"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { SkeletonRows, EmptyState, useAdminData, triggerRefresh } from "@/components/admin/shared";
import { lastLoginText } from "@/components/admin/profile-dialog";
import { ADMIN_PASSWORD_MIN, ADMIN_ROLE_LIST, ROLE_LABEL } from "@/lib/admin/tools";
import type { AdminRole } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

// ============================================================
// Tab — PENGGUNA (Task 122, v1.6.0)
// Padanan "user_management" Gentelella / manajemen pengguna AdminLTE.
// OWNER: tambah akun staf, ubah peran, aktif/nonaktif, reset password.
// ADMIN: hanya melihat. Semua tulis lewat /api/admin/users (ber-audit);
// server menolak perubahan pada akun sendiri (anti terkunci).
// ============================================================

interface UserRow {
  id: string; email: string; name: string; role: string; isActive: boolean;
  lastLoginAt: string | null; createdAt: string;
}

const FIELD = "mt-1.5 border-stone-700 bg-stone-950/60 text-stone-100 placeholder:text-stone-600";
const SELECT = "mt-1.5 h-9 rounded-lg border border-stone-700 bg-stone-950/60 px-2 text-sm text-stone-200";

export function UsersTab({ role }: { role: AdminRole | null }) {
  const { toast } = useToast();
  const isOwner = role === "OWNER";
  const { data, loading, error, reload } = useAdminData<{ users: UserRow[] }>("/api/admin/users", { intervalMs: 60_000 });

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "KARYAWAN", password: "" });
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetPw, setResetPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  async function call(body: Record<string, unknown>, okTitle: string) {
    setBusy(true);
    setFormError("");
    try {
      const res = await fetch("/api/admin/users", { method: body.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFormError(json?.error ?? "Gagal menyimpan.");
        return false;
      }
      toast({ title: okTitle });
      triggerRefresh();
      reload();
      return true;
    } catch {
      setFormError("Jaringan bermasalah — coba lagi.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createUser() {
    const ok = await call({ email: form.email, name: form.name, role: form.role, password: form.password }, `Akun ${form.email} dibuat`);
    if (ok) {
      setAddOpen(false);
      setForm({ name: "", email: "", role: "KARYAWAN", password: "" });
    }
  }

  async function resetPassword() {
    if (!resetTarget) return;
    const ok = await call({ id: resetTarget.id, newPassword: resetPw }, `Password ${resetTarget.email} diganti`);
    if (ok) {
      setResetTarget(null);
      setResetPw("");
    }
  }

  if (loading && !data) return <SkeletonRows rows={6} />;
  if (error && !data) return <EmptyState title="Gagal memuat pengguna" sub={error} />;

  const users = data?.users ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-400">
          {users.length} akun staf · satu akun per orang agar setiap aksi tercatat pada pelakunya.
          {!isOwner && " Hanya OWNER yang bisa mengubah akun."}
        </p>
        {isOwner && (
          <Button size="sm" onClick={() => { setFormError(""); setAddOpen(true); }} className="bg-emerald-600 text-white hover:bg-emerald-500">
            <UserPlus className="h-4 w-4" aria-hidden /> Tambah akun
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-stone-800 bg-stone-900/50">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-800 text-left text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <th scope="col" className="px-3 py-2.5">Nama</th>
              <th scope="col" className="px-3 py-2.5">Email</th>
              <th scope="col" className="px-3 py-2.5">Peran</th>
              <th scope="col" className="px-3 py-2.5">Status</th>
              <th scope="col" className="px-3 py-2.5">Login terakhir</th>
              {isOwner && <th scope="col" className="px-3 py-2.5 text-right">Tindakan</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-stone-800/70 last:border-0 hover:bg-stone-800/30">
                <td className="px-3 py-2.5">
                  <p className="font-semibold text-stone-100">{u.name}</p>
                  <p className="text-[11px] text-stone-500">bergabung {new Date(u.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
                </td>
                <td className="px-3 py-2.5 text-xs text-stone-300">{u.email}</td>
                <td className="px-3 py-2.5">
                  {isOwner ? (
                    <select value={u.role} aria-label={`Peran ${u.name}`} disabled={busy}
                      onChange={(e) => void call({ id: u.id, role: e.target.value }, `Peran ${u.name} → ${ROLE_LABEL[e.target.value] ?? e.target.value}`)}
                      className={cn(SELECT, "mt-0 min-w-36")}>
                      {ADMIN_ROLE_LIST.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]} ({r})</option>)}
                    </select>
                  ) : (
                    <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">{ROLE_LABEL[u.role] ?? u.role}</Badge>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", u.isActive ? "text-emerald-300" : "text-rose-300")}>
                    <span className={cn("h-2 w-2 rounded-full", u.isActive ? "bg-emerald-400" : "bg-rose-400")} aria-hidden />
                    {u.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-stone-400">{lastLoginText(u.lastLoginAt)}</td>
                {isOwner && (
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => { setResetTarget(u); setResetPw(""); setFormError(""); }}
                        className="bg-stone-900/60 h-8 border-stone-700 px-2 text-[11px] text-stone-300 hover:bg-stone-800">
                        <KeyRound className="h-3.5 w-3.5" aria-hidden /> Password
                      </Button>
                      <Button size="sm" variant="outline" disabled={busy}
                        onClick={() => void call({ id: u.id, isActive: !u.isActive }, `${u.name} ${u.isActive ? "dinonaktifkan" : "diaktifkan"}`)}
                        className={cn("h-8 border-stone-700 bg-stone-900/60 px-2 text-[11px] hover:bg-stone-800", u.isActive ? "text-rose-300" : "text-emerald-300")}>
                        {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="flex items-start gap-2 text-xs text-stone-500">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
        Password disimpan terenkripsi (scrypt) dan tidak pernah ditampilkan. Setiap perubahan akun tercatat di Jejak Audit. Ganti password Anda sendiri lewat tombol profil di bilah samping.
      </p>

      {/* ---------- Tambah akun ---------- */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="h-4 w-4 text-emerald-300" aria-hidden /> Tambah akun staf</DialogTitle>
            <DialogDescription className="text-stone-400">Akun baru langsung bisa login dengan email dan password ini.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="pp-u-name" className="text-xs text-stone-400">Nama lengkap</Label>
              <Input id="pp-u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} className={FIELD} autoComplete="off" /></div>
            <div><Label htmlFor="pp-u-email" className="text-xs text-stone-400">Email (untuk login)</Label>
              <Input id="pp-u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={FIELD} autoComplete="off" placeholder="nama@pusatperizinan.web.id" /></div>
            <div><Label htmlFor="pp-u-role" className="text-xs text-stone-400">Peran</Label>
              <select id="pp-u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={SELECT}>
                {ADMIN_ROLE_LIST.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]} ({r})</option>)}
              </select></div>
            <div><Label htmlFor="pp-u-pass" className="text-xs text-stone-400">Password awal (minimal {ADMIN_PASSWORD_MIN} karakter)</Label>
              <Input id="pp-u-pass" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" className={FIELD} /></div>
            {formError && <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} className="bg-stone-900/60 border-stone-700 text-stone-300 hover:bg-stone-800">Batal</Button>
            <Button onClick={createUser} disabled={busy || form.name.trim().length < 2 || !form.email.includes("@") || form.password.length < ADMIN_PASSWORD_MIN}
              className="bg-emerald-600 text-white hover:bg-emerald-500">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Buat akun
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- Reset password ---------- */}
      <Dialog open={resetTarget !== null} onOpenChange={(v) => !v && setResetTarget(null)}>
        <DialogContent className="border-stone-800 bg-stone-950 text-stone-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-emerald-300" aria-hidden /> Reset password</DialogTitle>
            <DialogDescription className="text-stone-400">Untuk akun {resetTarget?.email}. Sampaikan password baru melalui kanal yang aman.</DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="pp-u-newpass" className="text-xs text-stone-400">Password baru</Label>
            <Input id="pp-u-newpass" type="password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} autoComplete="new-password" className={FIELD} />
            {formError && <p role="alert" className="mt-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetTarget(null)} className="bg-stone-900/60 border-stone-700 text-stone-300 hover:bg-stone-800">Batal</Button>
            <Button onClick={resetPassword} disabled={busy || resetPw.length < ADMIN_PASSWORD_MIN} className="bg-emerald-600 text-white hover:bg-emerald-500">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Simpan password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

