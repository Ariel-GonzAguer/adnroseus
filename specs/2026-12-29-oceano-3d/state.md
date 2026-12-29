---
state: merged
feature: oceano-3d
branch:
base: main
updated: 2026-12-29
blockers: []
---

# Estado - Oceano 3D y lore

- Fase del roadmap: Phase 10.
- TASK-039..046 completos (34/34). VAL-047..054: 8/8 PASS con evidencia
  (validation.md). Fase cerrada en main (0.8.0).

## Decisiones aprobadas

- 2026-12-29: dirección de fases acordada con Ariel (mutación más rápida por oleada va a Phase 11).
- 2026-12-29: Spec aprobada por Ariel (REQ-039..046, TASK-039..046, VAL-047..054); arranca TASK-039.
- 2026-12-29: desvío de TASK-043.1 registrado en el plan: nano banana falló (API key inválida), los 5 sprites se generaron de forma procedural y determinista con `scripts/generate-ocean-sprites.mjs`. No cambia requisitos: tamaños, tileable, alpha real y presupuesto <= 900 KB se cumplen igual.
- 2026-12-29: Ariel autorizó que la validación la corra el orquestador sin subagentes (los tres intentos con sdd-dl-validator fracasaron: dos por límite free, uno cancelado por fallos de shell). Desviación registrada en validation.md (Validation log).
- 2026-12-29: Ariel aprobó el commit de cierre de la fase y el bump de versión 0.8.0.

## Próximos pasos

- Deploy (`pnpm deploy:netlify`, lo corre Ariel) y re-medición de fps en oleada avanzada (deuda en validation.md).

## Notas de implementación

- `paintSurface` renderiza piso/techo en un buffer offscreen de 320 columnas × 60 filas (tope `SURFACE_ROWS`), con cáusticas por bloque de 8 px y escritura empaquetada Uint32 (endianness detectada). Un solo `drawImage` por superficie.
- `time` y `reduceMotion` llegan desde el engine; `sw.js` en `adn-shell-v5` con los 5 sprites nuevos.
- Deuda no bloqueante: re-medir fps en oleada avanzada y captura del game over con lore en partida real (ver validation.md).
