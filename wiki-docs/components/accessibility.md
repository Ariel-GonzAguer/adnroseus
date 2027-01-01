# Accesibilidad

La accesibilidad es requisito de producto, no un añadido: adnroseus apunta a WCAG 2.2 AA en
toda la UI, con preferencias persistidas que afectan también al motor y al reproductor de
video.

## 1. Resumen

Tres preferencias controlan la experiencia (`useSettingsStore`, persistidas en
`adnroseus-settings`):

| Preferencia | Default | Efecto |
|-------------|---------|--------|
| `reduceMotion` | `matchMedia("(prefers-reduced-motion: reduce)")` | Sin autoplay de videos, sin animaciones ambientales (frame estático), sin shake/feedback animado del motor. |
| `highContrast` | `false` | Clase `high-contrast` en la raíz remapea los tokens de color a valores más brillantes; el motor mantiene paredes legibles. |
| `sensitivity` | `1` | Sensibilidad de mouse look, clampeada a 0.5-2. |

Ambas clases se aplican como clases CSS en el `<main>` de `App.tsx` (`high-contrast`,
`reduce-motion`), que los tokens de Tailwind y el motor leen.

## 2. Componentes / Archivos / Servicios

| Mecanismo | Ubicación | Descripción |
|-----------|-----------|-------------|
| Focus trap | `src/ui/FocusTrap.ts` | Hook `useFocusTrap(active)`: cicla Tab, enfoca el primer focusable al abrir, restaura el foco previo al cerrar. Usado en todos los diálogos. |
| Diálogos accesibles | `src/ui/menus.tsx`, `SettingsMenu.tsx`, `ClimateLogDialog.tsx`, `CatVideoDialog.tsx`, `VideoPlayer.tsx` | `role="dialog"` + `aria-modal="true"` + `aria-labelledby`, headings, cierre con Escape. |
| `aria-live` | `Hud`, `Leaderboard`, `GameOverMenu`, `VersionBanner` | Vida crítica (`assertive`), fuente del leaderboard, estado de envío del score (`role="alert"`), banner de versión. |
| Contraste AA | Tokens de `src/index.css` | `focus-visible:outline-2` en todos los botones/links, labels con `htmlFor`/`sr-only`. |
| Medidor de estrés | `Hud` | Texto + valores numéricos (pH, °C), nunca solo color. |
| Playback manual | `src/ui/playbackPolicy.ts` | `manualPlayback()` devuelve true con reduce-motion o pointer coarse; `VideoPlayer` muestra "Ver video"/"Saltar" en vez de autoplay. |
| Motor accesible | `src/game/atmosphere.ts`, `combatFeedback.ts`, `render.ts` | Efectos animados se congelan con `reduceMotion`; camino de alto contraste con look plano legible. |
| Safe areas | HUD y `TouchControls` | `safe-area-inset` para móviles con notch. |

## 3. Relación con otros dominios

- Con el motor: `GameScene` y `RenderScene` leen `reduceMotion` de `settingsStore` para
  congelar cáusticas, nieve marina, burbujas, sway de kelp y feedback de daño.
- Con el video: `VideoPlayer` e `InlineVideo` re-evalúan `manualPlayback()` por clip, así el
  ajuste puede cambiarse entre clips o entre aperturas del diálogo.
- Con el proceso: cada fase del roadmap tenía "accesibilidad intacta" como criterio; la
  auditoría WCAG 2.2 AA fue cierre de la fase 3 (`specs/2026-12-28-ui-accesibilidad-movil/`).

## 4. Decisiones y convenciones

- **Un solo focus trap por capa**: anidar diálogos rompió el teclado en el pasado (el detalle
  de bitácoras es un panel inline dentro del mismo diálogo, no un diálogo anidado).
- **Reduce-motion inicial desde el SO**: la preferencia inicial respeta
  `prefers-reduced-motion` del sistema, luego el jugador la controla manualmente.
- **El color nunca es el único canal**: estado de vida, medidor de estrés y feedback de
  combate acompañan el color con texto, barras o marcadores.
- **Navegación por teclado completa**: Escape tiene una jerarquía definida en `App.tsx`
  (cierra bitácora → video del gato → settings → pausa/reanuda → aborta intro).

## 5. Problemas comunes

- **Un diálogo no atrapa el foco**: verificar que el componente use `useFocusTrap(true)` y
  que no haya dos traps activos en la misma capa.
- **Videos reproducen solos en móvil**: no es un bug: en touch no hay autoplay (los
  navegadores lo bloquean con sonido); el player muestra botones manuales.

## Referencias

- [Componentes UI](overview.md)
- [Cinemática de intro](../features/intro-cinematic.md)
- Archivos fuente: `src/ui/FocusTrap.ts`, `src/ui/playbackPolicy.ts`, `src/stores/settingsStore.ts`, `PRODUCT.md`
