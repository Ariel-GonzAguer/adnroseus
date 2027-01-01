# Arquitectura

Resumen de la arquitectura de adnroseus: un juego FPS en canvas (Phaser 3) con UI React
alrededor, desacoplados por stores de Zustand y organizados en capas con separación estricta
entre código puro (testeable sin canvas) y código impuro (Phaser, DOM).

## 1. Resumen

adnroseus no usa router ni SSR: es una SPA de una sola pantalla donde la "navegación" es una
máquina de estados de fases de juego (`menu → intro → playing → paused → gameOver`). El motor
del juego (`src/game/`) es puro y framework-free en su mayoría; solo dos archivos tocan Phaser.
React renderiza menús, HUD y diálogos como overlays sobre el canvas. La comunicación entre
ambas capas fluye exclusivamente por stores de Zustand: el motor nunca toca estado de React
y React nunca llama al motor directamente.

Las capas, de adentro hacia afuera:

```
┌─────────────────────────────────────────────────────────────┐
│                        React UI (src/ui)                     │
│   menús, HUD, diálogos, touch controls, video player         │
├─────────────────────────────────────────────────────────────┤
│                   Stores Zustand (src/stores)                │
│   gameStore │ settingsStore │ scoresStore │ climate │ ...    │
├──────────────────────┬──────────────────────────────────────┤
│   Motor puro         │   Fachada Phaser (src/game)           │
│   raycaster, mapa,   │   engine.ts (GameScene)               │
│   organismos, clima, │   render.ts (RenderScene)             │
│   pickups, táctil    │                                       │
├──────────────────────┴──────────────────────────────────────┤
│           Lógica de dominio (src/logic)                      │
│   dna.ts (mutación) │ stats.ts (stats derivadas)             │
├─────────────────────────────────────────────────────────────┤
│            Servicios (src/services)                          │
│   pb.ts (PocketBase) │ savedRun │ readLogs │ catCounter      │
├─────────────────────────────────────────────────────────────┤
│            Contenido estático (src/content)                  │
│   lore │ climateLogs │ climateCopy (todo en el bundle)       │
└─────────────────────────────────────────────────────────────┘
```

Entry point: `index.html` → `src/main.tsx` → `src/App.tsx`.

## 2. Componentes / Archivos / Servicios

| Elemento | Ubicación | Descripción |
|----------|-----------|-------------|
| `main.tsx` | `src/main.tsx` | Monta `<App />` en StrictMode y registra el service worker (solo producción). |
| `App.tsx` | `src/App.tsx` | Componente raíz: enruta fases a menús/canvas, maneja Escape global, auto-save del score, snapshots de partida, clases `high-contrast`/`reduce-motion`. |
| `GameCanvas` | `src/ui/GameCanvas.tsx` | Único punto donde se instancia `new Phaser.Game`; montaje en `useEffect`, pausa on blur, destroy en unmount. |
| `GameScene` | `src/game/engine.ts` | Única clase Phaser del motor: orquesta preload/create/update, input, disparo, spawns. |
| `RenderScene` | `src/game/render.ts` | Dibuja el mundo 2.5D dentro de Phaser usando el raycaster; dueño de los objetos Phaser de render. |
| Stores | `src/stores/*` | 6 stores Zustand (ver [Data flow](data-flow.md) y [Componentes](../components/overview.md)). |
| Servicios | `src/services/*` | PocketBase, snapshots de partida y persistencia local (ver [PocketBase](../backend/pocketbase.md)). |
| Lógica | `src/logic/*` | ADN y stats: módulos puros sin dependencias (ver [Mutación de ADN](../features/dna-mutation.md)). |
| Contenido | `src/content/*` | Copy de lore, bitácoras climáticas y textos de game over; viaja en el bundle, sin fetch. |

## 3. Relación con otros dominios

La máquina de estados de fases es el corazón de la navegación. Las transiciones legales están
declaradas en `src/stores/gameStore.ts` (`TRANSITIONS`) y validadas por `canTransition`:

```
        ┌─────────┐   playIntro()   ┌────────┐
        │  menu   │────────────────→│ intro  │
        └─────────┘                 └────────┘
         │  ↑  ↑                    │    │
  start()│  │toMenu()    finishIntro()   │ abortIntro()
         │  │              ↓            │
         │  └──────────── playing ←─────┘
         │                 │  │
         │        pause()  │  │ gameOver()
         │                 ↓  │
         │              paused│
         │                 │  ↓
         └─────────────────┘ gameOver
              (toMenu)         │
                               │ Reintentar → playing
                               │ Menú       → menu
```

Reglas del flujo que conviene conocer:

- El motor congela su `update()` cuando `phase !== "playing"` o `readingLog === true`
  (hay un diálogo de bitácora o del video del gato abierto).
- El teclado de Phaser solo captura teclas en `playing` sin diálogos abiertos
  (`keyboardEnabled()` en `engine.ts`), para no robar teclas al input del leaderboard.
- `recordedRun` en `gameStore` evita grabar dos veces el mismo score cuando la pantalla
  de game over re-renderiza.

## 4. Decisiones y convenciones

- **Motor puro primero**: `raycaster.ts`, `organism.ts`, `climate.ts`, `atmosphere.ts`,
  `pickup.ts`, `touchInput.ts` no importan Phaser ni canvas. Solo `engine.ts` y `render.ts`
  lo hacen. Esto hace que la lógica sea testeable en Node/jsdom sin WebGL.
- **Arranque diferido de Phaser**: no hay `new Phaser.Game` en `src/game/`; vive en el
  `useEffect` de `GameCanvas.tsx`, con guard por ref para montarlo una sola vez y
  `game.destroy(true)` en cleanup.
- **`imageLoadType: "HTMLImageElement"`**: Phaser carga texturas por `<img>` en vez de
  XHR + blob URLs para cumplir la CSP estricta sin eximir `blob:` de `img-src`
  (ver [Seguridad](../security/implementation.md)).
- **`PlayerState` fuera del store**: la posición/dirección del jugador son datos de render
  de alta frecuencia; viven en `GameScene`, no en Zustand.
- **Un solo formato de estado**: cada store tiene una responsabilidad única y la persistencia
  local se delega en `src/services/` (salvo settings y scores, que usan el middleware
  `persist` de Zustand).
- **Contenido estático en el bundle**: lore y bitácoras no se descargan en runtime; el juego
  es 100% funcional sin red salvo leaderboard y guardado remoto.

## 5. Problemas comunes

Ver [Troubleshooting](../deployment/troubleshooting.md) para incidentes documentados
(CSP y texturas, robo de teclado por Phaser, diálogos anidados).

## Referencias

- [Data flow](data-flow.md)
- [Motor del juego](../engine/overview.md)
- [Componentes UI](../components/overview.md)
- Archivos fuente: `src/App.tsx`, `src/main.tsx`, `src/ui/GameCanvas.tsx`, `src/stores/gameStore.ts`
