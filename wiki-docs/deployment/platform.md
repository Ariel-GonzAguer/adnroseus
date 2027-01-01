# Plataforma de despliegue

adnroseus se despliega como sitio estático en Netlify con dominio propio
(`adnroseus.gatorojolab.com`); el backend es PocketBase en una VPS propia. El pipeline de
deploy es local, por scripts, con gates de calidad y seguridad.

## 1. Resumen

No hay integración continua: el deploy se ejecuta manualmente con `pnpm deploy:netlify`, que
corre checks pre-flight (lint, formato, tests, build, auditoría de seguridad) antes de
publicar, sincroniza la versión y verifica los headers del sitio desplegado. No existe
`netlify.toml`: la configuración de headers vive en `public/_headers` y `.netlify/` es solo
estado del CLI (sitio linkeado).

## 2. Componentes / Archivos / Servicios

| Elemento | Descripción |
|----------|-------------|
| Netlify | Hosting estático; sitio `adnroseus.netlify.app` (antes `adnadn`), dominio custom con CNAME en Cloudflare. |
| PocketBase (VPS) | Backend en `api-adn.gatorojolab.com`, servido por Caddy; gestionado fuera del repo. |
| `scripts/deploy-netlify.sh` | Deploy con pre-flight checks. |
| `scripts/publicar-version.mjs` | Gate de consistencia de release + tag `v<versión>` (post-deploy). |
| `scripts/bump-version.mjs` | Sincroniza `package.json` ↔ `src/constants/version.ts`. |
| `scripts/pb-validate.mjs` | QA end-to-end de reglas PocketBase contra producción (11 pruebas). |
| `vite.config.ts` | Plugin `versionJson()` emite `dist/version.json` en cada build. |

### Variables de entorno

| Variable | Tipo | Requerida | Descripción |
|----------|------|-----------|-------------|
| `VITE_POCKETBASE_URL` | Build-time (Vite) | Sí (para backend) | URL de PocketBase. Local: `http://127.0.0.1:8090`. Producción: `https://api-adn.gatorojolab.com`. Sin ella el juego corre 100% offline. |
| `NETLIFY_SITE_ID` | Shell | No | Site ID para el deploy; si falta, el CLI usa el sitio linkeado en `.netlify/`. |
| `PUBLIC_APP_URL` | Shell | No | URL base para checks de headers; default `https://adnroseus.gatorojolab.com`. |

### Comandos

| Comando | Qué hace |
|---------|----------|
| `pnpm deploy:netlify` | `deploy-netlify.sh` + `publicar-version.mjs` + `security:check-headers`. |
| `pnpm deploy:full` | `pnpm audit` + `deploy:netlify` + `security:monitor`. |
| `pnpm deploy:version` | Solo publica/verifica la versión (post-deploy). |
| `pnpm version:patch` (o `minor`/`major`/`set`) | Bump de versión sincronizado. |
| `pnpm security:full` | `audit` + `audit estático` + `check-headers` + `monitor`. |

## 3. Relación con otros dominios

Arquitectura de despliegue:

```
┌──────────────┐   pnpm deploy:netlify   ┌───────────────────┐
│ Desarrollador│────────────────────────→│ Gates pre-flight  │
└──────────────┘                         │ lint, format:check│
                                         │ test, build       │
                                         │ security:audit    │
                                         └─────────┬─────────┘
                                                   │ netlify deploy --prod
                                                   ▼
                                         ┌───────────────────┐   CDN   ┌──────────┐
                                         │      Netlify      │────────→│ Jugador  │
                                         │ adnroseus.gatoro- │         └────┬─────┘
                                         │ jojolab.com       │              │ fetch
                                         └───────────────────┘              ▼
                                                   ▲            ┌───────────────────┐
                                                   │ HTTPS/CORS │ PocketBase (VPS)  │
                                                   └────────────│ api-adn.gatorojo- │
                                                                │ lab.com (Caddy)   │
                                                                └───────────────────┘
```

- Con [Offline y versión](../features/offline-version.md): cada build emite `version.json`,
  que alimenta el banner de actualización.
- Con [Seguridad](../security/implementation.md): `security:audit` es gate bloqueante y
  `check-security-headers` verifica el sitio desplegado post-deploy.

## 4. Decisiones y convenciones

- **Deploy manual con gates**: sin CI, la calidad la asegura el script (cualquier check
  fallido aborta con `set -euo pipefail`); `pnpm audit` es advisory (no bloquea).
- **Node >= 24**: el script valida la versión mayor y aborta si es menor.
- **Release en dos pasos**: primero `pnpm version:patch|minor|major` (sincroniza
  `package.json` ↔ `version.ts`), luego el deploy; `publicar-version.mjs` verifica que
  `package.json`, `version.ts` y `dist/version.json` coincidan antes de crear el tag
  anotado `v<versión>`.
- **Backend fuera del repo**: reglas y rate limits de PocketBase se cambian en la VPS y se
  verifican con `pb-validate.mjs`; los cambios de configuración del servidor no forman parte
  del bundle.

## 5. Problemas comunes

- **"Netlify CLI no está instalada"**: instalar `netlify-cli` globalmente y reintentar.
- **Deploy sin headers de seguridad**: confirmar que `public/_headers` existe y que el
  build lo copió a `dist/`; verificar con `pnpm security:check-headers`.

## Referencias

- [Offline y actualización](../features/offline-version.md)
- [Seguridad](../security/implementation.md)
- [PocketBase](../backend/pocketbase.md)
- Archivos fuente: `scripts/deploy-netlify.sh`, `scripts/bump-version.mjs`, `scripts/publicar-version.mjs`, `.env.example`
