#!/usr/bin/env bash
# ============================================================
#  TAM SİQNAL — Variant A (Pages + proxy) uçuş öncəsi yoxlama
#  İstifadə: ./scripts/preflight-pages.sh https://tam-siqnal-api.onrender.com
#  Heç nə deploy etmir — yalnız "hər şey hazırdırmı" sualına cavab verir.
# ============================================================
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

ORIGIN="${1:-${API_ORIGIN:-}}"
FAILS=0
WARNS=0

ok()   { echo "  ✓ $1"; }
bad()  { echo "  ✗ $1"; FAILS=$((FAILS+1)); }
warn() { echo "  ⚠ $1"; WARNS=$((WARNS+1)); }

echo "── TAM SİQNAL · Variant A uçuş öncəsi yoxlama ────────────"

echo ""
echo "1) Repo faylları"
[ -f public/index.html ] && ok "public/index.html" || bad "public/index.html yoxdur"
[ -f "functions/api/[[path]].js" ] && ok "functions/api/[[path]].js (proxy)" || bad "functions/api/[[path]].js yoxdur"
[ -f public/_routes.json ] && ok "public/_routes.json (yalnız /api/* funksiyaya)" || bad "public/_routes.json yoxdur"
[ -f public/js/net.js ] && grep -q "detect()" public/js/net.js && ok "klient kanal aşkarlaması (WebSocket → SSE → polling)" || warn "net.js-də detect() tapılmadı"
[ -f server.js ] && ok "server.js (API serveri)" || bad "server.js yoxdur"

if [ -f wrangler.toml ]; then
  bad "root-da wrangler.toml var — Pages deploy-u Durable Object xətası ilə qırır (wrangler.workers.toml adlandırın)"
else
  ok "root-da wrangler.toml yoxdur (Pages ilə konflikt yaratmır)"
fi

echo ""
echo "2) API ünvanı"
if [ -z "$ORIGIN" ]; then
  bad "API_ORIGIN verilməyib — nümunə: $0 https://tam-siqnal-api.onrender.com"
else
  case "$ORIGIN" in
    http://*|https://*) ok "format düzgün: $ORIGIN" ;;
    *) bad "API_ORIGIN http(s):// ilə başlamalıdır: $ORIGIN" ;;
  esac
  ORIGIN="${ORIGIN%/}"

  HEALTH=$(curl -fsS -m 25 "$ORIGIN/api/health" 2>/dev/null || true)
  if [ -z "$HEALTH" ]; then
    bad "API cavab vermir: $ORIGIN/api/health (Render-də cold start ola bilər — 60 san sonra təkrar yoxlayın)"
  else
    ok "API cavab verir: $HEALTH"
    echo "$HEALTH" | grep -q '"transport":"sse"' \
      && ok "server SSE rejimindədir (proxy üçün düzgün)" \
      || warn "server SSE elan etmir — Workers ünvanı göstərilmiş ola bilər (Pages proxy WebSocket ötürmür)"
  fi

  QR=$(curl -fsS -m 20 -o /dev/null -w '%{http_code} %{content_type}' "$ORIGIN/api/qr?text=test" 2>/dev/null || true)
  case "$QR" in
    200*svg*) ok "QR xidməti işləyir" ;;
    *) warn "QR cavabı gözlənilməz: ${QR:-cavab yoxdur}" ;;
  esac
fi

echo ""
echo "3) Nəticə"
if [ "$FAILS" -eq 0 ]; then
  echo "  ✅ Hazırdır. Növbəti addımlar:"
  echo "     1. Pages → Connect to Git · Build: boş · Output: public · Root: /"
  echo "     2. Pages → Settings → Environment variables → API_ORIGIN=${ORIGIN:-<API ünvanı>}"
  echo "     3. Deploy → saytınadı.pages.dev"
  echo "     Ətraflı: DEPLOY-PAGES.md"
else
  echo "  ✗ $FAILS problem, $WARNS xəbərdarlıq — yuxarıdakı sətirlərə baxın."
fi
echo ""
exit $([ "$FAILS" -eq 0 ] && echo 0 || echo 1)
