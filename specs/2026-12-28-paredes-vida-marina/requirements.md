# Requirements — Paredes con vida marina

## Scope

Reemplazar las caras planas de roca abisal del raycaster por texturas de vida
marina (corales, anémonas, crecimiento bioluminiscente), generadas con nano
banana e integradas al pipeline de rendering existente, sin perder
rendimiento ni accesibilidad.

## Requirements

### REQ-035 — Texturizado de paredes en el raycaster

Las paredes del mundo se renderizan con una textura de vida marina en lugar
de colores planos: cada columna del raycaster muestrea la franja horizontal
correspondiente del tile (mapeo clásico por `wallX`), se escala a la altura
proyectada de la pared y repite verticalmente cuando la pared proyectada es
más alta que la textura. El sombreado por distancia y el oscurecido de las
caras laterales (`side === 1`) se conservan.

**Acceptance criteria**:

- [ ] Una pared cercana muestra variación de color vertical dentro de la misma columna de celdas (test de píxeles: la desviación de canal en una pared texturizada supera la del render plano actual).
- [ ] `wallSlice` (función pura) devuelve la franja fuente correcta para `wallX` en [0,1) y clampea fuera de rango.
- [ ] Las caras `side === 1` se ven más oscuras que las `side === 0` para la misma distancia (continuidad con el comportamiento actual).

### REQ-036 — Tile de vida marina: generación y pipeline

Un tile base de vida marina abisal (256×256, tileable vertical y
horizontalmente) se genera con nano banana, se procesa con el pipeline de
scripts existente (resize a 256×256; sin chroma-key porque es opaco) y se
integra como `public/sprites/wall-reef.png`: precacheado en `SPRITE_MANIFEST`
y en el service worker (nuevo cache versionado).

**Acceptance criteria**:

- [ ] `public/sprites/wall-reef.png` existe, mide 256×256 y sus bordes izq/der y sup/inf son continuos (test: diferencia de píxeles entre bordes dentro de umbral).
- [ ] El manifest de sprites y el cache del SW incluyen el tile (bump de versión de cache).
- [ ] Si la textura falta en runtime, el render cae al modo plano actual sin errores.

### REQ-037 — Accesibilidad: high-contrast mantiene paredes planas

Con el ajuste de contraste alto activo, las paredes se renderizan en modo
plano (colores sólidos con sombreado por distancia, como hoy) para máxima
legibilidad; la textura es un improvement visual, nunca información de juego.

**Acceptance criteria**:

- [ ] Con `highContrast: true`, el render de paredes no muestrea la textura (test de píxeles: pared plana, sin variación de textura).
- [ ] El modo plano se mantiene bit a bit igual al comportamiento pre-Phase 9 en high-contrast (mismos colores base y sombreado).

### REQ-038 — Rendimiento intacto

El texturizado no degrada el presupuesto de frame del render a 320 columnas:
las llamadas de dibujo por columna se limitan a una por columna más el
overlay de sombreado (sin work por píxel en el canvas principal), y la suite
de tests sigue en verde sin timeouts.

**Acceptance criteria**:

- [ ] El path texturizado hace como máximo 2 draw calls por columna (slice + overlay de sombreado), verificado por conteo en test con ctx espía.
- [ ] Suite completa, typecheck, lint y build en 0 errores.

## Assumptions

- Un solo tile base para todas las paredes; la variedad visual viene del
  sombreado por distancia, el oscurecido por side y las vetas
  bioluminiscentes que ya existen (las vetas planas actuales desaparecen: la
  bioluminiscencia pasa a vivir dentro del tile).
- Tile generado con `opencode/gemini-nano-banana-2.1` (el modelo 3 no
  funciona con esta API key) y procesado con un script análogo a
  `process-red-cat.mjs` (`process-wall-reef.mjs`).

## Open questions

- Si el primer tile no convence visualmente en partida, ¿se pide una segunda
  variante (por ejemplo, dos tiles alternados por celda)? Se decide viendo el
  resultado, no bloquea la implementación.

## Clarifications

- No quedaron hallazgos bloqueantes: el alcance (paredes planas → vida
  marina) fue pedido explícitamente por Ariel y el resto se resuelve con
  convenciones del repo (pipeline de sprites, modo high-contrast existente).

## Change log

- 2026-12-28 (post-aprobación, no material): REQ-038 AC-1 ajustado de
  "máximo 2 draw calls por columna (slice + overlay)" a "hasta 3 segmentos
  de repeat por columna y 0 overlays": el sombreado se hornea en variantes
  cacheadas del tile (1 drawImage por segmento, sin fillRect), por lo que el
  presupuesto total baja aunque el cap de repeat sea 3. Hallazgo H1 del
  validator; aprobación de Ariel pendiente al cierre de la validación.
  VALs afectados: ninguno invalidado (VAL-046 se ejecuta con el criterio
  nuevo).

## Decisions

- Mapeo de textura por columna (estilo Wolfenstein) sobre el canvas 2D del
  raycaster: reutiliza el pipeline de slices de sprites y evita reescribir el
  render a ImageData.
- Sombreado por distancia como overlay negro translúcido por columna
  (compatible con textura y con el modo plano).
- El tile es opaco: no requiere chroma-key, solo resize.

## Context

- Dirección visual: PRODUCT.md (abismo bioluminiscente); las paredes deben
  sentirse como un arrecife profundo vivo, sin dejar de leerse como muros
  sólidos del laberinto.
- Presupuesto de render: 320 columnas, un redraw por frame, 60 fps objetivo
  en desktop (documentado en `render.ts`).
