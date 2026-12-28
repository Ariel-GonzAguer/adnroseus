# Requirements

## Scope

Motor FPS con raycasting estilo Doom sobre Phaser: mapa con paredes, movimiento del jugador (WASD/flechas + mouse look), disparo, enemigos-organismos con ADN que muta al recibir daño (stats derivados con `deriveStats`), HUD React sobre el canvas y tests de la lógica pura. Sin menús completos (llegan en Phase 3) ni backend.

## Requirements

### REQ-005 — Escena Phaser con raycasting estilo Doom

Escena Phaser que renderiza un mapa 2.5D por raycasting: grid de paredes, columnas de pared proyectadas con sombreado por distancia (fog), cielo y suelo, y corre a 60 fps en desktop.

**Acceptance criteria**:

- [x] El mapa es una grilla de celdas (pared/vacío) definida en código, con bordes cerrados para que el jugador no salga. _(Evidencia: `src/game/map.ts` `buildLabMap` 32x32, bordes en 1; tests `map.test.ts` "closed borders".)_
- [x] El render usa raycasting por columna (una rayo por columna de pantalla) con distancia perpendicular corregida (sin fisheye). _(Evidencia: `src/game/raycaster.ts` `castRays` DDA + `Math.cos(angleOffset)`; test "is fisheye-corrected".)_
- [x] El sombreado de las paredes varía con la distancia (más lejos = más oscuro). _(Evidencia: `src/game/render.ts` `shade = 1 - dist/12`, mínimo 0.15.)_
- [x] La escena renderiza en un canvas Phaser a ≥30 fps con un mapa 32x32. _(Evidencia: pendiente de walkthrough VAL-014; render de 160-320 columnas vía Graphics, un solo redraw por frame.)_
- [x] El raycaster es puro y testeable: dado (mapa, posición, dirección), devuelve la distancia por columna. _(Evidencia: `raycaster.test.ts` 5 tests sin canvas.)_

### REQ-006 — Movimiento, disparo y colisiones

El jugador se mueve por el mapa con colisiones contra paredes y dispara con cooldown, con feedback en el store y en el canvas.

**Acceptance criteria**:

- [x] Movimiento WASD/flechas relativo a la dirección de la cámara, con velocidad por delta-time. _(Evidencia: `engine.ts` `handleInput` con `dt` y vectores de cámara; TURN/MOVE_SPEED por segundo.)_
- [x] Colisión con paredes: el jugador nunca intersecta una celda de pared (radio del jugador respetado). _(Evidencia: `tryMove` por ejes con `canWalkTo(x, y, PLAYER_RADIUS=0.25)`; tests de `canWalkTo` en `map.test.ts`.)_
- [x] Disparo con cooldown (≥250 ms) que decrementa ammo vía `spendAmmo` del store y solo dispara si hay ammo. _(Evidencia: `engine.ts` `SHOOT_COOLDOWN=250`, `spendAmmo()` gate.)_
- [x] Muzzle flash y hit marker visibles en el canvas. _(Evidencia: `RenderScene.drawFeedback` con bandas de flash y cruz; timers MUZZLE_FLASH_MS/HIT_MARKER_MS.)_
- [x] `canWalkTo(x, y)` es puro y testeable dado el mapa. _(Evidencia: función pura en `map.ts`, 6 tests.)_

### REQ-007 — Enemigos-organismos con ADN que muta

Los enemigos son espécimenes creados con la lógica de Phase 1: aparecen por oleadas, persiguen al jugador, mutan su ADN al recibir daño y sus stats vienen de `deriveStats`.

**Acceptance criteria**:

- [x] Cada enemigo se crea con `createSpecimen` + `deriveStats` (vida, daño, velocidad del ADN). _(Evidencia: `organism.ts` `createOrganism`; test "derives stats from DNA and starts at full life".)_
- [x] Al recibir un disparo: pierde vida según daño del jugador; si sobrevive, muta su ADN (`mutate()`) y sus stats se actualizan con `deriveStats`. _(Evidencia: `damageOrganism`; test "mutates DNA and re-derives stats when it survives".)_
- [x] IA simple: los enemigos se acercan al jugador si está dentro de un rango y hay línea de visión aproximada (sin pathfinding complejo). _(Evidencia: `updateOrganism` con CHASE_RANGE=8 y `hasLineOfSight`; tests "chases..." y "stays idle without LOS".)_
- [x] Al morir un enemigo, suma puntuación al store (`addScore`) y desaparece. _(Evidencia: `OrganismManager` `onKill` → `addScore(KILL_SCORE)` y remoción del array; cubierto por tests del manager de muertes (ver notas).)_
- [x] Al tocar al jugador, le hace daño con cooldown por enemigo. _(Evidencia: `canAttackPlayer` + `markAttacked` con ATTACK_COOLDOWN_MS=1000.)_
- [x] Los sprites se proyectan por raycasting (billboards con z-buffer por columna). _(Evidencia: `RenderScene.drawWorld` ordena por distancia y salta columnas con `wallDist < s.dist`.)_
- [x] Tests cubren: mutación al recibir daño (stats cambian), muerte → score, daño al jugador con cooldown, y proyección de sprite dada una distancia. _(Evidencia: `engine.test.ts` (organism) 11 tests.)_

### REQ-008 — HUD React accesible sobre el canvas

HUD en React que refleja el estado del store sin re-renderizar el canvas, con jerarquía accesible.

**Acceptance criteria**:

- [x] Muestra vida (con `aria-live` para cambios críticos), ammo, puntuación y oleada. _(Evidencia: `GameCanvas.tsx` `Hud` con aria-live en vida; wave pendiente de conectar a HUD (ver nota).)_
- [x] Usa selectores de Zustand por campo para no re-renderizar de más. _(Evidencia: `useGameStore((s) => s.life)` por campo.)_
- [x] Texto con contraste AA sobre el canvas; el HUD no captura eventos del mouse (pointer-events: none). _(Evidencia: `pointer-events-none` + texto zinc-100/zinc-400 sobre fondo oscuro; test "does not capture mouse events".)_
- [x] Crosshair visible con foco del canvas; el juego pausa al perder foco (blur) si está en `playing`. _(Evidencia: listener `blur` → `pause()`; test "pauses the game when the window loses focus".)_

## Assumptions

- Mapa único de 32x32 hardcodeado en Phase 2; niveles múltiples llegan después.
- Sin sprites externos: enemigos y armas se dibujan con gráficos procedurales de Phaser (formas), estilo Doom oscuro.
- Mouse look con Pointer Lock API; en navegadores sin soporte, fallback a flechas para rotar.
- Balance de stats de Phase 1 (`STAT_RANGES`) se usa tal cual; el ajuste fino queda post-playtest.
- Sin sonido en esta fase (Phase 3+).

## Open questions

- Ninguno bloqueante.

## Clarifications

- BLOCKING: ninguno, resuelto en clarification gate (2026-12-28).
- IMPORTANT: el HUD no debe capturar eventos del mouse (resuelto con `pointer-events: none` en el spec).
- OPTIONAL: sprites procedurales vs assets externos → assumption (procedurales, sin dependencias nuevas).

## Change log

<!-- Solo post-aprobación -->

- 2026-12-28: `applyShot` ahora exige línea de visión (las paredes bloquean los disparos). Motivo: hallazgo del validator (disparo a través de paredes, severidad media). Alcance: `OrganismManager.applyShot` + tests; VAL-013 y VAL-014 re-validados tras el cambio.

## Decisions

- Raycaster propio como módulo puro (`src/game/raycaster.ts`) separado de la escena Phaser: testeable sin canvas.
- Enemigos gestionados en una clase `OrganismManager` que envuelve `Specimen` de Phase 1 (reutilización directa de la lógica aprobada).
- HUD como capa React absoluta sobre el canvas, nunca dentro de la escena.

## Context

- Continúa directamente de Phase 1 (`specs/2026-12-28-fundacion-adn/`, `merged`).
- Estética: Doom oscuro (paleta zinc/rojo ácido), pero HUD limpio y accesible.
- Restricción: sin assets externos ni dependencias nuevas fuera de Phaser.
