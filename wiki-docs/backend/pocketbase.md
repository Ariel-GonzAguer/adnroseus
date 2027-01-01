# PocketBase

PocketBase es el backend de adnroseus: leaderboard global, partidas guardadas y players
anónimos. Corre en una VPS propia (`api-adn.gatorojolab.com`, detrás de Caddy), fuera de este
repo. El cliente vive en `src/services/pb.ts`, el único módulo que habla con el backend.

## 1. Resumen

El diseño es offline-first: si falta `VITE_POCKETBASE_URL`, `isConfigured()` devuelve false y
todas las funciones degradan a errores catcheables sin tocar la red. El juego sigue siendo
100% jugable y el leaderboard local (localStorage) sustituye al remoto. Stores y UI nunca
importan el SDK de PocketBase directamente: siempre pasan por `pb.ts`.

## 2. Componentes / Archivos / Servicios

### Colecciones (en la VPS)

| Colección | Contenido | Acceso |
|-----------|-----------|--------|
| `players` | Usuarios anónimos: `username` (2-30 caracteres ASCII, dígitos, espacio, `_`, `-`), contraseña aleatoria | Autenticación por username/password; sin registro manual del jugador |
| `scores` | Leaderboard: `score`, `wave`, `player` (dueño), `created` | Lectura pública (top 10); escritura solo autenticada |
| `runs` | Snapshot de partida por jugador: `wave`, `score`, `life`, `ammo` | Privada por dueño |

### Servicio cliente (`src/services/pb.ts`)

| Función | Firma | Descripción |
|---------|-------|-------------|
| `validateUsername` | `(username: string): string \| null` | Valida contra `USERNAME_PATTERN`; devuelve mensaje de error o null. |
| `validateScoreInput` | `(input: { score, wave }): string \| null` | Valida rangos (`MAX_WAVE = 500`, `MAX_SCORE = 2_000_000`). |
| `isConfigured` | `(): boolean` | True cuando `VITE_POCKETBASE_URL` está seteada. |
| `signUpOrIn` | `(rawName: string, client?): Promise<{ id }>` | Signup silencioso idempotente: crea el player con contraseña aleatoria o autentica con credenciales guardadas. |
| `submitScore` | `(input: ScoreInput, client?): Promise<ScoreRecord>` | Crea el score tras validar coherencia anti-abuse. |
| `fetchTopScores` | `(limit = 10, client?): Promise<ScoreRecord[]>` | Top N ordenado por score (desempate por `created`). |
| `saveRun` / `loadRun` | `(state, client?)` / `(client?)` | Guarda/lee el snapshot remoto en `runs`; 404 en load no es error (devuelve null). |
| `maxCoherentScore` | `(wave: number): number` | Tope anti-abuse: score de run perfecta `(50w² + 350w)` + 20% de margen, capped en `MAX_SCORE`. |

Errores: `PbServiceError` con `status` (HTTP-like) y `kind` (`"validation" | "auth" |
"rate-limit" | "offline" | "unknown"`), para que los llamadores reaccionen sin parsear texto.
Los mensajes visibles están en español (`SCORE_RATE_LIMIT_MESSAGE`,
`ATTEMPTS_RATE_LIMIT_MESSAGE`).

Claves de localStorage: `adnroseus-pb-credentials` (credenciales del signup silencioso) y
`adnroseus-run-id:<playerId>` (id del run guardado).

### Servicios de apoyo

| Servicio | Ubicación | Descripción |
|----------|-----------|-------------|
| `savedRun.ts` | `src/services/savedRun.ts` | Snapshot de partida: local siempre (`adnroseus-saved-run`), remoto best-effort re-autenticando con credenciales. `snapshotRun()` lee el estado actual de `gameStore`. |
| `readLogs.ts` | `src/services/readLogs.ts` | Bitácoras leídas en localStorage (`adn-climate-logs-read`), con degradación silenciosa. |
| `catCounter.ts` | `src/services/catCounter.ts` | Contador de gatos rescatados (`adn-cats-rescued`), sanitiza valores no finitos/negativos. |
| `seenVideos.ts` | `src/services/seenVideos.ts` | Videos vistos y secreto desbloqueado (`adnroseus.seenVideos`). |

## 3. Relación con otros dominios

```
┌───────────────┐  submitRemote   ┌───────────────┐  create/auth  ┌──────────────┐
│ GameOverMenu  │────────────────→│ scoresStore   │──────────────→│   pb.ts      │
└───────────────┘                 └───────────────┘               └──────┬───────┘
                                                                          │ SDK pocketbase
                                     ┌───────────────┐                    ▼
                                     │ savedRun.ts   │──────────→ VPS PocketBase
                                     └───────────────┘            api-adn.gatorojolab.com
```

- `scoresStore` (leaderboard local top 10 + estado de envío remoto) es el único store que
  llama a `pb.ts` directamente.
- `savedRun.ts` combina el snapshot local con `saveRun`/`loadRun` remotos.
- Los rate limits y reglas de la VPS se gestionan fuera del repo (agente `vps-windows`) y se
  validan con `scripts/pb-validate.mjs` (11 pruebas end-to-end contra producción).

## 4. Decisiones y convenciones

- **Offline-first**: sin configuración no hay red; los errores se degradan a valores seguros
  (null, arrays vacíos) y la UI muestra el leaderboard local.
- **Anti-abuse en el cliente**: validaciones de username/score duplicadas localmente y
  `maxCoherentScore(wave)` impide enviar puntajes imposibles para la ola alcanzada.
- **Rate limits coordinados**: el servidor permite 1 score cada 30 s (cooldown local de
  `RATE_LIMIT_COOLDOWN_MS = 30_000` en `scoresStore`); `players:auth` y `players:create`
  aceptan 10 requests cada 600 s (ajustado tras bloquear partidas normales, ver
  [Troubleshooting](../deployment/troubleshooting.md)).
- **Errores tipados**: `PbErrorKind` evita parsear mensajes; `status` permite distinguir 429
  de errores de validación.
- **Sin enumeración de usuarios**: los errores de auth nunca revelan si el usuario existe
  (testado en `pb.test.ts`).

## 5. Problemas comunes

- **"Demasiados intentos"**: el backend limita auth/signup a 10 cada 600 s. Si aparece en
  pruebas normales, revisar los rate limits de la VPS (ver troubleshooting).
- **Score no enviado**: mirar `remoteStatus`/`remoteError` en `scoresStore`; los fallos de
  red dejan el score en el leaderboard local y no hay pérdida de datos.

## Referencias

- [Leaderboard](../features/leaderboard.md)
- [Data flow](../architecture/data-flow.md)
- [Troubleshooting](../deployment/troubleshooting.md)
- Archivos fuente: `src/services/pb.ts`, `src/services/savedRun.ts`, `scripts/pb-validate.mjs`
