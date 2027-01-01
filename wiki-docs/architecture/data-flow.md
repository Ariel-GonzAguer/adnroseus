# Data flow

Flujos de datos por operación clave: cómo viaja la información entre UI, stores, motor y
backend en cada momento importante del juego.

## 1. Resumen

Todo el flujo pasa por stores de Zustand. Hay tres direcciones de comunicación:

1. **UI → store**: los componentes leen con selectores (`useGameStore((s) => s.phase)`) y
   escriben con acciones (`useGameStore.getState().pause()`).
2. **Motor → store**: `GameScene` llama acciones vía `getState()` y el store notifica a los
   componentes suscriptos.
3. **UI → motor (input)**: `TouchControls` escribe en el objeto compartido `externalInput`
   (`src/game/touchInput.ts`), que `GameScene` lee y consume cada frame.

## 2. Componentes / Archivos / Servicios

| Flujo | Actores | Canal |
|-------|---------|-------|
| Fases de la run | `App`, menús, `gameStore` | `phase` + acciones (`start`, `pause`, `resume`, `toMenu`, `playIntro`) |
| Vitales del HUD | `Hud`, `GameScene` | `life`, `ammo`, `score`, `wave`, `mutations` (escritura desde el motor) |
| Input táctil | `TouchControls` ↔ `GameScene` | objeto mutable `externalInput` + `consumeLookDelta()` |
| Score remoto | `GameOverMenu` → `scoresStore` → `pb.ts` | `submitRemote()` → PocketBase `scores` |
| Partida guardada | `App`/`menus` → `savedRun.ts` → `pb.ts` | localStorage siempre; `runs` remoto best-effort |
| Actualización de versión | `ServiceWorkerRegister`, `VersionBanner`, `versionStore` | fetch de `version.json` + mensaje `SKIP_WAITING` al SW |
| Bitácoras y secreto | `GameScene` → `climateStore`/`catVideoStore` | `openLog(id)` / `discover()` en contacto con pickup |

## 3. Flujos por operación

### Iniciar una partida

```
Jugador (Start) ──→ StartMenu
                      │ useGameStore.getState().playIntro("start")
                      ▼
                 gameStore: menu → intro (introMode = "start")
                      │ App renderiza <VideoPlayer clips={startClips()} />
                      ▼
                 finishIntro() ──→ gameStore: intro → playing
                      │ App renderiza <GameCanvas />
                      ▼
                 GameCanvas monta Phaser → GameScene.create()
                      │ OrganismManager.spawnWave() (wave inicial, restaurada si había snapshot)
                      ▼
                 GameScene.update() por frame
```

Con `introMode === "gameover"` (botón Reintentar desde la pantalla de score ya no reproduce
cinemática: la muerte va directo al formulario de score; la cinemática del acto 3 vive
embebida como `InlineVideo` en esa pantalla).

### Disparo y mutación del organismo

```
Click / botón FIRE / teclado
        │
        ▼
GameScene.update(): shouldFire(cooldown, wantsShoot, ammo)
        │ useGameStore.getState().spendAmmo()
        ▼
OrganismManager.applyShot(pos, dir, fov, SHOOT_DAMAGE)
        │ hit detection cónica (SHOT_MIN_CONE_ANGLE) + línea de visión
        ▼
damageOrganism(organism, amount)
        │ organism.specimen.mutate()  ← 1 base aleatoria cambia
        │ deriveStats(dna)            ← stats re-derivadas
        │ applyStressMutations()      ← mutaciones extra por ola (climate.ts)
        ▼
damageColor(lifeFrac) → sprite cambia de color; KILL_SCORE (100 pts) si muere
        │ useGameStore.getState().addScore(100) / setMutations(n)
        ▼
Hud re-renderiza (selectores por campo)
```

Detalle de la mecánica en [Mutación de ADN](../features/dna-mutation.md).

### Recoger un pickup (bitácora / gato / caja de balas)

```
GameScene.update() detecta contacto (radio LOG_PICKUP_RADIUS / CAT_PICKUP_RADIUS)
        │
        ├─ bitácora → useClimateStore.getState().openLog(id)
        │               │ markRead(id) persiste en localStorage
        │               ▼
        │           setReadingLog(true) congela el update del motor
        │           ClimateLogDialog muestra datos y fuente
        │           cerrar → closeLog() + setReadingLog(false) → el juego reanuda
        │
        ├─ gato (curación) → useGameStore.getState().heal(CAT_HEAL_AMOUNT)
        │
        └─ data pad (secreto) → useCatVideoStore.getState().discover()
                                 │ cuenta gato rescatado + abre aviso
                                 ▼
                                 video desbloqueado en el popover "Videos"
```

Las cajas de balas no abren diálogos: `addAmmo(AMMO_REFILL_AMOUNT)` directo.

### Publicar el score al terminar la run

```
gameStore.gameOver() (life llega a 0)
        │ App (useEffect de gameOver, guard recordedRun)
        ▼
scoresStore.addEntry({ score, wave })   ← leaderboard local top 10
        │ clearLocalRun() (no hay partida que retomar)
        ▼
GameOverMenu: input de nombre + "Enviar"
        │ scoresStore.submitRemote({ score, wave, username })
        ▼
pb.ts: validateUsername / validateScoreInput / maxCoherentScore(wave)
        │ signUpOrIn() (signup silencioso con credenciales guardadas)
        ▼
PocketBase: players (auth) → scores (create)
        │
        ├─ OK    → remoteStatus: "sent"
        ├─ 429   → remoteStatus: "failed", cooldown local 30 s
        └─ error → remoteStatus: "failed" + remoteError (mensaje en español)
```

Sin `VITE_POCKETBASE_URL` el flujo termina en el leaderboard local: `isConfigured()`
devuelve false y `submitRemote` no intenta la red.

### Chequeo de actualización de versión

```
main.tsx (producción) ──→ ServiceWorkerRegister registra /sw.js
        │ worker nuevo entra en "waiting"
        ▼
versionStore.check() → fetch("./version.json?t=...", { cache: "no-store" })
        │ isUpdateAvailable(current, remote) (semver estricto)
        ▼
VersionBanner ("nueva versión") si no está jugando
        │ botón Recargar → postMessage SKIP_WAITING al SW → reload
        ▼
SW nuevo activa (adn-shell-vN) y limpia caches viejos
```

`version.json` es emitido por el plugin custom `versionJson()` de `vite.config.ts` en cada
build, a partir de `src/constants/version.ts`.

## 4. Decisiones y convenciones

- **Persistencia doble para la run**: snapshot local (localStorage, clave
  `adnroseus-saved-run`) garantiza "Continuar" offline; la copia remota en `runs` es
  best-effort y sus fallos se tragan por diseño.
- **La suite testea el modo offline**: `src/test/setup.ts` fuerza
  `VITE_POCKETBASE_URL = ""`, así los tests no dependen del `.env` local.
- **Escritura de stores fuera del render**: siempre `useXStore.getState().accion()`;
  los selectores por campo evitan renders extra en el HUD.
- **El motor no sabe de React**: si mañana se reemplazara React por otra UI, el motor y los
  stores seguirían igual.

## Referencias

- [Arquitectura](overview.md)
- [PocketBase](../backend/pocketbase.md)
- [Mutación de ADN](../features/dna-mutation.md)
- [Leaderboard](../features/leaderboard.md)
- Archivos fuente: `src/stores/gameStore.ts`, `src/game/engine.ts`, `src/services/pb.ts`, `src/services/savedRun.ts`
