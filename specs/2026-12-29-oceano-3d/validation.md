# Validation — Océano 3D y lore

## Automated checks

### VAL-047 (REQ-039) — Piso y techo con perspectiva

- [ ] Test unitario de `floorTexel` (wrap incluye negativos)
- [ ] Test de píxeles: variación dentro de la fila y entre filas, horizonte más oscuro
- [ ] Oclusión: pared cercana tapa el piso
- [ ] Presupuesto: <= h/2 draw calls de piso/techo, sin `getImageData`

### VAL-048 (REQ-040) — Niebla submarina

- [ ] Test unitario de `fogMix`: dist 0 = color original, >= corte = agua, rojo cae más que azul
- [ ] Test de píxeles: pared lejana con menos rojo relativo que la cercana
- [ ] High-contrast sin niebla sobre paredes planas

### VAL-049 (REQ-041) — Atmósfera viva

- [ ] Test unitario de `causticPhase` (determinismo y periodo)
- [ ] Paralaje por `dir`; fase sin `time` con `reduceMotion`
- [ ] Test de píxeles: cielo cambia con `time` activo e idéntico con `reduceMotion`
- [ ] Sin `filter`/`shadowBlur`/`getImageData`; <= 60 rects o 1 drawImage de mota

### VAL-050 (REQ-042) — Paredes con algas y animales

- [ ] Test unitario de `growthVariant` en 100 celdas
- [ ] Cache por celda y <= 3 drawImage/columna
- [ ] Test de píxeles: celdas distintas varían más que columnas de la misma celda
- [ ] Props ocultos por `zBuffer`; balanceo puro sin `Math.random`
- [ ] High-contrast: sin capa de crecimiento ni props

### VAL-051 (REQ-043) — Sprites y pipeline

- [ ] Assets presentes con tamaño declarado; alpha real en transparentes; <= 900 KB
- [ ] `SPRITE_MANIFEST` + `sw.js` `adn-shell-v5`
- [ ] Fallback sin sprites sin errores

### VAL-052 (REQ-044) — Lore en menús

- [ ] Tests de `lore.ts` (longitudes, contenido, 3 actos)
- [ ] `StartMenu` con `premiseShort`, contraste AA
- [ ] `GameOverMenu` con línea según oleada
- [ ] Tests de menús en verde

### VAL-053 (REQ-045) — Accesibilidad

- [ ] Render idéntico con `reduceMotion` y `time` distinto
- [ ] Path plano completo con `highContrast`
- [ ] Tests de HUD y menús sin regresiones

### VAL-054 (REQ-046) — Presupuesto y regresión

- [ ] Test ctx espía de draw calls y APIs prohibidas
- [ ] Suite, `typecheck`, `lint`, `format`, `build` en 0
- [ ] fps >= 100 en partida real con atmósfera activa

## Manual checks

- [ ] Captura en partida: se percibe océano con profundidad (piso, niebla, partículas), no pasillo Doom
- [ ] Captura de inicio y game over con el lore visible

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-047 | NOT EXECUTED | -         |
| VAL-048 | NOT EXECUTED | -         |
| VAL-049 | NOT EXECUTED | -         |
| VAL-050 | NOT EXECUTED | -         |
| VAL-051 | NOT EXECUTED | -         |
| VAL-052 | NOT EXECUTED | -         |
| VAL-053 | NOT EXECUTED | -         |
| VAL-054 | NOT EXECUTED | -         |

## Definition of done

Todos los VAL PASS con evidencia real, 0 bloqueantes, changelog actualizado, `state: validated`.
