#!/usr/bin/env bash
set -euo pipefail

# Production deploy for the ADN game to Netlify, with pre-flight checks.
# Usage: pnpm deploy:netlify   (NETLIFY_SITE_ID optional, read from .env)

# Load .env when present so NETLIFY_SITE_ID does not have to be exported by hand.
if [ -f ".env" ]; then
  echo "Cargando variables de entorno desde .env"
  set -o allexport
  # shellcheck disable=SC1091
  source <(tr -d '\r' < ".env")
  set +o allexport
fi

# Basic tooling checks.
if ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: pnpm no está instalado. Instala pnpm y vuelve a intentar." >&2
  exit 1
fi

if ! command -v netlify >/dev/null 2>&1; then
  echo "Error: Netlify CLI (netlify) no está instalada. Instala netlify-cli y vuelve a intentar." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js no está instalado." >&2
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "Error: este proyecto requiere Node >= 24; la versión actual es $(node --version)." >&2
  exit 1
fi

# Dependency audit (advisory: does not block the deploy).
echo "Ejecutando: pnpm audit"
pnpm audit || true

# Pre-flight checks: any failure aborts the deploy (set -e).
echo "Ejecutando: pnpm lint"
pnpm lint

echo "Ejecutando: pnpm format:check"
pnpm format:check

echo "Ejecutando: pnpm test"
pnpm test

echo "Ejecutando: pnpm build"
pnpm build

# Security gate: dependency audit already ran (advisory above); the static
# audit aborts the deploy on critical findings (missing headers file, tracked
# secrets, CSP gaps).
echo "Ejecutando: pnpm security:audit"
pnpm security:audit

# Deploy.
if [ -z "${NETLIFY_SITE_ID:-}" ]; then
  echo "Ejecutando: netlify deploy --prod"
  netlify deploy --prod
else
  echo "Ejecutando: netlify deploy --prod --site $NETLIFY_SITE_ID"
  netlify deploy --prod --site "$NETLIFY_SITE_ID"
fi

echo "Deploy completado."
