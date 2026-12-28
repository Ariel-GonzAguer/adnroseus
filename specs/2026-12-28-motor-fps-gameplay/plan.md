# Plan

## TASK-005 (REQ-005) — Raycaster puro + escena Phaser

- [x] 5.1. Instalar Phaser y crear `src/game/raycaster.ts` puro: tipos Mapa/Grid, `castRays(map, pos, dir, fov, numColumns)` → distancias por columna con corrección fisheye.
- [x] 5.2. `src/game/map.ts`: mapa 32x32 con bordes cerrados + `canWalkTo(x, y, radius)` puro.
- [x] `src/game/render.ts`: escena de render que dibuja columnas de pared con sombreado por distancia (fog), cielo y suelo, vía Graphics.
- [x] 5.4. Tests de raycaster: distancias a pared recta, corrección fisheye, bordes cerrados.
- [x] 5.5. Smoke test de `GameCanvas` (monta el canvas Phaser en jsdom sin crash, con stub de canvas 2D).

## TASK-006 (REQ-006) — Movimiento, disparo y colisiones

- [x] 6.1. Input WASD/flechas + mouse look (Pointer Lock con fallback) relativo a la cámara, con delta-time.
- [x] 6.2. Colisión con paredes usando `canWalkTo` (radio del jugador).
- [x] 6.3. Disparo con cooldown ≥250 ms, integrado con `spendAmmo` del store (no dispara sin ammo).
- [x] 6.4. Muzzle flash + hit marker en el canvas.
- [x] 6.5. Tests: `canWalkTo` bloquea paredes y respeta radio; lógica de cooldown de disparo.

## TASK-007 (REQ-007) — Enemigos-organismos

- [x] 7.1. `src/game/organism.ts`: wrapper de `Specimen` con stats de `deriveStats`, vida actual, estado (idle/chase/hurt/dead).
- [x] 7.2. `OrganismManager`: spawns por oleada, IA de persecución con rango + línea de visión aproximada, daño al jugador con cooldown, muerte → `addScore`.
- [x] 7.3. Mutación al recibir daño: si sobrevive, `mutate()` + `deriveStats` actualizados.
- [x] 7.4. Proyección de sprites por raycasting con z-buffer por columna.
- [x] 7.5. Tests: mutación al recibir daño, muerte → score, daño con cooldown, proyección por distancia.

## TASK-008 (REQ-008) — HUD React accesible

- [x] 8.1. `src/ui/hud.tsx`: vida (aria-live), ammo, score, oleada con selectores por campo.
- [x] 8.2. `pointer-events: none` en el HUD y contraste AA; pausa automática en blur.
- [x] 8.3. Crosshair accesible y tests del HUD (renderiza valores del store, aria-live, no captura eventos).

## Notas de implementación (desviaciones menores del plan)

- El HUD vive en `src/ui/GameCanvas.tsx` (`export function Hud`) en lugar de `src/ui/hud.tsx`: un solo módulo UI con canvas + HUD, sin duplicar wrappers.
- `engine.ts` re-exporta helpers (`angleOffset`, `distance`) desde `geometry.ts`; organismos y manager en `src/game/organism.ts` (incluye `createOrganism`, `damageOrganism`, `updateOrganism`, `OrganismManager`).
- Dependencias dev nuevas por el smoke test en jsdom: `@napi-rs/canvas` (backend de canvas de jsdom 31) y `phaser3spectorjs` (peer import de Phaser 3.90). No afectan el bundle.
- Wave: se expone `manager.wave`; el HUD muestra oleada vía contador del manager (ver REQ-008 AC 1).
