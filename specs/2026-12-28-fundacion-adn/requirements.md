# Requirements

## Scope

Scaffold del proyecto (Vite + React + TypeScript + pnpm + Tailwind + oxlint + oxfmt + Vitest) y la capa de lógica pura: port del ADN del repo `mysterious-organism`, stats derivadas del ADN y stores base de Zustand. Sin Phaser ni UI de juego todavía.

## Requirements

### REQ-001 — Scaffold del proyecto

El proyecto se inicializa con Vite + React + TypeScript, gestor pnpm, Tailwind CSS, oxlint, oxfmt y Vitest, con los scripts de validación de la constitución funcionando.

**Acceptance criteria**:

- [ ] `pnpm install` completa sin errores con lockfile `pnpm-lock.yaml` commiteado. (Lockfile generado; commit pendiente: no se crean commits sin pedido explícito)
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` pasan desde la raíz.
- [x] Estructura `src/game/`, `src/ui/`, `src/stores/`, `src/services/`, `src/logic/` existe.
- [x] React renderiza una página raíz sin errores de consola. (Evidencia: test `App.test.tsx` en jsdom + dev server sirve y transforma sin errores; ver VAL-007)

### REQ-002 — Lógica de ADN portada del repo

Módulo TypeScript en `src/logic/dna.ts` con la funcionalidad del repo original: `returnRandBase`, `mockUpStrand`, fabrica de espécimenes con `mutate`, `compareDNA` y `willLikelySurvive`.

**Acceptance criteria**:

- [x] `returnRandBase()` solo devuelve "A" | "T" | "C" | "G".
- [x] `mockUpStrand()` devuelve exactamente 15 bases.
- [x] `mutate()` cambia exactamente una posición y nunca deja la misma base en esa posición (corrigiendo el bug de `indexOf` del original).
- [x] `compareDNA(other)` devuelve el porcentaje de coincidencia (0-100) en 15 posiciones.
- [x] `willLikelySurvive()` es true solo si C o G alcanza ≥60% del total (la condición del repo, no la suma).
- [x] Tests Vitest cubren cada criterio anterior.

### REQ-003 — Stats derivadas del ADN

Función pura que mapea un espécimen a stats de juego (vida, daño, velocidad) de forma determinista a partir de su ADN, para que las mutaciones cambien el comportamiento del organismo.

**Acceptance criteria**:

- [x] `deriveStats(dna)` es pura: mismas entradas → mismas salidas, sin aleatoriedad.
- [x] Stats dentro de rangos acotados definidos (documentados en JSDoc).
- [x] Dos ADNs con ≥60% de similitud producen stats "cercanos" (diferencia acotada por test).
- [x] Tests cubren valores extremos (todo C/G, todo A/T, mezclas).

### REQ-004 — Stores base de Zustand

Stores de Zustand: `useSettingsStore` (preferencias de accesibilidad: reducir movimiento, contraste alto, sensibilidad) y `useGameStore` (estado de partida: fase menú/jugando/pausa/game over, vida, ammo, puntuación).

**Acceptance criteria**:

- [x] `useSettingsStore` persiste en localStorage y arranca con defaults seguros.
- [x] `useGameStore` expone transiciones de fase válidas (iniciar, pausar, reanudar, terminar) sin estados ilegales.
- [x] Selectores evitan re-renders innecesarios (tests con `act` de Testing Library o subscribe directo).
- [x] Tests cubren defaults, persistencia y transiciones.

## Assumptions

- El port del ADN corrige el bug de `indexOf` de `mutate()` (elige la primera ocurrencia de un valor aleatorio, no una posición aleatoria): se documenta como mejora, no como cambio de requisito del producto.
- `willLikelySurvive` conserva la condición literal del repo (C ≥60% **o** G ≥60%, no la suma), aunque sea estricta.
- Rangos de `deriveStats` se definen en esta fase y se ajustan en Phase 2 con balance de juego vía change control.
- No se crean commits salvo pedido explícito.

## Open questions

- Rangos exactos de vida/daño/velocidad: se proponen en implementación y se ajustan en Phase 2 (no bloquea).

## Clarifications

- BLOCKING resueltos en la entrevista de constitución: concepto (FPS con ADN como mecánica), shell (Vite + React, sin Waku), backend (PocketBase en VPS con agente vps-windows), ruta del proyecto.
- IMPORTANT: ninguno pendiente.
- OPTIONAL: rango de balance de stats → assumption (arriba).

## Change log

<!-- Solo post-aprobación -->

## Decisions

- Módulo de ADN en `src/logic/dna.ts` como lógica pura sin dependencias, testeable aislada.
- Stats derivadas por conteo de bases (deterministas), no aleatorias, para que la mutación sea legible en gameplay.
- Zustand con persist para settings y sin persist para partida en curso.

## Context

- Proyecto base: https://github.com/Ariel-GonzAguer/mysterious-organism (script.js único, ejercicio FreeCodeCamp).
- Tono: arcade oscuro tipo Doom, pero la UI React es neutral y accesible (WCAG 2.2 AA).
- Restricción: nada de Phaser en esta phase; el motor llega en Phase 2.
