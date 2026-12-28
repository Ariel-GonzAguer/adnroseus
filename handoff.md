# Handoff

## Metadata

- Updated (UTC): 2026-12-28T18:50:00Z (aprox.; sin reloj UTC en la máquina)
- Author: sdd-dl (orquestador SDD) en OpenCode con GLM 5.3 Flash Abliterated (free, Infron); sesión `ses_...` del proyecto ADN
- Project directory: `C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn`
- Git branch / HEAD: `main` (git init nuevo, **sin commits**; todo sin trackear)
- Status: IN_PROGRESS

## Original objective

Crear un juego web con visuales tipo Doom basado en el repo `mysterious-organism`
(https://github.com/Ariel-GonzAguer/mysterious-organism), usando SDD completo:
Phaser (motor), Waku solo si hiciera falta metaframework (decisión final: Vite + React),
Zustand (estado), TypeScript + pnpm + oxlint + oxfmt + Vitest, backend PocketBase en la VPS
con el agente `vps-windows` para leaderboard + guardado de partidas, con foco en
accesibilidad, UX, responsivo y web.

## Current state

- SDD: constitución creada (`specs/constitution/`), feature `2026-12-28-fundacion-adn`
  en `state: implemented` (17/17 TASKs completos).
- Implementado (Phase 1 del roadmap):
  - Scaffold: Vite 8 + React 19 + TS estricto + Tailwind 4 + oxlint + oxfmt + Vitest (jsdom).
  - `src/logic/dna.ts`: port del ADN con el bug de `indexOf` en `mutate()` corregido
    (aprobado en el spec) y `willLikelySurvive` con la condición literal del repo
    (C ≥60% **o** G ≥60%, sin sumar).
  - `src/logic/stats.ts`: `deriveStats` pura y determinista (vida por contenido GC,
    daño por T, velocidad por A, rangos acotados en `STAT_RANGES`).
  - `src/stores/`: `settingsStore` (persist en localStorage) y `gameStore`
    (fases `menu|playing|paused|gameOver` con tabla de transiciones legales).
  - 40 tests en 6 archivos, todos pasando.
- **Validación independiente en curso**: subagente `sdd-dl-validator` (modelo
  GLM 5.3 Flash Abliterated vía Infron) ejecutando los 8 VALs con evidencia real.
  `validation.md` sigue en NOT EXECUTED hasta que ese agente escriba resultados.
- Los dos intentos previos del validator fallaron por proveedor (límite de uso; y
  OpenRouter free bloqueado por ZDR/training en la cuenta). Un tercero fue cancelado
  manualmente (`ses_d41935e6effexoaTjlVbsV35Bl`, ya cerrado).
- NO se crearon commits (el usuario no lo pidió). NO hay cambios del working tree
  ajenos a esta feature.

## Decisions and constraints

- Concepto aprobado: FPS con ADN como mecánica (las mutaciones cambian los stats de los enemigos).
- Shell: Vite + React (Waku descartado por decisión del usuario); Phaser llega en Phase 2.
- Backend: PocketBase en la VPS con el agente `vps-windows` (Phase 4), colecciones
  `players`, `scores`, `runs`.
- Accesibilidad WCAG 2.2 AA como requisito transversal.
- Corrección del bug `mutate()` del repo original: aprobada por el usuario en el spec.
- Sin commits ni branches de feature salvo pedido explícito del usuario.
- Modelo para subagentes: GLM 5.3 Flash Abliterated (free) vía Infron (el usuario lo pidió
  para todo). OpenRouter free está bloqueado por la política de privacidad de la cuenta
  (ZDR/training): no reintentar por ahí sin ajustar https://openrouter.ai/settings/privacy.
- `pnpm create vite . --overwrite` limpia el directorio destino: nunca usarlo en una raíz
  con artefactos SDD (borró `specs/` y hubo que recrear todo).

## Changes made

### Files

- `specs/constitution/{mission,tech-stack,roadmap}.md`: constitución (creada dos veces;
  la primera la borró `create-vite --overwrite`).
- `specs/2026-12-28-fundacion-adn/{requirements,plan,validation,state}.md`: feature spec
  aprobada y 100% implementada en el plan; validation.md pendiente del validator.
- `package.json`: scripts `typecheck|lint|format|format:check|test|build` (pnpm).
- `vite.config.ts`: Tailwind 4 + Vitest (jsdom, globals, setup en `src/test/setup.ts`).
- `src/logic/dna.ts` + `dna.test.ts`: lógica de ADN portada y corregida, 20 tests.
- `src/logic/stats.ts` + `stats.test.ts`: stats derivadas del ADN, 6 tests.
- `src/stores/settingsStore.ts` + test, `gameStore.ts` + test, `selectors.test.tsx`:
  stores Zustand con persist y transiciones, 14 tests.
- `src/ui/App.test.tsx`: smoke test de la página raíz.
- `src/App.tsx`, `index.html`: raíz mínima (Tailwind, es-Ar, meta descripción).
- `.oxlintrc.json`, `.oxfmtrc.json`: lint/format del repo.

### Environment or external systems

- Node.js + pnpm en la máquina local (pnpm v12.21.0, Node 26 via tooling). Sin despliegues.
- Ningún backend tocado todavía (PocketBase es Phase 4, vía agente `vps-windows`).

## Verification

| Check                         | Result       | Evidence                                                              |
| ----------------------------- | ------------ | --------------------------------------------------------------------- |
| `pnpm typecheck`              | PASS         | exit 0 (`tsc -b --pretty false`)                                      |
| `pnpm lint`                   | PASS         | exit 0 (oxlint, sin warnings)                                         |
| `pnpm format:check`           | PASS         | exit 0 (oxfmt, 29 files correct format)                               |
| `pnpm test`                   | PASS         | 40 tests / 6 archivos pasando (vitest run)                            |
| `pnpm build`                  | PASS         | exit 0 (dist generado, ~218 kB js / 68 kB gzip)                       |
| `pnpm dev` (VAL-007)          | PASS         | Vite ready en :5173; HTML servido y App.tsx transformado sin errores  |
| VAL-001..008 en validation.md | NOT EXECUTED | El validator independiente está corriendo; aún no escribió resultados |

## Next steps

1. Esperar el reporte del subagente `sdd-dl-validator` (sesión activa con GLM 5.3 Flash
   Abliterated) y verificar que `validation.md` quedó con resultados reales por VAL.
2. Si todos los VAL son PASS → `state: validated` (el validator lo hace), luego:
   `node $HOME/.config/opencode/sdd-dl/scripts/changelog.js --base main`, revisar
   `CHANGELOG.md`, y pedir aprobación para commit/merge (el usuario no pidió commits aún).
3. Si hay FAIL/PARTIAL → corregir según el reporte y re-validar.
4. Después del merge: marcar Phase 1 completa en `specs/constitution/roadmap.md` y crear
   el spec de Phase 2 (motor Phaser + raycasting).

## Risks and blockers

- El validator puede volver a fallar por límites del proveedor (ya pasaron 2 veces con
  otros modelos); en ese caso relanzar con `infron/z-ai/glm-5.3-flash-abliterated:free`.
- REQ-001 tiene un acceptance criterion sin marcar ("lockfile commiteado"): no hay commits
  todavía por decisión del usuario. Se resuelve en el merge (crear el commit inicial).
- El walkthrough de consola de navegador real (VAL-007/VAL-008) se apoya en jsdom + dev
  server; si el validator lo marca PARTIAL, es la razón esperada.

## Resume checklist

1. Leé las instrucciones del proyecto y este handoff.
2. Verificá rama (`main`, sin commits), working tree y `specs/2026-12-28-fundacion-adn/state.md`.
3. Corré `node $HOME/.config/opencode/sdd-dl/scripts/status.js` y `trace.js` en la raíz del proyecto.
4. Continuá por la primera acción pendiente (Next steps 1).

## References

- Spec activo: `specs/2026-12-28-fundacion-adn/` (requirements, plan, validation, state)
- Constitución: `specs/constitution/`
- Repo base: https://github.com/Ariel-GonzAguer/mysterious-organism
- Handoff template: `C:\Users\arieg\.config\opencode\skills\handoff\references\handoff-template.md`
