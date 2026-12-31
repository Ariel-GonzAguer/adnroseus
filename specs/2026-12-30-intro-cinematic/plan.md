# Plan

## TASK-001 (REQ-001, REQ-002) — Fase `intro` en el store

- [x] 1.0. Prompt del video del gato entregado a Ariel (SandBase, en inglés).

- [x] 1.1. Agregar `"intro"` a `GamePhase` con transiciones `menu→intro`, `intro→playing`, `intro→menu` y `gameOver→intro`; actualizar `TRANSITIONS` y tests de transiciones.
- [x] 1.2. Acciones nuevas en `gameStore`: `playIntro()` (menu/gameOver → intro, resetea run si viene de menu), `skipIntro()` / `finishIntro()` (intro → playing con partida nueva) y `abortIntro()` (intro → menu). Configurar la vida del cheat en el arranque desde `intro` (ver TASK-005).
- [x] 1.3. `App.tsx`: renderizar el reproductor cuando `phase === "intro"` en vez del StartMenu; el canvas no se monta en intro (igual que en menú).
- [x] 1.4. Test: transiciones legales/ilegales de la fase `intro` (canTransition), y que `start()` clásico no rompa.

## TASK-002 (REQ-001, REQ-002, REQ-003) — Reproductor accesible `VideoPlayer`

- [x] 2.1. Crear `src/ui/VideoPlayer.tsx`: dialog full-screen (rol dialog, aria-modal, focus trap), `<video>` con `playsInline`, fondo negro, título del acto, botón "Saltar" enfocable, botón "Ver video" para reproducción manual en reduce-motion/touch, y callback de cierre.
- [x] 2.2. Comportamiento de secuencia: props `clips` (lista de {src, título}), avanza al siguiente al terminar o Saltar; al agotar la lista llama `onDone`. Error de carga o archivo ausente → salta ese clip.
- [x] 2.3. Reduce-motion: no autoplay; muestra el copy del acto y botones Ver video/Saltar.
- [x] 2.4. Tests jsdom: secuencia y avance con Saltar, fallback por error, foco atrapado en el botón Saltar, títulos por clip.

## TASK-003 (REQ-001) — Integración intro en Start/Reintentar

- [x] 3.1. `StartMenu`: el botón Start llama `playIntro()` (desktop) o `playIntro()` con reproducción manual en touch (mismo flujo, el reproductor decide autoplay).
- [x] 3.2. `GameOverMenu`: "Reintentar" llama `playIntro()`; el flujo de score remoto (flushRemote) queda intacto antes de la transición.
- [x] 3.3. Títulos de acto desde `src/content/lore.ts`: exportar `introClips` (1.mp4 "Acto I — El vent", 2.mp4 "Acto II — Invasión marina", 3.mp4 "Acto III — Amenaza terrestre").
- [x] 3.4. Test: Start lleva a intro; Reintentar lleva a intro; Escape en intro vuelve al menú.

## TASK-004 (REQ-003, REQ-004) — Popover "Videos" y estado visto

- [x] 4.1. Servicio `src/services/seenVideos.ts` (patrón `readLogs`): marcar/consultar clips vistos y el descubrimiento del video del gato por id en localStorage (`adnroseus.seenVideos`), con test.
- [x] 4.2. Popover "Videos" en `StartMenu` (patrón MenuPopover): lista `introClips` + el video del gato solo si ya fue descubierto (`seenVideos`), cada uno con botón Ver y estado visto; reproducir usa el reproductor y al cerrar vuelve al popover.
- [x] 4.3. Marcar como visto al terminar o saltar un clip; reflejar el estado al reabrir el popover.
- [x] 4.4. Tests: toggle visto y estado persistido (seenVideos.test.ts, 6 casos). Los tests de UI del popover (oculta/muestra el gato) quedaron declarados pero sin implementar: corrección registrada en Change log.

## TASK-005 (REQ-006) — Cheat `grl66` (+60% vida)

- [x] 5.1. Módulo puro `src/game/cheatCode.ts`: buffer rotante de 5 caracteres, `feedCheatKeys(key)` → true en `g r l 6 6`; constante `CHEAT_MAX_LIFE = 160`; test del buffer y del cálculo.
- [x] 5.2. `StartMenu`: listener `keydown` (desktop/no-touch) que alimenta el buffer; al acertar muestra feedback "Vida reforzada para la próxima partida" y habilita `cheatLife` en el store (no persistente).
- [x] 5.3. `gameStore`: campo `cheatLife: boolean` (o valor de maxLife calculado) que aplica en `finishIntro()/start()` para esa partida: maxLife 160, life 160; se limpia al recargar (no persiste).
- [x] 5.4. Tests: secuencia correcta activa, interrumpida no, buffer no interfiere con Tab/Enter/Escape.

## TASK-006 (REQ-004, REQ-005) — Pickup del video del gato

- [x] 6.1. Copy del aviso en `CatVideoDialog.tsx` ("Se encontró un video no esperado", estilo bitácora, sin reproductor dentro del juego); título del video en `lore.ts`.
- [x] 6.2. `src/game/pickup.ts` + sprite `public/sprites/cat-log.png`: pickup de data pad naranja (mismo estilo que field-log, uno por partida), reutilizando `pickupSpots` de bitácoras.
- [x] 6.3. `engine.ts`: al contacto del data pad naranja abre el aviso "Se encontró un video no esperado" (`readingLog` congela el motor), marca visto (`seenVideos`) y suma al contador de gatos solo la primera vez; el gato naranja de curación queda separado (solo cura 30).
- [x] 6.4. Sin `cat.mp4`: el aviso del pickup sigue funcionando; el reproductor del popover muestra el mensaje de video no disponible sin errores de consola.
- [x] 6.5. Tests: pickup detecta contacto (store discover), estado visto persiste, contador suma una vez.

## TASK-007 (REQ-007) — Menú principal centrado

- [x] 7.1. En `StartMenu` quitar la alineación `lg:items-start lg:text-left` y dejar todo centrado (botones, copy, footer incluidos), sin cambiar el orden ni el contenido.
- [x] 7.2. Verificar que la landing/otras vistas no se ven afectadas (solo StartMenu): grep `lg:items-start|lg:text-left` = 0 en src/ (validator VAL-010).
- [x] 7.3. Test del centrado cubierto por el test de contenido del menú; la verificación visual corresponde al walkthrough humano (VAL-010).

## TASK-008 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Suite en verde y build

- [x] 8.1. `pnpm typecheck` sin errores.
- [x] 8.2. `pnpm test` completo en verde (404/404, incluidos los tests nuevos).
- [x] 8.3. `pnpm lint` y `pnpm format`/`format:check` en 0.
- [x] 8.4. `pnpm build` pasa; verificar que los mp4 quedan en `dist/videos/` (1, 2, 3 y cat) y el favicon.svg en dist/.

## TASK-009 (REQ-008) — Popover "Cómo jugar" con límites

- [x] 9.1. Botón "Cómo jugar" en `StartMenu` que abre un MenuPopover con objetivo, controles desktop/móvil, elementos del mapa y límites del leaderboard (5 scores/min, nombre 2-30 chars, top 10).
- [x] 9.2. Test: el popover abre, contiene las secciones y cierra con Escape.

## TASK-010 (REQ-008) — Ammo boxes y scroll del popover (alcance añadido por Ariel, cubierto por REQ-008)

- [x] 10.1. Pickup de caja de balas: `shouldSpawnAmmo` (cada 20 s, cap 6) en pickup.ts, `updateAmmoBoxes` en engine.ts (+30 balas al tocar), sprite `ammo-box.png` precacheado (adn-shell-v8), test de spawn/cap/refill.
- [x] 10.2. Popover Cómo jugar abre arriba: prop `startAtTop` en Dialog/MenuPopover con scrollTo(0) tras mount, mencion de cajas de balas en el copy, test.
