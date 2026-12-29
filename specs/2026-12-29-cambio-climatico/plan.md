# Plan — Cambio climático en el juego

## TASK-047 (REQ-047): Medidor de estrés oceánico

- [ ] 47.1. `src/game/climate.ts`: `oceanStress(wave)` con `ph`, `tempAnomaly`, `level` y constante `MAX_STRESS_WAVE`; tests unitarios de monotonía, tope y valores base.
- [ ] 47.2. `Hud` en `GameCanvas.tsx`: indicador de pH y anomalía (°C) con `data-testid`, texto y contraste AA, etiqueta accesible.
- [ ] 47.3. Verificar que el medidor se deriva de `wave` (`restore` con oleada N da el mismo valor); test.

## TASK-048 (REQ-048): Mutación acelerada por oleada

- [ ] 48.1. `stressMutations(wave)` puro con tope `MAX_STRESS_MUTATIONS` y test 1..15 (0 en oleadas 1-2).
- [ ] 48.2. `OrganismManager.spawnWave()` aplica las mutaciones extra a cada organismo y re-deriva stats; test.
- [ ] 48.3. Test de regresión: `damageOrganism` sigue mutando 1 vez por disparo sobreviviente.
- [ ] 48.4. Texto en el HUD (o línea de oleada) que comunica la mutación acelerada.

## TASK-049 (REQ-049): Bitácoras de campo

- [ ] 49.1. `src/content/climateLogs.ts` con 4 entradas reales y fuentes (NOAA PMEL, IPCC SR15, desoxigenación, vents 1977); tests de estructura, longitudes y URLs https.
- [ ] 49.2. `pickupSpots` puro para celdas caminables sin repetir; test con `buildLabMap()`.
- [ ] 49.3. Spawn en el engine (junto al patrón del gato) y recogida al contacto sin puntos ni curación; guardar leídas en store + localStorage.
- [ ] 49.4. Diálogo accesible de bitácora (focus trap, Escape, link de fuente) reutilizando el patrón de `menus.tsx`; tests de UI.
- [ ] 49.5. Botón/lista de bitácoras encontradas en pausa o inicio.
- [ ] 49.6. Fallback: sin bitácoras o sin localStorage, el juego arranca normal (test).

## TASK-050 (REQ-050): Copy en landing y game over

- [ ] 50.1. Gancho "El océano se calienta. Algo despierta." en `StartMenu` con contraste AA; test.
- [ ] 50.2. Frase de game over según oleada; test con 2 oleadas.
- [ ] 50.3. Test de lista negra de tono predicador/culpabilizador.

## TASK-051 (REQ-051): Accesibilidad y calidad global

- [ ] 51.1. Revisar `reduceMotion` y `highContrast` en medidor y diálogo (sin animación, contraste AA).
- [ ] 51.2. Test con ctx espía: mismo conteo de draw calls que antes de la fase.
- [ ] 51.3. `typecheck`, `test`, `lint`, `format`, `build` en 0; revisar tests de `runs`/leaderboard.
