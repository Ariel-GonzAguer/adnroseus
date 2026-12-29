# Plan — Rediseño visual abisal

## TASK-023 (REQ-023) - Tokens y tipografía

- [x] 23.1 Definir `@theme` en `index.css`: colores abyss/sanguis/bio con escalas mínimas, remover zinc de superficies visibles.
- [x] 23.2 Descargar y self-hostear fuente pixel display (subset, OFL); `@font-face` + variables CSS; incluir en build.
- [x] 23.3 Capa de scanlines CRT reutilizable con variantes reduce-motion/high-contrast.

## TASK-024 (REQ-024) - Menús y landing

- [x] 24.1 Rediseñar StartMenu (título pixel + glow, tagline lore, botón primario sanguis, fondo con partículas bio que respete reduce-motion).
- [x] 24.2 Frame de diálogo orgánico (bordes membrana) para todos los overlays; aplicar a Pause/GameOver/Settings/Leaderboard.
- [x] 24.3 Actualizar tests de menús (copy/estructura) manteniendo cobertura ARIA/focus.

## TASK-025 (REQ-025) - HUD

- [x] 25.1 Rediseñar HUD con tokens (vida/ammo/score/wave/mutación), jerarquía y acentos por semántica.
- [x] 25.2 Actualizar tests del HUD; verificar contraste AA sobre el canvas.

## TASK-026 (REQ-026) - Motor

- [x] 26.1 Paleta abisal procedural para cielo/paredes/piso con vetas bio.
- [x] 26.2 Ajustar arma/disparo a la nueva paleta; adaptar tests de render.

## TASK-027 (REQ-027) - Sprites nano banana

- [x] 27.1 Generar 2-3 sprites de organismos con generate_image (prompt estilo retro 90s, fondo transparente, ≤512 px); post-proceso y commit en assets.
- [x] 27.2 Billboard rendering en el raycaster con occlusión por zbuffer; fallback procedural.
- [x] 27.3 Tests de proyección de sprites.

## TASK-028 (REQ-028) - Accesibilidad y calidad

- [x] 28.1 Verificar high-contrast/reduce-motion sobre la nueva UI; ajustar tokens si hace falta.
- [x] 28.2 Suite completa + typecheck/lint/format/build en 0; auditoría WCAG de pantallas rediseñadas.
