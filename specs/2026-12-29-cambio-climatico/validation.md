# Validation — Cambio climático en el juego

## Automated checks

### VAL-055 (REQ-047) — Medidor de estrés oceánico

- [x] Tests de `oceanStress`: base oleada 1 (`8.1`, `0`, `level 0`), monotonía 1..15, tope en `level 1`, determinismo
- [x] HUD con pH y anomalía (`data-testid`, contraste AA, texto además del color)
- [x] `restore` oleada N produce el mismo medidor que jugar hasta N

### VAL-056 (REQ-048) — Mutación acelerada

- [x] Tests de `stressMutations`: 0 en oleadas 1-2, no decreciente, tope explícito
- [x] `spawnWave()` aplica las mutaciones extra y re-deriva stats (`mutations === stressMutations(wave)`)
- [x] Regresión: `damageOrganism` muta 1 vez por disparo sobreviviente
- [x] HUD comunica la aceleración con texto

### VAL-057 (REQ-049) — Bitácoras de campo

- [x] 4 entradas con título, body <= 220, fuente https y dato citable
- [x] `pickupSpots` devuelve celdas caminables sin repetir
- [x] Diálogo accesible (focus trap, Escape, link de fuente) con tests de UI
- [x] Fallback sin bitácoras ni localStorage: arranca y juega normal
- [x] Sin fetch en runtime

### VAL-058 (REQ-050) — Copy narrativo

- [x] Gancho climático en `StartMenu` con contraste AA
- [x] Frase de game over según oleada (2 oleadas)
- [x] Lista negra de tono: sin imperativos morales ni culpa

### VAL-059 (REQ-051) — Accesibilidad y calidad global

- [x] `reduceMotion` y `highContrast` sin regresión en medidor y diálogo
- [x] `typecheck`, `test`, `lint`, `format`, `build` en 0
- [x] Test ctx espía: mismo conteo de draw calls que la base
- [x] Tests de `runs`/leaderboard en verde sin campos nuevos

### VAL-060 (REQ-052) — Contador de gatos encontrados

- [x] Tests del servicio: round-trip, sanitización, +1 por rescate, degradación silenciosa
- [x] Menú principal muestra el contador persistido (0 en navegador nuevo)
- [x] El hook del engine no cambia el `heal` ni el modelo del gato (regresión en verde)

### VAL-061 (REQ-053) — Giro táctil en móvil

- [x] Tests de `lookDx`: acumulación con `TOUCH_LOOK_SCALE`, signo, consume único, reset, swipe de borde a borde ~180°
- [x] Tests de UI de la zona de giro: delta horizontal, vertical ignorado, soltar, un solo pointer
- [x] `handleInput` suma `consumeLookDelta()` al `movimientoX` del mouse (código revisado) y la sensibilidad escala igual mouse/touch
- [x] Verificación en vivo con viewport móvil (390×844): drag en la mitad derecha gira la vista

### VAL-062 (REQ-054) — Bitácoras ATCG y avisos

- [x] `CLIMATE_LOGS` con 6 entradas e ids únicos (`adn-atcg`, `avisos` al final)
- [x] `adn-atcg` explica A/T/C/G, pares A-T / C-G y el genoma de 15 bases, fuente NHGRI https
- [x] `avisos` recoge los avisos tempranos ignorados, fuente Science 2022 https, sin tono de sermón
- [x] Contador y lista usan `CLIMATE_LOGS.length` (tests de UI en `n/6`)

### Manual checks (verificación humana, sin VAL-ID)

- [ ] Partida real: el HUD muestra pH/°C y una oleada avanzada se nota más difícil por mutaciones
- [ ] Recorrido: recoger una bitácora y leerla (desktop y teclado)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-055 | PASS      | `climate.test.ts`: base oleada 1 (pH 8.1, anomalía 0, level 0), satura en MAX_STRESS_WAVE, monotonía 1..15, determinismo, fallback. `hud.test.tsx`: `hud-climate` con "pH 8.1"/"+0.0 °C", `aria-label`, token AA estático `text-bio-300/70`; restore oleada 7 da el mismo medidor que jugar hasta 7.                                                                                                                                                                                                                                                                                              |
| VAL-056 | PASS      | `climate.test.ts`: `stressMutations` 0 en 1-2, +1 cada 2 oleadas, no decreciente 1..15, tope explícito. `engine.test.ts` ("spawnWave with climate stress"): aplica las mutaciones extra, re-deriva stats, oleadas bajas intactas, `damageOrganism` muta 1 vez por disparo sobreviviente, restore consistente. `hud.test.tsx`: hint "Mutación acelerada por oleada" desde oleada 3.                                                                                                                                                                                                                |
| VAL-057 | PASS      | `climateLogs.test.ts`: 4 entradas con temas acordados, body <= 220, fuente https y figuras citables. `pickup.test.ts`: `pickupSpots` celdas caminables distintas y deterministas. `ClimateLogDialog.test.tsx`: título/body/datos/link accesible, focus trap (Tab del último vuelve al primero), Escape (App.test "closes an open field log with Escape"), degradación silenciosa con localStorage roto y módulo vacío; `grep "fetch(" src` sin resultados.                                                                                                                                        |
| VAL-058 | PASS      | `menus.test.tsx`: `climate-hook` en StartMenu con "El océano se calienta. Algo despierta." y `text-zinc-100` (AA); `climate-gameover` cambia entre oleada 1 y 12. `climateCopy.test.ts`: lista negra de tono sin imperativos morales ni culpa, no sugiere que disparar arregle el clima.                                                                                                                                                                                                                                                                                                          |
| VAL-059 | PASS      | `App.test.tsx`: clases `high-contrast` y `reduce-motion` aplicadas; `index.css` sube los tokens del medidor/diálogo (`text-bio-300/70` → #e4e4e7, `text-zinc-100` → #ffffff, `bg-abyss-900/95` → #101012) y anula animaciones/transiciones; `hud.test.tsx` verifica token estático sin clases de animación. Checks: typecheck 0, vitest 362/362, lint 0, format 0, build 0. `render-ocean.test.ts` (REQ-051): bitácora visible dentro del presupuesto (<= 3 drawImage por columna, sin capas nuevas). `SavedRunState` sin campos nuevos (wave/score/life/ammo); `pb.test.ts`/`savedRun` en verde. |
| VAL-060 | PASS      | `catCounter.test.ts`: 0 en navegador nuevo, round-trip, +1 por rescate, sanitización de valores inválidos, degradación silenciosa con storage roto. `menus.test.tsx`: `cats-counter` "Gatos encontrados: 0" y luego 6 persistido; verificado en vivo ("Gatos encontrados: 1" tras agarrar el gato). `engine.ts` `updateCat`: `store.heal(CAT_HEAL_AMOUNT)` intacto seguido de `rememberCatRescued()`; suite verde.                                                                                                                                                                                |
| VAL-061 | PASS      | `touchInput.test.ts`: acumulación × TOUCH_LOOK_SCALE, signo, consume único, reset, swipe de 390 px ≈ 180°. `TouchControls.test.tsx`: delta horizontal, vertical ignorado, soltar deja de acumular, segundo pointer ignorado. `engine.ts` `handleInput`: `lookDx = mx + consumeLookDelta()` pasado a `nextDir(..., sens, dt)`; `engine.test.ts` "sensitivity scales mouse look". En vivo (390×844): zona de giro 195×844 en la mitad derecha; drag real de 140 px con PointerEvent giró la vista (capturas antes/después).                                                                         |
| VAL-062 | PASS      | `climateLogs.test.ts`: 6 entradas con ids únicos, `adn-atcg` con adenina/timina/citosina/guanina y "15 bases", `avisos` con Exxon/1977/gobiernos, body <= 220 y fuente https en ambas. `ClimateLogDialog.test.tsx`: botón "Bitácoras (2/6)" y `unreadLogs` con las 6. `climateCopy.test.ts` (lista negra de tono) en verde.                                                                                                                                                                                                                                                                       |

## Definition of done

Todos los VAL PASS con evidencia real, 0 bloqueantes, changelog actualizado, `state: validated`.
