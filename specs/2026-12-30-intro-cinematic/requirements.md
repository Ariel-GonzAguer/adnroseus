# Requirements

## Scope

Phase 6 del roadmap: la intro cinematic y la narrativa en video de `adnroseus`.

- Videos 1 y 2 (`public/videos/1.mp4`, `2.mp4`), seguidos, al presionar Start en el menú principal, cada uno con botón Saltar. Después arranca la partida.
- Video 3 (`public/videos/3.mp4`) al perder la partida (game over), con botón Saltar, antes del menú de game over.
- Nueva opción en el menú principal: "Videos", para reproducir los 3 clips a demanda.
- Video del gato (`public/videos/cat.mp4`), encontrable en el mapa como las bitácoras: pickup con dialog reproductor, guardado por navegador (localStorage) y listado en un popover desde el menú principal. Conecta con el gato de curación y el contador "Gatos encontrados".
- Easter egg desktop: escribir `grl66` en el menú principal aplica +60% de vida para la próxima partida (maxLife 160). Solo desktop (sin teclado físico en móvil).
- Menú principal centrado: todo el texto y los botones centrados (desktop incluido).
- Reduce-motion: no reproduce videos automáticamente; muestra el script de la intro como texto y botones de reproducción manual.
- Degrada con gracia: si un video falta o falla, el flujo sigue sin bloquear (salto directo a la partida / al menú de game over / al siguiente clip).

Fuera de alcance: modificar los mp4 existentes, generar `cat.mp4` (lo produce Ariel con SandBase), cambiar el gameplay del gato de curación, migraciones de PocketBase.

## Requirements

### REQ-001 — Intro en Start: videos 1 y 2 seguidos, con salto por video

Al presionar Start (o Reintentar en game over) desde desktop, el juego entra en una fase `intro` antes de `playing`: reproduce `1.mp4` y luego `2.mp4`, a pantalla completa sobre fondo negro, cada uno con botón "Saltar" visible y accesible (focus atrapado en el reproductor). Saltar avanza al siguiente clip; saltar el último arranca la partida. Al terminar el último clip la partida arranca sola. El reproductor muestra el título del acto en curso ("Acto I — El vent", "Acto II — Invasión marina") tomado de `src/content/lore.ts`. En móvil, la intro es manual: pantalla con el texto del acto y botón "Ver video" (autoplay bloqueado); cada video tiene su botón Saltar.

**Acceptance criteria**:

- [x] Start/Reintentar desde desktop lleva a `intro` y reproduce 1.mp4 seguido de 2.mp4 sin volver al menú entre clips.
- [x] El botón "Saltar" está visible durante toda la reproducción, es operable por teclado (Enter/Espacio) y su foco queda atrapado en el reproductor.
- [x] Saltar en el clip 1 avanza al clip 2; saltar o terminar el clip 2 cambia a `playing` con partida nueva.
- [x] Cada clip muestra su título de acto; en móvil no hay autoplay y se ofrece reproducción manual con Saltar.
- [x] Si un archivo falta o da error de carga, se salta ese clip sin bloquear (1 falla → 2 → partida).

### REQ-002 — Video 3 en game over con salto

Al morir el jugador (`gameOver`), antes de mostrar el menú de game over se reproduce `3.mp4` con el mismo reproductor y botón "Saltar". Saltar o terminar lleva al menú de game over (con el score y el flujo de envío intactos). Reduce-motion en desktop no lo reproduce automáticamente: muestra pantalla con el texto del acto y botones "Ver video" / "Saltar".

**Acceptance criteria**:

- [x] La muerte conduce a la reproducción de 3.mp4 con botón "Saltar" accesible y foco atrapado.
- [x] Saltar o el fin del clip lleva al menú de game over sin perder score/wave ni el estado del envío remoto (guard `recordedRun` verificado).
- [x] Con reduce-motion, 3.mp4 no arranca solo: pantalla de texto con reproducción manual y Saltar.
- [x] Si 3.mp4 falta o falla, el menú de game over aparece sin bloqueo.

### REQ-003 — Sección "Videos" en el menú principal

El menú principal agrega una opción "Videos" (patrón MenuPopover existente) que lista los 3 actos con botón de reproducción por clip y estado de "ya visto" (localStorage). Reproducir un clip desde aquí usa el reproductor full-screen con Saltar y al cerrar devuelve el foco al popover. Reduce-motion aplica igual: solo reproducción manual explícita.

**Acceptance criteria**:

- [x] El menú principal muestra "Videos" junto a Leaderboard y Bitácoras, operable por teclado.
- [x] El popover lista los 3 actos, cada uno con botón Ver; reproducir abre el reproductor con Saltar y al terminar/saltar vuelve al popover.
- [x] Cada clip visto queda marcado en localStorage y el listado refleja el estado al reabrir.
- [x] El video del gato no aparece en el listado hasta que el jugador lo encuentre en una partida (después queda siempre listado, con su estado visto).
- [x] La opción funciona igual en móvil (reproducción manual por diseño).

### REQ-004 — Video del gato: pickup coleccionable como las bitácoras

Un pickup nuevo tipo "video de gato" aparece en el mapa (mismo patrón que las bitácoras en `src/game/pickup.ts`, un solo pickup por partida). Al contacto se abre un dialog con reproductor de `cat.mp4`, botón Cerrar y foco atrapado (el motor ya congela con `readingLog`). Tras verlo se marca como visto en localStorage y suma al contador "Gatos encontrados" de la landing. En el menú principal, el popover "Videos" (REQ-003) lista el video del gato **solo después de haberlo encontrado** (pickup tocado en cualquier partida): antes de eso no aparece en el listado, como los secretos que se descubren jugando. Si `cat.mp4` falta, el dialog muestra el texto narrativo del gato sin video, sin romper la partida.

**Acceptance criteria**:

- [x] Existe un pickup de data pad naranja localizable en el mapa; al contacto se abre el aviso con foco atrapado y el juego congelado.
- [x] Cerrar el aviso (botón o Escape) reanuda la partida y marca el video como descubierto en localStorage (persiste entre sesiones).
- [x] Descubrir el secreto suma al contador "Gatos encontrados" de la landing; el popover "Videos" muestra el video del gato solo si ya fue encontrado y su estado visto.
- [x] Sin `cat.mp4`, el aviso del pickup funciona igual y el reproductor del popover muestra el mensaje de no disponible, sin errores en consola.

### REQ-005 — Narrativa del gato coherente con el lore

El video y su copy conectan al gato con la historia: un gato que vivió con los investigadores del laboratorio abisal (la colonia, las bitácoras). Texto breve, emotivo, sin tono de agente ni referencias a código: documento del mundo. Los textos viven en `src/content/lore.ts` junto al resto del lore.

**Acceptance criteria**:

- [x] Existe copy narrativo del gato en `src/content/lore.ts` (`catVideoTitle`, `catVideoNotice` con título y texto del aviso), en voz de documento del mundo.
- [x] El copy no contiene reglas de agente, nombres de archivos ni tono de culpa; pasa la lista negra de tono (test en lore.test.ts).
- [x] El aviso del pickup muestra ese copy junto al título del video.

### REQ-006 — Easter egg desktop: cheat `grl66` (+60% vida)

En el menú principal, en desktop con teclado físico, escribir la secuencia `g r l 6 6` aplica un cheat para la próxima partida: maxLife 160 (60% más sobre 100). Sin persistencia entre sesiones (se limpia al recargar); feedback visual breve en el menú ("Vida reforzada para la próxima partida"). No se anuncia en la UI normal (es un easter egg); Escape o perder foco no lo activa por accidente. En móvil no hay disparador.

**Acceptance criteria**:

- [x] Escribir `grl66` en el menú principal (desktop) activa el cheat y muestra el feedback una vez por activación.
- [x] La partida siguiente arranca con maxLife 160 y vida 160; una partida terminada o el menú tras jugar no conserva el cheat si recargó la página.
- [x] El buffer de tipeo no interfiere con la navegación del menú (Tab/Enter/Escape) ni captura teclas de otros atajos.
- [x] La suite de tests cubre el buffer de teclas y el cálculo de vida.

### REQ-007 — Menú principal centrado

Todo el texto y los botones del menú principal quedan centrados (verticalmente apilados y centrados horizontalmente), también en desktop (hoy está alineado a la izquierda en `lg:`). El resto de los menús no cambia.

**Acceptance criteria**:

- [x] En el menú principal, título, copy, botones, contador de gatos y footer quedan centrados horizontalmente en todas las resoluciones (móvil y desktop).
- [x] La jerarquía y el orden de los elementos no cambian; solo la alineación.
- [x] El resto de los menús (pausa, game over, settings) mantiene su alineación actual.

### REQ-008 — Botón "Cómo jugar" con instrucciones y límites

El menú principal agrega un botón "Cómo jugar" que abre un popover (patrón MenuPopover) con: objetivo del juego, controles de desktop y móvil, qué hay en el mapa (gato de curación, bitácoras, puntería precisa) y los límites del leaderboard (5 scores por minuto, nombre de 2 a 30 caracteres, top de 10 posiciones, comportamiento si el servidor pide espera). Cerrable con Escape o Cerrar, foco atrapado.

**Acceptance criteria**:

- [x] El menú principal muestra "Cómo jugar" entre las acciones, operable por teclado.
- [x] El popover explica objetivo, controles, elementos del mapa (gato, bitácoras, cajas de balas) y los límites del leaderboard en texto claro para el jugador.
- [x] Cierra con Escape o el botón Cerrar y devuelve el foco al menú; el popover abre arriba (startAtTop).

## Assumptions

- El reproductor es un componente React nuevo (`src/ui/VideoPlayer.tsx`) con `<video>` nativo; sin libs nuevas. `playsInline` para móvil, `preload="metadata"`.
- La fase `intro` se agrega a `GamePhase` con transiciones `menu→intro→playing` e `intro→menu` (Escape). El motor ya congela fuera de `playing`, así que no requiere cambios del raycaster.
- El audio de los mp4 se respeta; el juego no agrega audio propio.
- "Ya visto" de clips y video del gato en localStorage con claves del proyecto (`adnroseus.*`, patrón `readLogs`/`catCounter`).
- Los títulos de acto salen de `src/content/lore.ts` (actos del `premiseLong`).
- El cheat se detecta en `StartMenu` con un `keydown` listener propio (buffer rotante de 5 chars); solo aplica si `matchMedia("(pointer: fine)")` y no-touch, para no dispararlo en móvil.
- `cat.mp4` usará el mismo formato que los otros clips (864x496, 24 fps); el reproductor no depende del tamaño exacto (object-fit contain).
- El gato de curación del gameplay (Phase 8) queda intacto; el video es la "historia" detrás del gato.

## Open questions

- ¿El video del gato aparece en todas las partidas o solo a partir de cierta oleada? (Assumption: aparece siempre, es un solo pickup.)

## Clarifications

- BLOCKING resuelto: quién genera `cat.mp4` → Ariel con SandBase; el spec deja el slot y el fallback listos.
- BLOCKING resuelto: easter egg → cheat `grl66` en desktop con +60% de vida (maxLife 160), sin persistencia.
- BLOCKING resuelto: disparo de la intro → videos 1 y 2 al presionar Start; video 3 al perder la partida; cada video con Saltar propio.
- IMPORTANT resuelto: autoplay en móvil está bloqueado por los navegadores → intro manual en touch (texto + botón Ver video).
- IMPORTANT resuelto: centro del menú principal pedido por Ariel como requisito propio (REQ-007).

## Change log

- 2026-12-31 (corrección post-validación): TASK-004.4 declaraba tests de UI del popover "Videos" que no se implementaron; el test real cubre el servicio `seenVideos`. Corrección registrada, no invalida REQ-003 (la funcionalidad está cubierta por VAL-007 por código). Queda pendiente el test de UI para una pasada posterior.
- 2026-12-31 (desvío corregido): REQ-005 pedía el copy del gato en `lore.ts`; movido como `catVideoNotice` con test de tono. VAL-008 re-validado PASS.
- 2026-12-31 (bug corregido): re-entrar a `gameOver` desde el intro re-corria el auto-save y duplicaba la entrada local + reseteaba remoteStatus. Fix: guard `recordedRun` en el store, verificado en VAL-006 PASS.
- 2026-12-31 (alcance añadido por Ariel): pickup de caja de balas (spawn cada 20 s, cap 6, +30 balas) y popover Cómo jugar que abre arriba (startAtTop). Cubiertos por VAL-012 y tests de ammo.

## Decisions

- Reproductor único `VideoPlayer` para intro, game over, popover y pickup: una sola implementación accesible (focus trap, Saltar, títulos de acto).
- Fase `intro` explícita en el store en vez de un estado local del menú: las transiciones quedan validadas en `gameStore.ts` y el motor congela solo.
- El video del gato reutiliza el patrón de bitácoras (pickup + dialog + localStorage) para no inventar un segundo sistema de coleccionables.
- Cheat desktop-only: en móvil no hay teclado físico y agregar botón escondido complica la UI sin valor clásico.
- Centrar el menú completo, no solo botones: el pedido de Ariel es la composición entera.

## Context

- Videos: 3 clips de 15 s (Acto I, II, III), 864x496, 24 fps, 361 frames, audio aac. El 3 tiene el título corregido "AMENAZA TERRESTRE / Acto III".
- Reduce-motion es un ajuste existente (`settingsStore`) y el juego ya respeta el patrón `reduce-motion` en la clase del root.
- Los menús son dialogs con focus trap (`useFocusTrap`); el nuevo reproductor debe seguir ese patrón (rol dialog, aria-modal, Escape).
- Sin subagentes para esta feature (Ariel prefiere validación directa).
- Suite actual: 362 tests, typecheck/lint/format/build en verde.
