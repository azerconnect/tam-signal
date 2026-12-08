#!/usr/bin/env bash
# ============================================================
#  TAM SİQNAL — Cloudflare Workers deploy (tam sıfır server)
#  Nəticə: https://tam-siqnal.<hesab>.workers.dev
#  İstifadə: ./scripts/deploy-workers.sh
# ============================================================
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "── TAM SİQNAL · Cloudflare Workers ───────────────────────"

if ! npx --yes wrangler whoami >/dev/null 2>&1; then
  echo "▸ Cloudflare hesabına giriş (brauzer açılır)…"
  npx --yes wrangler login
fi
echo "✓ Cloudflare: $(npx --yes wrangler whoami 2>/dev/null | head -n 1)"

# Admin parolu
if [ -z "${ADMIN_PASSWORD:-}" ]; then
  read -rsp "Admin parolu (görünmür): " ADMIN_PASSWORD; echo
fi
[ -n "${ADMIN_PASSWORD:-}" ] || { echo "✗ Parol boş ola bilməz"; exit 1; }
printf '%s' "$ADMIN_PASSWORD" | npx --yes wrangler secret put ADMIN_PASSWORD
echo "✓ ADMIN_PASSWORD yazıldı"

# Token imzası üçün ayrı sirr
if command -v openssl >/dev/null 2>&1; then
  openssl rand -hex 24 | npx --yes wrangler secret put ADMIN_SECRET
  echo "✓ ADMIN_SECRET yaradıldı"
fi

echo "▸ Deploy…"
npx --yes wrangler deploy -c wrangler.workers.toml

echo ""
echo "✅ Hazırdır. Yuxarıdaki workers.dev ünvanını açın:"
echo "   /admin · /screen · /register"
echo ""
echo "Öz domeniniz üçün: Cloudflare → Workers → Settings → Domains & Routes"
