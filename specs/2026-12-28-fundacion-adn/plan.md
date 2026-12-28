# Plan

## TASK-001 (REQ-001) — Scaffold Vite + React + TS + tooling

- [x] 1.1. `pnpm create vite` con React + TypeScript en la raíz del proyecto; instalar deps con pnpm.
- [x] 1.2. Agregar Tailwind CSS, oxlint, oxfmt y configurarlos (`.oxlintrc.json`, `oxfmt` en scripts).
- [x] 1.3. Agregar Vitest + Testing Library y configurar `vitest.config.ts` con entorno jsdom.
- [x] 1.4. Crear scripts de package.json: `typecheck`, `lint`, `format`, `format:check`, `test`, `build`.
- [x] 1.5. Crear estructura de directorios `src/{game,ui,services,stores,logic}` con un placeholder en `src/ui`.
- [x] 1.6. Verificar que los 5 comandos de validación pasan.

## TASK-002 (REQ-002) — Port de la lógica de ADN

- [x] 2.1. Crear `src/logic/dna.ts` con tipos `DnaBase`, `Strand`, `Specimen`.
- [x] 2.2. Implementar `returnRandBase` y `mockUpStrand` (15 bases) con JSDoc.
- [x] 2.3. Implementar `createSpecimen(id, dna)` con `mutate` corregido (posición aleatoria, base distinta garantizada).
- [x] 2.4. Implementar `compareDNA` (porcentaje 0-100) y `willLikelySurvive` (C o G ≥60% por separado).
- [x] 2.5. Escribir `src/logic/dna.test.ts` cubriendo cada acceptance criterion.

## TASK-003 (REQ-003) — Stats derivadas del ADN

- [x] 3.1. Definir rangos documentados en JSDoc: vida, daño, velocidad por conteo de bases.
- [x] 3.2. Implementar `deriveStats(dna)` como función pura en `src/logic/stats.ts`.
- [x] 3.3. Escribir `src/logic/stats.test.ts`: determinismo, extremos (todo C/G vs todo A/T), cercanía para ADNs similares.

## TASK-004 (REQ-004) — Stores Zustand

- [x] 4.1. `src/stores/settingsStore.ts` con persist en localStorage y defaults accesibles.
- [x] 4.2. `src/stores/gameStore.ts` con fases `menu | playing | paused | gameOver` y transiciones válidas.
- [x] 4.3. Tests de defaults, persistencia (mock de localStorage) y transiciones de fase.
