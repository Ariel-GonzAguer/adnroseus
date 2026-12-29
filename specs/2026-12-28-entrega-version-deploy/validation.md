# Validation

## Automated checks

### VAL-024 (REQ-017) - Scripts de versión

- [x] `pnpm test` incluye tests de bump/sync (patch/minor/major/set/inválido) y `pnpm typecheck` en 0; build deja `dist/version.json` con la versión de la constante

### VAL-025 (REQ-018) - Store de versión y banner

- [x] `pnpm test` cubre comparación semver, JSON inválido, fetch rechazado y render condicional del banner; `pnpm lint`/`pnpm format:check` en 0

### VAL-026 (REQ-019) - Service worker

- [x] `pnpm test` cubre registro condicional (PROD) y updatefound; `pnpm build` incluye `sw.js` y `offline.html` en `dist`

### VAL-027 (REQ-020) - Deploy

- [x] `bash -n scripts/deploy-netlify.sh` sin errores de sintaxis; script aborta con exit != 0 si un check previo falla (verificado con test local)

## Manual checks

### VAL-028 (REQ-021) - Flujo completo y deploy real

- [x] Evidencia documentada: banner de actualización simulando versión remota mayor y recarga, `offline.html` servido, y deploy a Netlify (con aprobación de Ariel) sirviendo `version.json`

### VAL-029 (REQ-022) - Rename verificado

- [x] 0 referencias a los nombres/claves viejos en código vivo y tests; suite 100% verde; sitio sirviendo en `adnroseus.gatorojolab.com` con TLS; CORS del backend acepta el nuevo origen (verificación HTTP real)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                     |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-024 | PASS      | validateArg exportada + tests (bump-version.test.mjs:7-22), CLI real exit 1, suite 169/169, typecheck 0                                                                                                       |
| VAL-025 | PASS      | versionStore/VersionBanner + tests (versionStore.test.ts, VersionBanner.test.tsx), lint/format 0                                                                                                              |
| VAL-026 | PASS      | sw.js/offline.html/ServiceWorkerRegister + tests (5), build incluye sw.js, offline.html, version.json en dist                                                                                                 |
| VAL-027 | PASS      | deploy-netlify.sh revisado línea por línea, bash -n OK, guard abort exit 1 verificado, scripts npm + .env.example                                                                                             |
| VAL-028 | PASS      | Deploy ejecutado por Ariel (`pnpm deploy:netlify`): https://adnroseus.gatorojolab.com sirve title adnroseus, version.json 0.4.0, sw.js y offline.html (200); CORS del backend acepta el dominio (header real) |
| VAL-029 | PASS      | 0 referencias viejas (git grep), suite 169/169, TLS activo en adnroseus.gatorojolab.com, CORS verificado con headers reales; CNAME viejo de adn pendiente de limpieza menor                                   |

## Validation log

- **Rename a adnroseus (2026-12-28, cambio aprobado por Ariel)**: sitio Netlify renombrado
  `adnadn` → `adnroseus` (API, confirmado por lectura del site object); custom domain
  `adnroseus.gatorojolab.com` agregado vía `PATCH /sites/{id}` (custom_domain en el site
  object); CNAME DNS-only creado en Cloudflare y CORS del backend `api-adn` actualizado por
  el agente `vps-windows` (backup en `/root/cors-backups-20261229-003900/`; verificación con
  headers reales: orígenes nuevos aceptados, viejos y evil.example.com rechazados;
  /api/health 200). TLS emitido por Netlify: `https://adnroseus.gatorojolab.com` responde
  200 (curl real). Código: 0 referencias a nombres/claves viejas (git grep + Select-String);
  suite 169/169; typecheck/lint/format/build 0. LICENSE agregada: GNU GPL v3 (texto SPDX
  GPL-3.0-only, © UTF-8 verificado; package.json license GPL-3.0-only). CNAME viejo de `adn`
  pendiente de limpieza una vez confirmado el dominio nuevo.

- **Ronda 1 (validator independiente)**: VAL-025, VAL-026, VAL-027 PASS con evidencia
  (archivo:línea en su reporte). VAL-024 PARTIAL: faltaba el test del caso inválido del
  CLI (la validación vivía en `main()`, no testeable). VAL-028 NOT EXECUTED (deploy real
  pendiente de aprobación). Corrección aplicada: `validateArg()` exportada en
  `bump-version.mjs`, usada por `main()`, 2 tests nuevos (válido/inválido) + verificación
  real del CLI (`node scripts/bump-version.mjs oops` → mensaje + exit 1). Suite 169/169;
  typecheck/lint/format/build 0. Nota de entorno: `bash` es el de WSL sin node/pnpm, así
  que el deploy script no corre completo local; evidencia: `bash -n` OK y guard de
  tooling (sin node/pnpm → exit 1 sin desplegar).

## Definition of done

- 0 VAL en FAIL/PARTIAL/NOT EXECUTED, 0 BLOCKING, `trace.js` sin gaps, changelog actualizado, `state: validated`.
