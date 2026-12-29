# Tech Stack

## Language and runtime

- TypeScript 5.x estricto, Node.js 22+ para tooling, navegador moderno (ES2022) para runtime del juego.

## Framework

- Vite como bundler/dev server y shell de la app.
- React 19 solo para UI alrededor del canvas (menús, HUD overlay, modales, leaderboard). El juego corre en canvas con Phaser.
- Zustand para estado local (partida, ajustes, HUD).
- Phaser 3 como motor de juego (escena, input, render de raycasting).

## Database and storage

- PocketBase en la VPS (instalación y operación mediante el agente `vps-windows`): colecciones `players` (nombre), `scores` (leaderboard), `runs` (guardado de partidas).
- localStorage para preferencias locales (accesibilidad, ajustes).
- Sin ORM: SDK JS oficial de PocketBase.

## Styling

- Tailwind CSS para la UI React.
- CSS Modules para estilos puntuales de componentes.
- Tokens de diseño accesibles: contraste AA, `prefers-reduced-motion`, focus visible.

## Testing

- Vitest para lógica pura (ADN, raycasting, combate, stores de Zustand).
- Testing Library para componentes React de UI (menús, HUD).
- Playwright solo si se agrega e2e en fase posterior (out of scope MVP).

## Key libraries

- `phaser` — motor del juego y render.
- `zustand` — estado local.
- `pocketbase` — SDK JS oficial del backend.
- `react`, `react-dom` — UI.
- `vitest`, `@testing-library/react` — tests.
- `oxlint`, `oxfmt` — lint y formato.

## Validation commands

- Typecheck: `pnpm typecheck`
- Tests: `pnpm test`
- Lint: `pnpm lint`
- Format check: `pnpm format:check`
- Build: `pnpm build`

## Conventions

- Funciones declaradas con JSDoc (ejemplos de uso) en lógica compartida.
- Prefijos semánticos de commit (`feat:`, `fix:`, `docs:`, `chore(specs):`); nunca subir directo a `main`.
- Estructura: `src/game/` (motor puro, sin React), `src/ui/` (componentes React), `src/stores/` (Zustand), `src/services/` (PocketBase), `src/logic/` (ADN y reglas del juego, testeable sin canvas).
- IDs de artefactos SDD: `REQ-NNN`, `TASK-NNN (REQ-NNN)`, `VAL-NNN (REQ-NNN)`.
- Accesibilidad como requisito, no como afterthought: WCAG 2.2 AA en toda la UI.
