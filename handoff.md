# Handoff

## Metadata

- Updated (UTC): 2026-12-28T22:40:00Z (aprox.)
- Author: sdd-dl (orquestador SDD) en OpenCode con GLM 5.3 Flash (River: `river/zai-org/GLM-5.3-Flash`; Infron free agotó el límite diario)
- Project directory: `C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn`
- Git branch / HEAD: `main` @ docs de cierre de Phase 3 (ver abajo). Working tree limpio.
- Status: COMPLETE (Phase 3 merged) / NEXT: Phase 4 (PocketBase en la VPS)

## Original objective

Crear un juego web FPS con estética retro oscura basado en el repo `mysterious-organism`
(https://github.com/Ariel-GonzAguer/mysterious-organism), usando SDD completo:
Phaser (motor), Vite + React, Zustand, TypeScript + pnpm + oxlint + oxfmt + Vitest,
backend PocketBase en la VPS con el agente `vps-windows` para leaderboard + guardado
de partidas, con foco en accesibilidad, UX, responsivo y web.

## Current state

- Fases 1, 2 y 3 mergeadas a `main` (releases 0.1.0, 0.2.0 y 0.3.0). CHANGELOG al día.
- Phase 3 (`specs/2026-12-28-ui-accesibilidad-movil/`) en `state: merged`: 4/4 VAL PASS,
  roadmap con Phase 3 [x], trazabilidad limpia.
- Commits de Phase 3: `4727dc3` (feat: código + specs), `d3e4edf` (chore(release): 0.3.0),
  y el commit docs de este handoff.
- Working tree limpio tras el cierre.

## SDD state

- Feature cerrada: `specs/2026-12-28-ui-accesibilidad-movil/` (Phase 3 del roadmap),
  `state: merged` con aprobación de Ariel para commits y merge (2026-12-28).
- Próxima feature: Phase 4 del roadmap (PocketBase en la VPS, leaderboard remoto + guardado).

## Verified results (última corrida, 2026-12-28, working tree actual)

- `pnpm typecheck` → exit 0
- `pnpm lint` (oxlint) → exit 0
- `pnpm test` (vitest) → 16 archivos, 111/111 tests, exit 0
- `pnpm format:check` (oxfmt --check) → exit 0
- `pnpm build` (tsc + vite) → exit 0
- Auditoría manual VAL-019 (Chrome DevTools MCP, headless, dev server local): flujo completo
  desktop (inicio → partida → Esc pausa → reanudar → game over 470/wave 3 → nombre →
  leaderboard lo lista → menú) y móvil 360x800 touch (fire visible en a11y tree, joystick en
  DOM y tree, crosshair centrado exacto 180,400, clase high-contrast en `<main>`, consola sin
  errores). Evidencia completa en `specs/2026-12-28-ui-accesibilidad-movil/validation.md`.

## Decisions

- Leaderboard LOCAL en Phase 3 (localStorage `adn-scores`, top 10); PocketBase lo reemplaza
  en Phase 4 según el roadmap (assumption registrada en requirements.md, no bloqueante).
- Sin dependencias nuevas: focus trap a mano (~40 líneas, `src/ui/FocusTrap.ts`), joystick
  con Pointer Events sobre divs, detección táctil por `matchMedia("(pointer: coarse)")`.
- Input táctil inyectado: `GameScene` lee `externalInput` (move + fire) de
  `src/game/touchInput.ts`; el disparo táctil pasa por el mismo `shouldFire` que el teclado.
- Settings→motor vía helpers puros `nextDir` y `shotFeedback` en `engine.ts` (testables sin
  bootear Phaser; Phaser no bootea escenas en jsdom/vitest, lección de Phase 2).
- Menús como overlays React con `role="dialog"` + `aria-modal`, nunca dentro de la escena.

## Files of Phase 3 (commiteados)

- Nuevos: `src/ui/menus.tsx`, `src/ui/FocusTrap.ts`, `src/ui/Leaderboard.tsx`,
  `src/ui/SettingsMenu.tsx`, `src/ui/TouchControls.tsx`, `src/game/touchInput.ts`,
  `src/stores/scoresStore.ts` + tests de todos (`*.test.tsx`/`.ts`),
  `specs/2026-12-28-ui-accesibilidad-movil/` (4 archivos del spec).
- Modificados: `src/App.tsx` (routing por fase, Esc, autoguardado del score, clases a11y),
  `src/game/engine.ts` (input táctil + sensibilidad + shotFeedback + helpers puros),
  `src/game/engine.test.ts` (+5 tests de settings), `src/ui/GameCanvas.tsx` (safe-area,
  hint condicional, crosshair centrado), `src/stores/settingsStore.ts` (default
  `prefers-reduced-motion`), `src/index.css` (tokens high-contrast / reduce-motion),
  `CHANGELOG.md` (0.3.0), `package.json` (version 0.3.0), `specs/constitution/roadmap.md`
  (Phase 3 [x]).

## Pending / next steps

1. Phase 4: PocketBase en la VPS (agente `vps-windows`), leaderboard remoto que reemplace
   el localStorage y guardado de partidas. Empezar con `/sdd-dl-feature-spec`.
2. Residuales documentados (no bloqueantes, candidatos a mejoras): test de activación por
   teclado de Start (Enter/Espacio nativo), test de restauración de foco del focus trap,
   fps ≥30 sin medir en navegador real (QA final en Phase 5).

## Commits de Phase 3

- `4727dc3` feat: phase 3 menus, touch controls and accessibility settings
- `d3e4edf` chore(release): 0.3.0
- docs: handoff + roadmap Phase 3 [x] (este commit)

## Gotchas (leídos del proyecto, vigentes)

- Los writes largos de archivos salen con texto corrupto: escribir en partes cortas y
  verificar con `grep` después (hubo 2 corrupciones en esta fase: `一场`, `attention`).
- PowerShell: usar redirección a archivo de log (`> "$env:TEMP\log" 2>&1`) en vez de pipes.
- Editar md a mano rompe `oxfmt --check`: correr `pnpm oxfmt <archivo>` tras editar.
- Git en Windows emite warnings LF→CRLF al hacer add (inofensivos).
- Phaser no bootea escenas en jsdom/vitest: extraer gates/helpers puros es el camino.
- `status.js` da falso positivo BLOCKING si la línea de Clarifications en requirements.md
  no contiene la palabra "resuelto".
- Chrome DevTools MCP necesita Chrome con `--remote-debugging-port=9222` (se lanzó headless
  con `--user-data-dir=$env:TEMP\chrome-audit`; cerrar la página al terminar).
- Infron free agotó su límite diario; usar River para subagentes.
