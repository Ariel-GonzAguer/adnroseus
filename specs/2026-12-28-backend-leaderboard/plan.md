# Plan

## TASK-013 (REQ-013) — Servicio PocketBase tipado

- [x] 13.1 Agregar dependencia `pocketbase` (SDK oficial) y `.env.example` con `VITE_POCKETBASE_URL` documentado.
- [x] 13.2 `src/services/pb.ts`: cliente único desde env, tipos de colecciones (`ScoreRecord`, `RunRecord`, `PlayerRecord`) y `signUpOrIn(name)` con credenciales persistidas en localStorage (`adn-pb-credentials`).
- [x] 13.3 `submitScore`, `fetchTopScores`, `saveRun`, `loadRun` con manejo de errores tipado (red/offline → error capturable).
- [x] 13.4 Tests `pb.test.ts` con mock del SDK: mapeo de campos, orden y límite del top, idempotencia de signUpOrIn, round-trip de run, degradación en error de red.

## TASK-014 (REQ-014) — Instancia y colecciones en la VPS

- [x] 14.1 Con el agente `vps-windows`: crear/verificar instancia dedicada de PocketBase (patrón multi-app, subdominio + TLS) y obtener la URL.
- [x] 14.2 Migración de colecciones: `players` (auth), `scores` (name/score/wave/player), `runs` (owner + payload JSON).
- [x] 14.3 Reglas API: lectura pública de `scores`, creación solo autenticada, `runs` con ownership estricto.
- [x] 14.4 Rate limits de la instancia revisados con `vps-windows`; persistir URL en `.env` (local) y `.env.example` (doc).
- [x] 14.5 Evidencia de la configuración (reglas y límites) anotada en validation.md.

## TASK-015 (REQ-015) — Integración con el juego

- [x] 15.1 `scoresStore`/`App.tsx`: al game over, enviar el score al backend (best-effort, estado de envío visible) usando el nombre del jugador si fue guardado.
- [x] 15.2 `Leaderboard.tsx`: top remoto con fallback al local + nota offline; refresco al abrir el menú.
- [x] 15.3 Autoguardado de partida en pausa/volver al menú (`runs`) y botón "Continuar" en el menú de inicio que restaura wave/score/vida/ammo y fase playing.
- [x] 15.4 Degradación: sin env/red todo sigue local (paridad Phase 3), verificado en tests.
- [x] 15.5 Tests: envío best-effort al game over, render del leaderboard con datos remotos y con fallback, guardar/retomar partida vía store.

## TASK-016 (REQ-016) — Validación contra la instancia real

- [x] 16.1 Suite completa local en verde (typecheck/lint/test/format/build).
- [x] 16.2 Validación manual contra la instancia real con evidencia: crear jugador, enviar score, verlo en el top, guardar y retomar partida; verificar reglas (anónimo no crea scores, no lee runs ajenos).
