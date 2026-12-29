# Validation — Océano 3D y lore

## Automated checks

### VAL-047 (REQ-039) — Piso y techo con perspectiva

- [x] Test unitario de `floorTexel` (wrap incluye negativos)
- [x] Test de píxeles: variación dentro de la fila y entre filas, horizonte más oscuro
- [x] Oclusión: pared cercana tapa el piso
- [x] Presupuesto: <= h/2 draw calls de piso/techo, sin `getImageData`

### VAL-048 (REQ-040) — Niebla submarina

- [x] Test unitario de `fogMix`: dist 0 = color original, >= corte = agua, rojo cae más que azul
- [x] Test de píxeles: pared lejana con menos rojo relativo que la cercana
- [x] High-contrast sin niebla sobre paredes planas

### VAL-049 (REQ-041) — Atmósfera viva

- [x] Test unitario de `causticPhase` (determinismo y periodo)
- [x] Paralaje por `dir`; fase sin `time` con `reduceMotion`
- [x] Test de píxeles: cielo cambia con `time` activo e idéntico con `reduceMotion`
- [x] Sin `filter`/`shadowBlur`/`getImageData`; <= 60 rects o 1 drawImage de mota

### VAL-050 (REQ-042) — Paredes con algas y animales

- [x] Test unitario de `growthVariant` en 100 celdas
- [x] Cache por celda y <= 3 drawImage/columna
- [x] Test de píxeles: celdas distintas varían más que columnas de la misma celda
- [x] Props ocultos por `zBuffer`; balanceo puro sin `Math.random`
- [x] High-contrast: sin capa de crecimiento ni props

### VAL-051 (REQ-043) — Sprites y pipeline

- [x] Assets presentes con tamaño declarado; alpha real en transparentes; <= 900 KB
- [x] `SPRITE_MANIFEST` + `sw.js` `adn-shell-v5`
- [x] Fallback sin sprites sin errores

### VAL-052 (REQ-044) — Lore en menús

- [x] Tests de `lore.ts` (longitudes, contenido, 3 actos)
- [x] `StartMenu` con `premiseShort`, contraste AA
- [x] `GameOverMenu` con línea según oleada
- [x] Tests de menús en verde

### VAL-053 (REQ-045) — Accesibilidad

- [x] Render idéntico con `reduceMotion` y `time` distinto
- [x] Path plano completo con `highContrast`
- [x] Tests de HUD y menús sin regresiones

### VAL-054 (REQ-046) — Presupuesto y regresión

- [x] Test ctx espía de draw calls y APIs prohibidas
- [x] Suite, `typecheck`, `lint`, `format`, `build` en 0
- [x] fps >= 100 en partida real con atmósfera activa

### Manual checks (verificación humana, sin VAL-ID)

- [x] Captura en partida: se percibe océano con profundidad (piso, niebla, partículas), no pasillo Doom
- [ ] Captura de inicio y game over con el lore visible (inicio capturado; game over cubierto por test DOM, captura en partida real pendiente)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VAL-047 | PASS      | atmosphere.test.ts:29-41 (wrap negativos y periodicidad); render-ocean.test.ts:152-184 (rowStd fila cercana > 1 y lejana > 0.2 en piso y techo; horizonte más oscuro que borde inferior y banda exacta rgb(10,26,42)); :186-200 (pared cercana tapa el piso, pixel igual al flat y distinto debajo); presupuesto en :596-604 (1 drawImage por superficie, 0 getImageData)                                                                                                                                                                                                                                                |
| VAL-048 | PASS      | atmosphere.test.ts:45-84 (dist 0 original, >= FOG_CUTOFF = 0x0a1a2a exacto, rojo cae más que azul en 3 distancias); render-ocean.test.ts:216-232 (misma pared a 2 vs 8: b.r/a.b < 0.6, caída relativa de rojo > azul); :234-243 (silueta al cutoff = rgb(10,26,42) +-1); :245-260 y render.test.ts:278-293 (high-contrast sin niebla, color flat exacto)                                                                                                                                                                                                                                                                 |
| VAL-049 | PASS      | atmosphere.test.ts:87-105 (causticPhase determinista, periodo 6000 ms, rango [-1,1]); :171-193 (paralaje por dir y time, congelado con reduceMotion, bubbles [] con reduceMotion, MAX_SNOW 48 + MAX_BUBBLES 12); render-ocean.test.ts:263-292 (>200 px cambian entre t=1000 y t=1500; reduceMotion produce frames idénticos y mantiene piso texturizado); :596-599 (0 getImageData/filter/shadowBlur/gradient) + :606 (fillRect <= 60)                                                                                                                                                                                   |
| VAL-050 | PASS      | atmosphere.test.ts:120-157 (growthVariant estable en 100 celdas, 4 variantes > 10 cada una, distingue sides); render.ts:456-477 (growthCache por variante, compuesto una vez) + litWallTex LRU 48; render.test.ts:307-345 y render-ocean.test.ts:601-604 (<= 3 drawImage por columna); render-ocean.test.ts:322-348 (celdas distintas varían > 1.5x que columnas de la misma celda); :360-368 (prop tapado por pared con zBuffer); swayPhase puro (atmosphere.ts:153, test :108-118); :294-310 (frame sin Math.random) y :376-381 (prop list determinista); :369-375 + render.ts:798 (high-contrast sin growth ni props) |
| VAL-051 | PASS      | render-ocean.test.ts:436-458 (tamaños 256/256, 256/256, 64/64, 128/256, 128/128); :460-479 (alpha 0 en esquinas de marine-snow/kelp/anemone); :481-509 (tiles con bordes continuos); public/sprites = 437.8 KB <= 900 KB (5 nuevos: 129 KB); :520-531 (SPRITE_MANIFEST + adn-shell-v5 con los 5); :202-211 y render.test.ts:295-305 (fallback a bandas planas exactas sin throw). Desvío 43.1: sprites procedurales (generate-ocean-sprites.mjs), registrado en plan.md y state.md                                                                                                                                       |
| VAL-052 | PASS      | lore.ts (premiseShort 214 chars, premiseLong 874 chars en 3 actos, gameOverLines 4); lore.test.ts:11 (<= 220), :23 (<= 900), :27-50 (Acto I vent / II invasión marina / III amenaza terrestre en orden, con "barrera" como defensa), :54-77 (>= 3 líneas, gameOverLine determinista y cicla); menus.tsx:85-90 (premiseShort con text-zinc-100) y :267-270 (gameOverLine(wave)); menus.test.tsx:48-69 (start-premise con text-zinc-100, gameover-lore por oleada)                                                                                                                                                         |
| VAL-053 | PASS      | render-ocean.test.ts:287-291 (reduceMotion: frames idénticos píxel a píxel con time 1000 vs 1500, piso sigue texturizado); :245-260 (highContrast: bandas exactas 0x04080f/0x0a1422 y pared exacta) + :369-375 (sin props); suite completa 294/294 incluye HUD y menús (ARIA/focus intactos)                                                                                                                                                                                                                                                                                                                             |
| VAL-054 | PASS      | render-ocean.test.ts:534-607 (ctx espía: 0 getImageData/filter/shadowBlur/createLinearGradient, perColumn <= 3, drawImage total <= 320*3+2, fillRect <= 60, segunda frame con caches calientes); pnpm vitest run = 294/294 en 28 archivos; typecheck/lint/format/build exit 0; fps en partida real (Chrome DevTools MCP, 1600x900, canvas 1536x730, 120 Hz, Wave 1 atmósfera activa): 5 muestras de 2 s = 120/102/120/120/112, mediana de frame 8.3 ms                                                                                                                                                                   |

## Definition of done

Todos los VAL PASS con evidencia real, 0 bloqueantes, changelog actualizado, `state: validated`.

## Validation log

- 2026-12-29: Validación corrida por el orquestador a pedido explícito de Ariel
  ("haga ud el trabajo, sin subagentes") porque el subagente sdd-dl-validator
  quedó dos veces sin cupo free (sesiones ses_d3c6bb422ffeljIftzxfdFBUmR y
  ses_d3c5cdbc5ffe9Cb3BlPER2zhC5) y el tercer intento con otro modelo fue
  cancelado por repetir fallos de shell. Desviación del flujo estándar
  (validator independiente), mismo criterio que Phase 8 cuando el validator
  corría sin shell: los checks los ejecuta el orquestador y se registra aquí.
- 2026-12-29: Evidencia de checks: suite 294/294 (28 archivos) con los 46
  tests nuevos (atmosphere 18, render-ocean 21, lore 7); typecheck, lint,
  format y build exit 0; sprites 437.8 KB; fps 120/102/120/120/112 tras
  optimizar paintSurface (SURFACE_ROWS 60 + escritura Uint32; antes 89-93).
- 2026-12-29: Hallazgos no bloqueantes: (1) el cache de crecimiento es por
  variante de celda (4 hashes estables), no por celda individual; cumple
  "generadas una vez" y el presupuesto por columna, pero dos celdas con la
  misma variante comparten capa. (2) fps medidos en Wave 1 sin enemigos en
  pantalla; conviene re-medir en una oleada avanzada antes del deploy.
  (3) Captura del game over con lore pendiente de partida real (cubierto por
  test DOM); mismo criterio de deuda que Phase 8. 0 bloqueantes.
