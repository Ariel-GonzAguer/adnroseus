# Requirements

## Scope

Cierre de entrega del juego (Phase 5 del roadmap): scripts de versión sincronizados
(patrones de `pasaporte-birra-web`), service worker con página offline y aviso de
actualización, y script de despliegue a Netlify con checks previos. Sin backend nuevo:
la versión publicada es un `version.json` estático que viaja con el build (decisión
aprobada por Ariel, 2026-12-28).

## Requirements

### REQ-017 - Scripts de versión sincronizados

La versión del juego vive en `package.json` y en `src/constants/version.ts`, y el build
expone la versión publicada para que la app la consulte.

**Acceptance criteria**:

- [ ] `scripts/bump-version.mjs` sincroniza la versión entre `package.json` y `src/constants/version.ts` (crea el archivo si falta) y acepta `patch|minor|major` o `x.y.z` explícito; sin argumento muestra uso y sale con error.
- [ ] Scripts npm: `version:patch`, `version:minor`, `version:major`, `version:set`.
- [ ] El build genera `dist/version.json` con `{"version": "x.y.z"}` tomada de la constante (plugin de Vite o paso postbuild); sin pasos manuales.
- [ ] `scripts/publicar-version.mjs` verifica que `package.json`, `src/constants/version.ts` y `dist/version.json` (si existe) coinciden y falla con mensaje claro si no; crea el tag git `v<version>` si falta.

### REQ-018 - Detección de versión remota y aviso de actualización

La app consulta `version.json` (mismo origen) y avisa cuando hay una versión publicada
mayor a la que corre, sin interrumpir la partida.

**Acceptance criteria**:

- [ ] Store de versión (`src/stores/versionStore.ts`) con estado `remote: string | null`, `status: "idle" | "checking" | "update-available" | "error"` y acción `check()` que hace fetch de `./version.json?t=<timestamp>` (cache-bust), compara semver y marca `update-available` solo si la remota es mayor.
- [ ] El fetch falla o devuelve JSON inválido → `status: "error"`, sin excepción visible ni banner.
- [ ] Banner discreto accesible (`role="status"`, `aria-live="polite"`) con botón "Recargar" que llama `location.reload()`; se muestra solo cuando `update-available` y solo fuera de la fase `playing` (no interrumpe una partida en curso).
- [ ] La verificación corre al montar la app y cuando se vuelve al menú (no en cada render).

### REQ-019 - Service worker con página offline

Service worker propio (sin dependencias nuevas) que da soporte offline al shell del
juego y se integra con el aviso de versión.

**Acceptance criteria**:

- [ ] `public/sw.js`: precachea el shell mínimo (`offline.html` y su fuente inline), sirve `network-first` para navegaciones con fallback a `offline.html` cuando no hay red, y no cachea respuestas cross-origin (la API de PocketBase nunca pasa por el cache).
- [ ] `public/offline.html`: página mínima autónoma (CSS inline, español, sin JS obligatorio) con el nombre del juego y un botón "Reintentar".
- [ ] `ServiceWorkerRegister.tsx` registra `/sw.js` solo en build de producción (`import.meta.env.PROD`); en desarrollo y en tests no registra ni lanza.
- [ ] Cuando el SW detecta un update (`registration.onupdatefound`), dispara el store de versión con `status: "update-available"` (mismo banner de REQ-018); "Recargar" activa el nuevo SW (`registration.waiting.postMessage({ type: "SKIP_WAITING" })`) y recarga.
- [ ] Integrado desde `src/main.tsx` sin afectar el arranque si `navigator.serviceWorker` no existe.

### REQ-020 - Deploy a Netlify con checks previos

Script de despliegue (patrón pasaporte) y atajos npm, reutilizando checks existentes.

**Acceptance criteria**:

- [ ] `scripts/deploy-netlify.sh` (bash, `set -euo pipefail`): carga `.env` si existe, valida `pnpm`, `netlify` (CLI) y `node` >= 24, corre `pnpm audit || true`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build`; luego `netlify deploy --prod` (con `--site "$NETLIFY_SITE_ID"` si está definida en el entorno o `.env`).
- [ ] Scripts npm: `deploy:netlify` (bash scripts/deploy-netlify.sh && node scripts/publicar-version.mjs), `deploy:version` (publicar-version.mjs solo) y `deploy:full` (`pnpm audit` + `deploy:netlify`).
- [ ] `.env.example` documenta `NETLIFY_SITE_ID` (el sitio de Netlify de ADN es `adnadn.netlify.app`).
- [ ] El script falla (exit != 0) con mensaje claro si algún check previo falla; nada se despliega en ese caso.

### REQ-021 - Tests y validación

Cobertura automatizada de la lógica nueva y validación manual del flujo completo.

**Acceptance criteria**:

- [ ] Tests unitarios de `bump-version` (patch/minor/major/set/inválido) y de la sincronía package.json ↔ version.ts.
- [ ] Tests del store de versión: remota mayor → `update-available`; igual o menor → idle; fetch inválido → `error`; sin render del banner fuera de `update-available`.
- [ ] Test de `ServiceWorkerRegister`: no registra cuando `PROD` es false; registra y reacciona a `updatefound` con mock de `navigator.serviceWorker`.
- [ ] Validación manual documentada: `pnpm build` deja `dist/version.json` correcto; `netlify deploy` (o preview) sirve `version.json` y `offline.html`; el banner aparece simulando una versión remota mayor y "Recargar" recarga.

### REQ-022 - Rename del juego a adnroseus (cambio aprobado)

El juego se llama **adnroseus** (de _sanguis roseus_, el organismo abisal del repo
original). Todo lo visible al jugador y la infraestructura de entrega usan el nuevo
nombre; el backend PocketBase queda en su URL actual.

**Acceptance criteria**:

- [ ] Copy visible: `<title>`, meta description, título del menú principal y tagline con el nuevo nombre y la lore abisal (sanguis roseus, vents hidrotermales).
- [ ] Claves de localStorage renombradas con prefijo `adnroseus-` (scores, settings, saved-run, credenciales, run-id) sin referencias viejas en código ni tests.
- [ ] `package.json` name = `adnroseus`; constitución (mission) con el nuevo nombre y la lore; roadmap Phase 5/6 actualizados.
- [ ] Sitio Netlify renombrado (`adnroseus.netlify.app`) con custom domain `adnroseus.gatorojolab.com`; CNAME DNS-only en Cloudflare; TLS emitido.
- [ ] CORS del backend `api-adn` actualizado: acepta `https://adnroseus.gatorojolab.com` y `https://adnroseus.netlify.app` (más orígenes dev); los orígenes públicos viejos quedan removidos.
- [ ] Suite completa en verde después del rename (tests actualizados incluidos).

## Assumptions

- Sin manifest PWA ni iconos instalables en esta fase: el usuario pidió service worker y
  versión, no instalabilidad completa; se puede agregar después sin tocar el SW.
- `netlify-cli` disponible en el entorno de Ariel (hay sitio creado: `adnadn.netlify.app`,
  site id anotado en `.env` local).
- El deploy a producción se ejecuta solo con aprobación explícita de Ariel (cada vez).

## Clarifications

- BLOCKING: ninguno, resuelto en clarification gate (2026-12-28): fuente de versión
  remota = `version.json` estático servido por Netlify (fetch same-origin), no PocketBase
  (su admin API está cerrada desde internet y exigiría túnel SSH por release).
- IMPORTANT: `publicar-version.mjs` del pasaporte publica en Firestore (backend que ADN
  no usa); se adapta a verificador de consistencia + git tag, sin dependencias nuevas.

## Change log

- 2026-12-28: Spec creada (REQ-017..021, TASK-017..020, VAL-024..027).
- 2026-12-28 (cambio material aprobado por Ariel): rename del juego a **adnroseus**
  (de _sanguis roseus_, organismo abisal del repo original). Nuevo REQ-022 + TASK-022 +
  VAL-029: copy/código/claves de localStorage/package.json/constitución, rename del sitio
  Netlify (`adnadn` → `adnroseus`), custom domain `adnroseus.gatorojolab.com`, CNAME en
  Cloudflare y actualización del CORS del backend. El backend queda en
  `api-adn.gatorojolab.com` (decisión de alcance). VAL-028 (deploy) espera al rename.
  La lore de la intro también cambia a vents hidrotermales (roadmap Phase 6 actualizado).
