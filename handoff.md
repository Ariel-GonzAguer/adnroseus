# Handoff

## Metadata

- Updated (UTC): 2026-12-28T18:35:00Z (aprox.)
- Author: sdd-dl (orquestador SDD) en OpenCode con GLM 5.3 Flash Abliterated (free, Infron)
- Project directory: `C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn`
- Git branch / HEAD: `main` @ 2 commits (`feat: scaffold and DNA logic foundation (Phase 1)` + `chore(release): 0.1.0 changelog and roadmap Phase 1 complete`)
- Status: COMPLETE (Phase 1) / WAITING_USER (Phase 2 no iniciada)

## Original objective

Crear un juego web con visuales tipo Doom basado en el repo `mysterious-organism`
(https://github.com/Ariel-GonzAguer/mysterious-organism), usando SDD completo:
Phaser (motor), Waku solo si hiciera falta metaframework (decisión final: Vite + React),
Zustand (estado), TypeScript + pnpm + oxlint + oxfmt + Vitest, backend PocketBase en la VPS
con el agente `vps-windows` para leaderboard + guardado de partidas, con foco en
accesibilidad, UX, responsivo y web.

## Current state

- **Phase 1 del roadmap COMPLETA y mergeada** a `main` (`state: merged`).
  - Commit inicial: `feat: scaffold and DNA logic foundation (Phase 1)`.
  - Commit de release: `chore(release): 0.1.0 changelog and roadmap Phase 1 complete`.
  - `CHANGELOG.md` 0.1.0 creado. Roadmap Phase 1 marcada completa.
- Implementado: scaffold (Vite 8 + React 19 + TS + Tailwind 4 + oxlint/oxfmt + Vitest),
  `src/logic/dna.ts` (port con bug `mutate()` corregido), `src/logic/stats.ts`
  (stats deterministas por conteo de bases), `src/stores/` (settings persistente y
  game con transiciones legales). 40 tests en 6 archivos, todos pasando.
- Validación: 8/8 VAL PASS con evidencia en `validation.md`. **Desviación asentada**:
  los 3 intentos de validator independiente fallaron por límites del proveedor
  (2 por límite de uso, 1 cancelado por bloqueo de shell del subagente) y la validó
  el implementador con comandos reales. El usuario aprobó continuar con este modelo
  (GLM 5.3 Flash Abliterated vía Infron) para todo.
- Trazabilidad: `trace.js` sin gaps. SDD STATUS: `merged`, 0 blocking.
- No hay cambios del working tree ajenos a esta feature.

## Decisions and constraints

- Concepto aprobado: FPS con ADN como mecánica (las mutaciones cambian los stats de los enemigos).
- Shell: Vite + React (Waku descartado por decisión del usuario); Phaser llega en Phase 2.
- Backend: PocketBase en la VPS con el agente `vps-windows` (Phase 4), colecciones
  `players`, `scores`, `runs`.
- Accesibilidad WCAG 2.2 AA como requisito transversal.
- Corrección del bug `mutate()` del repo original: aprobada por el usuario en el spec.
- Commits: el usuario aprobó el commit inicial y el de release en `main`. A partir de
  ahora, cada feature nueva usa rama `phase-N-*` desde `main` solo si el usuario la pide.
- Modelo para subagentes: GLM 5.3 Flash Abliterated (free) vía Infron (pedido por el
  usuario). OpenRouter free bloqueado por ZDR/training en la cuenta
  (https://openrouter.ai/settings/privacy): no reintentar por ahí.
- `pnpm create vite . --overwrite` limpia el directorio destino: nunca usarlo en una raíz
  con artefactos SDD.

## Changes made

### Files

- Todo lo de Phase 1 está committeado (ver `git log`). Claves:
  - `specs/constitution/{mission,tech-stack,roadmap}.md`: constitución; Phase 1 marcada [x].
  - `specs/2026-12-28-fundacion-adn/`: spec completa con validation.md 8/8 PASS y `state: merged`.
  - `src/logic/{dna,stats}.ts` + tests, `src/stores/*` + tests, `src/ui/App.test.tsx`.
  - `CHANGELOG.md` (0.1.0), `handoff.md`.

### Environment or external systems

- Ningún sistema externo tocado. PocketBase (Phase 4) pendiente vía `vps-windows`.

## Verification

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm typecheck` | PASS | exit 0 |
| `pnpm lint` | PASS | oxlint exit 0 |
| `pnpm format:check` | PASS | oxfmt exit 0 (31 files) |
| `pnpm test` | PASS | 40/40 tests, 6 archivos |
| `pnpm build` | PASS | dist generado (js 218.63 kB / gzip 68.53 kB) |
| `pnpm dev` | PASS | Vite :5173, HTML + transform sin errores (limitación: sin consola de navegador real) |
| SDD status/trace | PASS | `merged`, 8/8 VAL PASS, trace sin gaps |

## Next steps

1. Crear el feature spec de **Phase 2 — Motor FPS y gameplay** (raycasting estilo Doom
   con Phaser, movimiento/disparo, enemigos-organismos con mutación, HUD React).
   Antes: correr `status.js`/`trace.js` desde la raíz del proyecto.
2. Las fases posteriores (3: UI/a11y/móvil, 4: PocketBase con `vps-windows`,
   5: QA/deploys) siguen el roadmap en `specs/constitution/roadmap.md`.

## Risks and blockers

- Validación independiente por subagente es inestable con los modelos free disponibles;
  si vuelve a fallar, validar con comandos reales y asentar la desviación (como se hizo).
- Balance de stats (`STAT_RANGES`) es un estimado: se ajusta en Phase 2 con gameplay real
  vía change control del spec.

## Resume checklist

1. Leé las instrucciones del proyecto y este handoff.
2. Verificá rama `main` (2 commits), working tree limpio y `specs/2026-12-28-fundacion-adn/state.md` en `merged`.
3. Corré `node $HOME/.config/opencode/sdd-dl/scripts/status.js` y `trace.js` en la raíz del proyecto.
4. Continuá por la primera acción pendiente (Next steps 1).

## References

- Spec de Phase 1: `specs/2026-12-28-fundacion-adn/` (completa, `merged`)
- Constitución y roadmap: `specs/constitution/`
- CHANGELOG: `CHANGELOG.md` (0.1.0)
- Repo base: https://github.com/Ariel-GonzAguer/mysterious-organism
- Handoff template: `C:\Users\arieg\.config\opencode\skills\handoff\references\handoff-template.md`
