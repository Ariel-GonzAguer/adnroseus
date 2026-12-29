# Plan — Paredes con vida marina

## TASK-035 (REQ-035): Mapeo de textura por columna en el raycaster render

- [x] Extraer `wallX` (coordenada de impacto fraccional) desde `castRays` o calcularla en `RenderScene` desde el hit actual.
- [x] Función pura `wallSlice(texH, lineH, y0)` (o equivalente) que devuelva la franja fuente por columna, con repeat vertical y clamp; exportarla para tests.
- [x] En `drawWorld`: si hay textura disponible y no es high-contrast, dibujar por columna el slice del tile escalado a `lineH` (1 loop de segmentos verticales cuando `lineH > texH`).
- [x] Sombreado: overlay negro translúcido por columna con `alpha = 1 - shade`; `side === 1` con alpha adicional (equivalente al oscurecido actual).
- [x] Quitar las vetas planas cada 48 columnas (la bioluminiscencia vive en el tile).

## TASK-036 (REQ-036): Tile de vida marina + pipeline

- [x] Generar el tile con nano banana (prompt: arrecife abisal tileable, corales/anémonas bioluminiscentes, paleta abyss/sanguis).
- [x] `scripts/process-wall-reef.mjs`: resize a 256×256 y guardado en `public/sprites/wall-reef.png`.
- [x] Agregar `wall-reef` al `SPRITE_MANIFEST` y bump del cache del SW (`adn-shell-v4`).
- [x] Test de tileable: bordes izq/der y sup/inf continuos (diferencia media dentro de umbral).

## TASK-037 (REQ-037): Modo plano bajo high-contrast

- [x] Leer `useSettingsStore.getState().highContrast` en el render (o recibirlo por parámetro) y usar el path plano actual cuando esté activo.
- [x] Test de píxeles: con high-contrast, pared sin variación de textura y con los colores planos actuales.

## TASK-038 (REQ-038): Tests y verificación de presupuesto

- [x] Test con ctx espía: máximo 2 draw calls por columna en el path texturizado.
- [x] Test de píxeles: pared texturizada cercana muestra variación vertical; comparación con el render plano.
- [x] Suite completa + typecheck + lint + format + build en 0.
- [x] Verificación visual en partida real (captura con DevTools) y confirmación de Ariel.
