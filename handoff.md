# Handoff

## Metadata

- Updated (UTC): 2026-12-28T19:50:00Z (aprox.)
- Author: sdd-dl (orquestador SDD) en OpenCode con GLM 5.3 Flash Abliterated (free, Infron)
- Project directory: `C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn`
- Git branch / HEAD: `main` @ `5a2427f` (release 0.2.0; feat Phase 2 en `47eee0c`). Working tree limpio tras el commit de docs de este handoff.
- Status: COMPLETE (Phase 2 merged) / NEXT: Phase 3 (UI, accesibilidad y móviles)

## Original objective

Crear un juego web con visuales tipo Doom basado en el repo `mysterious-organism`
(https://github.com/Ariel-GonzAguer/mysterious-organism), usando SDD completo:
Phaser (motor), Waku solo si hiciera falta metaframework (decisión final: Vite + React),
Zustand (estado), TypeScript + pnpm + oxlint + oxfmt + Vitest, backend PocketBase en la VPS
con el agente `vps-windows` para leaderboard + guardado de partidas, con foco en
accesibilidad, UX, responsivo y web.

## Current state

- **Phase 2 del roadmap COMPLETA y mergeada a `main`** (`state: merged`, CHANGELOG 0.2.0, commits `47eee0c` feat + `5a2427f` release).
  - Spec: `specs/2026-12-28-motor-fps-gameplay/` (REQ-005..008, TASK-005..008 todos [x], VAL-009..015 todos PASS).
  - 78 tests en 11 archivos pasando. typecheck/lint/format/build verde.
  - Validator independiente (GLM 5.3 Flash vía River) completó lectura y hallazgos; no pudo ejecutar pnpm (permisos), los checks automatizados los corrió el orquestador con salidas reales (desviación asentada en validation.md, precedente Phase 1).
  - Fixes del validator aplicados: `applyShot` exige línea de visión (disparo ya no atraviesa paredes; change log en requirements.md), contraste HUD zinc-500 → zinc-400 (AA), tests nuevos: muerte→score (onKill), cooldown de ataque, LOS del disparo, proyección de sprites (`spriteScreenX`/`spriteHeight` en geometry.ts), gate de disparo (`shouldFire` puro en engine.ts).
  - Hallazgos menores aceptados (baja): remount con phase paused/gameOver resetea la partida; timers de feedback decaen 16 ms fijos por frame.
  - Limitación asentada: fps ≥30 no medidos en navegador real (queda para QA en Phase 5).
- Phase 1 COMPLETA y mergeada a `main` (`state: merged`, 8/8 VAL PASS).
- Implementado en Phase 2:
  - `src/game/raycaster.ts` (DDA con corrección fisheye), `src/game/map.ts` (32x32 bordes cerrados, canWalkTo puro).
  - `src/game/geometry.ts` (distance/angleOffset), `src/game/organism.ts` (Organism + OrganismManager envolviendo Specimen de Phase 1: oleadas, IA persecución con LOS, mutación al recibir daño, onKill→score, daño de contacto con cooldown).
  - `src/game/render.ts` (columnas con fog por distancia, sprites con z-buffer, muzzle flash/hit marker), `src/game/engine.ts` (GameScene: WASD+flechas, mouse look via pointer deltas, disparo cooldown 250ms con spendAmmo, colisión por ejes).
  - `src/ui/GameCanvas.tsx` (mount de Phaser + HUD accesible: vida con aria-live crítico, ammo, score, wave; pointer-events-none; blur→pause).
  - `src/stores/gameStore.ts`: agregado `wave` + `setWave` (transición segura).
- Dependencias: `phaser@3.90.0` (prod); devDeps `@napi-rs/canvas` (backend canvas de jsdom 31) y `phaser3spectorjs` (peer de Phaser en Node). `canvas` se instaló y removió (no sirve en jsdom 31).
- Walkthrough por HTTP: Vite :5173 sirve HTML y transforma engine/render/GameCanvas sin errores.

## Decisions and constraints

- Concepto aprobado: FPS con ADN como mecánica (las mutaciones cambian los stats de los enemigos).
- Shell: Vite + React (Waku descartado); Phaser 3.90.0 (constitución dice Phaser 3; la 4.3.0 se instaló por error y se corrigió).
- Backend: PocketBase en la VPS con el agente `vps-windows` (Phase 4), colecciones `players`, `scores`, `runs`.
- Accesibilidad WCAG 2.2 AA como requisito transversal.
- Corrección del bug `mutate()` del repo original: aprobada por el usuario en el spec de Phase 1.
- Commits: solo a pedido explícito del usuario. Phase 2 vive en el working tree sobre `main`.
- Modelo para subagentes: GLM 5.3 Flash Abliterated (free) vía Infron. OpenRouter free bloqueado por ZDR/training: no reintentar.
- `pnpm create vite . --overwrite` limpia el directorio destino: nunca usarlo en una raíz con artefactos SDD.
- jsdom 31: canvas backend es @napi-rs/canvas; Phaser necesita `window.CanvasRenderingContext2D` global antes de importarse (check en import time). Ver `src/ui/GameCanvas.test.tsx`.
- status.js: la línea "BLOCKING: ninguno." sin la palabra "resuelto" da falso positivo; escribir "BLOCKING: ninguno, resuelto..." en requirements.md.

## Changes made

### Files

- Phase 1: todo committeado (ver `git log`). Claves:
  - `specs/constitution/{mission,tech-stack,roadmap}.md`: constitución; Phase 1 marcada [x].
  - `specs/2026-12-28-fundacion-adn/`: spec completa con validation.md 8/8 PASS y `state: merged`.
  - `src/logic/{dna,stats}.ts` + tests, `src/stores/*` + tests, `src/ui/App.test.tsx`.
  - `CHANGELOG.md` (0.1.0).
- Phase 2 (working tree, sin commit):
  - `src/game/`: `raycaster.ts`, `map.ts`, `geometry.ts`, `organism.ts`, `render.ts`, `engine.ts` + 3 archivos de test.
  - `src/ui/`: `GameCanvas.tsx` (mount Phaser + Hud export), `GameCanvas.test.tsx`, `hud.test.tsx`, `App.tsx` (menú mínimo + juego).
  - `src/stores/gameStore.ts`: `wave`/`setWave`.
  - `package.json`/`pnpm-lock.yaml`: phaser 3.90.0 + devDeps.
  - `specs/2026-12-28-motor-fps-gameplay/`: spec completa; requirements.md ACs marcadas con evidencia; state.md `implemented`.
  - `handoff.md`: este archivo.

### Environment or external systems

- Ningún sistema externo tocado. PocketBase (Phase 4) pendiente vía `vps-windows`.

## Verification

| Check               | Result | Evidence                                                                        |
| ------------------- | ------ | ------------------------------------------------------------------------------- |
| `pnpm typecheck`    | PASS   | exit 0 (Phase 2)                                                                |
| `pnpm lint`         | PASS   | oxlint exit 0 (Phase 2)                                                         |
| `pnpm format:check` | PASS   | oxfmt exit 0 (49 files)                                                         |
| `pnpm test`         | PASS   | 69/69 tests, 11 archivos (incluye smoke de GameCanvas con canvas real en jsdom) |
| `pnpm build`        | PASS   | exit 0, dist generado (aviso chunk >500 kB por Phaser, no bloqueante)           |
| `pnpm dev`          | PASS   | Vite :5173, HTML + transform de engine/render/GameCanvas sin errores (por HTTP) |
| SDD status/trace    | PASS   | `implemented`, 18/18 TASKs, trace sin gaps, 0 blocking                          |

## Next steps

1. Phase 3 (UI, accesibilidad y móviles) según el roadmap: menús React (inicio, pausa, game over, leaderboard con focus trap/ARIA), controles táctiles y layout responsivo, ajustes de accesibilidad (reducir movimiento, contraste alto, sensibilidad), auditoría WCAG 2.2 AA.
2. Antes de empezar: correr `status.js` y `trace.js` desde la raíz del proyecto.
3. Crear feature spec con `/sdd-dl-feature-spec` (clarification gate incluido).
4. Pendiente de Phase 5 (QA): medir fps reales en navegador (limitación de VAL-014 asentada).

## Risks and blockers

- Validación independiente por subagente es inestable con los modelos free disponibles;
  si vuelve a fallar, validar con comandos reales y asentar la desviación (precedente Phase 1).
- Balance de stats (`STAT_RANGES`) sin playtest real: los valores de movimiento/daño
  (MOVE_SPEED 3.2, SHOOT_DAMAGE 12) son estimados iniciales; ajuste vía change control.
- El walkthrough de fps (VAL-014) se validó estáticamente (lectura + tests); medición de
  fps real en navegador pendiente del usuario (o de la Phase 5 de QA).
- Aviso de chunk en build por el tamaño de Phaser: no bloquea, se puede code-split en Phase 3.

## Resume checklist

1. Leé las instrucciones del proyecto y este handoff.
2. Verificá rama `main` @ `e143e58` con working tree sucio (Phase 2 sin commit, esperado).
3. Corré `node $HOME/.config/opencode/sdd-dl/scripts/status.js` y `trace.js` en la raíz del proyecto.
4. Retomá por Next steps 1 (resultado del validator o validación con comandos reales).

## References

- Spec de Phase 1: `specs/2026-12-28-fundacion-adn/` (completa, `merged`)
- Spec de Phase 2: `specs/2026-12-28-motor-fps-gameplay/` (implemented, en validación)
- Constitución y roadmap: `specs/constitution/`
- CHANGELOG: `CHANGELOG.md` (0.1.0)
- Repo base: https://github.com/Ariel-GonzAguer/mysterious-organism
- Handoff template: `C:\Users\arieg\.config\opencode\skills\handoff\references\handoff-template.md`
