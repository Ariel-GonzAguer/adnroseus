# Leaderboard y partidas guardadas

Sistema de puntuación con doble capa (local + remota) y guardado de partida para "Continuar",
con validaciones anti-abuse y degradación offline completa.

## ¿Qué es y por qué está aquí?

El leaderboard da rejugabilidad arcade (fase 4 del roadmap, spec
`2026-12-28-backend-leaderboard`). Requisitos clave: accesible sin cuenta (el jugador solo
escribe su nombre al final), jugable sin backend (offline-first) y resistente al abuso
(puntajes imposibles, spam de envíos). El guardado de partida soporta el botón "Continuar"
del menú principal, también offline.

## Cómo funciona (flujo técnico)

### Registro de score

```
gameStore.gameOver() (life = 0)
        │
        ▼
App.tsx (useEffect, guard recordedRun)
        │ scoresStore.addEntry({ score, wave })   ← local, top 10, persistido
        │ clearLocalRun()
        ▼
GameOverMenu: input de nombre (validación USERNAME_PATTERN) + submit
        │ scoresStore.submitRemote({ score, wave, username })
        ▼
pb.ts
        │ validateUsername / validateScoreInput
        │ maxCoherentScore(wave)  ← tope anti-abuse: run perfecta + 20%
        │ signUpOrIn(rawName)     ← signup silencioso idempotente
        ▼
PocketBase: players (authWithPassword) → scores (create)
        │
        ├─ OK  → remoteStatus: "sent", nombre bloqueado (remoteUsername)
        ├─ 429 → "failed" + cooldown local 30 s (RATE_LIMIT_COOLDOWN_MS)
        └─ otro → "failed" + remoteError (mensaje en español)
```

### Snapshot de partida ("Continuar")

```
playing → paused | menu | intro(start)      (App.tsx, useEffect de snapshot)
        │ snapshotRun()                       src/services/savedRun.ts
        ▼
localStorage "adnroseus-saved-run" (siempre)
        │ + saveRun() remoto best-effort (solo con perfil PocketBase)
        ▼
StartMenu muestra "Continuar" → gameStore.restore({ wave, score, life, ammo })
        │ OrganismManager.seekWave(target) recrea la ola alcanzada
        ▼
playing con vitales restauradas
```

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---------|---------------------------|
| `src/stores/scoresStore.ts` | Leaderboard local top 10 persistido (`adnroseus-scores`), estado de envío remoto (`remoteStatus`/`remoteError`/`remoteUsername`), cooldown 429. |
| `src/services/pb.ts` | Único acceso al backend: validaciones, `signUpOrIn`, `submitScore`, `fetchTopScores`, `maxCoherentScore`. |
| `src/services/savedRun.ts` | Snapshot local/remoto de la run (`SAVED_RUN_KEY = "adnroseus-saved-run"`). |
| `src/ui/menus.tsx` (`GameOverMenu`) | Formulario de nombre, envío, estado remoto. |
| `src/ui/Leaderboard.tsx` | Top 10 remoto con fallback local. |
| `src/App.tsx` | Auto-save en gameOver y snapshots de transición. |

## API / Interfaz pública

```ts
// src/stores/scoresStore.ts (firmas reales)
addEntry(entry: Omit<ScoreEntry, "date"> & { date?: string }): void;
renameLatest(name: string): void;
submitRemote(entry: { score: number; wave: number; username?: string }): Promise<void>;

// src/services/pb.ts
export function maxCoherentScore(wave: number): number;
// maxCoherentScore(1)  // 4800
// maxCoherentScore(35) // 88200 (una run perfecta en wave 35 suma 73500)
```

| Parámetro | Tipo | Requerido | Descripción |
|-----------|------|-----------|-------------|
| `entry.score` | `number` | Sí | Puntaje final de la run. |
| `entry.wave` | `number` | Sí | Ola alcanzada. |
| `username` | `string` | No | Nombre a registrar (2-30 chars ASCII; valida `USERNAME_PATTERN`). |

## Dependencias externas

- `pocketbase` SDK JS (^0.29.0): único punto de red del juego, siempre detrás de `pb.ts`.
- PocketBase en la VPS (`api-adn.gatorojolab.com`): colecciones `players`, `scores`, `runs`
  con reglas y rate limits (ver [PocketBase](../backend/pocketbase.md)).

## Limitaciones y consideraciones

- **Sin backend**: el flujo termina en el leaderboard local; `remoteStatus` no cambia y no
  hay errores visibles.
- **Cooldown**: tras un 429, los reintentos locales quedan bloqueados 30 s
  (`cooldownUntil`); el servidor permite 1 score cada 30 s.
- **Nombre inmutable tras autenticar**: `remoteUsername` se bloquea una vez autenticado con
  éxito para evitar reenvíos con nombres distintos.
- **Snapshot local siempre disponible**: el remoto puede fallar silenciosamente; "Continuar"
  funciona igual offline.
- **Límites documentados en "Cómo jugar"**: 5 scores por minuto (servidor), nombres de
  2-30 caracteres, top 10.

## Referencias

- [PocketBase](../backend/pocketbase.md)
- [Data flow](../architecture/data-flow.md)
- [Troubleshooting](../deployment/troubleshooting.md) (rate limits)
- Archivos fuente: `src/stores/scoresStore.ts`, `src/services/pb.ts`, `src/services/savedRun.ts`
