# Plan

## TASK-029 (REQ-029) — Color de daño en organismos

- [x] 29.1. Función pura `damageColor(base, lifeFrac)` en `src/game/` con
      gradiente rosa → carmesí → rojo profundo, más tests (extremos y tramos).
- [x] 29.2. Caché de variantes tintadas por textura en `RenderScene`
      (etapas cuantizadas generadas con source-atop sobre un canvas
      offscreen, preservando alpha).
- [x] 29.3. `SpriteDraw` recibe `lifeFrac`; el engine lo calcula por
      organismo (`life` / `stats.life`); el fallback procedural usa
      `damageColor`.

## TASK-030 (REQ-030) — Flash de daño del jugador

- [x] 30.1. Función pura de feedback de daño (timer 500 ms, alpha con
      fundido, variante reduce-motion estática) con tests.
- [x] 30.2. `GameScene`: registrar el instante del daño en
      `updateContactDamage` y pintar el overlay rojo en `draw()`.

## TASK-031 (REQ-031) — Radar de proximidad

- [x] 31.1. Función pura `radarPoint(...)` (proyección relativa + rotación
      por dirección de vista + recorte al radio) con tests.
- [x] 31.2. `RenderScene.drawRadar()`: anillo bio, marcador central y puntos
      sanguis de organismos vivos dentro de 8 unidades; dibujado en
      `drawWorld`.

## TASK-032 (REQ-033) — Barra de vida sobre organismos

- [x] 32.1. Función pura de geometría de la barra (ancho = fracción de
      vida, posición sobre el billboard) con tests.
- [x] 32.2. Dibujar la barra en `drawWorld` tras cada organismo (ruta canvas
      y fallback), oculta cuando la pared tapa el organismo.

## TASK-033 (REQ-032) — Créditos y versión en la UI

- [x] 33.1. Footer en StartMenu: "creado por Gato Rojo Lab" con link a
      https://gatorojolab.com (`target="_blank"`, `rel="noreferrer"`).
- [x] 33.2. Versión `v{version}` visible en StartMenu y en el menú de pausa.
- [x] 33.3. Tests: presencia del crédito, del link y de la versión en ambos
      menús.

## TASK-034 (REQ-034) — Gato rojo de curación

- [x] 34.1. Sprite `red-cat.png` generado con nano banana (chroma-key
      transparente) en `public/sprites/`, precarga en manifest + SW.
- [x] 34.2. Lógica pura de pickup (aparición periódica y curación con tope)
      con tests; integrada en `GameScene`/engine.
- [x] 34.3. Render billboard del gato vía `SpriteDraw` (reutiliza tint cache
      sin lifeFrac).
