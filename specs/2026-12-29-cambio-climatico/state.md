---
state: merged
feature: cambio-climatico
branch:
base: main
updated: 2026-12-30
blockers: []
---

# Estado — Cambio climático en el juego

- Fase del roadmap: Phase 11.
- TASK-047..053 implementados (25/25). VAL-055..061 en PASS con evidencia.
- Validación corrida directamente por el orquestador (Ariel pidió validar sin subagentes).
- Fase cerrada en main (0.9.0).

## Decisiones aprobadas

- 2026-12-29: el efecto climático sí toca gameplay; los organismos mutan más rápido por oleada.
- 2026-12-29: Ariel aprobó REQ-047..051 (TASK-047..051, VAL-055..059) con las decisiones del
  clarification gate registradas en requirements.md (Assumptions): fórmulas de oceanStress y
  stressMutations, bitácoras una vez por partida con pausa al leer (via `readingLog` en
  gameStore), sprite procedural + sw v6, frase climática separada del lore de Phase 10.
- 2026-12-29: desvío registrado: nano banana sigue sin API key válida; `field-log.png` se
  generó de forma procedural y determinista con `scripts/generate-field-log.mjs` (mismo
  pipeline que los sprites de Phase 10).
- 2026-12-29: REQ-052 (contador de gatos encontrados) aprobado por change control.
- 2026-12-30: REQ-053 (giro táctil en móvil) aprobado por change control.
- 2026-12-30: validación de VAL-055..061 hecha directamente por el orquestador a pedido de
  Ariel (sin subagente validador). Resultados PASS con evidencia en validation.md.

## Próximos pasos

- Changelog y merge de la fase (confirmar versión: 0.8.1 staged por Ariel vs 0.9.0).

## Notas de implementación

- `src/game/climate.ts`: `oceanStress(wave)` (pH 8.1 → 7.7, anomalía 0 → +2.0 °C, satura en
  oleada 10) y `stressMutations(wave)` (0 en 1-2, +1 cada 2, tope 4); puros y testeables.
- `organism.ts`: `applyStressMutations` + `spawnWave` aplica las mutaciones extra y re-deriva
  stats con vida llena; `damageOrganism` intacto (1 mutación por disparo sobreviviente).
- HUD: medidor `hud-climate` (pH + °C, aria-label) y hint `hud-stress-hint` desde oleada 3.
- Bitácoras: `src/content/climateLogs.ts` (4 entradas con fuentes), `pickupSpots` sin
  reemplazo, `readLogs` (localStorage con degradación silenciosa), `climateStore`,
  `ClimateLogDialog`/`ClimateLogsPanel`, engine coloca las no leídas por partida y congela
  el update con `readingLog`; recogida al contacto (radio 0.6), Escape y "Seguir" cierran.
- Copy: `climateCopy.ts` con gancho de landing y frase de game over por banda de estrés.
- `sw.js` en `adn-shell-v6` con `field-log.png`; el test de manifest/SW de Phase 10 se
  actualizó de v5 a v6 (mismo patrón que el bump anterior).
- Gatos: `src/services/catCounter.ts` + hook `rememberCatRescued()` en `updateCat`;
  contador "Gatos encontrados: N" en StartMenu.
- Touch-look: `src/game/touchInput.ts` (`lookDx`, `TOUCH_LOOK_SCALE = 3.6`,
  `addLookDelta`/`consumeLookDelta`), zona de giro en `TouchControls.tsx` (mitad derecha,
  `touch-action: none`, un pointer a la vez) y suma en `handleInput` de `engine.ts`.
