# Offline y actualización de versión

Soporte offline del juego (service worker + página de fallback) y mecanismo de aviso de nueva
versión (`version.json` + banner con recarga activa del SW).

## ¿Qué es y por qué está aquí?

PRODUCT.md exige: "Works offline (service worker); fonts self-hosted, no runtime CDN
dependency". El juego debe sobrevivir recargas sin red manteniendo su identidad visual, y el
jugador debe enterarse de que existe una versión nueva sin que la partida se interrumpa
(fases 5-6 del roadmap, `2026-12-28-entrega-version-deploy`).

## Cómo funciona (flujo técnico)

### Offline

```
main.tsx (solo producción) → ServiceWorkerRegister registra /sw.js
        │
        ▼
Install: precachea PRECACHE (adn-shell-v8):
        offline.html, favicon, fuente pixel y los 13 sprites del juego
        ▼
Fetch (solo GET same-origin):
        │ navegaciones → network-first, fallback offline.html
        │ todo lo demás (incluida la API PocketBase, cross-origin) → red directa
        ▼
Activate: borra caches viejos (≠ adn-shell-vN) y clients.claim()
```

Nota deliberada: solo las navegaciones tienen fallback. Los assets del build (JS/CSS) usan
caching HTTP normal; el precache protege la identidad visual (sprites, fuente) para recargas
offline.

### Actualización de versión

```
vite.config.ts: plugin versionJson() emite dist/version.json en cada build
        │ (fuente: src/constants/version.ts, sincronizada con package.json
        │  por scripts/bump-version.mjs)
        ▼
versionStore.check() → fetch("./version.json?t=...", { cache: "no-store" })
        │ isUpdateAvailable(current, remote): semver estricto (remote > current)
        ▼
ServiceWorkerRegister: worker nuevo queda en "waiting" → status "update-available"
        ▼
VersionBanner (solo fuera de phase "playing"): "nueva versión" + Recargar
        │ postMessage SKIP_WAITING → SW nuevo activa → reload
        ▼
activate limpia caches viejos
```

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---------|---------------------------|
| `public/sw.js` | Service worker `adn-shell-v8`: precache, network-first en navegaciones, `SKIP_WAITING` por mensaje. |
| `public/offline.html` | Fallback autocontenido (CSS inline, español, botón Reintentar). |
| `src/ui/ServiceWorkerRegister.tsx` | Registro en producción y detección de worker waiting. |
| `src/ui/VersionBanner.tsx` | Banner de actualización; dispara `SKIP_WAITING` + reload. |
| `src/stores/versionStore.ts` | `check()`, `isUpdateAvailable()`, `fetchRemoteVersion()` (fetch inyectable para tests). |
| `src/constants/version.ts` | Versión del build; sincronizada con `package.json` por `bump-version.mjs`. |
| `vite.config.ts` | Plugin `versionJson()` que emite `version.json`. |
| `public/fonts/press-start-2p-latin.woff2` | Fuente self-hosted precacheada (sin CDN). |

## API / Interfaz pública

```ts
// src/stores/versionStore.ts (firmas reales)
export function isUpdateAvailable(current: string, remote: string | null): boolean;
// isUpdateAvailable("0.4.0", "0.5.0") // true
// isUpdateAvailable("0.5.0", "0.5.0") // false

export async function fetchRemoteVersion(fetchImpl?: typeof fetch): Promise<string | null>;
```

Mensajería del SW (contrato en `sw.js`):

| Mensaje | Emisor | Efecto |
|---------|--------|--------|
| `{ type: "SKIP_WAITING" }` | `VersionBanner` ("Recargar") | El worker waiting llama `skipWaiting()` y activa. |

## Dependencias externas

Ninguna: el service worker es JS plano sin dependencias, y no hay CDNs en runtime.

## Limitaciones y consideraciones

- **El banner no aparece durante una partida**: solo fuera de `phase === "playing"` para no
  interrumpir.
- **Bump de cache manual**: cada release debe subir `CACHE_NAME` (`adn-shell-vN`) si cambian
  los assets precacheados; hoy está en `v8`.
- **La API nunca pasa por el SW**: respuestas cross-origin (PocketBase) van directo a red;
  no hay cache de leaderboard.
- **Fallos de version.json degradan a `status: "error"`** de forma silenciosa: el juego
  sigue funcionando sin el banner.

## Referencias

- [Despliegue](../deployment/platform.md) (bump de versión y release)
- [Seguridad](../security/implementation.md) (CSP y `worker-src`)
- Archivos fuente: `public/sw.js`, `src/ui/ServiceWorkerRegister.tsx`, `src/stores/versionStore.ts`, `vite.config.ts`
