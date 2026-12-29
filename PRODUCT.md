# PRODUCT.md — adnroseus

## What

adnroseus is a browser FPS built on the Codecademy `mysterious-organism` repo. The enemy is
_sanguis roseus_ ("pink blood"), an abyssal organism found next to hydrothermal vents whose
15-base genome mutates when it takes damage, changing its combat stats.

## Who

Spanish-speaking players looking for short, accessible arcade sessions, on desktop and mobile.

## Visual world

**Deep-sea abyss meets retro 90s FPS** (approved by Ariel, 2026-12-29). It is NOT Doom:
no hell-brown, no military. The palette and texture come from the ocean floor:

- **Abyssal base**: near-black blue-greens (`#04080f` family) for backgrounds and void.
- **Sanguis accent**: rose/crimson (`#ff4d6d` family) reserved for mutation, damage and
  primary actions. The organism is literally pink blood.
- **Bioluminescent light**: cold cyan/teal for ambient life, hints and safe signals.
- **Texture**: subtle CRT scanlines, organic/membrane-like dialog edges (never plain cards),
  pixel display type for the title, restrained glow.
- **Enemies**: translucent rose organisms (sprites generated with nano banana), not demons.

## Constraints

- WCAG 2.2 AA; `reduce-motion` disables all ambient animation; `high-contrast` remaps tokens
  to brighter values.
- Works offline (service worker); fonts self-hosted, no runtime CDN dependency.
- Engine stays pure: `src/game/` testable without canvas; Phaser boots only behind stubs.
- Success: the game feels like descending into a bioluminescent trench, unmistakable in a
  screenshot, with zero accessibility regressions.
