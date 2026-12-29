# Plan — Océano 3D y lore

## TASK-039 (REQ-039): Piso y techo texturizados por scanline

- [x] 39.1. Función pura `floorTexel(worldX, worldY, texSize)` con wrap correcto en negativos y test unitario.
- [x] 39.2. Projection por fila en `drawWorld`: `rowDistance = camZ / (y - h/2)`, paso por columna según `dir`, muestreo del tile de piso/techo.
- [x] 39.3. Dibujar piso y techo por escaneos con una banda de 1 px escalada (o un drawImage por fila) y oscurecer con la distancia; respetar la oclusión con paredes por `zBuffer`.
- [x] 39.4. Test de píxeles: variación por fila/columna en pasillo despejado, fila lejana más oscura, pared cercana tapa el piso.
- [x] 39.5. Fallback: si falta el tile de piso/techo se mantienen las bandas planas actuales (`0x04080f` / `0x0a1422`).

## TASK-040 (REQ-040): Niebla submarina por distancia

- [x] 40.1. Función pura `fogMix(color, dist)` con absorción distinta por canal y `FOG_CUTOFF`; test unitario a 3 distancias.
- [x] 40.2. Aplicar niebla a paredes (columna), piso/techo (scanline) y sprites (alpha) con cache de variantes pre-mezcladas por paso de distancia para no pintar por píxel.
- [x] 40.3. Test de píxeles: el rojo lejano cae más que el azul; silueta a distancia de corte se funde con el color de agua.
- [x] 40.4. Verificar que el path plano de alto contraste no aplica niebla.

## TASK-041 (REQ-041): Atmósfera de agua viva

- [x] 41.1. Gradiente de profundidad por columna (dos o tres bandas cacheadas) y cáusticas con `causticPhase(time, x, y)` pura y testeada.
- [x] 41.2. Nieve marina: sprite de mota con paralaje por `dir` del jugador y fase por `time`; máximo 60 partículas (o un drawImage del batch).
- [x] 41.3. Burbujas ocasionales que suben (deterministas por celda, no `Math.random` en el render).
- [x] 41.4. `reduceMotion`: un solo frame estático (fase sin `time`); test de píxeles de igualdad con `time` distinto.
- [x] 41.5. Test de píxeles: con atmósfera activa el cielo cambia entre `t` y `t + 500`.

## TASK-042 (REQ-042): Paredes con algas y animales en 3D

- [x] 42.1. `growthVariant(mapX, mapY, side, count)` puro y hash estable; test con 100 celdas.
- [x] 42.2. Precomponer en canvas la capa de crecimiento (sprites alpha de algas/anémonas/percebes) sobre el tile base en variantes por celda; cache por (variante, sombreado) para mantener <= 3 drawImage/columna.
- [x] 42.3. Billboards adheridos a celdas de pared (kelp, anémona): entrada en `SpriteDraw` con tipo `wallProp`, ocultos por `zBuffer` si hay pared más cerca, balanceo `swayPhase(coord, time)` puro.
- [x] 42.4. `time` inyectado al render desde el engine (ms de escena).
- [x] 42.5. Test de píxeles de variación entre celdas distintas y test unitario de occlusión y de balanceo sin `Math.random`.
- [x] 42.6. `highContrast`: sin capa de crecimiento ni props decorativos.

## TASK-043 (REQ-043): Sprites nuevos y pipeline

- [x] 43.1. Generar con nano banana: `floor-sand` (tileable), `ceiling-water` (tileable), `marine-snow`, `kelp`, `anemone`; procesar con scripts `process-*.mjs` (resize, chroma-key donde aplique) en `public/sprites/`. DESVIO: nano banana fallo (API key invalida); los 5 PNG se generaron de forma procedural y determinista con `scripts/generate-ocean-sprites.mjs` (@napi-rs/canvas) en `public/sprites/`.
- [x] 43.2. Tests de tileable (bordes continuos) y de alpha real en sprites transparentes; presupuesto <= 900 KB.
- [x] 43.3. Sumar a `SPRITE_MANIFEST` y a `sw.js` con `adn-shell-v5`.
- [x] 43.4. Test de fallback sin sprites nuevos (piso/techo planos, sin errores).

## TASK-044 (REQ-044): Lore reutilizable

- [x] 44.1. `src/content/lore.ts` con `premiseShort`, `premiseLong` (3 actos) y `gameOverLines`; tests de longitud y contenido.
- [x] 44.2. `StartMenu`: párrafo con `premiseShort`, contraste AA.
- [x] 44.3. `GameOverMenu`: línea de cierre según oleada alcanzada.
- [x] 44.4. Tests de menús actualizados; revisar que no se rompa ARIA/focus.

## TASK-045 (REQ-045): Accesibilidad y reduce-motion

- [x] 45.1. Test de píxeles: `reduceMotion` produce frames idénticos con `time` distinto.
- [x] 45.2. Test de píxeles: `highContrast` usa el path plano completo (piso/techo planos, pared plana, sin niebla, sin cáusticas).
- [x] 45.3. Correr tests de HUD/menús y verificar sin regresiones.

## TASK-046 (REQ-046): Presupuesto de render y regresión cero

- [x] 46.1. Test con ctx espía: sin `getImageData`/`filter`/`shadowBlur` en `drawWorld`; drawImage por columna de pared <= 3; piso/techo <= h/2 draw calls.
- [x] 46.2. Suite completa, `typecheck`, `lint`, `format`, `build` en 0.
- [x] 46.3. Verificación en partida real (DevTools): fps promedio >= 100 con atmósfera activa; capturas antes/después.
