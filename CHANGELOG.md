# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
