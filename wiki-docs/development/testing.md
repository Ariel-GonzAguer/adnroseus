# Testing

Estrategia y configuración de tests: Vitest con jsdom para lógica pura y Testing Library
para la UI React. Al cierre de la primera versión: 415+ tests en 39 archivos, todos sin
backend ni red.

## 1. Resumen

La suite testea el comportamiento offline por diseño: `src/test/setup.ts` fuerza
`VITE_POCKETBASE_URL = ""` para que los tests no dependan del `.env` local. La regla
arquitectónica (motor puro, Phaser solo detrás de stubs) es lo que hace testable el juego:
raycaster, organismos, clima, pickups y stores corren en Node sin canvas.

Configuración (dentro de `vite.config.ts`, bloque `test:`):

| Opción | Valor | Descripción |
|--------|-------|-------------|
| `environment` | `jsdom` | DOM simulado para Testing Library. |
| `globals` | `true` | `describe`/`it`/`expect` globales. |
| `setupFiles` | `./src/test/setup.ts` | Setup compartido. |
| `css` | `false` | Ignora CSS en tests. |

## 2. Componentes / Archivos / Servicios

| Elemento | Ubicación | Descripción |
|----------|-----------|-------------|
| Setup | `src/test/setup.ts` | `jest-dom/vitest`, `cleanup()` en `afterEach`, fuerza `VITE_POCKETBASE_URL = ""`. |
| Tests del motor | `src/game/*.test.ts` | Uno por módulo (co-ubicado); `render` tiene además `render-ocean.test.ts` para el look oceánico. |
| Tests de lógica | `src/logic/dna.test.ts`, `stats.test.ts` | Determinismo con `Math.random` mockeado; rangos y deltas acotados. |
| Tests de UI | `src/ui/*.test.tsx` | Componentes con Testing Library + `user-event`. |
| Tests de stores | `src/stores/*.test.ts(x)` | Comportamiento de cada store, incluida la máquina de fases. |
| Tests de servicios | `src/services/*.test.ts` | `pb.test.ts` usa un fake completo del cliente (`PbClientLike`); localStorage con `beforeEach(clear)`. |
| Tests de contenido | `src/content/*.test.ts` | Contratos de copy: longitudes, ids estables, cifras citadas, blacklist de tono. |
| Tests de scripts | `scripts/*.test.mjs` | `bump-version` y `publicar-version`. |

## 3. Relación con otros dominios

- Los tests son la red de seguridad de la separación puro/impuro: si un módulo de `src/game/`
  empezara a importar Phaser, sus tests lo delatarían.
- El gate del deploy (`deploy-netlify.sh`) corre `pnpm test` antes de publicar; un deploy no
  sale con la suite en rojo.

## 4. Decisiones y convenciones

Patrones por tipo de test:

- **Determinismo por inyección**: RNG inyectable (`random: () => number`) en módulos puros y
  `vi.spyOn(Math.random)` en tests de ADN para secuencias exactas.
- **Fake del SDK, no mock parcial**: `pb.test.ts` implementa el subset estructural
  `PbClientLike` (`fakeClient(overrides)`) e imita `ClientResponseError` con
  `httpError(status, message)`; aserciones con `rejects.toMatchObject({ kind, status })`.
- **localStorage siempre limpio**: `beforeEach(() => localStorage.clear())` en suites que
  persisten; caso de JSON corrupto incluido para verificar degradación silenciosa.
- **Contratos de copy**: los tests de `src/content/` verifican longitudes máximas, orden de
  los actos, cifras citadas (8.1, 30%, 1.5 °C, 1977...) y una **blacklist de tono** (frases
  prohibidas como "deberías", "tu culpa").
- **Tests de escena con mocks**: `RenderScene` se instancia con `scene as never`,
  confirmando que la escena Phaser es sustituible.
- **Tabla de comandos de validación** (de `specs/constitution/tech-stack.md`):
  `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm build`.

## 5. Problemas comunes

- **Test falla en mi máquina pero no en CI local**: verificar que ningún `.env` local filtre
  `VITE_POCKETBASE_URL`; el setup lo fuerza vacío, pero variables exportadas en la shell
  pueden colarse en scripts de Node (`scripts/*.test.mjs`).
- **Test de componente con foco falla**: los focus traps restauran el foco; usar
  `cleanup()` (ya global en el setup) y no renderizar dos componentes con trap en el mismo
  test.

## Referencias

- [Motor del juego](../engine/overview.md)
- [Componentes UI](../components/overview.md)
- Archivos fuente: `src/test/setup.ts`, `vite.config.ts`, `specs/constitution/tech-stack.md`
