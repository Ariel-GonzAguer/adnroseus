# Componentes UI

Inventario completo de `src/ui/`: los componentes React que rodean el canvas de Phaser.
Los menús, el HUD y los diálogos son overlays accesibles sobre el juego; ningún componente
habla con Phaser directamente, salvo `GameCanvas` que lo instancia.

## 1. Resumen

La UI sigue el patrón container-presentational de facto: los componentes leen estado de los
stores con selectores por campo y escriben con acciones (`useXStore.getState().accion()`).
La lógica pura reutilizable vive fuera de los componentes (`ambientMotes.ts`, `playbackPolicy.ts`,
`FocusTrap.ts`) para mantenerlos fast-refresh friendly y testeables.

## 2. Componentes / Archivos / Servicios

| Componente | Ubicación | Props principales | Descripción |
|------------|-----------|-------------------|-------------|
| `App` | `src/App.tsx` | — | Raíz: enruta fases a menús/canvas, Escape global (bitácora → video gato → settings → pausa), auto-save en gameOver, snapshots al pausar, clases `high-contrast`/`reduce-motion`. |
| `GameCanvas` | `src/ui/GameCanvas.tsx` | — | Instancia Phaser (`GameScene`), `Scale.FIT`, pausa on blur, destroy en unmount. Renderiza `Hud` en el mismo archivo. |
| `Hud` | `src/ui/GameCanvas.tsx` | — | Vida, score, wave, mutaciones, ammo y medidor de estrés oceánico (pH/°C derivados de `oceanStress(wave)`). Mira decorativa, `aria-live` en vida crítica. |
| `StartMenu` | `src/ui/menus.tsx` | `onOpenSettings` | Menú principal: premisa, Start, Continuar (si hay snapshot), Ajustes, Cómo jugar, Leaderboard, Bitácoras, Videos, cheat `grl66`, contador de gatos, versión. |
| `PauseMenu` | `src/ui/menus.tsx` | `onOpenSettings` | Reanudar, Ajustes, Bitácoras, Menú principal. |
| `GameOverMenu` | `src/ui/menus.tsx` | `onOpenSettings` | Score/wave, lore de derrota, `InlineVideo` (acto 3), formulario de nombre con validación y envío remoto, Reintentar/Menú. |
| `Dialog` / `MenuPopover` | `src/ui/menus.tsx` (internos) | `title`, `labelledBy`, `wide`, `startAtTop`, `onClose` | Frame "membrana" compartido (radios orgánicos por PRODUCT.md), focus trap, `role="dialog"`. Popover = segundo diálogo cerrable con Escape. |
| `SettingsMenu` | `src/ui/SettingsMenu.tsx` | `onClose` | Checkbox reduce-motion, checkbox contraste alto, slider de sensibilidad (0.5-2) con `<output>`. |
| `Leaderboard` | `src/ui/Leaderboard.tsx` | — | Top 10: remoto si PocketBase está configurado, local como fallback. `<ol>` semántica, fuente con `aria-live`. |
| `VideoPlayer` | `src/ui/VideoPlayer.tsx` | `clips`, `onClose`, `onClipWatched?`, `showHint?` | Player full-screen accesible para intro/videos: playback manual bajo reduce-motion/touch, Skip por clip, fallback si falta el archivo. |
| `InlineVideo` | `src/ui/InlineVideo.tsx` | `src`, `title`, `id` | Video embebido en game-over: autoplay con sonido → retry muted; nunca autoplay con reduce-motion. |
| `ClimateLogDialog` | `src/ui/ClimateLogDialog.tsx` | — | Diálogo de bitácora recogida: datos en `<dl>`, link a la fuente. Exporta `ClimateLogsButton` (progreso n/total) y `ClimateLogsList` (lista con panel inline expandible). |
| `CatVideoDialog` | `src/ui/CatVideoDialog.tsx` | — | Aviso del pickup secreto. Cerrar reanuda el juego. |
| `TouchControls` | `src/ui/TouchControls.tsx` | — | Joystick virtual + botón FIRE + zona de giro; visible solo en coarse-pointer. Escribe en `externalInput`. |
| `VersionBanner` | `src/ui/VersionBanner.tsx` | — | Banner de nueva versión (fuera de `playing`); "Recargar" activa el SW waiting. |
| `ServiceWorkerRegister` | `src/ui/ServiceWorkerRegister.tsx` | — | Registra `/sw.js` solo en producción; marca update-available cuando un worker queda waiting. No renderiza nada. |
| `AmbientBackground` | `src/ui/AmbientBackground.tsx` | — | Canvas de motas bioluminiscentes para menús; frame estático con reduce-motion, pausa con tab oculto. |
| `useFocusTrap` | `src/ui/FocusTrap.ts` | `active: boolean` → `ref` | Hook: cicla Tab dentro del contenedor, enfoca el primer focusable, restaura foco previo. |
| `manualPlayback` | `src/ui/playbackPolicy.ts` | — | Helper: no autoplay si reduce-motion o `pointer: coarse`. |
| `ambientMotes` | `src/ui/ambientMotes.ts` | — | Lógica pura de partículas (`createMotes`, `stepMotes`, `drawFrame`), separada del componente. |

## 3. Conexiones

```
App ──renderiza según fase──→ GameCanvas / StartMenu / PauseMenu / GameOverMenu
 │                              │            │            │
 │                              │            │            └─ InlineVideo, form → scoresStore
 │                              │            └─ Leaderboard, ClimateLogsList
 │                              └─ Hud ← gameStore + game/climate
 ├─ VideoPlayer (intro) ← content/lore
 ├─ SettingsMenu → settingsStore
 ├─ ClimateLogDialog → climateStore
 ├─ CatVideoDialog → catVideoStore
 ├─ TouchControls ──externalInput──→ GameScene (Phaser)
 └─ VersionBanner ↔ versionStore + SW
```

Reglas de conexión:

- Todos los diálogos usan `useFocusTrap`; hay un solo trap por capa (el detalle de bitácoras
  es panel inline, no diálogo anidado: bug de teclado documentado).
- Los overlays de lectura (`ClimateLogDialog`, `CatVideoDialog`) llaman
  `gameStore.setReadingLog(false)` al cerrar para reanudar el motor.
- `TouchControls` nunca escribe en stores: su canal es el objeto `externalInput` compartido
  con la escena.

## 4. Decisiones y convenciones

- **Copy en español, comentarios técnicos en inglés**: los strings visibles del juego están
  en español (coherente con la audiencia definida en PRODUCT.md).
- **Frames "membrana"**: `membraneFrame` en `menus.tsx` define los radios orgánicos de todos
  los diálogos; no hay cards rectangulares (decisión visual de PRODUCT.md).
- **Long popovers**: los popovers largos (Cómo jugar, Bitácoras) usan `startAtTop` para
  abrirse scrolleados arriba, no en el botón Cerrar.
- **Safe areas**: HUD y controles táctiles respetan `safe-area-inset` para móviles con notch.

## 5. Problemas comunes

- **Diálogos anidados roban el teclado**: es el bug que motivó que el secreto del gato abra
  un aviso sin reproductor dentro del juego; ver [Troubleshooting](../deployment/troubleshooting.md).
- **Popover se abre scrolleado al final**: usar `startAtTop` en el popover nuevo.

## Referencias

- [Accesibilidad](accessibility.md)
- [Arquitectura](../architecture/overview.md)
- [Cinemática de intro](../features/intro-cinematic.md)
- Archivos fuente: `src/ui/menus.tsx`, `src/ui/GameCanvas.tsx`, `src/ui/VideoPlayer.tsx`, `src/App.tsx`
