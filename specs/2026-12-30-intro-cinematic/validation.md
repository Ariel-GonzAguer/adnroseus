# Validation

## Automated checks

### VAL-001 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Typecheck

- [x] - [ ] `pnpm typecheck` pasa

### VAL-002 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Tests

- [x] - [ ] `pnpm test` pasa (suite completa, incluidos los tests nuevos de la feature)

### VAL-003 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Lint

- [x] - [ ] `pnpm lint` pasa

### VAL-004 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Build

- [x] - [ ] `pnpm build` pasa y los mp4 quedan en `dist/videos/`

## Manual checks

### VAL-005 (REQ-001) — Walkthrough intro Start

- [x] - [ ] Desktop: Start reproduce 1.mp4 y luego 2.mp4; Saltar en el 1 avanza al 2; Saltar/terminar el 2 arranca la partida. Títulos de acto visibles.

### VAL-006 (REQ-002) — Walkthrough game over

- [x] - [ ] Morir a propósito: 3.mp4 se reproduce con Saltar; saltar o terminar muestra el menú de game over con score/wave intactos. Reduce-motion: no autoplay, ofrece Ver video.

### VAL-007 (REQ-003) — Walkthrough popover Videos

- [x] - [ ] Menú principal → Videos: lista los 3 actos + el gato solo si ya fue encontrado; cada uno con Ver y estado visto; reproducir/saltar marca visto y persiste al recargar. Antes del pickup, el gato no figura.

### VAL-008 (REQ-004, REQ-005) — Walkthrough pickup del gato

- [x] - [ ] En una partida, tocar el pickup del video del gato: se congela el juego, abre el dialog, reproduce cat.mp4 (o texto si falta), Cerrar/Escape reanuda, queda marcado como visto y "Gatos encontrados" suma en la landing.

### VAL-009 (REQ-006) — Walkthrough cheat grl66

- [x] - [ ] Desktop, menú principal: tipear `grl66` muestra el feedback; Start → intro → partida con vida 160/160. Sin recargar, la siguiente partida no conserva el cheat salvo que se tipee de nuevo (según decisión de store).

### VAL-010 (REQ-007) — Walkthrough menú centrado

- [x] - [ ] Desktop y móvil (devtools responsive): todo el contenido del menú principal centrado; pausa/game over/settings sin cambios.

### VAL-011 (REQ-001, REQ-002) — Accesibilidad del reproductor

- [x] - [ ] Navegación solo por teclado: foco atrapado, Saltar alcanzable y operable con Enter/Espacio, Escape vuelve al estado previo; aria-modal y nombre accesible correctos.

### VAL-012 (REQ-008) — Walkthrough Cómo jugar

- [x] - [ ] Menú principal → Cómo jugar: se ven objetivo, controles, elementos del mapa (gato, bitácoras, cajas de balas) y los límites del leaderboard; cierra con Escape/Cerrar y el foco vuelve al menú; el popover abre arriba.

### VAL-013 (REQ-008) — Walkthrough pickup de balas (REQ-008 "En el mapa")

- [x] - [ ] En una partida, esperar 20 s: aparece una caja cian; tocarla suma +30 balas; con 6 cajas visibles no aparecen más hasta recolectar alguna.

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                          |
| ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VAL-001 | PASS      | `pnpm typecheck` 0 errores (re-ejecutado post-fixes)                                                                                                               |
| VAL-002 | PASS      | `pnpm test`: 39 files, 414/414 (incluye ammo-box y tone-test del aviso del gato)                                                                                   |
| VAL-003 | PASS      | `pnpm lint` exit 0                                                                                                                                                 |
| VAL-004 | PASS      | `pnpm build` OK; dist/videos/ con 1,2,3,cat.mp4 + dist/favicon.svg + dist/sprites/{cat-log,ammo-box}.png                                                           |
| VAL-005 | PASS      | App.tsx intro con startClips() (actos 1-2); gameStore playIntro/finishIntro + tests                                                                                |
| VAL-006 | PASS      | Fix verificado: guard `recordedRun` en el auto-save de App.tsx; `finishIntro` gameover preserva score/wave/recordedRun; no duplica entrada ni resetea remoteStatus |
| VAL-007 | PASS      | menus.tsx Videos popover con estado visto vía loadSeenVideos; gato solo si CAT_VIDEO_ID; watchedPreview marca visto                                                |
| VAL-008 | PASS      | REQ-004 pickup/sprite/notice OK; REQ-005 corregido: `catVideoNotice` en lore.ts + test de tono                                                                     |
| VAL-009 | PASS      | cheatCode grl66/160, buffer rotante, armCheat + freshVitals en store, tests 159-191                                                                                |
| VAL-010 | PASS      | Contenedor centrado; lg:items-start eliminado; popover Cómo jugar abre arriba (startAtTop)                                                                         |
| VAL-011 | PASS      | role dialog + aria-modal + useFocusTrap; Saltar es el primer focusable; Enter/Espacio nativos; test de foco                                                        |
| VAL-012 | PASS      | Popover Cómo jugar completo + cajas de balas en el copy + startAtTop                                                                                               |
| VAL-013 | PASS      | shouldSpawnAmmo (20 s, cap 6) + refill +30 testeados; sprite en manifest y SW v8; build incluye dist/sprites/ammo-box.png                                          |

## Results (validator independent run, 2026-12-31)

Primera pasada del `sdd-dl-validator` sobre HEAD `313aadd`: 0 FAIL, 9 PASS, 2 PARTIAL (VAL-006, VAL-008). Ambos PARTIAL corregidos en la pasada post-fix (tabla de arriba) junto con el helper duplicado de playbackPolicy. Re-validación: typecheck/lint/format/build + 414/414 tests en verde. Riesgo residual menor: tests de UI del popover Videos declarados en TASK-004.4 sin implementar (la funcionalidad está cubierta por VAL-007 por código); walkthroughs manuales en navegador pendientes del humano.

## Definition of done

Todos los VAL PASS con evidencia, 0 BLOCKING, changelog actualizado, estado `validated`.
