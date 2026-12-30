# Handoff

## Metadata

- Updated (UTC): 2026-12-30 (cierre de release 0.9.0 commiteado en `main`)
- Author: sdd-dl orquestador (OpenCode)
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn
- Git branch / HEAD: main, último commit `chore(release): 0.9.0` (el SHA cambió por enmiendas de este handoff: usar `git log -1`); detrás: `c8ea39e` (REQ-052), `35a2782` (climate TASK-047..051), `6f8b1a2` (climate core), `e8d5e11` (fix topes), `fe58ee9` (release 0.8.0), `d75eff1` (feat phase 10). Auto-committer activo: puede haber commits más nuevos que los listados aquí; verificar `git log` al retomar.
- Working tree limpio. El commit `chore(release): 0.9.0` incluye: `CHANGELOG.md` (sección 0.9.0 + marcador en `c8ea39e`), `package.json` y `src/constants/version.ts` (0.9.0), `specs/constitution/roadmap.md` (Phase 11 marcada), `specs/2026-12-29-cambio-climatico/{requirements,plan,validation,state}.md` (state merged), `handoff.md`, y REQ-053 touch-look (`src/game/touchInput.ts` + `.test.ts`, `src/ui/TouchControls.tsx` + `.test.tsx`, `src/game/engine.ts`, `src/ui/ClimateLogDialog.test.tsx`). Checks en verde antes del commit: typecheck, lint, format:check, build y 362/362 tests.
- Status: RELEASED_LOCAL (0.9.0 commiteado en main; faltan tag `v0.9.0`, push y deploy)

## Original objective

Phase 11 (cambio climático en el juego, `specs/2026-12-29-cambio-climatico/`)
más una tanda de pedidos directos de Ariel: landing que aproveche el espacio
horizontal, leaderboard y bitácoras como popovers, contador de gatos
encontrados (REQ-052 por change control; copy ajustado por Ariel:
"Gatos encontrados: N"), y 3 fixes (cono de disparo, WASD
comidos por Phaser al escribir el nombre, botón Enviar score tras
confirmación).

## Current state

- Phase 11 `validated` con REQ-047..053: TASK-047..053 completos (25/25
  checkboxes), VAL-055..061 en PASS con evidencia (7/7), acceptance criteria
  REQ-047..053 marcados. 0 bloqueantes, trazabilidad limpia (REQ-052 y REQ-053
  agregados por change control, aprobados por Ariel, registrados en el change
  log de requirements.md). Validación corrida directamente por el orquestador
  a pedido de Ariel (sin subagente). Quedan 2 manual checks (verificación humana)
  sin marcar en validation.md.
- Fix del día: giro táctil en móvil (REQ-053) implementado y verificado en vivo
  con viewport 390x844 (drag horizontal de 140 px en la mitad derecha giró la vista).
- Menú principal rehecho: columna única alineada a la izquierda en desktop
  (`Dialog wide` = lg:max-w-2xl, título lg:text-5xl); leaderboard y bitácoras
  se abren como popovers accesibles (Dialog con focus trap, Escape y Cerrar,
  componente `MenuPopover`); contador "Gatos encontrados: N" visible.
- Fixes de gameplay/UX aplicados y verificados.
- Release 0.9.0 preparada (versión confirmada por Ariel): bump en `package.json`
  y `src/constants/version.ts`, `CHANGELOG.md` con la sección 0.9.0 y marcador
  en `c8ea39e`, Phase 11 marcada en `specs/constitution/roadmap.md`,
  `state.md` en `merged`. Falta el commit de cierre (requiere aprobación),
  tag `v0.9.0` y deploy.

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
- `src/game/touchInput.ts` + test (REQ-053): `lookDx` en `externalInput`,
  `TOUCH_LOOK_SCALE = 3.6`, `addLookDelta`/`consumeLookDelta` (consume por
  frame) y reset; swipe de borde a borde ≈ 180°.
- `src/ui/TouchControls.tsx` + test (REQ-053): zona de giro en la mitad derecha
  (`aria-label="Zona de giro"`, `touch-action: none`, captura del pointer, un
  solo pointer a la vez, delta horizontal, vertical ignorado), convive con
  joystick y FIRE.
- `src/game/engine.ts`: `consumeLookDelta()` sumado al `movementX` del mouse en
  `handleInput` antes de `nextDir`.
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
- `src/ui/ClimateLogDialog.test.tsx`: test de focus trap (Tab del último vuelve
  al primero) para el diálogo de bitácoras.
- `specs/2026-12-29-cambio-climatico/`: REQ-052 + TASK-052 + VAL-060 y
  REQ-053 + TASK-053 + VAL-061 agregados (change log con aprobación de Ariel),
  plan 25/25, acceptance criteria REQ-047..053 marcados, VAL-055..061 en PASS
  con evidencia, state `validated`.

### Environment or external systems

- VPS pocketbase@adn: hook de scores con fórmula perfect-run ×1.2, cap 2M
  (verificado en vivo; backup pre-cambio en /tmp de la VPS).
- Chrome DevTools MCP 9222 + vite 5173 relanzados varias veces en el día.

## Verification

| Check                                          | Result | Evidence                                                                                                                                                                                                      |
| ---------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm vitest run`                              | PASS   | 362/362 en 33 archivos (incluye touch-look y focus trap del diálogo)                                                                                                                                          |
| `pnpm typecheck` / `lint` / `format` / `build` | PASS   | los 4 exit 0                                                                                                                                                                                                  |
| Partida real (Chrome DevTools MCP 1600x900)    | PASS   | HUD "pH 8.1 · +0.0 °C" en Wave 1; al agarrar el gato el contador pasó a "Gatos encontrados: 1" (persistido)                                                                                                   |
| Giro táctil en vivo (viewport 390x844)         | PASS   | zona de giro presente (195x844, mitad derecha); drag real de 140 px con PointerEvent giró la vista (capturas antes/después)                                                                                   |
| Menú en partida real                           | PASS   | leaderboard y bitácoras NO visibles por defecto; botón Leaderboard abre popover ("Top local" + Cerrar); botones: Start, Ajustes, Leaderboard, Bitácoras (n/4); columna izquierda en desktop con título grande |
| Popovers accesibles                            | PASS   | tests: focus trap implícito por Dialog, Escape cierra logs-popover, Cerrar cierra leaderboard                                                                                                                 |
| Cono de disparo                                | PASS   | tests: 15° fuera → miss, 8° → hit, 13 celdas → out of range; tests previos de pared/cono siguen                                                                                                               |
| Teclado vs input                               | PASS   | `keyboardEnabled` unit test (playing true; gameOver/paused/menu/readingLog false); wiring con resetKeys                                                                                                       |
| Botón Enviar score                             | PASS   | test: tras `sent` no existe ni botón ni input; tras `failed` vuelve y reintenta                                                                                                                               |
| `status.js`                                    | PASS   | Feature cambio-climatico, state validated, 25/25 tareas, 26/28 checks, 7/7 VAL PASS con evidencia, 0 bloqueantes, exit 0                                                                                      |
| `trace.js 2026-12-29-cambio-climatico`         | PASS   | REQ-047..053 → TASK → VAL en PASS, acceptance criteria completos, sin issues                                                                                                                                  |
| Validación de la feature                       | PASS   | VAL-055..061 en PASS con evidencia (ver validation.md); manual checks (partida real avanzada y lectura de bitácora) quedan para Ariel                                                                         |

## Next steps

1. **Release 0.9.0 preparada**: versión 0.9.0 en `package.json` y
   `src/constants/version.ts`, `CHANGELOG.md` con sección 0.9.0, Phase 11
   marcada en el roadmap, `state.md` en `merged`. Checks en verde.
2. **Commit de cierre: HECHO** (`chore(release): 0.9.0`, un solo commit con
   todo, aprobado por Ariel).
3. Tag `v0.9.0` (patrón de releases previas), push y deploy con
   `pnpm deploy:netlify` (lo hace Ariel).
4. Manual checks opcionales (verificación humana): oleada avanzada más difícil
   por mutaciones y recoger/leer una bitácora en partida real.
5. Deuda: re-medir fps en oleada avanzada (Phase 10), captura del game over
   con lore, re-correr `scripts/pb-validate.mjs` tras la ventana de rate
   limits para el 11/11 de cortesía.
6. Balance de disparo: si ±10°/12 celdas se siente apretado o ancho en juego
   real, ajustar `SHOT_CONE_FOV_RATIO` / `SHOT_RANGE` (organism.ts).

## Risks and blockers

- Ninguno bloqueante. Release 0.9.0 sin commitear: el commit requiere
  aprobación explícita de Ariel. No se hizo merge de rama porque el trabajo
  quedó en `main` (mismo patrón de fases anteriores); push a main solo si Ariel
  lo pide.
- Los auto-commits pueden tomar estados intermedios: antes del commit de
  cierre, verificar `git status` y que la suite esté en verde (ahora lo está).

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch, working tree and referenced artifacts against the actual state.
3. Resolve any discrepancy before changing files.
4. Start with the first pending action and preserve pre-existing changes.

## References

- `specs/2026-12-29-cambio-climatico/` (requirements con REQ-052/053, plan, validation con VAL-055..061 en PASS, state merged)
- `specs/2026-12-29-oceano-3d/` (Phase 10, merged)
- `src/game/climate.ts`, `src/game/organism.ts` (SHOT_RANGE/SHOT_CONE_FOV_RATIO), `src/game/engine.ts` (keyboardEnabled, gato, bitácoras)
- `src/ui/menus.tsx` (MenuPopover, StartMenu/PauseMenu/GameOverMenu), `src/ui/ClimateLogDialog.tsx`
- `src/services/catCounter.ts`, `src/services/readLogs.ts`, `src/stores/climateStore.ts`
- `scripts/generate-field-log.mjs`, `public/sw.js` (adn-shell-v6)
- `CHANGELOG.md` (sección 0.9.0 sin commitear; última release commiteada 0.8.0), `specs/constitution/roadmap.md` (Phase 11 marcada; Phase 6 abierta)
