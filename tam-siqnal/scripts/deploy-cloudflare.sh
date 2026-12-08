#!/usr/bin/env bash
# ============================================================
#  TAM SİQNAL — Cloudflare Pages deploy köməkçisi
#  İstifadə:
#    ./scripts/deploy-cloudflare.sh https://tam-siqnal-api.onrender.com
#    PROJECT=tamsiqnal ./scripts/deploy-cloudflare.sh https://xxx.onrender.com
# ============================================================
set -euo pipefail

PROJECT="${PROJECT:-tamsiqnal}"
ORIGIN="${1:-${API_ORIGIN:-}}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "── TAM SİQNAL · Cloudflare Pages ─────────────────────────"

if ! command -v node >/dev/null 2>&1; then
  echo "✗ Node.js tapılmadı (18+ tələb olunur)"; exit 1
fi
echo "✓ Node: $(node -v)"

# API_ORIGIN yoxlaması
if [ -z "$ORIGIN" ]; then
  echo "✗ API_ORIGIN verilməyib."
  echo "  Nümunə: $0 https://tam-siqnal-api.onrender.com"
  exit 1
fi
case "$ORIGIN" in
  http://*|https://*) ;;
  *) echo "✗ API_ORIGIN http(s):// ilə başlamalıdır: $ORIGIN"; exit 1 ;;
esac
ORIGIN="${ORIGIN%/}"
echo "✓ API mənbəyi: $ORIGIN"

# API sağlamlığı
if command -v curl >/dev/null 2>&1; then
  if curl -fsS -m 20 "$ORIGIN/api/health" >/dev/null; then
    echo "✓ API cavab verir: $ORIGIN/api/health"
  else
    echo "⚠ API cavab vermir. Render-də cold start ola bilər — davam edilir."
  fi
fi

cd "$ROOT"

# statik qovluq və functions
[ -f public/index.html ] || { echo "✗ public/index.html tapılmadı"; exit 1; }
[ -f "functions/api/[[path]].js" ] || { echo "✗ functions/api/[[path]].js tapılmadı"; exit 1; }
[ -f public/_routes.json ] || echo '{ "version": 1, "include": ["/api/*"], "exclude": [] }' > public/_routes.json
echo "✓ Statik fayllar + Pages Functions hazırdır"

# Cloudflare autentifikasiyası
echo "▸ Cloudflare hesabı yoxlanılır…"
if ! npx --yes wrangler@3 whoami >/dev/null 2>&1; then
  echo "  Wrangler daxil olmamışdır — brauzerdə login açılır:"
  npx --yes wrangler@3 login
fi
echo "✓ Cloudflare: $(npx --yes wrangler@3 whoami 2>/dev/null | head -n 1)"

# API_ORIGIN dəyişənini layihəyə yaz (şifrəli env kimi)
echo "▸ API_ORIGIN dəyişəni yazılır…"
printf '%s' "$ORIGIN" | npx --yes wrangler@3 pages secret put API_ORIGIN --project-name "$PROJECT" || \
  echo "⚠ Env dəyişəni yazıla bilmədi — Pages → Settings → Environment variables bölməsindən əl ilə əlavə edin."

# Deploy
echo "▸ Deploy başlayır…"
npx --yes wrangler@3 pages deploy public \
  --project-name "$PROJECT" \
  --branch main \
  --commit-dirty=true

echo ""
echo "✅ Hazırdır: https://$PROJECT.pages.dev"
echo "   Aparıcı paneli: https://$PROJECT.pages.dev/admin"
echo "   Ümumi ekran:    https://$PROJECT.pages.dev/screen"
echo ""
echo "Qeyd: ilk deploy-dan sonra Pages → Settings → Environment variables"
echo "      bölməsində API_ORIGIN = $ORIGIN olduğunu yoxlayın."
