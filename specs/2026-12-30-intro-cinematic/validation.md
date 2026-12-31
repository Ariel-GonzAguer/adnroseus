# Validation

## Automated checks

### VAL-001 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Typecheck

- [ ] `pnpm typecheck` pasa

### VAL-002 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Tests

- [ ] `pnpm test` pasa (suite completa, incluidos los tests nuevos de la feature)

### VAL-003 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Lint

- [ ] `pnpm lint` pasa

### VAL-004 (REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-007) — Build

- [ ] `pnpm build` pasa y los mp4 quedan en `dist/videos/`

## Manual checks

### VAL-005 (REQ-001) — Walkthrough intro Start

- [ ] Desktop: Start reproduce 1.mp4 y luego 2.mp4; Saltar en el 1 avanza al 2; Saltar/terminar el 2 arranca la partida. Títulos de acto visibles.

### VAL-006 (REQ-002) — Walkthrough game over

- [ ] Morir a propósito: 3.mp4 se reproduce con Saltar; saltar o terminar muestra el menú de game over con score/wave intactos. Reduce-motion: no autoplay, ofrece Ver video.

### VAL-007 (REQ-003) — Walkthrough popover Videos

- [ ] Menú principal → Videos: lista los 3 actos + el gato solo si ya fue encontrado; cada uno con Ver y estado visto; reproducir/saltar marca visto y persiste al recargar. Antes del pickup, el gato no figura.

### VAL-008 (REQ-004, REQ-005) — Walkthrough pickup del gato

- [ ] En una partida, tocar el pickup del video del gato: se congela el juego, abre el dialog, reproduce cat.mp4 (o texto si falta), Cerrar/Escape reanuda, queda marcado como visto y "Gatos encontrados" suma en la landing.

### VAL-009 (REQ-006) — Walkthrough cheat grl66

- [ ] Desktop, menú principal: tipear `grl66` muestra el feedback; Start → intro → partida con vida 160/160. Sin recargar, la siguiente partida no conserva el cheat salvo que se tipee de nuevo (según decisión de store).

### VAL-010 (REQ-007) — Walkthrough menú centrado

- [ ] Desktop y móvil (devtools responsive): todo el contenido del menú principal centrado; pausa/game over/settings sin cambios.

### VAL-011 (REQ-001, REQ-002) — Accesibilidad del reproductor

- [ ] Navegación solo por teclado: foco atrapado, Saltar alcanzable y operable con Enter/Espacio, Escape vuelve al estado previo; aria-modal y nombre accesible correctos.

### VAL-012 (REQ-008) — Walkthrough Cómo jugar

- [ ] Menú principal → Cómo jugar: se ven objetivo, controles, elementos del mapa y los límites del leaderboard; cierra con Escape/Cerrar y el foco vuelve al menú.

## Results

| VAL     | Resultado    | Evidencia |
| ------- | ------------ | --------- |
| VAL-001 | NOT EXECUTED | -         |
| VAL-002 | NOT EXECUTED | -         |
| VAL-003 | NOT EXECUTED | -         |
| VAL-004 | NOT EXECUTED | -         |
| VAL-005 | NOT EXECUTED | -         |
| VAL-006 | NOT EXECUTED | -         |
| VAL-007 | NOT EXECUTED | -         |
| VAL-008 | NOT EXECUTED | -         |
| VAL-009 | NOT EXECUTED | -         |
| VAL-010 | NOT EXECUTED | -         |
| VAL-011 | NOT EXECUTED | -         |
| VAL-012 | NOT EXECUTED | -         |

## Definition of done

Todos los VAL PASS con evidencia, 0 BLOCKING, changelog actualizado, estado `validated`.
