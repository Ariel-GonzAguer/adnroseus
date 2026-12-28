# Requirements

## Scope

Capa de UI completa y accesible sobre el juego de Phase 2: menús React (inicio, pausa, game over, leaderboard local), controles táctiles con layout responsivo, ajustes de accesibilidad conectados al motor (reducir movimiento, contraste alto, sensibilidad) y auditoría WCAG 2.2 AA con prueba de flujo completo en desktop y móvil. Sin backend (PocketBase llega en Phase 4).

## Requirements

### REQ-009 — Menús React accesibles con leaderboard local

Menús React para inicio, pausa, game over y leaderboard, navegables por teclado, con focus trap y ARIA.

**Acceptance criteria**:

- [x] Menú de inicio con botón Start enfocable y activable con Enter/Espacio; el foco entra al abrir y se restaura al cerrar cada menú.
- [x] Pausa con tecla Escape (y botón visible): reanudar y volver al menú; el foco queda atrapado dentro del diálogo mientras está abierto (`role="dialog"`, `aria-modal="true"`).
- [x] Game over: muestra puntuación y oleada final, botones Reintentar y Menú; al terminar la partida el score se guarda en el leaderboard local.
- [x] Leaderboard local (top 10, localStorage, sin backend): lista semántica (`ol`) con posición, puntuación y oleada; accesible desde el menú de inicio.
- [x] Todos los menús son navegables con Tab en orden lógico y el foco es siempre visible.

### REQ-010 — Controles táctiles y layout responsivo

El juego es jugable en pantallas táctiles y el layout se adapta a viewports chicos.

**Acceptance criteria**:

- [x] En dispositivos táctiles (media query `pointer: coarse`) aparecen joystick virtual (izquierda) y botón de disparo (derecha), operables con un dedo cada uno.
- [x] El joystick mueve al jugador (vector normalizado) y el botón dispara con el mismo cooldown/gate que la entrada de teclado (misma fuente de input inyectada en `GameScene`).
- [x] El HUD y los controles respetan `env(safe-area-inset-*)` y no se solapan con el canvas crítico en viewports de 360 px de ancho.
- [x] El canvas escala (`Phaser.Scale.FIT`, ya existente) sin cortar HUD ni controles entre 360 px y desktop.

### REQ-011 — Ajustes de accesibilidad conectados al motor

Las preferencias del `settingsStore` (ya persistidas) afectan al juego y son configurables desde la UI.

**Acceptance criteria**:

- [x] Pantalla de ajustes accesible desde el menú de inicio y desde la pausa, operable por teclado, con controles etiquetados (`label` asociado).
- [x] `sensitivity` multiplica la sensibilidad de mouse look y de giro por teclado en `GameScene` (factor 0.5..2, aplicado en vivo).
- [x] `reduceMotion` desactiva el muzzle flash y el hit marker (feedback pasivo) y las transiciones CSS largas de menús.
- [x] `highContrast` aplica una clase con tokens de mayor contraste en HUD y menús (texto y bordes más claros), verificable en el DOM.

### REQ-012 — Auditoría WCAG 2.2 AA y flujo completo

Auditoría de accesibilidad y prueba end-to-end del flujo en desktop y móvil.

**Acceptance criteria**:

- [x] Flujo completo sin errores de consola: inicio → partida → pausa → reanudar → game over → leaderboard → reiniciar, con teclado solo en desktop.
- [x] Checklist WCAG 2.2 AA verificado: contraste AA en todos los estados, focus visible, labels/roles/nombres accesibles, sin trampas de foco involuntarias.
- [x] Auditoría real con Chrome DevTools (console + accessibility tree) en desktop y viewport móvil, documentada con evidencia.

## Assumptions

- Leaderboard LOCAL en Phase 3 (localStorage, top 10): PocketBase lo respalda/reemplaza en Phase 4 según el roadmap (decisión del roadmap existente, reversible).
- Detección táctil por `matchMedia("(pointer: coarse)")`; el teclado/mouse sigue funcionando en desktop.
- Sin dependencias nuevas: focus trap implementado a mano (~30 líneas), joystick con Pointer Events sobre divs.
- `reduceMotion` también respeta `prefers-reduced-motion` como default inicial.
- El nombre para el leaderboard se pide al terminar la partida (input de una línea, opcional).

## Open questions

- Ninguno bloqueante.

## Clarifications

- BLOCKING: ninguno, resuelto en clarification gate (2026-12-28): el roadmap ya ubica el backend en Phase 4, así que el leaderboard de esta fase es local.
- IMPORTANT: tecla de pausa → Escape (libera pointer lock naturalmente y pausa).
- OPTIONAL: dónde va el leaderboard → pestaña del menú de inicio (assumption).

## Change log

<!-- Solo post-aprobación: fecha, cambio propuesto, motivo, aprobación humana, VALs invalidados. -->

## Decisions

- Fuente de input inyectable: `GameScene` lee un objeto `externalInput` (move vector + fire) que la UI táctil escribe; el teclado queda igual. Sin acoplar la escena a React.
- Leaderboard en un store propio (`scoresStore`) con persist, separado de `gameStore`.
- Menús como overlays React (mismo patrón que el HUD), nunca dentro de la escena Phaser.

## Context

- Continúa de Phase 2 (`specs/2026-12-28-motor-fps-gameplay/`, merged). Estética Doom oscuro (zinc/rojo ácido) ya establecida.
- `settingsStore` ya existe con persist y defaults; esta fase lo conecta al motor.
- Restricción: sin assets externos ni dependencias nuevas fuera de Phaser.
