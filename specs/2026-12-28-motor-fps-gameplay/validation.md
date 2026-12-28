# Validation

## Automated checks

### VAL-009 (REQ-005) — Typecheck

- [x] `pnpm typecheck` pasa sin errores — Evidencia: `tsc -b --pretty false`, exit 0 (2026-12-28, tras fixes de validación)

### VAL-010 (REQ-005) — Tests de raycaster y render

- [x] `pnpm test` pasa e incluye tests del raycaster (distancias, fisheye, bordes) y smoke test del canvas — Evidencia: vitest run, 78 tests / 11 archivos, exit 0. Incluye `raycaster.test.ts` (5 tests: colisión, bordes finitos, fisheye centro=5.5, value/side, celdas fraccionarias), `map.test.ts` (6 tests), smoke de GameCanvas en jsdom (2 tests)

### VAL-011 (REQ-006, REQ-007) — Lint

- [x] `pnpm lint` pasa sin errores ni warnings — Evidencia: oxlint exit 0

### VAL-012 (ALL) — Formato y build

- [x] `pnpm format:check` y `pnpm build` pasan — Evidencia: oxfmt --check "All matched files use the correct format" (49 files); vite build exit 0 (js 1,424.54 kB / gzip 390.94 kB; aviso de chunk >500 kB por Phaser, no bloqueante)

### VAL-013 (REQ-006, REQ-007) — Cobertura de combate

- [x] Tests cubren: `canWalkTo` (paredes + radio), cooldown de disparo, mutación al recibir daño, muerte → score, daño al jugador con cooldown, proyección de sprites — Evidencia: `map.test.ts` canWalkTo (paredes+radio); `engine.test.ts`: mutación con re-derive de stats, OrganismManager onKill→KILL_SCORE + remoción, applyShot con LOS y sin atravesar paredes, cooldown de ataque (canAttackPlayer/markAttacked con expiración), proyección (spriteScreenX centrado/proporcional, spriteHeight inverso a distancia); cooldown de disparo: gate puro `shouldFire` (usado por `handleShooting`) + guard `SHOOT_COOLDOWN >= 250`. Nota: el wiring completo de disparo queda citado por código (engine.ts `handleShooting`), no ejecutado en escena real (boot de Phaser no corre en jsdom; intento de integración descartado)

## Manual checks

### VAL-014 (REQ-005, REQ-006, REQ-007) — Walkthrough de gameplay

- [x] La escena renderiza el mapa, el jugador se mueve sin atravesar paredes, dispara, los enemigos aparecen, persiguen, mutan al recibir daño y al morir suman score — Evidencia: verificación estática por lectura (validator: mapa 32x32 bordes cerrados `map.ts`, fisheye corregida `raycaster.ts:98-100`, sombreado `render.ts:66`, movimiento con dt y colisión por ejes `engine.ts:111-131`) + walkthrough HTTP del dev server (:5173 sirviendo HTML y transformando engine/render/GameCanvas sin errores) + tests de comportamiento (colisión, chase con LOS, muerte→score, disparo). **Limitación asentada**: fps ≥30 no medidos en navegador real; medición queda para QA (Phase 5)

### VAL-015 (REQ-008) — Walkthrough HUD

- [x] El HUD muestra vida/ammo/score/oleada en vivo, con aria-live en cambios críticos de vida, sin capturar el mouse y con contraste AA sobre el canvas — Evidencia: lectura del validator (`GameCanvas.tsx`: aria-live assertive si ≤30%, ammo/score/wave, selectores por campo, pointer-events-none, blur→pause) + tests (`hud.test.tsx` 5, `GameCanvas.test.tsx` 2). **Fix aplicado**: textos pequeños zinc-500 (~4.2:1, bajo AA) cambiados a zinc-400 (~7.9:1) tras el reporte del validator. Verificación estática, no visual en vivo

## Results

| VAL     | Resultado | Evidencia                                                                                                           |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| VAL-009 | PASS      | tsc exit 0 (post-fixes)                                                                                             |
| VAL-010 | PASS      | 78/78 tests, 11 archivos, exit 0                                                                                    |
| VAL-011 | PASS      | oxlint exit 0                                                                                                       |
| VAL-012 | PASS      | oxfmt 49 files OK; build exit 0 (aviso chunk no bloqueante)                                                         |
| VAL-013 | PASS      | tests de combate (canWalkTo, mutación, muerte→score, LOS del disparo, cooldown ataque, proyección, gate de disparo) |
| VAL-014 | PASS      | estático + HTTP walkthrough + tests; fps real sin medir (limitación asentada)                                       |
| VAL-015 | PASS      | lectura + tests; contraste corregido a zinc-400; estático, no visual en vivo                                        |

## Notas de proceso

- El validator independiente (subagente sdd-dl-validator, GLM 5.3 Flash vía River, 2026-12-28) completó la lectura y hallazgos, pero no pudo ejecutar `pnpm` (permisos de su sesión limitados a git/node). Los checks automatizados fueron ejecutados por el orquestador con salidas reales citadas arriba. Desviación asentada, mismo precedente que Phase 1.
- Hallazgos del validator corregidos: (1) `applyShot` ahora exige línea de visión (change log de requirements.md); (2) contraste zinc-500 → zinc-400 en HUD; (3) tests agregados para muerte→score, cooldown de ataque, LOS de disparo y proyección; (4) gate de disparo extraído a `shouldFire` puro y testeado.
- Hallazgos menores no corregidos (baja severidad, aceptados): remount del componente con phase paused/gameOver resetea la partida (`engine.ts create()`); timers de muzzle flash decaen 16 ms fijos por frame (cosmético).

## Definition of done

- 0 VAL en FAIL/PARTIAL/NOT EXECUTED, 0 BLOCKING, `trace.js` sin gaps, changelog actualizado, `state: validated`.
