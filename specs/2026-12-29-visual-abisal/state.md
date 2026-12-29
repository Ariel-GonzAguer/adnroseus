---
state: merged
feature: visual-abisal
branch:
base: main
updated: 2026-12-29
blockers: []
---

# Estado de la feature

- Fase del roadmap: Phase 7 (rediseño visual abisal). Phase 6 (intro cinematic) sigue en
  paralelo: los videos los genera Ariel con SandBase.
- Dirección visual aprobada por Ariel: abismo bioluminiscente (PRODUCT.md).
- Sprites generados con `opencode/gemini-nano-banana-2.1` y chroma-key vía node
  (@napi-rs/canvas): 256x256, fondo transparente real (alpha + RGB limpios).
- VALID-030..035: 6/6 PASS con evidencia en validation.md. Suite 177/177;
  typecheck/lint/format/build en 0. trace.js sin issues.

## Decisiones aprobadas

- 2026-12-29: Dirección "abismo bioluminiscente" para todo el juego (menús, HUD, motor,
  sprites). No es Doom: abisal frío + acento rosa sangre + cian bioluminiscente.
- 2026-12-29: `text-zinc-100` se acepta como color de texto neutro sobre superficies
  abyss (la AC prohíbe zinc en superficies, no en texto; ratio ~18:1 sobre abyss-950).
- 2026-12-29: Ariel aprobó el commit y cierre de la fase (feat phase 7 + release 0.5.0).
