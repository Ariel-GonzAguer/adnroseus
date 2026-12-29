# Validation

## Automated checks

### VAL-036 (REQ-029) - Color de daño

- [x] Interpolación pura testeada; sprites tintados preservan alpha y no
      introducen magenta; fallback con el mismo color.

### VAL-037 (REQ-030) - Flash de daño

- [x] Timer puro testeado (500 ms, fade, variante reduce-motion); overlay
      dibujado al recibir daño y desaparece sin residuo.

### VAL-038 (REQ-031) - Radar

- [x] Proyección pura testeada (posición relativa, rotación por vista,
      recorte); radar dibujado en partida con estética abisal.

### VAL-039 (REQ-033) - Barra de vida

- [x] Geometría pura testeada; barra dibujada sobre organismos visibles con
      relleno proporcional y color de daño; oculta tras pared.

### VAL-040 (REQ-032) - Créditos y versión

- [x] Crédito con link accesible en la landing; versión visible en landing y
      pausa y coincide con `version.ts`; tests en verde.

### VAL-041 (REQ-029/030/031/033) - Calidad global

- [x] Suite 100% verde; typecheck/lint/format/build 0; el gameplay no cambia
      (tests de combate existentes intactos).

### VAL-042 (REQ-034) - Gato naranja de curación

- [x] Sprite con chroma-key limpio; spawn/curación testeada e integrada;
      precacheado en manifest y SW.

## Manual checks

- [ ] Partida real: disparar a un organismo y ver el cambio de color + barra
      de vida; recibir daño y ver el flash; radar visible con puntos; gato
      naranja aparece y cura al contacto.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                    |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VAL-036 | PASS      | combatFeedback.ts:28-32 (+ tests 12-28); render.ts:164-167 tint source-atop; fallback render.ts:256; 0 px magenta en sprites (script)                        |
| VAL-037 | PASS      | combatFeedback.ts:48-59 (+ tests 30-48); engine.ts:321 registro de daño; overlay engine.ts:379-384 + render.ts:333-336                                       |
| VAL-038 | PASS      | combatFeedback.ts:80-102 (+ tests 50-73); drawRadar render.ts:289-325; rango = CHASE_RANGE (render.ts:23)                                                    |
| VAL-039 | PASS      | combatFeedback.ts:119-130 (+ tests 76-89); barra render.ts:271-279 (solo organismos, H1 cerrado); occlusión zBuffer                                          |
| VAL-040 | PASS      | menus.tsx:117-130 crédito + link accesible; versión en StartMenu y PauseMenu (menus.tsx:118, 149-151); tests menus.test.tsx:37-51                            |
| VAL-041 | PASS      | Suite 194/194 en 25 archivos; typecheck/lint/format/build 0; combate previo intacto                                                                          |
| VAL-042 | PASS      | pickup.ts spawn (engine.ts:232-254); heal clamped via store.heal (gameStore.ts:133-136); sprite 256x256 chroma-key limpio; manifest engine.ts:144 + sw.js v3 |

## Validation log

- 2026-12-29: Validator ronda 1 (agente sdd-dl-validator, sin shell): 7/7 VAL
  PASS. Checks automatizados corridos por el orquestador (196/196 entonces) y
  tomados como evidencia reportada. Hallazgos no bloqueantes: H1 barra de
  vida sobre el gato, H2 applyHeal duplicado, H3 RADAR_RANGE hardcodeado.
- 2026-12-29: Fixes H1-H3 aplicados (barra solo para organismos, applyHeal
  eliminado, RADAR_RANGE = CHASE_RANGE). Suite 194/194, checks en 0.
- 2026-12-29: Validator re-verificación: H1/H2/H3 PASS. Veredicto final PASS.
  Deuda: manual check en partida real (pendiente hasta el deploy/juego).
