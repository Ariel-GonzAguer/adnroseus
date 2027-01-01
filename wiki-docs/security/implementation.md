# Seguridad

Headers de seguridad en Netlify, CSP estricta calibrada a las necesidades reales del juego,
validaciones anti-abuse del cliente y gates de seguridad en el deploy.

## 1. Resumen

La seguridad perimetral vive en `public/_headers` (aplicado por Netlify a todo el sitio) y fue
escrita para pasar los checks de MDN HTTP Observatory sin romper el juego. El backend
(PocketBase en la VPS) envía sus propias políticas; estos headers cubren el origen del juego.
Complementan el perímetro: validaciones anti-abuse en `pb.ts`, gates de seguridad en el
pipeline de deploy y monitoreo post-deploy.

## 2. Componentes / Archivos / Servicios

| Archivo | Propósito |
|---------|-----------|
| `public/_headers` | Headers para `/*` + bloques extra para `/sprites/*` y `/videos/*`. |
| `scripts/security-audit.sh` | Auditoría estática: `pnpm audit`, secretos versionados, headers declarados, validaciones del cliente, `.gitignore`. Exit 1 en críticos; gate del deploy. |
| `scripts/security-monitor.sh` | Monitoreo completo: lo anterior + hardening del cliente (sin `dangerouslySetInnerHTML`/eval) + headers del sitio desplegado. Reporte con timestamp. |
| `scripts/check-security-headers.mjs` | Verifica por HTTP que el sitio desplegado envíe los 8 headers requeridos (5 reintentos con backoff). |
| `src/services/pb.ts` | Validaciones anti-abuse del cliente (username, score, coherencia). |

### Headers aplicados (CSP y complementos)

| Header | Valor | Razón |
|--------|-------|-------|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://api-adn.gatorojolab.com; media-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests` | Ver decisiones abajo. |
| `X-Frame-Options` | `SAMEORIGIN` | Anti-clickjacking legacy (complementa `frame-ancestors`). |
| `X-Content-Type-Options` | `nosniff` | En `/*`, `/sprites/*` y `/videos/*`. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Los links de bitácoras (NOAA, IPCC...) reciben solo el origen. |
| `Permissions-Policy` | Cámara, geolocalización, micrófono, etc. deshabilitados | El juego no usa ninguna de esas APIs. |
| `COOP` / `CORP` | `same-origin` | Aislamiento de browsing context y recursos. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | TLS forzado 1 año. |

## 3. Relación con otros dominios

```
┌────────────────────┐  headers estáticos  ┌────────────────────┐
│ Netlify (_headers) │────────────────────→│  Origen del juego  │
└────────────────────┘                     └─────────┬──────────┘
                                                     │ connect-src explícito
                                                     ▼
                                           ┌────────────────────┐
                                           │ PocketBase (VPS)   │
                                           │ api-adn.gatorojolab│
                                           │ .com (Caddy)       │
                                           └────────────────────┘
```

- Con el motor: `img-src 'self' data: blob:` existe porque Phaser decodifica XHR-loaded
  images vía blob URLs; `GameCanvas` usa `imageLoadType: "HTMLImageElement"` para no
  necesitar más excepciones.
- Con el deploy: `deploy-netlify.sh` corre `security:audit` como gate bloqueante, y
  `deploy:netlify` cierra con `check-security-headers` sobre el sitio ya desplegado.

## 4. Decisiones y convenciones

- **CSP mínima y justificada**, documentada línea por línea en `_headers`:
  - `style-src 'unsafe-inline'`: Vite emite un bloque inline de estilos; no hay
    infraestructura de nonce en un host estático.
  - `img-src blob:`: requerido por el decoder interno de Phaser (sin él, cada textura falla
    y el renderer cae a arte procedural plano).
  - `script-src 'self'` sin `unsafe-eval`: Phaser no lo necesita.
  - `connect-src` solo con el host de PocketBase: agregar un origen nuevo (analytics, CDN)
    exige extender explícitamente script-src/connect-src; nunca aflojar `default-src`.
- **Anti-abuse en dos capas**: validaciones de cliente en `pb.ts` (username 2-30 chars,
  `MAX_WAVE = 500`, `MAX_SCORE = 2M`, `maxCoherentScore(wave)`) y reglas/rate limits del
  servidor (gestionados en la VPS, verificados con `scripts/pb-validate.mjs`).
- **Links externos como anchors**: las fuentes de las bitácoras son enlaces, no recursos
  embebidos, así no requieren CSP.
- **Sin secretos en el cliente**: la única variable pública es `VITE_POCKETBASE_URL` (URL,
  no credencial); las credenciales del signup silencioso son aleatorias y locales por
  navegador.

## 5. Problemas comunes

- **Texturas que no cargan / arte plano**: casi siempre es CSP de imágenes; ver
  [Troubleshooting](../deployment/troubleshooting.md).
- **Headers ausentes en producción**: correr `pnpm security:check-headers` y verificar que
  `_headers` esté en el deploy (vive en `public/`).

## Referencias

- [Troubleshooting](../deployment/troubleshooting.md)
- [Despliegue](../deployment/platform.md)
- [PocketBase](../backend/pocketbase.md) (anti-abuse y rate limits)
- Archivos fuente: `public/_headers`, `scripts/security-audit.sh`, `scripts/check-security-headers.mjs`
