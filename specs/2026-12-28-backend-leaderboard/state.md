---
state: merged
feature: backend-leaderboard
branch:
base: main
updated: 2026-12-28
blockers: []
---

# Estado

## Decisiones aprobadas

- 2026-12-28: Spec aprobada por Ariel. Alcance REQ-013..016: servicio PocketBase tipado (SDK oficial, paquete `pocketbase`), instancia en VPS vía agente `vps-windows` (players auth, scores públicos-lectura, runs con ownership), leaderboard remoto con fallback local, guardar/retomar partida. Sign-up silencioso sin cuentas visibles.
- 2026-12-28: Cierre de fase aprobado por Ariel: commits + changelog 0.4.0 + roadmap/handoff, y corrección de constitución `@pocketbase/js` → `pocketbase`. Fixes del validator ronda 1 (wave restaurada, nombre remoto, run-id por jugador, determinismo de tests) y guard de re-envío (ronda 2) incluidos sin cambios de alcance.

## Próximos pasos

- Implementar TASK-013..016 en orden (servicio → VPS → integración → validación real).
