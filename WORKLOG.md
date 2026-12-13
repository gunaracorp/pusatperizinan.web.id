# WORKLOG — pusatperizinan.web.id

---
Task ID: 1
Agent: main (mandat owner Task 75: pisahkan dashboard ke pusatperizinan.web.id, 6 pengguna RBAC, Master Operations, saling terhubung dengan situs publik)
Task: Rilis perdana dashboard admin terpisah.

Work Log:
- Basis: salinan terkontrol repo pusatperizinan (f465043) → strip seluruh halaman publik + API non-admin; restore src/app/api/admin + src/components/admin dari git.
- RBAC: admin-auth.ts (scrypt node:crypto, token b64+HMAC, cek isActive), login username/password (6 akun default, seed otomatis idempoten), NAV per role, guard tulis server-side, /api/admin/users (OWNER), audit log.
- Master Operations: 17 register dari workbook (gen-mo-registers.py → mo-registers.ts), model MoEntry (kontrak kanonik di repo situs publik), API CRUD generik /api/admin/mo + tab UI dengan ekspor CSV.
- Sinkron konten: site-sync.pingMainRevalidate → webhook revalidate situs publik saat layanan terbit (fallback ISR 300s).
- Dokumen: README (arsitektur, 6 akun, env, deploy Hostinger + DNS), STATE.md, CHANGELOG.

Stage Summary:
- v1.0.0 — dashboard admin berdiri sendiri di pusatperizinan.web.id, satu database dengan situs publik, siap deploy.
