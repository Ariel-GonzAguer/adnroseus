# Handoff

## Metadata

- Updated (UTC): 2026-12-29
- Author: sdd-dl orquestador (OpenCode, GLM 5.3 Flash)
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn
- Git branch / HEAD: main @ d6b9aa6 (feat phase 7: 2fb7bc5, release: d6b9aa6)
- Status: COMPLETE

## Original objective

Phase 7 del roadmap SDD de adnroseus: rediseño visual "abismo bioluminiscente"
(menús, HUD, motor, sprites) con la skill impeccable, sin tocar gameplay ni
accesibilidad. Spec: `specs/2026-12-29-visual-abisal/`.

## Current state

- state.md: `merged`. Phase 7 cerrada: VALID-030..035 6/6 PASS, suite 177/177,
  typecheck/lint/format/build 0, roadmap marcada [x], changelog 0.5.0.
- Commits en main: `2fb7bc5 feat: abyssal visual identity (phase 7)` (código,
  assets, specs, changelog, version.ts) y `d6b9aa6 chore(release): 0.5.0`
  (package.json). Solo `.impeccable-shots/` queda sin trackear.
- Deploy pendiente: lo corre Ariel con `pnpm deploy:netlify`.

## Decisions and constraints

- Dirección visual aprobada: abismo bioluminiscente (NO Doom). Fuente de
  verdad: PRODUCT.md.
- Commits solo con aprobación explícita de Ariel; nunca push a main sin pedirlo.
- `text-zinc-100` aceptado como color de texto neutro (no superficie); decisión
  registrada en state.md.
- Sprites: generados con `opencode/gemini-nano-banana-2.1` (el modelo
  `google/gemini-nano-banana-3` da "API key not valid"). Chroma-key del fondo
  magenta hecho con script node (@napi-rs/canvas), no ffmpeg: ffmpeg colorkey
  deja RGB magenta residual bajo alpha 0.
- Fuente Press Start 2P: usar el subset latin de Google Fonts (12512 bytes,
  URL e3t4euO8T-267oIAQAu6jDQyK3nVivM.woff2). El primer bloque del CSS es
  cyrillic-ext.
- Validator SDD corre sin shell: el orquestador ejecuta los checks y registra
  la desviación en validation.md (precedente fases 2-7).
- Phase 6 (intro cinematic) espera los videos que genera Ariel con SandBase.

## Changes made

### Files

- `src/index.css`: tokens @theme (abyss/sanguis/bio), @font-face, .scanlines
  con variantes high-contrast (dim) y reduce-motion (content: none).
- `src/ui/AmbientBackground.tsx`: nuevo, partículas bio en canvas.
- `src/ui/menus.tsx`, `src/ui/SettingsMenu.tsx`, `src/ui/Leaderboard.tsx`,
  `src/ui/VersionBanner.tsx`, `src/ui/TouchControls.tsx`: rediseño membrana.
- `src/ui/GameCanvas.tsx`: HUD con tokens, "Mut N" (indicador de mutación),
  scanlines en el contenedor del juego.
- `src/stores/gameStore.ts`: estado `mutations` + `setMutations`.
- `src/game/engine.ts`: `SPRITE_MANIFEST` + preload, color de enemigo rosa,
  `pushMutations()` por frame.
- `src/game/render.ts`: RenderScene refactorizado a CanvasTexture con
  billboards por columna (spriteSlice con clamp) y fallback procedural.
- `src/game/render.test.ts`: nuevo, 6 tests (slicing + billboard path con PNG
  reales: >200 px rosa, 0 px magenta, fallback).
- `src/ui/hud.test.tsx`: 2 casos de indicador de mutación.
- `public/fonts/press-start-2p-latin.woff2`: nuevo (latin, 12512 bytes).
- `public/sprites/sanguis-drifter.png` (41 KB), `sanguis-spiker.png` (90 KB):
  nuevos, 256x256, fondo transparente real.
- `public/sw.js`: cache adn-shell-v2 precachea offline + fuente + sprites.
- `PRODUCT.md`: nuevo, dirección visual (requisito de impeccable).
- `specs/2026-12-29-visual-abisal/`: spec completa, state=validated.
- `specs/constitution/roadmap.md`: Phase 5 marcada [x] (de fase anterior).
- `CHANGELOG.md`: entrada [0.5.0].
- `.impeccable-shots/`: capturas de verificación (no commitear; candidato a
  .gitignore junto con la verificación visual).

### Environment or external systems

- Ninguno en esta fase (sin deploy; el deploy lo ejecuta Ariel con
  `pnpm deploy:netlify`).

## Verification

| Check                                                | Result | Evidence                                                                                                                                             |
| ---------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                          | PASS   | 177/177 en 23 archivos                                                                                                                               |
| `pnpm typecheck` / `lint` / `format:check` / `build` | PASS   | todos en 0; sprites y fuente en dist                                                                                                                 |
| Validator independiente (2 rondas)                   | PASS   | ronda 1: FAIL (chroma-key residual, subset de fuente, scanlines en reduce-motion, mutación faltante); ronda 2: PASS con reservas (ver validation.md) |
| `node .../trace.js visual-abisal`                    | PASS   | sin issues de trazabilidad                                                                                                                           |
| `node .../status.js`                                 | PASS   | state validated, 6/6 VAL PASS, 0 blocking                                                                                                            |
| Capturas Chrome DevTools (menu-final, ingame-final)  | PASS   | look abisal confirmado en desktop y móvil; ningún organismo en cuadro (enemigos idle sin LOS), billboard cubierto por tests de píxeles               |

## Next steps

1. Deploy: correr `pnpm deploy:netlify` (Ariel) y verificar en producción:
   versión 0.5.0, sprites servidos (`/sprites/*.png`), fuente y sw.js v2.
2. Phase 6 (intro cinematic): spec SDD propia cuando los videos de SandBase
   estén listos.
3. Opcional: agregar `.impeccable-shots/` a .gitignore.

## Risks and blockers

- El billboard no fue capturado con un enemigo en cuadro (IA idle sin línea de
  vista con el jugador quieto); la evidencia del render con sprites reales es
  automatizada (render.test.ts). Verificación visual pendiente en partida real
  o en el deploy.
- CNAME viejo `adn` en Cloudflare (a `adnadn.netlify.app`): no eliminar hasta
  confirmar el dominio nuevo.

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch, working tree and referenced artifacts against the actual state.
3. Resolve any discrepancy before changing files.
4. Start with the first pending action and preserve pre-existing changes.

## References

- `specs/2026-12-29-visual-abisal/` (requirements, plan, validation, state)
- `PRODUCT.md`
- `specs/constitution/roadmap.md`
- `.impeccable-shots/menu-final.png`, `.impeccable-shots/ingame-final.png`
