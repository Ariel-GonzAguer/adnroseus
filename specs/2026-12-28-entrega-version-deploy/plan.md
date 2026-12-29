# Plan

## TASK-017 (REQ-017) - Scripts de versión

- [x] 17.1 `scripts/bump-version.mjs`: bump semver, sincroniza `package.json` y `src/constants/version.ts` (export const version), crea el archivo si falta, usa `patch|minor|major|x.y.z`.
- [x] 17.2 Scripts npm `version:patch|minor|major|set` en `package.json`.
- [x] 17.3 Generación de `dist/version.json` en el build (plugin inline de Vite en `vite.config.ts` con `closeBundle` o `generateBundle`).
- [x] 17.4 `scripts/publicar-version.mjs`: verifica consistencia de las tres fuentes y crea el tag `v<version>` si falta (falla con mensaje claro si hay mismatch).

## TASK-018 (REQ-018) - Store de versión y banner

- [x] 18.1 `src/stores/versionStore.ts`: estado + `check()` (fetch cache-bust de `./version.json`, comparación semver mayor-estricto, errores → `error`).
- [x] 18.2 `VersionBanner.tsx`: banner accesible (`role="status"`, botón Recargar), visible solo con `update-available` y fuera de `playing`; montado en `App.tsx`.
- [x] 18.3 Verificación al montar y al volver al menú (suscripción a `phase` del game store).
- [x] 18.4 Tests del store (mayor/igual/menor/JSON inválido/fetch rechazado) y del banner (render condicional).

## TASK-019 (REQ-019) - Service worker

- [x] 19.1 `public/sw.js`: precache de `offline.html`, network-first en navegaciones con fallback offline, skip cross-origin, handler de `SKIP_WAITING`.
- [x] 19.2 `public/offline.html` autónomo (CSS inline, botón Reintentar).
- [x] 19.3 `src/ui/ServiceWorkerRegister.tsx`: registro solo en `PROD`, `updatefound` → `versionStore` `update-available`, Recargar → `SKIP_WAITING` + reload; integrado en `src/main.tsx` con guard de soporte.
- [x] 19.4 Tests con mock de `navigator.serviceWorker` (no registra en dev/test; registra y dispara update en prod simulado).

## TASK-020 (REQ-020) - Deploy script

- [x] 20.1 `scripts/deploy-netlify.sh` (patrón pasaporte: env, validaciones de tooling, audit || true, lint, format:check, test, build, deploy --prod).
- [x] 20.2 Scripts npm `deploy:netlify`, `deploy:version`, `deploy:full`.
- [x] 20.3 `.env.example` con `NETLIFY_SITE_ID` documentado.

## TASK-021 (REQ-021) - Validación

- [x] 21.1 Suite completa local en verde (typecheck/lint/test/format/build).
- [x] 21.2 Validación manual con evidencia: `dist/version.json` correcto tras build, banner simulando versión remota mayor (y recarga), `offline.html` servido, deploy a Netlify (con aprobación explícita de Ariel) sirviendo `version.json`.

## TASK-022 (REQ-022) - Rename a adnroseus

- [x] 22.1 Copy y claves: index.html (title/meta), menú (título + tagline con lore), claves localStorage con prefijo `adnroseus-`, package.json name, tests actualizados.
- [x] 22.2 Constitución y roadmap: mission (nombre + lore), roadmap Phase 5 (dominio nuevo) y Phase 6 (lore vents), .env.example.
- [x] 22.3 Infra: rename del sitio Netlify + custom domain `adnroseus.gatorojolab.com`, CNAME DNS-only en Cloudflare, verificación de TLS.
- [x] 22.4 CORS del backend `api-adn`: nuevos orígenes públicos, viejos removidos; verificación HTTP.
