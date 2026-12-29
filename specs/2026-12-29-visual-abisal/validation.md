# Validation — Rediseño visual abisal

## Automated checks

### VAL-030 (REQ-023) - Tokens y build

- [x] `@theme` con abyss/sanguis/bio en `index.css`; fuente en `dist` tras build; scanlines con variantes de accesibilidad

### VAL-031 (REQ-024) - Menús

- [x] Suite cubre menús rediseñados (ARIA/focus intactos); StartMenu con título pixel, tagline y fondo ambiental

### VAL-032 (REQ-025) - HUD

- [x] Tests del HUD en verde con la nueva estructura; contraste AA verificado

### VAL-033 (REQ-026) - Motor

- [x] Paleta abisal en render (cielo/paredes/piso/arma); tests de render adaptados en verde

### VAL-034 (REQ-027) - Sprites

- [x] Sprites commiteados (≤200 KB, fondo transparente); billboards con occlusión; tests de proyección en verde

### VAL-035 (REQ-028) - Calidad global

- [x] Suite 100% verde; typecheck/lint/format/build 0; high-contrast y reduce-motion verificados; sin hallazgos AA

## Manual checks

- [x] Captura del juego renderizado (desktop y móvil) revisada a tamaño real; el look es abisal y distinguible de Doom

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-030 | PASS      | `index.css` L5-18 tokens @theme; `.reduce-motion .scanlines::after { content: none; }` (L54-56); `sw.js` v2 precachea offline + woff2 + sprites; build 0 con `dist/fonts/` y `dist/sprites/` presentes (corrido por orquestador).                                                                                                                                                                                                  |
| VAL-031 | PASS      | `menus.tsx`: título `font-display` + glow sanguis, tagline, `AmbientBackground`. Captura `menu-final.png` (Chrome DevTools, `document.fonts.check` = true, glifos blocky 324px): título pixel con glow rosa, botón START sanguis, partículas cian. Woff2 latin real (12512 bytes, subset cyrillic-ext corregido).                                                                                                                  |
| VAL-032 | PASS      | `gameStore.ts`: `mutations` + `setMutations` con guard de fase; `engine.ts` `pushMutations()` (máx entre vivos, escribe solo si cambia); `GameCanvas.tsx` "Mut N" con `text-sanguis-400` + `data-testid="hud-mutations"` si N>0. `hud.test.tsx`: 2 casos nuevos. Suite 177/177 (orquestador).                                                                                                                                      |
| VAL-033 | PASS      | `render.ts` L114-124: cielo `0x04080f`, piso `0x0a1422`, paredes `0x16273d`/`0x1f3552`, vetas `0x1f6f8a` cada ~48 cols. Captura `ingame-final.png`: raycaster abisal, cero Doom. Gameplay intacto (engine.test cubre mutaciones/daño).                                                                                                                                                                                             |
| VAL-034 | PASS      | Sprites 256x256, fondo `rgba(0,0,0,0)` verificado por muestra (drifter 41 KB, spiker 90 KB); re-procesados con node (alpha=0 para familia magenta + RGB=0 en transparentes; ffmpeg colorkey dejaba RGB magenta residual). `render.test.ts` "RenderScene billboard path": RenderScene real + PNG reales vía loadImage, >200 px rosa y 0 px magenta en frame; fallback procedural cubierto. Occlusión zBuffer + slicing por columna. |
| VAL-035 | PASS      | Suite 177/177 en 23 archivos; typecheck/lint/format:check/build en 0 (corrido por orquestador 2026-12-29). High-contrast remapea tokens; reduce-motion desactiva scanlines. Decisión registrada: `text-zinc-100` como color de texto neutro (no superficie), ratio ~18:1 sobre abyss-950.                                                                                                                                          |

## Validation log

- 2026-12-29: Spec creada; sin validaciones ejecutadas todavía.
- 2026-12-29: Primer pase del validator (solo lectura): FAIL global. Hallazgo crítico: RGB magenta residual en PNG transparentes; además scanlines activas en reduce-motion, fuente subset equivocado (cyrillic-ext), indicador de mutación ausente (REQ-025), SW sin precache de identidad visual. Desviación: validator sin shell, checks corridos por el orquestador (precedente fases 2-5).
- 2026-12-29: Correcciones aplicadas (re-proceso de sprites vía node, `.reduce-motion .scanlines::after { content: none }`, woff2 latin real verificado en DevTools, indicador de mutación punta a punta, SW v2). Re-validación del validator: PASS con reservas (sin regresiones; reservas = checks de ejecución que el orquestador ya corrió con shell: suite 177/177, typecheck/lint/format/build 0, status/trace sin issues). Look abisal confirmado en capturas desktop y móvil; limitación declarada: ningún organismo en cuadro en las capturas (enemigos idle sin LOS), billboard cubierto por tests automatizados de píxeles.
