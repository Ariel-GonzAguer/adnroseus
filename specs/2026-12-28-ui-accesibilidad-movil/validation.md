# Validation

## Automated checks

### VAL-016 (REQ-009) — Menús y leaderboard

- [x] `pnpm test` incluye tests de `scoresStore` (orden, top 10, persist) y de menús (focus trap, Enter inicia, Escape pausa/reanuda, game over guarda score)

### VAL-017 (REQ-010) — Controles táctiles

- [x] `pnpm test` incluye tests de `touchInput` (vector normalizado, clamp, fire) y smoke de `TouchControls`/HUD a 360 px

### VAL-018 (REQ-011) — Settings aplicados

- [x] `pnpm test` incluye tests de settings conectados (sensibilidad, reduceMotion, highContrast) y `pnpm typecheck`/`pnpm lint`/`pnpm format:check`/`pnpm build` en 0

## Manual checks

### VAL-019 (REQ-012) — Auditoría y flujo completo

- [x] Flujo completo por teclado en desktop y en viewport móvil 360x800 con consola limpia (Chrome DevTools), checklist WCAG 2.2 AA documentado con evidencia

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                    |
| ------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-016 | PASS      | Validator: `scoresStore.test.ts:10-25,38-44` (orden, top 10, persist); `App.test.tsx:42-62,72-80` (Escape pausa/reanuda, game over guarda score, focus trap); `menus.tsx:29-42` (dialog + aria-modal); `FocusTrap.ts:26-61`. 111/111 tests (orquestador, exit 0).                                                                                                                            |
| VAL-017 | PASS      | Validator: safe-area en HUD `GameCanvas.tsx:83-87` y controles `TouchControls.tsx:80-81,99-100`; misma fuente de input y gate `engine.ts:174-175,221-222`; tests `touchInput.test.ts:9-23` y `TouchControls.test.tsx:34-61`.                                                                                                                                                                 |
| VAL-018 | PASS      | Validator: `nextDir`/`shotFeedback` (`engine.ts:70-102`) conectados (`engine.ts:181,228-230`); 5 tests nuevos `engine.test.ts:234-263`; typecheck/lint/format/build exit 0 (orquestador). Desviación asentada: checks pnpm corridos por el orquestador, no por el validator (sin permisos pnpm en su sesión).                                                                                |
| VAL-019 | PASS      | Auditoría Chrome DevTools MCP del orquestador (2026-12-28): desktop 1280x800 con flujo completo (start → pausa Esc → reanudar → game over 470/wave 3 → nombre → leaderboard lo lista) y móvil 360x800 touch (fire visible, joystick en DOM y a11y tree, crosshair centrado 180,400, high-contrast en `<main>`, consola sin errores). Corroborado por el validator contra el código post-fix. |

## Definition of done

- 0 VAL en FAIL/PARTIAL/NOT EXECUTED, 0 BLOCKING, `trace.js` sin gaps, changelog actualizado, `state: validated`.
