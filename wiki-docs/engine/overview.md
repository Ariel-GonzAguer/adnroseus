# Motor del juego

El motor de adnroseus vive en `src/game/`: un raycaster 2.5D puro, organismos con IA,
clima, pickups e input táctil, con una fachada Phaser (`GameScene`) que orquesta todo.
Está diseñado para que la lógica sea testeable sin canvas ni WebGL.

## 1. Resumen

El motor se organiza en dos capas: módulos puros (sin Phaser ni canvas, 100% testeables en
Node) y dos archivos impuros que tocan Phaser (`engine.ts` y `render.ts`). La regla del
proyecto, heredada de `specs/constitution/tech-stack.md` y `PRODUCT.md`, es: *engine stays
pure, testable without canvas; Phaser boots only behind stubs*.

Integración con Phaser:

- No hay `new Phaser.Game` dentro de `src/game/`: el arranque vive en `src/ui/GameCanvas.tsx`
  (React) y crea el juego con `scene: [GameScene]`, escala `FIT` y destrucción en cleanup.
- `GameScene` (en `engine.ts`) es la única clase Phaser del motor: en `preload()` carga el
  `SPRITE_MANIFEST` (con fallback procedural si falta un asset), en `create()` arma
  `RenderScene`, `OrganismManager`, teclado y restauración de ola guardada, y en `update()`
  combina teclado + input táctil, dispara, spawnea pickups y delega el dibujo a `drawWorld`.

## 2. Componentes / Archivos / Servicios

Inventario completo de `src/game/` (12 módulos + 12 suites de test co-ubicadas; `render`
tiene dos: `render.test.ts` y `render-ocean.test.ts`; `geometry.ts` es el único sin test
propio).

| Módulo | Ubicación | Descripción |
|--------|-----------|-------------|
| `engine.ts` | `src/game/engine.ts` | Fachada: constantes de gameplay (`FOV`, `MOVE_SPEED`, `SHOOT_COOLDOWN`, `SHOOT_DAMAGE`, `MOUSE_SENSITIVITY`, ...), helpers puros (`keyboardEnabled`, `shouldFire`, `initialWave`, `nextDir`, `shotFeedback`), `SPRITE_MANIFEST` y `class GameScene`. |
| `raycaster.ts` | `src/game/raycaster.ts` | Raycaster DDA puro. `castRays(map, pos, dir, fov, numColumns): RayHit[]` devuelve distancias perpendiculares (sin fisheye) con `side`, `wallX` y celda golpeada. |
| `render.ts` | `src/game/render.ts` | `RenderScene`: dibuja paredes por columnas con z-buffer, piso/techo proyectados por scanline en un buffer `ImageData` cacheado (blit único), sprites billboard, radar y feedback. Exporta helpers puros (`wallTexX`, `wallShade`, `spriteSlice`, `buildWallProps`). |
| `organism.ts` | `src/game/organism.ts` | Enemigos y olas. `createOrganism`, `damageOrganism` (muta el ADN y re-deriva stats), `hasLineOfSight`, `updateOrganism`, `canAttackPlayer` y `class OrganismManager` (`spawnWave`, `seekWave`, `update`, `applyShot`). IA: máquina de estados `idle/chase/dead`. |
| `climate.ts` | `src/game/climate.ts` | Modelo climático puro: `oceanStress(wave)` (pH, anomalía térmica, nivel 0..1) y `stressMutations(wave)` (mutaciones extra al spawnear, tope `MAX_STRESS_MUTATIONS`). Determinista: solo depende del número de ola. |
| `atmosphere.ts` | `src/game/atmosphere.ts` | Look oceánico: fog por absorción de canales, cáusticas, sway de kelp, nieve marina y burbujas. Todo son funciones puras de `(dir, time)`, congeladas con `reduceMotion`. |
| `map.ts` | `src/game/map.ts` | `buildLabMap()`: grilla 32x32 determinista con bordes cerrados; `canWalkTo(map, x, y, radius)` con colisión circular. |
| `geometry.ts` | `src/game/geometry.ts` | Vectores 2D y proyecciones compartidas: `distance`, `angleOffset`, `spriteScreenX`, `spriteHeight`. |
| `pickup.ts` | `src/game/pickup.ts` | Spawns de coleccionables: `shouldSpawnCat` (cada 15 s), `shouldSpawnAmmo` (cada 20 s, máx 6 activos), `randomWalkablePoint`, `pickupSpots`. RNG inyectable para tests. |
| `combatFeedback.ts` | `src/game/combatFeedback.ts` | Color por daño (`damageColor`), flash de daño del jugador, proyección de radar y geometría de barra de vida. |
| `touchInput.ts` | `src/game/touchInput.ts` | Puente de input táctil: objeto compartido `externalInput` (`move`, `fire`, `lookDx`), `consumeLookDelta()` (patrón acumular/consumir), `joystickVector`, `isTouchDevice`. |
| `cheatCode.ts` | `src/game/cheatCode.ts` | Cheat de escritorio `grl66`: buffer rotativo `feedCheatKey` que arma +60% vida máxima (`CHEAT_MAX_LIFE = 160`) para la próxima run. |

Constantes de gameplay destacadas (definidas en `engine.ts` y `organism.ts`):

| Constante | Valor | Significado |
|-----------|-------|-------------|
| `FOV` | `π/3` | Campo de visión del jugador |
| `MOVE_SPEED` | `3.2` | Unidades de grilla por segundo |
| `SHOOT_COOLDOWN` | `250 ms` | Cadencia de disparo |
| `SHOOT_DAMAGE` | `12` | Daño por disparo |
| `SHOT_RANGE` | `9` | Alcance del disparo (celdas) |
| `KILL_SCORE` | `100` | Puntos por organismo muerto |
| `CHASE_RANGE` | `8` | Distancia a la que el organismo persigue |
| `CAT_HEAL_AMOUNT` | `30` | Curación del gato naranja |
| `AMMO_REFILL_AMOUNT` | `30` | Balas por caja |
| `MAX_STRESS_MUTATIONS` | `4` | Mutaciones extra máximas por estrés climático |

## 3. Relación con otros dominios

```
┌──────────────────┐  externalInput   ┌──────────────────┐
│ TouchControls    │─────────────────→│  touchInput.ts   │
│ (React)          │                  └────────┬─────────┘
└──────────────────┘                           │ lee por frame
                                               ▼
┌──────────────────┐   stores Zustand  ┌──────────────────┐   Specimen   ┌────────────┐
│ stores/*         │←──────────────────│   engine.ts      │─────────────→│ logic/dna  │
│ game, climate,   │  getState().addScore()  (GameScene)│  mutate()    │ logic/stats│
│ catVideo, ...    │  setWave/setMutations               │              └────────────┘
└──────────────────┘                  └────────┬─────────┘
                                               │ drawWorld()
                                               ▼
                                      ┌──────────────────┐
                                      │   render.ts      │←── raycaster.ts
                                      │  (RenderScene)   │←── atmosphere.ts
                                      └──────────────────┘
```

- Con `src/logic/`: cada `Organism` envuelve un `Specimen` de `logic/dna.ts`; sus stats
  vienen de `logic/stats.ts` (`deriveStats`). Ver [Mutación de ADN](../features/dna-mutation.md).
- Con `src/stores/`: el motor escribe vitales y score en `gameStore`, bitácoras y secreto en
  `climateStore`/`catVideoStore`; se suscribe a cambios de fase para habilitar/deshabilitar
  el teclado (`keyboardEnabled`).
- Con `src/ui/`: `TouchControls` escribe en `externalInput`; `Hud` lee `oceanStress` de
  `climate.ts` para el medidor de estrés.
- Con `src/services/`: `readLogs` (bitácoras sin leer en el spawn) y `catCounter`
  (contador de gatos al rescatar).

## 4. Decisiones y convenciones

- **Separación puro/impuro**: nada de `Math.random` global en módulos puros; RNG y tiempos
  se inyectan por parámetro (`random: () => number`, `now`, `time`), lo que hace los tests
  deterministas.
- **JSDoc sistemático**: toda función exportada lleva JSDoc con `@param`/`@returns` y un
  bloque `@example`; constantes documentan unidades (rad/s, ms, celdas).
- **Determinismo**: `buildLabMap()` y el clima no usan aleatoriedad; restaurar una partida
  guardada no requiere campos nuevos.
- **Accesibilidad en el motor**: todo efecto animado respeta `reduceMotion`; existe un
  camino de alto contraste / missing-asset con look plano exacto.
- **CSP**: Phaser se configura con `imageLoadType: "HTMLImageElement"` desde `GameCanvas`
  para no necesitar `blob:` en `img-src` (ver [Seguridad](../security/implementation.md)).

## 5. Problemas comunes

- **El juego se congela con un diálogo abierto**: es intencional. `readingLog` congelar el
  `update()`; si un flujo nuevo abre diálogos durante `playing`, debe llamar
  `setReadingLog(true/false)` en simetría.
- **Teclas que no responden en game over**: el teclado de Phaser está deshabilitado fuera de
  `playing` para no robar el input del formulario; ver
  [Troubleshooting](../deployment/troubleshooting.md).

## Referencias

- [Arquitectura](../architecture/overview.md)
- [Data flow](../architecture/data-flow.md)
- [Mutación de ADN](../features/dna-mutation.md)
- [Estrés climático](../features/climate-stress.md)
- Archivos fuente: `src/game/engine.ts`, `src/game/raycaster.ts`, `src/game/render.ts`, `src/game/organism.ts`
