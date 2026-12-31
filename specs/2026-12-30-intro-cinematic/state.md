---
state: merged
feature: 2026-12-30-intro-cinematic
branch:
base: main
updated: 2026-12-31
blockers: []
---

# Estado

## Decisiones aprobadas

- 2026-12-30: Ariel definió el disparo de los videos: 1 y 2 seguidos al presionar Start, 3 al perder la partida, cada video con opción Saltar.
- 2026-12-30: Ariel pidió opción "Videos" en el menú principal para verlos a demanda.
- 2026-12-30: Ariel precisó que el video del gato aparece en el listado "Videos" solo cuando el jugador lo encontró en el mapa.
- 2026-12-30: Ariel definió el easter egg: cheat `grl66` en desktop (+60% vida, maxLife 160), sin disparador en móvil.
- 2026-12-30: Ariel definió el video del gato: encontrable como las bitácoras, con historia emocionante (vivió con los investigadores); mp4 lo genera Ariel con SandBase, el spec deja slot y fallback.
- 2026-12-30: Ariel pidió centrar todo el texto y botones del menú principal (también en desktop).
- 2026-12-31: Ariel pidió botón "Cómo jugar" en el menú principal con instrucciones y los límites del leaderboard.
- 2026-12-31: Ariel separó los dos pickups: el gato naranja solo cura 30 de vida; el data pad naranja solo desbloquea el video (aviso estilo bitácora, sin reproductor en el juego).
- 2026-12-31: Ariel pidió pickup de balas (caja cada 20 s, máximo 6 a la vez) y que el popover Cómo jugar abra arriba.
- 2026-12-31: Correcciones post-validación aprobadas por Ariel: auto-save de game over con guard por partida (no duplica entrada ni resetea remoteStatus), copy del aviso del gato movido a lore.ts con test de tono, helper duplicado playbackPolicy unificado.
- 2026-12-31: Ariel confirmó el smoke test en producción de 0.11.0 (intro, video 3, secreto del gato, cheat, cajas de balas, envío de score). Feature merged.

## Próximos pasos

- Feature merged: deploy 0.11.0 verificado por Ariel en producción (smoke OK). Sin acciones pendientes.
