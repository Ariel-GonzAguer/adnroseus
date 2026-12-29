# Requirements — Rediseño visual abisal

## Requirements

### REQ-023 - Sistema de diseño abisal

Tokens de diseño únicos para todo el juego, definidos en `index.css` con `@theme` de
Tailwind v4 y consumidos por UI y motor.

**Acceptance criteria**:

- [ ] Paleta definida en tokens: abyss (fondos azul-negro), sanguis (rosa/crimson acento agresivo), bio (cian bioluminiscente). Sin zinc genérico en superficies visibles.
- [ ] Tipografía display pixel self-hosted (subset pequeño) para título/encabezados; fuente del sistema para cuerpo. Sin CDN en runtime (compatible con SW offline).
- [ ] Textura CRT: scanlines sutiles como capa reutilizable, desactivada en `reduce-motion` y ajustada en `high-contrast`.
- [ ] `pnpm build` incluye la fuente en `dist`; el SW offline sirve la UI sin red.

### REQ-024 - Menús y landing abisales

StartMenu, PauseMenu, GameOverMenu, SettingsMenu y Leaderboard con la identidad visual.

**Acceptance criteria**:

- [ ] StartMenu como landing: título adnroseus en tipografía pixel con glow sutil, tagline de la lore, botón primario sanguis, fondo ambiental con partículas bioluminiscentes flotando (canvas/CSS, respetando reduce-motion).
- [ ] Diálogos con bordes orgánicos (membrana), no cards rectangulares planas; jerarquía clara entre primario/secundario.
- [ ] Todos los menús mantienen focus trap, ARIA, teclado y labels; tests actualizados siguen verdes (adaptados al nuevo copy/estructura).
- [ ] Sin imágenes raster decorativas pesadas (>100 KB) salvo sprites de REQ-027.

### REQ-025 - HUD abisal

HUD sobre el canvas con los mismos tokens.

**Acceptance criteria**:

- [ ] Vida/ammo/score/wave e indicador de mutación con jerarquía visual clara, acentos sanguis para daño/mutación y bio para información estable.
- [ ] Legible sobre el canvas en desktop y móvil; contraste AA verificado; tests del HUD actualizados.

### REQ-026 - Motor abisal

Paleta y texturas del raycaster alineadas al mundo visual.

**Acceptance criteria**:

- [ ] Cielo/paredes/piso en gama abisal con variación procedural (roca con vetas bioluminiscentes), sin gris/rojo genérico de Doom.
- [ ] Arma/vista en primera persona coherente (tonos fríos con acento sanguis al disparar).
- [ ] Colisiones, IA y gameplay sin cambios de comportamiento; tests de render existentes adaptados sin perder cobertura.

### REQ-027 - Sprites de organismos (nano banana)

Enemigos como sprites generados con la tool generate_image (nano banana) y renderizados
como billboards en el raycaster.

**Acceptance criteria**:

- [ ] 2-3 sprites de organismos abisales translúcidos rosados (estética retro 90s, fondo transparente, máxima dimensión ≤ 512 px, peso ≤ 200 KB c/u) generados con generate_image y commiteados en `public/sprites/` o `src/assets/`.
- [ ] El raycaster renderiza los sprites como billboards con occlusión por paredes (al menos columnas con zbuffer existente); el tamaño escala con la distancia.
- [ ] Fallback procedural si la textura no carga; tests cubren la proyección de sprites.

### REQ-028 - Accesibilidad y calidad intactas

El rediseño no regresa accesibilidad ni calidad.

**Acceptance criteria**:

- [ ] `high-contrast` y `reduce-motion` verificados sobre la nueva paleta (tokens remapeados, sin animación ambiental con reduce-motion).
- [ ] Suite completa en verde, typecheck/lint/format/build en 0, auditoría WCAG de las pantallas rediseñadas sin hallazgos AA.

## Assumptions

- Los sprites generados por nano banana pueden requerir post-proceso (fondo transparente,
  resize); se hace localmente sin dependencias nuevas.
- La fuente pixel se descarga una vez (Google Fonts, OFL) y se commitea self-hosted.
- El gameplay (balance, IA, spawns) no cambia; solo presentación.

## Clarifications

- 2026-12-29: Dirección "abismo bioluminiscente" aprobada por Ariel para todo el juego
  (menús, HUD, motor y sprites). Sprites con nano banana indicado por Ariel.

## Change log

- 2026-12-29: Spec creada (REQ-023..028) tras cierre de Phase 5 y rename a adnroseus.
