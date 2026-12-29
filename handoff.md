# Handoff

## Metadata

- Updated (UTC): 2026-12-30 (re-verificado al cerrar el día)
- Author: sdd-dl orquestador (OpenCode, GLM 5.3 Flash)
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn
- Git branch / HEAD: main `35a2782` (feat: implement climate change features, TASK-047..051); detrás: `6f8b1a2` (climate core), `e8d5e11` (fix topes), `fe58ee9` (release 0.8.0), `d75eff1` (feat phase 10). Auto-committer activo: verificar `git log` al retomar.
- Working tree sin commitear (la última tanda: popovers, REQ-052, fixes de disparo/teclado/botón, copy "encontrados"): `M src/game/{engine,engine.test,organism}.ts`, `M src/ui/{menus,menus.test,ClimateLogDialog,ClimateLogDialog.test}.tsx`, `M specs/2026-12-29-cambio-climatico/{plan,requirements,validation}.md`, `M handoff.md`, `?? src/services/catCounter.ts` y `catCounter.test.ts`. Suite en verde con exactamente este estado.
- Status: IN_PROGRESS (parada del día a pedido de Ariel)

## Original objective

Phase 11 (cambio climático en el juego, `specs/2026-12-29-cambio-climatico/`)
más una tanda de pedidos directos de Ariel: landing que aproveche el espacio
horizontal, leaderboard y bitácoras como popovers, contador de gatos
encontrados (REQ-052 por change control; copy ajustado por Ariel:
"Gatos encontrados: N"), y 3 fixes (cono de disparo, WASD
comidos por Phaser al escribir el nombre, botón Enviar score tras
confirmación).

## Current state

- Phase 11 `implemented` con REQ-047..052: TASK-047..052 completos (22/22
  checkboxes), VAL-055..060 con checks aún sin marcar, Results NOT EXECUTED.
  0 bloqueantes, trazabilidad limpia (REQ-052 agregado por change control,
  aprobado por Ariel, registrado en el change log de requirements.md).
- Menú principal rehecho: columna única alineada a la izquierda en desktop
  (`Dialog wide` = lg:max-w-2xl, título lg:text-5xl); leaderboard y bitácoras
  se abren como popovers accesibles (Dialog con focus trap, Escape y Cerrar,
  componente `MenuPopover`); contador "Gatos encontrados: N" visible.
- Fixes de gameplay/UX aplicados y verificados.
- Pendiente: validación de VAL-055..060 (Ariel definirá quién la corre),
  changelog 0.9.0, commit de cierre, roadmap marcado, deploy.

## Decisions and constraints

- Commits solo con aprobación explícita; nunca push a main sin pedirlo.
- Auto-commits periódicos en este repo (autor Ariel-GonzAguer): revisar
  `git log` antes de pedir/crear commits; el working tree es la fuente buena.
- Popovers de menú: patrón `MenuPopover` (Dialog + Escape propio + botón
  Cerrar); App handler de Escape sigue siendo el dueño de pausa/settings;
  el ClimateLogDialog del pickup sigue siendo overlay independiente.
- Balance de disparo (fijo hoy, ajustable): cono = fov/6 (±10° con FOV 60°)
  y alcance `SHOT_RANGE = 12` celdas (antes fov/3 = ±20° y 14 celdas).
- Teclado Phaser: `keyboardEnabled(phase, readingLog)` (pura) + subscribe en
  `create` con `resetKeys()` al re-habilitar y cleanup en
  `Phaser.Scenes.Events.DESTROY`. Solo captura WASD/etc. en playing.
- status.js interpreta "BLOCKING" como bloqueo: usar "bloqueante"; separar
  "## Manual checks" con `###` sin VAL-ID (ya aplicado en esta spec).
- PowerShell: `pnpm x 2>&1 | Select-String` da NativeCommandError cosmético;
  usar `pnpm x *> file.txt` y leer el archivo. Vitest v5 no tiene
  `--reporter=basic`.
- Chrome de prueba: relanzar con `--remote-debugging-port=9222
  --user-data-dir=C:\Users\arieg\AppData\Local\Temp\opencode\chrome-sdd-profile`;
  vite con `--bypass-lock` si el lock quedó colgado (pid viejo).

## Changes made

### Files (Phase 11 + pedidos del día)

- `src/game/climate.ts` + test: `oceanStress` (pH 8.1→7.7, anomalía 0→+2.0 °C,
  satura oleada 10) y `stressMutations` (0 en 1-2, +1 cada 2, tope 4).
- `src/game/organism.ts`: `applyStressMutations` en `spawnWave`; `damageOrganism`
  intacto; **fix balance**: `SHOT_RANGE = 12` y `SHOT_CONE_FOV_RATIO = 6`
  exportados, `applyShot` con cono ±10° y alcance 12.
- `src/game/engine.ts`: medidor/estrés ya estaba; bitácoras (spawn por partida,
  recogida, dibujado por sprite path, `readingLog` congela update); manifest
  `field-log`; **fix teclado**: `keyboardEnabled` + subscribe con resetKeys y
  cleanup en DESTROY; hook `rememberCatRescued()` en `updateCat`.
- `src/stores/gameStore.ts`: `readingLog` + `setReadingLog`.
- `src/ui/GameCanvas.tsx` + hud.test: medidor `hud-climate` (pH/°C + aria-label,
  token AA) y hint `hud-stress-hint` desde oleada 3.
- `src/content/climateLogs.ts` + test: 4 bitácoras con fuentes reales.
- `src/content/climateCopy.ts` + test: gancho landing + frase game over por
  banda de estrés + lista negra de tono.
- `src/game/pickup.ts` + test: `pickupSpots` sin reemplazo + `LOG_PICKUP_RADIUS`.
- `src/services/readLogs.ts` + uso: persistencia de bitácoras con fallback.
- `src/services/catCounter.ts` + test (REQ-052): contador de gatos encontrados.
- `src/stores/climateStore.ts`: readIds/openLogId con hidratación.
- `src/ui/ClimateLogDialog.tsx` + test: overlay de pickup + `ClimateLogsButton`
  y `ClimateLogsList` (el panel `<details>` se eliminó a favor de popovers).
- `src/ui/menus.tsx` + tests: `MenuPopover`; StartMenu reescrito (wide, columna
  izquierda, fila Ajustes/Leaderboard/Bitácoras, `cats-counter`, footer);
  PauseMenu con popover de bitácoras; GameOverMenu **sin form tras `sent`**
  (el botón Enviar score desaparece con la confirmación); lore/clima intactos.
- `src/App.tsx` + test: hidrata climateStore, Escape cierra bitácora sin pausar,
  overlay montado siempre.
- `scripts/generate-field-log.mjs` + `public/sprites/field-log.png` (64², 5.4 KB);
  `public/sw.js` en `adn-shell-v6`; test de manifest/SW actualizado a v6. Nota del
  script: `ctx.roundRect` (Path2D no existe en Node/@napi-rs) y
  `canvas.toBuffer("image/png")` (no `encode`).
- `specs/2026-12-29-cambio-climatico/`: REQ-052 + TASK-052 + VAL-060 agregados
  (change log con aprobación de Ariel), plan 22/22, state `implemented`.

### Environment or external systems

- VPS pocketbase@adn: hook de scores con fórmula perfect-run ×1.2, cap 2M
  (verificado en vivo; backup pre-cambio en /tmp de la VPS).
- Chrome DevTools MCP 9222 + vite 5173 relanzados varias veces en el día.

## Verification

| Check                                          | Result       | Evidence                                                                                                                                                                                                      |
| ---------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm vitest run`                              | PASS         | 354/354 en 33 archivos (última corrida del día)                                                                                                                                                               |
| `pnpm typecheck` / `lint` / `format` / `build` | PASS         | los 4 exit 0 (built in 908ms)                                                                                                                                                                                 |
| Partida real (Chrome DevTools MCP 1600x900)    | PASS         | HUD "pH 8.1 · +0.0 °C" en Wave 1; al agarrar el gato el contador pasó a "Gatos encontrados: 1" (persistido)                                                                                                   |
| Menú en partida real                           | PASS         | leaderboard y bitácoras NO visibles por defecto; botón Leaderboard abre popover ("Top local" + Cerrar); botones: Start, Ajustes, Leaderboard, Bitácoras (n/4); columna izquierda en desktop con título grande |
| Popovers accesibles                            | PASS         | tests: focus trap implícito por Dialog, Escape cierra logs-popover, Cerrar cierra leaderboard                                                                                                                 |
| Cono de disparo                                | PASS         | tests: 15° fuera → miss, 8° → hit, 13 celdas → out of range; tests previos de pared/cono siguen                                                                                                               |
| Teclado vs input                               | PASS         | `keyboardEnabled` unit test (playing true; gameOver/paused/menu/readingLog false); wiring con resetKeys                                                                                                       |
| Botón Enviar score                             | PASS         | test: tras `sent` no existe ni botón ni input; tras `failed` vuelve y reintenta                                                                                                                               |
| `status.js`                                    | PASS         | Feature cambio-climatico, state implemented, 22/22 tareas, 0 bloqueantes, exit 0 sin inconsistencias (re-verificado al cerrar)                                                                                |
| `trace.js 2026-12-29-cambio-climatico`         | PASS         | REQ-047..052 → TASK → VAL completos, sin issues                                                                                                                                                               |
| Validación de la feature                       | NOT EXECUTED | VAL-055..060 pendientes (Ariel define quién corre la validación)                                                                                                                                              |

## Next steps

1. Validar VAL-055..060 (orquestador con desviación registrada o subagente
   validator con modelo disponible, a elección de Ariel).
2. Changelog 0.9.0 (Phase 11 + REQ-052 + fixes del día), aprobación de commit
   de cierre, roadmap marcado, `state: merged`, deploy de Ariel.
3. Deuda: re-medir fps en oleada avanzada (Phase 10), captura del game over
   con lore, re-correr `scripts/pb-validate.mjs` tras la ventana de rate
   limits para el 11/11 de cortesía.
4. Balance de disparo: si ±10°/12 celdas se siente apretado o ancho en juego
   real, ajustar `SHOT_CONE_FOV_RATIO` / `SHOT_RANGE` (organism.ts).

## Risks and blockers

- Ninguno bloqueante. La validación de Phase 11 queda pendiente (decisión de
  Ariel); el resto del flujo (changelog, merge, deploy) después de eso.
- Los auto-commits pueden tomar estados intermedios: antes del commit de
  cierre, verificar `git status` y que la suite esté en verde (ahora lo está).

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch, working tree and referenced artifacts against the actual state.
3. Resolve any discrepancy before changing files.
4. Start with the first pending action and preserve pre-existing changes.

## References

- `specs/2026-12-29-cambio-climatico/` (requirements con REQ-052, plan, validation con VAL-060, state)
- `specs/2026-12-29-oceano-3d/` (Phase 10, merged)
- `src/game/climate.ts`, `src/game/organism.ts` (SHOT_RANGE/SHOT_CONE_FOV_RATIO), `src/game/engine.ts` (keyboardEnabled, gato, bitácoras)
- `src/ui/menus.tsx` (MenuPopover, StartMenu/PauseMenu/GameOverMenu), `src/ui/ClimateLogDialog.tsx`
- `src/services/catCounter.ts`, `src/services/readLogs.ts`, `src/stores/climateStore.ts`
- `scripts/generate-field-log.mjs`, `public/sw.js` (adn-shell-v6)
- `CHANGELOG.md` (0.8.0), `specs/constitution/roadmap.md` (Phase 11 abierta)
