#!/bin/bash
# ============================================================
# PUSATPERIZINAN.COM — [ensure-pg] Sandbox guard
# Menjamin embedded PostgreSQL + database + .env siap sebelum
# dev server naik. Dipanggil otomatis via "predev" pada
# `bun run dev`. Idempoten: aman dijalankan berulang kali.
# ============================================================
set -e
cd "$(dirname "$0")/.."
PGBIN="node_modules/@embedded-postgres/linux-x64/native/bin"
EXPECTED_URL='postgresql://postgres@127.0.0.1:5432/pusatperizinan'

# 1. Pulihkan .env sandbox bila hilang atau terkontaminasi template (DATABASE_URL=file:...)
# DITULIS VIA HEREDOC (fix Task 79): pola printf lama memakai escape backslash-quote untuk
# ADMIN_SEED_PASSWORDS di dalam format-string single-quote — pasangan quote bash
# jadi kacau (unexpected EOF) dan seluruh guard predev/bootstrap web.id MATI:
# `bash scripts/ensure-pg.sh` maupun `npm run dev` gagal bahkan belum mengeksekusi
# satu baris pun. Heredoc tidak butuh escape kutip sehingga aman dari kelas bug ini.
if ! grep -q "$EXPECTED_URL" .env 2>/dev/null; then
  S1=$(openssl rand -hex 24)
  S2=$(openssl rand -hex 24)
  # INDEXNOW_KEY statis = nama file kunci publik public/<key>.txt
  # (kunci IndexNow memang dirancang publik — bukan rahasia).
  # Wajib ikut dipulihkan: tanpa ini ping instan Bing/Yandex/Naver
  # (POST /api/indexnow) gagal 400 setiap kali sandbox direcycle.
  cat > .env <<EOF
# PusatPerizinan.web.id — sandbox lokal (jangan commit)
DATABASE_URL="$EXPECTED_URL"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="admin-sandbox-2026"
ADMIN_SEED_PASSWORDS='{"admin":"admin-sandbox-2026"}'
ADMIN_SECRET="$S1"
CRON_SECRET="$S2"
PAYMENT_DEMO_MODE="true"
FOLLOWUP_SWEEP_MINUTES="0"
NEXT_PUBLIC_GA_ID="G-KMZRQJQXCB"
INDEXNOW_KEY="fc3546a2cb9d002f2e886b3b3dbb159e"
EOF
  echo "[ensure-pg] .env sandbox dipulihkan (DATABASE_URL PostgreSQL)"
fi

# 1b. .env ada tapi INDEXNOW_KEY hilang (recycle lama) → tambahkan
if ! grep -q "INDEXNOW_KEY" .env 2>/dev/null; then
  printf '\nINDEXNOW_KEY="fc3546a2cb9d002f2e886b3b3dbb159e"\n' >> .env
  echo "[ensure-pg] INDEXNOW_KEY ditambahkan ke .env"
fi

# 2. Initdb bila cluster hilang (mis. dibersihkan proses restart)
FRESH=0
if [ ! -f .pgdata/PG_VERSION ]; then
  echo "[ensure-pg] Cluster baru terdeteksi — initdb..."
  $PGBIN/initdb -D .pgdata -U postgres -A trust -E UTF8 --locale=C > .pgdata-init.log 2>&1
  FRESH=1
fi

# 3. Start server bila belum berjalan
if ! $PGBIN/pg_ctl -D .pgdata status >/dev/null 2>&1; then
  $PGBIN/pg_ctl -D .pgdata -l .pgdata/postgres.log -o "-p 5432 -c listen_addresses=127.0.0.1" start >/dev/null 2>&1
fi

# 4. Cluster segar → buat database + inisialisasi skema Prisma 8
if [ "$FRESH" = "1" ]; then
  $PGBIN/pg_ctl -D .pgdata stop -m fast >/dev/null 2>&1
  echo "CREATE DATABASE pusatperizinan;" | $PGBIN/postgres --single -D .pgdata postgres >/dev/null 2>&1
  $PGBIN/pg_ctl -D .pgdata -l .pgdata/postgres.log -o "-p 5432 -c listen_addresses=127.0.0.1" start >/dev/null 2>&1
  bunx prisma db init >> .pgdata-init.log 2>&1
  bunx prisma db sign >> .pgdata-init.log 2>&1
  echo "[ensure-pg] Database pusatperizinan + skema 30 model (contract.prisma) diinisialisasi"
fi

echo "[ensure-pg] PostgreSQL siap di 127.0.0.1:5432"
