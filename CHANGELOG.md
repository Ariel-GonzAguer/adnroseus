# Changelog

<!-- sdd-changelog:last-commit=c8ea39e801554743f0a96f26d0174617f0c51d14 -->

## [0.9.0] - 2026-12-30

### Added

- Ocean stress meter (REQ-047, `src/game/climate.ts` + `src/ui/GameCanvas.tsx`): pure `oceanStress(wave)` derives pH (8.1 → 7.7), thermal anomaly (0 → +2.0 °C) and a normalized level that saturates at wave 10, with no new fields in saved runs; the HUD shows `hud-climate` with pH/°C text, an `aria-label` and the AA token shared with the rest of the HUD.
- Climate-accelerated mutation (REQ-048): `stressMutations(wave)` adds 0 extra mutations on waves 1-2, +1 every two waves up to an explicit cap of 4; `spawnWave()` applies them and re-derives stats, while `damageOrganism` still mutates once per surviving shot. The HUD shows the "Mutación acelerada por oleada" hint from wave 3.
- Collectible field logs (REQ-049): four entries with real, cited data and https sources (`src/content/climateLogs.ts`), placed once per run in walkable cells (`pickupSpots`) and read in an accessible dialog (focus trap, Escape, source link) that pauses the game; progress persists per browser in localStorage with silent fallback, and found logs are listed in a popover in the start and pause menus. `field-log.png` is generated procedurally (`scripts/generate-field-log.mjs`) and precached in service worker `adn-shell-v6`.
- Climate narrative copy (REQ-050, `src/content/climateCopy.ts`): landing hook "El océano se calienta. Algo despierta." and a game-over context line per stress band, with a tone blacklist test (no moral imperatives, no guilt).
- Rescued-cat counter (REQ-052, `src/services/catCounter.ts`): persistent per-browser counter shown in the start menu as "Gatos encontrados: N"; +1 per cat pickup next to the existing heal, silent fallback when storage fails.
- Touch look on mobile (REQ-053, `src/game/touchInput.ts` + `src/ui/TouchControls.tsx`): dragging horizontally on the right half of the screen rotates the camera (look zone with `touch-action: none`, one pointer at a time, multi-touch with joystick and FIRE); `externalInput.lookDx` is consumed once per frame and scaled to mouse-pixel units so the settings sensitivity applies equally to mouse and touch.
- Main menu: leaderboard and field logs open as accessible popovers (focus trap, Escape, Cerrar) instead of always-visible panels; single left-aligned column on desktop (`Dialog wide`) with a larger title.

### Changed

- Shot balance: narrower cone (±10° with FOV 60°, `SHOT_CONE_FOV_RATIO = 6`) and range 12 cells (`SHOT_RANGE`).
- Phaser keyboard is only captured while playing (`keyboardEnabled(phase, readingLog)`), so typing the player name on game over is no longer eaten by WASD.
- The score submission form disappears once the score is confirmed and comes back as a retry if the request fails.

### Tests

- 362 tests in 33 files (+68): climate helpers (`oceanStress`, `stressMutations`), spawn-wave stress mutations and `damageOrganism` regression, field-log structure/pickup/UI/persistence, climate copy tone, HUD meter/hint/restore, cat counter, touch look (`lookDx` and look zone), focus trap in the log dialog and draw-call budget with a field log. typecheck/lint/format/build all clean.

### Notes

- Phase 11 of the roadmap complete (`specs/2026-12-29-cambio-climatico/`, 7/7 VAL PASS with evidence, 25/25 tasks). REQ-052 (cat counter) and REQ-053 (touch look) were added by change control at Ariel's request; validation ran directly in the orchestrator session without the validator subagent at Ariel's request. Deviation logged: `field-log.png` is procedural (nano-banana still without a valid API key).
- Manual checks pending (human): advanced-wave difficulty from mutations and picking up/reading a field log in a live run.
- Open roadmap phase: Phase 6 (intro cinematic).

## [0.8.0] - 2026-12-29

### Added

- Textured floor and ceiling with real perspective (REQ-039, `src/game/render.ts` + `src/game/atmosphere.ts`): every scanline projects to a constant world distance and samples repeating tiles (`floor-sand` abyssal sand, `ceiling-water` seen from below) along per-column ray directions, with a depth gradient toward the horizon, per-surface fog and animated 2D caustics. The surface is composed into an offscreen buffer (320 columns, 60 rows cap) with packed Uint32 writes and blitted with a single `drawImage` per surface; the exact water color (`#0a1a2a`) dissolves the horizon.
- Underwater distance fog (REQ-040): channel-dependent absorption (`fogStrength`/`fogMix`) fades walls, floor, ceiling and sprites toward the water color, losing red faster than blue, with a hard dissolve at `FOG_CUTOFF` (9 cells) and a 16-step pre-mixed variant cache for walls. The flat high-contrast path stays unfogged.
- Living-water atmosphere (REQ-041): animated caustics (`causticPhase`, 6 s period), marine snow with parallax tied to the player's `dir` and deterministic bubbles rising from the floor (≤ 60 `fillRect` total, no `Math.random` in render). `reduceMotion` freezes every time-driven effect (identical frames) while keeping gradient, fog and textured surfaces.
- Walls with algae and animals in 3D (REQ-042): a precomposed growth layer (kelp/anemone sprites) over the reef tile varies per wall cell via a stable hash (`growthVariant`, 4 variants, composed once and cached), plus wall-attached kelp/anemone billboards with z-buffer occlusion and pure sway (`swayPhase`). High-contrast mode skips growth and decorative props.
- Five new ocean sprites (REQ-043): `floor-sand` (256²), `ceiling-water` (256²), `marine-snow` (64²), `kelp` (128×256) and `anemone` (128²), generated procedurally and deterministically with `scripts/generate-ocean-sprites.mjs` (nano-banana failed: invalid API key, deviation logged in the spec), with real transparency where needed, seamless tile edges and a 129 KB budget; precached in `SPRITE_MANIFEST` and service worker cache `adn-shell-v5`. Missing textures fall back to the current flat bands with no errors.
- Reusable lore (REQ-044, `src/content/lore.ts`): who sanguis roseus is (hydrothermal-vent colony that devours marine life and mutates to survive out of water), why it is exterminated (defense, not sport) and a wave-based game-over closing line. `premiseShort` (214 chars) shows on the start screen with AA contrast; `premiseLong` (3 acts: vent → marine invasion → land threat, 874 chars) is ready for the Phase 6 intro video.
- Anti-abuse front for the PocketBase backend (parallel task): scores submit only `score`/`wave` with the authenticated username (no display-name editing), local validation (integers ≥ 0, wave ≤ 500, score ≤ 2 000 000, and `maxCoherentScore(wave)`: the perfect-run maximum `50w² + 350w` plus a 20% margin, so legitimate wave-35+ runs are accepted while inflated scores are still rejected), 30 s/1 h cooldowns with a clear 429 message and no retry loops, generic invalid-credentials message on auth failures, friendly validation errors, `username` trimmed and validated (`^[A-Za-z0-9_\- ]{2,30}$`), no email fields, and leaderboard ordering by score then `created`. The PocketBase hook on the VPS was raised to the same formula.

### Changed

- `drawWorld` now receives `time` and `reduceMotion` from the engine (`src/game/engine.ts`), so atmosphere, caustics and sway run on the scene clock and freeze under reduced motion.
- `paintSurface` optimized after measuring ~89 fps in a real session: per-column directions scaled once per frame, caustics evaluated per 8-px block with exact trig decomposition, 60-row surface cap and packed Uint32 writes; in-game average back to ~115 fps (120 Hz display).

### Tests

- 294 tests in 28 files (+46): pure-helper suites (`atmosphere.test.ts` 18: texel wrap with negatives, fog at 3 distances, caustic determinism/period, sway, growth over 100 cells, snow/bubble particle fields), ocean pixel suites (`render-ocean.test.ts` 21: floor/ceiling variation, exact horizon color, z-buffer occlusion, fallback bands, red-vs-blue fog, high-contrast flat path, atmosphere motion/reduce-motion freeze, no `Math.random`, per-cell growth variation, prop occlusion, sprite sizes/alpha/tileability/budget/manifest+SW, forbidden-API spy), lore suites (7) and menu lore cases; `render.test.ts` y-side premise corrected. typecheck/lint/format/build all clean.

### Notes

- Phase 10 of the roadmap complete (`specs/2026-12-29-oceano-3d/`, 8/8 VAL PASS with evidence, 34/34 tasks). Validation ran in the orchestrator session at Ariel's explicit request after three sdd-dl-validator attempts failed (two free-limit, one cancelled with shell issues); deviation logged in `validation.md`.
- Non-blocking debt: re-measure fps on an advanced wave and capture the game-over lore screen in a real session.
- Score coherence limits raised (Ariel's call): the old linear cap (wave+1)×2000 rejected perfect wave-35+ runs (73 500 pts); the hook and the local validation now use the game's actual progression `50w² + 350w` with a 20% margin and a 2 000 000 absolute cap.

## [0.7.0] - 2026-12-28

### Added

- Reef wall textures (REQ-035, `src/game/render.ts` + `src/game/raycaster.ts`): the raycaster now samples a `wallX` hit coordinate per column (DDA, anti-mirror flip) and draws Wolfenstein-style texture columns of a deep-sea reef tile, with capped vertical repeats (≤ 3) on very close walls. Distance shading and side darkening are baked into cached pre-darkened tile variants (16 quantized steps), so the textured path is segment-only with no per-column overlay.
- Wall tile asset (REQ-036): `public/sprites/wall-reef.png` (nano-banana 2.1 reef texture, 256×256, edges cross-faded by `scripts/process-wall-reef.mjs` for seamless tiling), precached in `SPRITE_MANIFEST` and service worker cache `adn-shell-v4`. Missing texture falls back to the flat path.
- Wall helpers as pure functions: `wallTexX`, `wallSegments`, `wallShade` (exported, unit-tested) plus `PROJECTION` export.

### Changed

- High-contrast keeps the pre-Phase 9 flat walls bit-for-bit (colors, distance shading and bioluminescent veins unchanged); texture rendering is skipped via `drawWorld(..., { textured: !highContrast })` (`src/game/engine.ts`).

### Fixed

- Frame pacing measurement correction during validation: earlier ~50 fps readings were taken on the pause menu (menu particles), not in gameplay; in-game measurements show 121 fps with textured walls (p95 8.5 ms, 120 Hz display), matching the flat path.

### Tests

- 207 tests in 25 files: new pixel tests (vertical texture variation, exact flat color under high-contrast, y-side vs x-side darkening), draw-call budget spy (≤ 3 drawImage/column, 0 overlays), tile continuity of edges, `wallX` unit tests in the raycaster; typecheck/lint/format/build all clean.

### Notes

- Phase 9 of the roadmap complete (`specs/2026-12-28-paredes-vida-marina/`, 4/4 VAL PASS; independent validator + re-verified fixes H1-H3). REQ-038 AC adjusted via change log with Ariel's approval (pre-baked shading instead of per-column overlay).
- Pending: none for this phase. Next candidate phases: intro cinematic (Phase 6, videos via SandBase).

## [0.6.0] - 2026-12-29

### Added

- Damage color feedback for organisms (`src/game/combatFeedback.ts`, `src/game/render.ts`): every hit shifts the organism's tint along a rose → crimson → deep-red gradient (`damageColor`); tinted texture variants are pre-generated per quantized stage with `source-atop`, preserving sprite transparency, with the procedural fallback using the same gradient.
- Player damage flash (`damageFeedback` + `RenderScene.drawDamageFlash`): transparent red overlay fading out over ~500 ms on every hit taken; static lower alpha under reduce-motion (it is game information, not decoration).
- Proximity radar (`radarPoint` + `RenderScene.drawRadar`): circular bio ring at the top center of the HUD, player at the middle facing up, living organisms as sanguis blips within `CHASE_RANGE`, clamped to the ring edge when out of range.
- Floating life bars (`lifeBarGeom`): every visible organism shows a bar over its billboard with width proportional to remaining life and damage-gradient fill; hidden when a wall fully occludes the organism.
- Ginger cat health pickup (REQ-034, at Ariel's request): `public/sprites/red-cat.png` (nano-banana pixel-art tabby, chroma-keyed to transparency, 256x256), spawn every 15 s at a random walkable tile (`src/game/pickup.ts`), heals 30 HP on contact via the store's clamped `heal()`; precached in `SPRITE_MANIFEST` and service worker cache `adn-shell-v3`.
- Credits and version in the UI (`src/ui/menus.tsx`): "creado por Gato Rojo Lab" with an accessible link to gatorojolab.com on the landing, and `v{version}` visible on the landing and the pause menu.

### Fixed

- Life bars render only for organisms (the cat pickup no longer shows a spurious full-health bar); radar range now imports `CHASE_RANGE` instead of duplicating the constant; `applyHeal` duplication removed (clamping lives only in the store).
- Overlays (radar, damage flash, muzzle flash/hit marker) painted after `drawWorld` were wiped by the next frame's `refresh()` and never reached the GPU; rendering now composes everything and calls `commit()` once per frame. Verified in-game: the radar is now visible (previously absent).
- Damage tint contrast: the mid-damage color darkened (`0xe63950` → `0xd92638`), the gradient leaves rose faster on the first hits (quadratic ease) and the tint alpha rose 0.45 → 0.75, so a single hit is clearly visible. Covered by a new pixel test asserting the green channel drops on a damaged organism.

### Tests

- 197 tests in 25 files: 17 new pure-logic tests (`combatFeedback.test.ts`, `pickup.test.ts`), credit/version menu cases and 4 new render pixel tests (damage tint shift, radar blips, damage flash overlay, procedural fallback); typecheck/lint/format/build all clean.

### Notes

- Phase 8 of the roadmap complete (`specs/2026-12-29-feedback-combate/`, 7/7 VAL PASS; independent validator + re-verification of 3 non-blocking fixes).
- Pending: in-game manual check (color per hit, flash, radar, cat heal) during a real play session.

## [0.5.0] - 2026-12-29

### Added

- Abyssal bioluminescent visual identity across the whole game (PRODUCT.md): abyss blue-black surfaces, sanguis rose accents, bio cyan highlights, subtle CRT scanlines and self-hosted Press Start 2P pixel font (`public/fonts/press-start-2p-latin.woff2`, latin subset, OFL license); design tokens in `@theme` (`src/index.css`).
- Ambient background canvas (`src/ui/AmbientBackground.tsx`): drifting bioluminescent motes with pure helpers (`createMotes`/`stepMotes`/`drawFrame`), DPR-aware, paused when hidden or under reduce-motion.
- Membrane-framed dialogs and menus (`src/ui/menus.tsx`, `src/ui/SettingsMenu.tsx`, `src/ui/Leaderboard.tsx`): irregular organic radii, bio border glow, sanguis primary buttons, pixel-font title with glow.
- Generated enemy sprites (`public/sprites/sanguis-drifter.png`, `sanguis-spiker.png`, 256x256, transparent): nano-banana generation with magenta chroma-key post-processing; `SPRITE_MANIFEST` preload in `GameScene` and billboard textures per organism.
- True billboard rendering (`src/game/render.ts`): `RenderScene` redrawn onto a `CanvasTexture` with Wolfenstein-style per-column `drawImage` slicing (`spriteSlice`), z-buffer occlusion and procedural fallback (tinted column + bioluminescent eyes) when a texture is missing.
- Mutation indicator in the HUD (`src/stores/gameStore.ts`, `src/game/engine.ts`, `src/ui/GameCanvas.tsx`): highest mutation count among living organisms, shown as "Mut N" with a sanguis accent only while N > 0.
- Offline identity: the service worker (`adn-shell-v2`) precaches the pixel font and both sprites alongside `offline.html`.

### Changed

- Abyssal engine palette: sky `0x04080f`, floor `0x0a1422`, walls `0x16273d`/`0x1f3552` with bioluminescent veins (`0x1f6f8a`) every ~48 columns; rose enemies (`0xff7590`), bio eyes, rose muzzle flash. No Doom gray/red remains.
- Accessibility on the new palette: high-contrast remaps abyss/bio tokens; reduce-motion disables scanlines entirely (`content: none`) and freezes the ambient canvas.

### Tests

- 177 tests in 23 files: new `spriteSlice` clamping tests, `RenderScene` billboard-path pixel tests with the real PNGs (>200 organism pixels, 0 magenta pixels in frame), fallback coverage and 2 HUD mutation-indicator cases; typecheck/lint/format/build all clean.

### Notes

- Phase 7 of the roadmap complete. Phase 6 (intro cinematic with SandBase videos, pending on Ariel) comes next.
- Independent validator round 1 failed on chroma-key residue (RGB magenta under alpha 0), wrong font subset (cyrillic-ext instead of latin), scanlines active under reduce-motion and the missing mutation indicator; all fixed and re-validated to 6/6 PASS. Checks ran in the orchestrator session because the validator session lacks shell permissions (see `specs/2026-12-29-visual-abisal/validation.md`).

## 2026-12-28

- feat: agregar .commandcode al archivo .gitignore
- feat: implement entrega-version-deploy feature with version management and service worker
- docs: phase 4 complete handoff
- chore(release): 0.4.0

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] - 2026-12-28

### Added

- PocketBase integration (`src/services/pb.ts`, `src/services/savedRun.ts`): typed client over the official `pocketbase` SDK configured via `VITE_POCKETBASE_URL` (see `.env.example`); silent sign-up (`signUpOrIn`) with credentials persisted in localStorage (`adn-pb-credentials`); `submitScore`, `fetchTopScores` and `saveRun`/`loadRun` with per-player run ids (`adn-run-id:<playerId>`) and catchable `PbServiceError` degradation, so the game stays fully playable offline.
- Global leaderboard: finished runs are submitted from the game-over screen (on name confirm or when leaving, guarded against duplicates) best-effort with a visible `sending`/`sent`/`failed` status; the start-menu leaderboard shows the PocketBase top 10 with the local board as offline fallback (`src/ui/Leaderboard.tsx`, `src/stores/scoresStore.ts`).
- Saved runs: snapshot on pause/exit to menu (local always, remote best-effort) and a "Continuar" button that restores wave/score/health/ammo faithfully; wave restore lands on the saved wave via the pure `initialWave` helper and `OrganismManager.seekWave` (`src/game/engine.ts`, `src/game/organism.ts`, `src/stores/gameStore.ts`).
- Backend on the VPS (via the `vps-windows` agent): dedicated `pocketbase@adn` instance at `https://api-adn.gatorojolab.com` (TLS, daily backups, admin panel SSH-only), collections `players`/`scores`/`runs` with ownership rules and rate limits; anonymous listing of `runs` blocked with a PB hook; CORS allowlist (dev origins + `adnadn.netlify.app` + `adn.gatorojolab.com`); DNS CNAME for the upcoming custom domain.
- QA script `scripts/pb-validate.mjs`: 11 HTTP checks against the live instance (rules, ownership, run round-trip); 11/11 PASS.
- Copy cleanup: all "Doom" references removed from UI copy, meta description, comments and the constitution.

### Tests

- 14 service tests with a fake PB client, plus integration tests for submission states, leaderboard fallback, snapshot/continue and the no-duplicate-submit guard; test env forces an empty `VITE_POCKETBASE_URL` for determinism. 140 tests in 17 files; typecheck/lint/format/build all clean.

### Notes

- Phase 4 of the roadmap complete. Phase 5 (integration, QA, Netlify deploy) is next; Phase 6 (intro cinematic via SandBase) was added to the roadmap.
- Two independent validator rounds: round 1 found the wave-restore reset and the remote/local name mismatch (both fixed); round 2 PASS with a minor double-submit guard added afterwards. Checks were executed in the orchestrator session because the validator session lacks pnpm permissions (see `specs/2026-12-28-backend-leaderboard/validation.md`).

## [0.3.0] - 2026-12-28

### Added

- Accessible React menus (`src/ui/menus.tsx`, `src/ui/FocusTrap.ts`): start, pause and game-over overlays as `role="dialog"` + `aria-modal` layers with a hand-rolled focus trap (Tab cycling, focus restore on close), all keyboard-operable; Escape pauses and resumes.
- Local leaderboard (`src/stores/scoresStore.ts`, `src/ui/Leaderboard.tsx`): persisted top 10 (localStorage `adn-scores`) with score/wave/date, optional player name saved from the game-over screen, rendered as a semantic ordered list on the start menu.
- Touch controls (`src/game/touchInput.ts`, `src/ui/TouchControls.tsx`): virtual joystick (Pointer Events, contact-point origin, normalized and clamped vector) and a fire button, shown only on coarse-pointer devices; input is injected into `GameScene` through a shared `externalInput`, so touch shots go through the same `shouldFire` gate as the keyboard.
- Settings wired to the engine (`src/ui/SettingsMenu.tsx`, `src/game/engine.ts`): look sensitivity (0.5..2) scales both mouse and keyboard turning via the pure `nextDir` helper; `reduceMotion` suppresses muzzle flash and hit markers via `shotFeedback` and CSS transitions; `highContrast` applies brighter tokens over HUD and menus (`src/index.css`); `prefers-reduced-motion` is the initial default.
- Responsive and safe-area layout: HUD and touch controls respect `env(safe-area-inset-*)`, HUD keyboard hint hidden on touch, crosshair pinned to the exact screen center, verified at 360x800.
- Test coverage for menus, focus trap, scores store, touch input math and the settings→engine connection (`nextDir`, `shotFeedback`). 111 tests in 16 files.

### Notes

- Phase 3 of the roadmap complete. Phase 4 (PocketBase leaderboard + save on the VPS) replaces the local leaderboard storage.
- Independent validator round 1 found two gaps (HUD missing safe-area, no settings→engine tests); both were fixed and re-validated to 4/4 PASS. Automated checks ran in the orchestrator session because the validator session lacks pnpm permissions (see `specs/2026-12-28-ui-accesibilidad-movil/validation.md`).
- WCAG 2.2 AA audit performed with Chrome DevTools MCP on desktop and emulated mobile (a11y tree, console, screenshots).

## [0.2.0] - 2026-12-28

### Added

- Raycasting engine in pure TypeScript (`src/game/raycaster.ts`): DDA grid casting with perpendicular-distance fisheye correction, plus a deterministic 32x32 lab map (`src/game/map.ts`) with closed borders and pure collision checks (`canWalkTo`).
- FPS gameplay (`src/game/engine.ts`): WASD/arrow movement with delta-time and axis-separated wall collision, mouse look via pointer deltas, shooting with a 250 ms cooldown, ammo gating and cone damage requiring line of sight; muzzle flash and hit marker feedback.
- Organism enemies (`src/game/organism.ts`): wave manager (`OrganismManager`) wrapping the Phase 1 DNA logic. Enemies spawn per wave, chase with line-of-sight AI, mutate their DNA and re-derive stats when damaged, damage the player on contact with a per-enemy cooldown and award score on death.
- 2.5D renderer (`src/game/render.ts`): per-column wall slices with distance fog, billboard sprites with z-buffer occlusion and procedural organism look (no external assets).
- Accessible HUD overlay (`src/ui/GameCanvas.tsx`): live health with `aria-live` announcements on critical changes, ammo, score and wave; per-field Zustand selectors, pointer-events disabled, blur pauses the game, AA contrast.
- Test coverage for combat and rendering math: raycaster (distances, fisheye, borders), collision, mutation on damage, death-to-score, shot line of sight, attack cooldown, sprite projection (`spriteScreenX`/`spriteHeight`) and the pure shoot gate (`shouldFire`). 78 tests in 11 files.

### Notes

- Phase 2 of the roadmap complete. Phase 3 (React menus, touch controls and full WCAG 2.2 AA audit) comes next.
- Independent validator (GLM 5.3 Flash via River) reviewed the feature; its findings (shots passing through walls, HUD contrast below AA, missing combat test coverage) were fixed and re-validated. Automated checks ran in the orchestrator session because the validator session lacks pnpm permissions (see `specs/2026-12-28-motor-fps-gameplay/validation.md`).

## [0.1.0] - 2026-12-28

### Added

- Project scaffold: Vite 8 + React 19 + TypeScript (strict), Tailwind CSS 4, pnpm, oxlint, oxfmt and Vitest (jsdom) with validation scripts (`typecheck`, `lint`, `format:check`, `test`, `build`).
- DNA logic module (`src/logic/dna.ts`) ported from `mysterious-organism`: `returnRandBase`, `mockUpStrand`, specimen factory (`createSpecimen`) with `mutate`, `compareDNA` and `willLikelySurvive`; fixes the original `indexOf` bug in `mutate()`.
- Deterministic stat derivation from DNA (`src/logic/stats.ts`): life (GC content), damage (T content) and speed (A content) with bounded ranges.
- Zustand stores (`src/stores/`): `settingsStore` with localStorage persistence and accessibility defaults; `gameStore` with legal phase transitions (`menu | playing | paused | gameOver`) and vitals/score actions.
- SDD artifacts: constitution (`specs/constitution/`) and feature spec `2026-12-28-fundacion-adn` (requirements, plan, validation, state) with 40 passing tests.

### Notes

- Phase 1 of the roadmap complete. Phase 2 (Phaser FPS engine and gameplay) comes next.
- Validation executed by the implementer with real command evidence after the independent validator agents failed on provider limits (see `specs/2026-12-28-fundacion-adn/validation.md`).
