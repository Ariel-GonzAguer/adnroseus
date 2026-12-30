# Plan — Cambio climático en el juego

## TASK-047 (REQ-047): Medidor de estrés oceánico

- [x] 47.1. `src/game/climate.ts`: `oceanStress(wave)` con `ph`, `tempAnomaly`, `level` y constante `MAX_STRESS_WAVE`; tests unitarios de monotonía, tope y valores base.
- [x] 47.2. `Hud` en `GameCanvas.tsx`: indicador de pH y anomalía (°C) con `data-testid`, texto y contraste AA, etiqueta accesible.
- [x] 47.3. Verificar que el medidor se deriva de `wave` (`restore` con oleada N da el mismo valor); test.

## TASK-048 (REQ-048): Mutación acelerada por oleada

- [x] 48.1. `stressMutations(wave)` puro con tope `MAX_STRESS_MUTATIONS` y test 1..15 (0 en oleadas 1-2).
- [x] 48.2. `OrganismManager.spawnWave()` aplica las mutaciones extra a cada organismo y re-deriva stats; test.
- [x] 48.3. Test de regresión: `damageOrganism` sigue mutando 1 vez por disparo sobreviviente.
- [x] 48.4. Texto en el HUD (o línea de oleada) que comunica la mutación acelerada.

## TASK-049 (REQ-049): Bitácoras de campo

- [x] 49.1. `src/content/climateLogs.ts` con 4 entradas reales y fuentes (NOAA PMEL, IPCC SR15, desoxigenación, vents 1977); tests de estructura, longitudes y URLs https.
- [x] 49.2. `pickupSpots` puro para celdas caminables sin repetir; test con `buildLabMap()`.
- [x] 49.3. Spawn en el engine (junto al patrón del gato) y recogida al contacto sin puntos ni curación; guardar leídas en store + localStorage.
- [x] 49.4. Diálogo accesible de bitácora (focus trap, Escape, link de fuente) reutilizando el patrón de `menus.tsx`; tests de UI.
- [x] 49.5. Botón/lista de bitácoras encontradas en pausa o inicio.
- [x] 49.6. Fallback: sin bitácoras o sin localStorage, el juego arranca normal (test).

## TASK-050 (REQ-050): Copy en landing y game over

- [x] 50.1. Gancho "El océano se calienta. Algo despierta." en `StartMenu` con contraste AA; test.
- [x] 50.2. Frase de game over según oleada; test con 2 oleadas.
- [x] 50.3. Test de lista negra de tono predicador/culpabilizador.

## TASK-051 (REQ-051): Accesibilidad y calidad global

- [x] 51.1. Revisar `reduceMotion` y `highContrast` en medidor y diálogo (sin animación, contraste AA).
- [x] 51.2. Test con ctx espía: mismo conteo de draw calls que antes de la fase.
- [x] 51.3. `typecheck`, `test`, `lint`, `format`, `build` en 0; revisar tests de `runs`/leaderboard.

## TASK-052 (REQ-052): Contador de gatos encontrados (change control)

- [x] 52.1. `src/services/catCounter.ts` con `loadCatsRescued`/`saveCatsRescued`/`rememberCatRescued`; tests de round-trip, sanitización y degradación silenciosa.
- [x] 52.2. Hook en el engine: al recoger el gato, `rememberCatRescued()` junto al `heal` existente.
- [x] 52.3. Menú principal: "Gatos encontrados: N" (`data-testid="cats-counter"`) leído de localStorage; test con 0 y con valor persistido.

## TASK-053 (REQ-053): Giro táctil en móvil (change control)

- [x] 53.1. `src/game/touchInput.ts`: `lookDx` en `externalInput`, `TOUCH_LOOK_SCALE`, `addLookDelta`/`consumeLookDelta` (consume por frame) y reset; tests de acumulación, signo, consumo único y swipe de ~180°.
- [x] 53.2. `TouchControls.tsx`: zona de giro en la mitad derecha (`aria-label="Zona de giro"`, `touch-action: none`, captura del pointer, un solo pointer a la vez) que convive con joystick y FIRE; tests de UI (delta horizontal, ignora vertical, soltar, segundo pointer).
- [x] 53.3. `engine.ts` `handleInput`: suma `consumeLookDelta()` al `movementX` del mouse antes de `nextDir`; typecheck/test/lint/format/build en 0; verificación en vivo con viewport móvil (drag de 140 px giró la vista).

## TASK-054 (REQ-054): Bitácoras ATCG y avisos (change control)

- [x] 54.1. `src/content/climateLogs.ts`: entradas `adn-atcg` (bases A/T/C/G, pares, genoma de 15 bases, fuente NHGRI) y `avisos` (avisos tempranos ignorados, fuente Science 2022); body <= 220 y datos con cifras.
- [x] 54.2. Tests de contenido actualizados (6 entradas, ids, figuras de las dos nuevas) y de UI (`Bitácoras (n/6)`, `unreadLogs` con las 6).
