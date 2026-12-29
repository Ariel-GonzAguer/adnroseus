# Validation — Cambio climático en el juego

## Automated checks

### VAL-055 (REQ-047) — Medidor de estrés oceánico

- [ ] Tests de `oceanStress`: base oleada 1 (`8.1`, `0`, `level 0`), monotonía 1..15, tope en `level 1`, determinismo
- [ ] HUD con pH y anomalía (`data-testid`, contraste AA, texto además del color)
- [ ] `restore` oleada N produce el mismo medidor que jugar hasta N

### VAL-056 (REQ-048) — Mutación acelerada

- [ ] Tests de `stressMutations`: 0 en oleadas 1-2, no decreciente, tope explícito
- [ ] `spawnWave()` aplica las mutaciones extra y re-deriva stats (`mutations === stressMutations(wave)`)
- [ ] Regresión: `damageOrganism` muta 1 vez por disparo sobreviviente
- [ ] HUD comunica la aceleración con texto

### VAL-057 (REQ-049) — Bitácoras de campo

- [ ] 4 entradas con título, body <= 220, fuente https y dato citable
- [ ] `pickupSpots` devuelve celdas caminables sin repetir
- [ ] Diálogo accesible (focus trap, Escape, link de fuente) con tests de UI
- [ ] Fallback sin bitácoras ni localStorage: arranca y juega normal
- [ ] Sin fetch en runtime

### VAL-058 (REQ-050) — Copy narrativo

- [ ] Gancho climático en `StartMenu` con contraste AA
- [ ] Frase de game over según oleada (2 oleadas)
- [ ] Lista negra de tono: sin imperativos morales ni culpa

### VAL-059 (REQ-051) — Accesibilidad y calidad global

- [ ] `reduceMotion` y `highContrast` sin regresión en medidor y diálogo
- [ ] `typecheck`, `test`, `lint`, `format`, `build` en 0
- [ ] Test ctx espía: mismo conteo de draw calls que la base
- [ ] Tests de `runs`/leaderboard en verde sin campos nuevos

### VAL-060 (REQ-052) — Contador de gatos encontrados

- [ ] Tests del servicio: round-trip, sanitización, +1 por rescate, degradación silenciosa
- [ ] Menú principal muestra el contador persistido (0 en navegador nuevo)
- [ ] El hook del engine no cambia el `heal` ni el modelo del gato (regresión en verde)

### Manual checks (verificación humana, sin VAL-ID)

- [ ] Partida real: el HUD muestra pH/°C y una oleada avanzada se nota más difícil por mutaciones
- [ ] Recorrido: recoger una bitácora y leerla (desktop y teclado)

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-055 | NOT EXECUTED | -         |
| VAL-056 | NOT EXECUTED | -         |
| VAL-057 | NOT EXECUTED | -         |
| VAL-058 | NOT EXECUTED | -         |
| VAL-059 | NOT EXECUTED | -         |
| VAL-060 | NOT EXECUTED | -         |

## Definition of done

Todos los VAL PASS con evidencia real, 0 bloqueantes, changelog actualizado, `state: validated`.
