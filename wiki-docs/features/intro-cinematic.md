# Cinemática de intro y videos

La narrativa audiovisual del juego: cinemática de tres actos al iniciar, video embebido en la
pantalla de score, popover "Videos" con progreso persistido y un video secreto desbloqueable
encontrando un pickup oculto en el mapa.

## ¿Qué es y por qué está aquí?

Espec `2026-30-intro-cinematic` (fase 6 del roadmap): contar el origen de _sanguis roseus_
(chimenea hidrotermal → invasión del arrecife → amenaza terrestre) antes de jugar, con videos
generados por Ariel con SandBase (3 clips de hasta 15 s, 864x496, 24 fps). Los actos 1 y 2
reproducen al Start; el acto 3, que narra la derrota, vive embebido en la pantalla de score.
El video secreto del gato (REQ-004/005) es un easter egg con pickup propio.

## Cómo funciona (flujo técnico)

### Intro al Start

```
StartMenu: "Start"
        │ gameStore.playIntro("start")   → phase: menu → intro
        ▼
App renderiza <VideoPlayer clips={startClips()} />   (actos 1 y 2)
        │ reduce-motion o touch → reproducción manual ("Ver video" / "Saltar")
        │ falta un archivo → tarjeta de texto con el título del acto
        ▼
Skip o fin del último clip
        │ onClipWatched(id) → markClipSeen(id)   (persistencia por navegador)
        │ gameStore.finishIntro()                → intro → playing
```

Con Escape durante la intro: `abortIntro()` vuelve al menú (y snapshottea la run si venía de
una partida, modo `start`).

### Game over

La muerte va directo a la pantalla de score; el acto 3 no se reproduce full-screen: vive como
`<InlineVideo>` embebido entre el texto de derrota y el formulario de nombre, con autoplay y
sonido, fallback muted si el navegador lo bloquea, y nunca autoplay bajo reduce-motion.

### Secreto del gato

```
GameScene: contacto con el data pad naranja (sprite cat-log.png)
        │ useCatVideoStore.getState().discover()
        │   ├─ markClipSeen(CAT_VIDEO_ID)     → desbloquea en el popover Videos
        │   ├─ rememberCatRescued()           → contador persistente de gatos
        │   └─ open = true                    → aviso estilo bitácora (SIN reproductor:
        │                                        diálogos anidados roban el teclado)
        ▼
CatVideoDialog → cerrar → setReadingLog(false) → el juego reanuda
```

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---------|---------------------------|
| `src/ui/VideoPlayer.tsx` | Player full-screen único para intro/popover/preview: focus trap, Skip por clip, playback manual, fallback por archivo faltante. |
| `src/ui/InlineVideo.tsx` | Video embebido en game-over con política de autoplay propia. |
| `src/ui/playbackPolicy.ts` | `manualPlayback()`: reduce-motion o pointer coarse → sin autoplay. |
| `src/content/lore.ts` | `introClips` (3 actos con `id`/`src`/`title`), `startClips()` (filtra el acto 3), `catVideoTitle`, `catVideoNotice`. |
| `src/stores/gameStore.ts` | `introMode: "start" \| "gameover"`, `playIntro`, `finishIntro`, `abortIntro`. |
| `src/stores/catVideoStore.ts` | `discovered` (persistido), `discover()`, `close()`. |
| `src/services/seenVideos.ts` | Persistencia de vistos/desbloqueados (`adnroseus.seenVideos`), `CAT_VIDEO_ID = "cat-video"`. |
| `src/game/pickup.ts` + `engine.ts` | Spawn del data pad una vez por run hasta encontrarlo. |
| `public/videos/{1,2,3,cat}.mp4` | Clips (viajan en el bundle; precacheados los sprites asociados). |

## API / Interfaz pública

```tsx
// src/ui/VideoPlayer.tsx (props reales)
<VideoPlayer
  clips={clips}            // readonly PlayerClip[]: { id, src, title } (requerido)
  onClose={done}           // () => void (requerido)
  onClipWatched={markSeen} // (id: string) => void (opcional)
  showHint={text}          // string | null (opcional, narrativa del gato)
/>
```

| Prop | Tipo | Requerido | Descripción |
|------|------|-----------|-------------|
| `clips` | `readonly PlayerClip[]` | Sí | Clips en orden; los archivos faltantes se saltan. |
| `onClose` | `() => void` | Sí | Llamado al terminar la secuencia o descartarla. |
| `onClipWatched` | `(id: string) => void` | No | Por clip visto (completo o saltado), una sola vez. |
| `showHint` | `string \| null` | No | Línea narrativa bajo el título (video del gato). |

## Dependencias externas

Ninguna fuera de React: el player usa `<video>` nativo con `playsInline` y la política de
playback propia (`playbackPolicy.ts`). Los videos se sirven same-origin bajo `/videos` con
CSP `media-src 'self'`.

## Limitaciones y consideraciones

- **Touch y reduce-motion no tienen autoplay**: es política deliberada (los navegadores
  móviles bloquean autoplay con sonido); el player ofrece botones explícitos.
- **No hay reproductor dentro del aviso del gato**: por el bug de teclado con diálogos
  anidados; el video se ve desde el popover "Videos" del menú.
- **Fallback por archivo faltante**: si un clip no carga, se muestra una tarjeta de texto con
  el título del acto; el juego nunca se traba.
- **Progreso por navegador**: el estado visto/desbloqueado vive en localStorage, no hay
  cuenta de usuario.

## Referencias

- [Componentes UI](../components/overview.md)
- [Accesibilidad](../components/accessibility.md)
- [Motor del juego](../engine/overview.md) (pickups)
- Guion de los actos: `src/content/lore.ts` (`premiseLong`), `lore/historia.md`
- Archivos fuente: `src/ui/VideoPlayer.tsx`, `src/ui/InlineVideo.tsx`, `src/content/lore.ts`, `src/stores/catVideoStore.ts`
