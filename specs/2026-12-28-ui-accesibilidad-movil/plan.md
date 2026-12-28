# Plan

## TASK-009 (REQ-009) — Menús, focus trap y leaderboard local

- [x] 9.1 `src/stores/scoresStore.ts`: store con persist (`adn-scores`), `entries: {score, wave, date}[]`, `addEntry` (inserta y corta a top 10 por score).
- [x] 9.2 `src/ui/FocusTrap.ts`: hook `useFocusTrap(active)` (Tab cíclico, restauración de foco al cerrar).
- [x] 9.3 `src/ui/menus.tsx`: `StartMenu` (título, Start, ajustes, leaderboard), `PauseMenu` (Reanudar, Ajustes, Menú), `GameOverMenu` (score/oleada, input de nombre opcional, Reintentar, Menú) como overlays con `role="dialog"` + `aria-modal`.
- [x] 9.4 `src/ui/Leaderboard.tsx`: lista `ol` con top 10 desde `scoresStore`.
- [x] 9.5 `App.tsx`: enrutado por `phase` (menu/playing/paused/gameOver); Escape pausa/reanuda (ya existe blur→pause); game over guarda score con nombre.
- [x] 9.6 Tests: `scoresStore.test.ts` (inserta, ordena, corta a 10, persist), `menus.test.tsx` (focus trap, Enter inicia, Escape pausa/reanuda, game over guarda score).

## TASK-010 (REQ-010) — Controles táctiles y responsivo

- [x] 10.1 `src/game/touchInput.ts`: módulo con estado `externalInput` (move `{x,y}` normalizado, `fire: boolean`) + helpers de eventos pointer (joystick y botón).
- [x] 10.2 `engine.ts`: `GameScene` combina teclado + `externalInput` (inyectado al crear la escena); el disparo táctil pasa por el mismo `shouldFire`.
- [x] 10.3 `src/ui/TouchControls.tsx`: joystick virtual (Pointer Events, origen en el punto de contacto) + botón de disparo; visible solo con `pointer: coarse`.
- [x] 10.4 Responsivo: HUD y menús con `env(safe-area-inset-*)`, verificación a 360 px.
- [x] 10.5 Tests: `touchInput.test.ts` (vector normalizado, clamp de radio, fire), smoke de `TouchControls` y HUD a 360 px.

## TASK-011 (REQ-011) — Settings conectados al motor

- [x] 11.1 `engine.ts`: sensibilidad efectiva = `MOUSE_SENSITIVITY * settings.sensitivity` para mouse y `TURN_SPEED * settings.sensitivity` para teclado, leída por frame desde `useSettingsStore`.
- [x] 11.2 `engine.ts` + `render.ts`: `reduceMotion` desactiva muzzle flash/hit marker; default inicial desde `prefers-reduced-motion`.
- [x] 11.3 `src/ui/SettingsMenu.tsx`: toggles de reduceMotion/highContrast + slider de sensibilidad (0.5..2, paso 0.1), todos con `label` y operables por teclado.
- [x] 11.4 `highContrast`: clase en el root de HUD/menús con tokens de mayor contraste.
- [x] 11.5 Tests: settings aplicados (sensibilidad cambia el giro simulado, reduceMotion apaga feedback, highContrast aplica clase).

## TASK-012 (REQ-012) — Auditoría y flujo completo

- [x] 12.1 Flujo completo por teclado en desktop (inicio→partida→pausa→reanudar→game over→leaderboard→reinicio) con consola limpia (Chrome DevTools MCP).
- [x] 12.2 Checklist WCAG 2.2 AA: contraste de todos los estados, focus visible, roles/labels, foco atrapado/restaurado.
- [x] 12.3 Misma verificación en viewport móvil (360x800) con controles táctiles visibles.
- [x] 12.4 Corrección de hallazgos y re-auditoría de lo corregido.
