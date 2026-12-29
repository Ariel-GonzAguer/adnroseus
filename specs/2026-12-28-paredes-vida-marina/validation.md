# Validation — Paredes con vida marina

## VAL-043 (REQ-035): Paredes texturizadas correctas — PASS

- [x] Test de píxeles: pared cercana con variación vertical dentro de la misma celda (`render.test.ts` "shows vertical texture variation on a close wall": variación de canal verde > 40 texturizado vs 0 plano).
- [x] Test unitario de `wallTexX`/`wallSegments`: franja correcta para wallX, clamp fuera de rango, repeat capped ("wallTexX / wallSegments", 3 casos).
- [x] Test de píxeles: `side === 1` más oscuro que `side === 0` a igual distancia (1.5 unidades, misma banda de pantalla): brillo medio side-1 < 0.9 × side-0. (Fix H2 del validator.)

## VAL-044 (REQ-036): Tile integrado al pipeline — PASS

- [x] `public/sprites/wall-reef.png` 256×256; test de continuidad de bordes (media de diferencia por canal < 40 en ambos ejes, tras cross-fade de `process-wall-reef.mjs`).
- [x] Manifest incluye `wall-reef` (`SPRITE_MANIFEST`, engine.ts); SW precachea el tile con cache `adn-shell-v4`.
- [x] Test: textura ausente → fallback plano sin errores ("keeps the flat path with no errors when the tile is missing").

## VAL-045 (REQ-037): High-contrast plano — PASS

- [x] Test de píxeles: con `textured: false`, la columna central muestra el color plano exacto (0x1f3552 sombreado, fórmula idéntica a la pre-Phase 9: `shade = max(0.15, 1 - dist/12)`), con vetas bioluminiscentes conservadas en el path plano. Verificación bit a bit representativa del color; el diff completo contra la base se lista en el change log del repositorio.
- [x] `engine.ts` pasa `textured: !useSettingsStore.getState().highContrast`.

## VAL-046 (REQ-038): Presupuesto de render — PASS

- [x] Test con ctx espía: solo segmentos de repeat en el path texturizado (≤ 3 drawImage por columna) y 0 overlays por columna (el sombreado vive en variantes cacheadas pre-oscurecidas). (Criterio ajustado por change log: hallazgo H1 del validator.)
- [x] Suite 207/207 en 25 archivos; typecheck, lint, format y build en 0 (ejecutados por el orquestador; el validator SDD corre sin shell, desviación registrada).
- [x] Partida real (DevTools, build de dev con HMR): capturas `.impeccable-shots/phase9-walls-2.png` (media distancia, arrecife legible sin costuras) y `phase9-walls-final.png` (cercana, pixel-art NN). FPS medidos en partida corriendo: 121 fps avg / p95 8.5 ms con textura vs 121 fps plano (monitor 120 Hz): sin degradación. Nota: mediciones tomadas en el menú de pausa (~50 fps por las partículas del menú) no son representativas y se descartaron.

## Validation log

- Ronda 1 (validator independiente, solo lectura): PARTIAL. Hallazgos:
  - H1 (AC REQ-038): cap de draw calls — resuelto con change log (sombra pre-horneada en cache: ≤ 3 drawImage/col, 0 fillRect) y test actualizado.
  - H2: falta test de píxeles side-darkening — resuelto (VAL-043 ítem 3).
  - H3: falta test de `wallX` — resuelto (`raycaster.test.ts` "computes wallX in [0,1)...").
  - H4 (nominal): `wallSlice` del plan se implementó como `wallTexX` + `wallSegments` — trazable por "(o equivalente)".
  - H5: encabezado duplicado en state.md — corregido.
- Ronda 2 (re-verificación del orquestador): fixes H1/H2/H3/H5 aplicados; suite 207/207, checks 0; fps verificados en partida real. 4/4 VAL PASS.
