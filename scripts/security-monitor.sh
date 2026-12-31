#!/usr/bin/env bash

# adnroseus Security Monitoring Script
# Verifies the current security state of the repo and the deployed site
# (static Netlify origin + PocketBase on the VPS). Adapted from
# pasaporte-birra-web to this stack.

set -u

echo "==============================================="
echo "adnroseus - Security Monitoring"
echo "==============================================="
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ALERTS=0
WARNINGS=0
ISSUES_FILE="${TMPDIR:-/tmp}/security-monitor-issues-$$.tmp"
: > "$ISSUES_FILE"

timestamp() {
  date "+%Y-%m-%d %H:%M:%S"
}

log_info() {
  echo -e "${BLUE}[$(timestamp)] INFO:${NC} $1"
}

log_warning() {
  echo -e "${YELLOW}[$(timestamp)] WARNING:${NC} $1"
  echo "WARNING: $1" >> "$ISSUES_FILE"
  WARNINGS=$((WARNINGS + 1))
}

log_alert() {
  echo -e "${RED}[$(timestamp)] ALERT:${NC} $1"
  echo "ALERT: $1" >> "$ISSUES_FILE"
  ALERTS=$((ALERTS + 1))
}

log_success() {
  echo -e "${GREEN}[$(timestamp)] SUCCESS:${NC} $1"
}

file_exists() {
  [ -f "$1" ]
}

check_dependencies() {
  log_info "Verificando dependencias vulnerables..."

  if ! command -v pnpm >/dev/null 2>&1; then
    log_warning "pnpm no está disponible, saltando auditoría de dependencias"
    return
  fi

  AUDIT_JSON=$(pnpm audit --json 2>/dev/null || true)
  if [ -z "$AUDIT_JSON" ]; then
    log_warning "pnpm audit no devolvió resultado"
    return
  fi

  VULN_COUNT=$(printf '%s' "$AUDIT_JSON" | grep -oE '"(info|low|moderate|high|critical)"[[:space:]]*:[[:space:]]*[0-9]+' | grep -oE '[0-9]+$' | awk '{sum += $1} END {print sum + 0}')
  if [ "$VULN_COUNT" = "0" ]; then
    log_success "Sin vulnerabilidades en dependencias"
  else
    log_alert "Se encontraron $VULN_COUNT vulnerabilidades en dependencias (pnpm audit)"
  fi
}

check_critical_files() {
  log_info "Verificando integridad de archivos críticos..."

  CRITICAL_FILES=(
    "src/services/pb.ts"
    "src/stores/scoresStore.ts"
    "src/constants/version.ts"
    "src/content/climateLogs.ts"
    "public/_headers"
    "public/sw.js"
    "scripts/publicar-version.mjs"
    "scripts/check-security-headers.mjs"
    "scripts/security-audit.sh"
    "scripts/security-monitor.sh"
    "scripts/bump-version.mjs"
    ".gitignore"
  )

  for file in "${CRITICAL_FILES[@]}"; do
    if file_exists "$file"; then
      log_info "  $file: OK"
    else
      log_alert "  $file: FALTANTE"
    fi
  done
}

check_sensitive_files() {
  log_info "Verificando archivos sensibles en el repo..."

  if ! command -v git >/dev/null 2>&1; then
    log_warning "git no está disponible, saltando verificación de archivos sensibles"
    return
  fi

  TRACKED_SENSITIVE=$(git ls-files | grep -Ei '(^|/)(\.env($|\.)|serviceAccountKey.*\.json$|[^/]+\.(pem|key)$)' | grep -v '\.env\.example$' || true)
  if [ -n "$TRACKED_SENSITIVE" ]; then
    log_alert "Archivos sensibles versionados: $(echo "$TRACKED_SENSITIVE" | tr '\n' ' ')"
  else
    log_success "No hay archivos sensibles versionados"
  fi

  if ! grep -q ".env" .gitignore; then
    log_warning "Patrón '.env' no encontrado en .gitignore"
  fi
}

check_security_headers() {
  log_info "Verificando headers de seguridad declarados..."

  if ! file_exists "public/_headers"; then
    log_alert "public/_headers no encontrado"
    return
  fi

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
      log_info "  $header: configurado"
    else
      log_alert "  $header: no encontrado en public/_headers"
    fi
  done

  CSP_DIRECTIVES=("default-src 'self'" "frame-ancestors 'self'" "object-src 'none'" "base-uri 'self'" "form-action 'self'")
  for directive in "${CSP_DIRECTIVES[@]}"; do
    if grep -Fq "$directive" public/_headers; then
      log_info "  CSP $directive: OK"
    else
      log_alert "  CSP $directive: faltante"
    fi
  done

  log_success "Headers de seguridad verificados"
}

check_client_hardening() {
  log_info "Verificando hardening del cliente..."

  if grep -q "validateUsername" src/services/pb.ts && grep -q "validateScoreInput" src/services/pb.ts; then
    log_info "  Validaciones de input: OK"
  else
    log_alert "  Validaciones de input faltantes en pb.ts"
  fi

  if grep -q "RATE_LIMIT_COOLDOWN_MS" src/stores/scoresStore.ts; then
    log_info "  Cooldown de rate limit: OK"
  else
    log_alert "  Cooldown de rate limit faltante"
  fi

  if grep -rq "dangerouslySetInnerHTML" src 2>/dev/null; then
    log_alert "  dangerouslySetInnerHTML encontrado en src (revisar)"
  else
    log_success "  Sin dangerouslySetInnerHTML (React escapa por defecto)"
  fi

  if grep -rE "eval\(|new Function\(" src --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v test >/dev/null; then
    log_alert "  eval/new Function encontrado en src (revisar)"
  else
    log_success "  Sin eval/new Function"
  fi
}

check_deployed_headers() {
  log_info "Verificando headers del sitio desplegado..."

  BASE_URL="${PUBLIC_APP_URL:-https://adnroseus.gatorojolab.com}"
  if command -v node >/dev/null 2>&1; then
    if node scripts/check-security-headers.mjs "$BASE_URL" >/dev/null 2>&1; then
      log_success "  $BASE_URL: headers correctos en producción"
    else
      log_warning "  $BASE_URL: headers ausentes o inválidos (¿deploy pendiente de _headers?)"
    fi
  else
    log_warning "  node no disponible, saltando verificación remota"
  fi
}

generate_report() {
  log_info "Generando reporte de monitoreo..."
  REPORT_FILE="${TMPDIR:-/tmp}/security-monitor-$(date +%Y%m%d-%H%M%S).log"

  if [ "$ALERTS" -gt 0 ]; then
    STATUS="ALERT"
  elif [ "$WARNINGS" -gt 0 ]; then
    STATUS="WARNING"
  else
    STATUS="OK"
  fi

  {
    echo "================================================"
    echo "adnroseus Security Monitoring Report"
    echo "Timestamp: $(timestamp)"
    echo "================================================"
    echo ""
    echo "Status: $STATUS"
    echo "Alerts: $ALERTS"
    echo "Warnings: $WARNINGS"
    echo ""
    if [ -s "$ISSUES_FILE" ]; then
      echo "Hallazgos:"
      cat "$ISSUES_FILE"
    else
      echo "Sin hallazgos."
    fi
    echo "================================================"
  } | tee "$REPORT_FILE"

  echo ""
  log_info "Reporte guardado en $REPORT_FILE"

  rm -f "$ISSUES_FILE"

  if [ "$ALERTS" -gt 0 ]; then
    exit 1
  fi
}

check_dependencies
check_critical_files
check_sensitive_files
check_security_headers
check_client_hardening
check_deployed_headers
generate_report
