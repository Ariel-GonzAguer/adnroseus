#!/usr/bin/env bash

# adnroseus Security Audit Script
# Static site on Netlify + PocketBase on a VPS (api-adn.gatorojolab.com).
# Adapted from the pasaporte-birra-web security scripts to this stack:
# no Firebase, no Firestore rules, no edge functions; headers come from
# public/_headers and the API is PocketBase.

set -u

echo "==============================================="
echo "adnroseus - Security Audit"
echo "==============================================="
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ISSUES_FOUND=0

report_issue() {
  echo -e "${RED}[ISSUE]:${NC} $1"
  ISSUES_FOUND=$((ISSUES_FOUND + 1))
}

report_warning() {
  echo -e "${YELLOW}[WARNING]:${NC} $1"
}

report_success() {
  echo -e "${GREEN}[PASS]:${NC} $1"
}

report_info() {
  echo -e "${BLUE}[INFO]:${NC} $1"
}

echo "1. Verificando dependencias vulnerables..."

if command -v pnpm >/dev/null 2>&1; then
  AUDIT_OUTPUT=$(pnpm audit --json 2>/dev/null || true)
  VULN_COUNT=$(printf '%s' "$AUDIT_OUTPUT" | grep -oE '"(info|low|moderate|high|critical)"[[:space:]]*:[[:space:]]*[0-9]+' | grep -oE '[0-9]+$' | awk '{sum += $1} END {print sum + 0}')

  if [ -z "$VULN_COUNT" ]; then
    VULN_COUNT="0"
  fi

  if [ "$VULN_COUNT" = "0" ]; then
    report_success "No hay vulnerabilidades en dependencias"
  else
    report_issue "Se encontraron $VULN_COUNT vulnerabilidades en dependencias. Ejecuta 'pnpm audit' para más detalles."
  fi
else
  report_warning "pnpm no está disponible, saltando verificación de dependencias"
fi

echo ""
echo "2. Verificando archivos sensibles..."

FOUND_SENSITIVE=0

if command -v git >/dev/null 2>&1; then
  TRACKED_SENSITIVE=$(git ls-files | grep -Ei '(^|/)(\.env(\.local|\.production|\.development)?|serviceAccountKey.*\.json|[^/]+\.(pem|key))$' | grep -v '\.env\.example$' || true)
  if [ -n "$TRACKED_SENSITIVE" ]; then
    while IFS= read -r tracked_file; do
      [ -z "$tracked_file" ] && continue
      report_issue "Archivo sensible versionado: $tracked_file"
      FOUND_SENSITIVE=1
    done <<< "$TRACKED_SENSITIVE"
  fi
else
  for pattern in ".env" ".env.local" "serviceAccountKey.json" "*.pem" "*.key"; do
    if find . -name "$pattern" -not -path "*/node_modules/*" -not -path "*/.git/*" | grep -q .; then
      report_issue "Archivo sensible encontrado: $pattern"
      FOUND_SENSITIVE=1
    fi
  done
fi

if [ $FOUND_SENSITIVE -eq 0 ]; then
  report_success "No se encontraron archivos sensibles versionados"
fi

echo ""
echo "3. Verificando secrets en código..."

SECRET_PATTERNS=(
  "password[[:space:]]*=[[:space:]]*['\"][^'\"]{8,}"
  "api[_-]?key[[:space:]]*=[[:space:]]*['\"][^'\"]{20,}"
  "secret[[:space:]]*=[[:space:]]*['\"][^'\"]{20,}"
  "token[[:space:]]*=[[:space:]]*['\"][^'\"]{20,}"
  "private[_-]?key[[:space:]]*=[[:space:]]*['\"][^'\"]{20,}"
)

FOUND_SECRETS=0
for pattern in "${SECRET_PATTERNS[@]}"; do
  matches=$(grep -rniE "$pattern" src public scripts \
     --include="*.ts" --include="*.tsx" --include="*.mjs" --include="*.js" 2>/dev/null | \
     grep -v "test" | grep -v "process.env" | grep -v "import.meta.env" | grep -v "//" || true)
  if [ -n "$matches" ]; then
    echo -e "${YELLOW}  Patrón:${NC} $pattern"
    echo "$matches" | sed 's/^/    /'
    count=$(echo "$matches" | grep -c .)
    FOUND_SECRETS=$((FOUND_SECRETS + count))
  fi
done

if [ $FOUND_SECRETS -eq 0 ]; then
  report_success "No se encontraron secrets hardcodeados"
else
  report_warning "Se encontraron $FOUND_SECRETS posibles secrets. Revísalos manualmente; el generador de password aleatorio de pb.ts es un falso positivo esperado."
fi

echo ""
echo "4. Verificando headers de seguridad declarados..."

if [ -f "public/_headers" ]; then
  REQUIRED_HEADERS=(
    "X-Frame-Options"
    "X-Content-Type-Options"
    "Referrer-Policy"
    "Permissions-Policy"
    "Strict-Transport-Security"
    "Cross-Origin-Opener-Policy"
    "Cross-Origin-Resource-Policy"
    "Content-Security-Policy"
  )

  for header in "${REQUIRED_HEADERS[@]}"; do
    if grep -q "$header" public/_headers; then
      report_success "$header configurado en public/_headers"
    else
      report_issue "$header no encontrado en public/_headers"
    fi
  done

  CSP_DIRECTIVES=("default-src 'self'" "frame-ancestors 'self'" "object-src 'none'" "base-uri 'self'" "form-action 'self'" "api-adn.gatorojolab.com")
  for directive in "${CSP_DIRECTIVES[@]}"; do
    if grep -Fq "$directive" public/_headers; then
      report_success "CSP: $directive"
    else
      report_issue "CSP: $directive no encontrado en public/_headers"
    fi
  done
else
  report_issue "public/_headers no encontrado"
fi

echo ""
echo "5. Verificando utilidades de seguridad..."

if [ -f "src/services/pb.ts" ]; then
  if grep -q "validateUsername" src/services/pb.ts && grep -q "validateScoreInput" src/services/pb.ts; then
    report_success "Validación de username y score en el límite del cliente"
  else
    report_issue "src/services/pb.ts incompleto (validaciones)"
  fi
  if grep -q "saveCredentials" src/services/pb.ts; then
    report_info "Credenciales PB persistidas en localStorage (riesgo aceptado: juego sin cuentas de email)"
  fi
else
  report_issue "src/services/pb.ts no encontrado"
fi

if [ -f "src/stores/scoresStore.ts" ] && grep -q "RATE_LIMIT_COOLDOWN_MS" src/stores/scoresStore.ts; then
  report_success "Cooldown local de rate limit implementado"
else
  report_issue "Cooldown de rate limit no encontrado en scoresStore"
fi

if [ -f "public/_headers" ] && ! grep -q "Access-Control-Allow-Origin: \*" public/_headers; then
  report_success "Sin CORS wildcard declarado en _headers"
fi

echo ""
echo "6. Verificando backend PocketBase (reglas conocidas)..."

report_info "Las reglas de PocketBase viven en la VPS (no en el repo). Verificación manual vigente: superuserIPs limitado a 127.0.0.1/::1, API rules por colección con rate limits. El agente vps-windows audita esto."

echo ""
echo "7. Verificando .gitignore..."

if [ -f ".gitignore" ]; then
  GITIGNORE_PATTERNS=(".env")

  for pattern in "${GITIGNORE_PATTERNS[@]}"; do
    if grep -q "$pattern" .gitignore; then
      report_success "Patrón '$pattern' en .gitignore"
    else
      report_warning "Patrón '$pattern' no encontrado en .gitignore"
    fi
  done
else
  report_issue ".gitignore no encontrado"
fi

echo ""
echo "==============================================="
echo "Resumen de la Auditoría"
echo "==============================================="

if [ $ISSUES_FOUND -eq 0 ]; then
  echo -e "${GREEN}[OK] Auditoría completada sin problemas críticos!${NC}"
  exit 0
else
  echo -e "${RED}[!] Se encontraron $ISSUES_FOUND problemas críticos.${NC}"
  echo -e "${YELLOW}Revisa y corrige los issues reportados arriba.${NC}"
  exit 1
fi
