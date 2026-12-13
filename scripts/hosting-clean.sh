#!/usr/bin/env bash
# ============================================================
# PUSATPERIZINAN.COM — scripts/hosting-clean.sh  (Task 71, seri anti-EDQUOT)
# ------------------------------------------------------------
# Bersih-bersih aman untuk akun hosting yang menjalankan SATU situs.
# Menghapus hanya yang dijamin dibuat ulang: artefak build basi, cache
# build/tooling, log, cache npm global, objek git basi.
# Backup data TIDAK dihapus mentah-mentah (3 terbaru selalu disimpan).
# File milik kamu sendiri (zip/tar upload, ~/.cache, swapfile) TIDAK
# dihapus — hanya dilaporkan supaya kamu putuskan lewat File Manager.
#
# Pemakaian (dari folder repo):
#   npm run clean:deep                  # interaktif: tampil rencana, konfirmasi y/N
#   bash scripts/hosting-clean.sh --yes # tanpa konfirmasi
#   bash scripts/hosting-clean.sh --dry-run  # lihat saja, tidak menghapus apa pun
# ============================================================
set -u

DRY=0; YES=0
case "${1:-}" in
  --dry-run) DRY=1 ;;
  --yes)     YES=1 ;;
  "")        ;;
  *) echo "Opsi: (kosong)=interaktif | --yes | --dry-run"; exit 2 ;;
esac

APP="$(pwd)"
[ -f package.json ] || { echo "❌ Jalankan dari folder repo pusatperizinan (folder yang ada package.json-nya)."; exit 1; }

kb()     { du -sk "$1" 2>/dev/null | awk '{print $1}'; }
fmt_kb() { awk -v k="$1" 'BEGIN{ if (k+0>=1048576) printf "%.1f GB", k/1048576; else if (k+0>=1024) printf "%.1f MB", k/1024; else printf "%d KB", k }'; }

DF_BEFORE="$(df -h "$APP" 2>/dev/null | tail -1 | awk '{print $4}')"

# --- status aplikasi: kalau server standalone sedang hidup, .next penuh
#     TIDAK disentuh (runtime membaca dari .next/standalone); cache-nya tetap aman.
#     Bila pgrep tidak tersedia di host → anggap HIDUP (konservatif, lebih aman).
RUNNING=0
if command -v pgrep >/dev/null 2>&1; then
  pgrep -f "standalone/server.js" >/dev/null 2>&1 && RUNNING=1
else
  RUNNING=1
fi

echo "════════════════════════════════════════════════════"
echo " hosting-clean — bersih-bersih sampah build (anti-EDQUOT)"
echo " Folder    : $APP"
echo " Disk bebas: $(df -h "$APP" 2>/dev/null | tail -1 | awk '{print $4}')"
echo " Aplikasi  : $([ "$RUNNING" = 1 ] && echo 'HIDUP — .next penuh dilewati, hanya cache dibersihkan' || echo 'tidak terdeteksi hidup — artefak build basi boleh dibersihkan penuh')"
echo "════════════════════════════════════════════════════"

ITEMS=""   # format tiap baris: kb|path|aksi|label
TOTAL=0
add() { # $1=kb  $2=path  $3=aksi(rm|npm|git)  $4=label
  local size="${1:-0}"
  case "$size" in ''|*[!0-9]*) size=0 ;; esac
  [ -e "$2" ] || return 0
  ITEMS="${ITEMS}${size}|${2}|${3}|${4}\n"
  TOTAL=$((TOTAL + size))
}

# 1) Artefak build basi
if [ -d "$APP/.next" ]; then
  if [ "$RUNNING" = 1 ]; then
    add "$(kb "$APP/.next/cache")" "$APP/.next/cache" rm "cache webpack build (aman walau aplikasi hidup)"
  else
    add "$(kb "$APP/.next")" "$APP/.next" rm "artefak build basi SELURUHNYA (.next — dibuat ulang saat build berikutnya)"
  fi
fi
add "$(kb "$APP/node_modules/.cache")" "$APP/node_modules/.cache" rm "cache tooling di node_modules"
add "$(kb "$APP/.eslintcache")"        "$APP/.eslintcache"        rm "cache ESLint"
add "$(kb "$APP/tsconfig.tsbuildinfo")" "$APP/tsconfig.tsbuildinfo" rm "cache TypeScript"
for f in "$APP"/*.tsbuildinfo; do add "$(kb "$f")" "$f" rm "cache TypeScript"; done

# 2) Log basi di root repo (dibuat ulang otomatis saat dev/build berikutnya)
while IFS= read -r f; do add "$(kb "$f")" "$f" rm "log basi"; done < <(find "$APP" -maxdepth 1 -type f \( -name "*.log" -o -name "npm-debug.log*" \) 2>/dev/null)

# 3) Backup lama — 3 TERBARU selalu disimpan (data aman)
while IFS= read -r f; do add "$(kb "$f")" "$f" rm "backup NDJSON lama (3 terbaru disimpan)"; done < <(ls -1t "$APP"/backups/*.ndjson.gz 2>/dev/null | tail -n +4)

# 4) Cache npm global — di luar repo tapi ikut kuota akun hosting!
add "$(kb "$HOME/.npm")" "$HOME/.npm" npm "cache npm global (~/.npm) — dihapus via npm cache clean"

# 5) Padatkan history git (repo sering commit besar → .git membengkak)
add "$(kb "$APP/.git")" "$APP/.git" git "padatkan history git (git gc, aman)"

if [ "$TOTAL" -eq 0 ]; then
  echo "✅ Tidak ada sampah yang terdeteksi — akun sudah bersih."
  exit 0
fi

echo ""
echo "RENCANA PEMBERSIHAN (total ±$(fmt_kb "$TOTAL")):"
printf '%b' "$ITEMS" | while IFS='|' read -r k p a l; do
  printf '  • %8s  %s\n    → %s\n' "$(fmt_kb "$k")" "${p#"$APP"/}" "$l"
done

# 6) HANYA LAPORAN — tidak pernah dihapus otomatis
[ -d "$HOME/.cache" ] && echo "👁  Lapor saja — ~/.cache $(fmt_kb "$(kb "$HOME/.cache")") (cache berbagai tool; bila besar, hapus manual: rm -rf ~/.cache/*)"
find "$APP" -maxdepth 1 -type f \( -name "*.tar.gz" -o -name "*.zip" -o -name "*.tgz" \) 2>/dev/null | while IFS= read -r f; do
  echo "👁  Lapor saja — file upload/paket: ${f#"$APP"/} $(fmt_kb "$(kb "$f")") (hapus manual kalau memang tidak dipakai)"
done
for sw in "$HOME/swapfile" /swapfile; do
  [ -f "$sw" ] && echo "👁  Lapor saja — swapfile: $sw $(fmt_kb "$(kb "$sw")") — di akun berkouta kecilkan ke 2 GB (lihat RECOVERY-EDQUOT.md langkah 3)"
done

if [ "$DRY" = 1 ]; then
  echo ""
  echo "🧪 DRY-RUN — tidak ada yang dihapus. Jalankan tanpa --dry-run untuk membersihkan."
  exit 0
fi

if [ "$YES" = 0 ]; then
  printf 'Lanjut hapus semua di atas? [y/N] '
  read -r ANSWER
  case "$ANSWER" in y|Y|ya|Ya|YA) ;; *) echo "Dibatalkan — tidak ada yang dihapus."; exit 0;; esac
fi

FREED=0
printf '%b' "$ITEMS" | while IFS='|' read -r k p a l; do
  case "$a" in
    rm)  rm -rf -- "$p" ;;
    npm) npm cache clean --force >/dev/null 2>&1 ;;
    git) (cd "$APP" && git gc --prune=now --quiet 2>/dev/null) ;;
  esac
  echo "  🗑  [$a] ${p#"$APP"/} (±$(fmt_kb "$k"))"
done

echo ""
echo "✅ Selesai. Estimasi ruang dibebaskan: ±$(fmt_kb "$TOTAL")"
echo "   Disk bebas sekarang: $(df -h "$APP" 2>/dev/null | tail -1 | awk '{print $4}') (sebelum: $DF_BEFORE)"
echo ""
echo "SARAN: build ±13.700 halaman butuh ±29 GB bebas. Bila disk bebas masih < 35 GB:"
echo "  - hapus file lapor-saja (👁) di atas lewat File Manager, atau upgrade kuota/plan."
