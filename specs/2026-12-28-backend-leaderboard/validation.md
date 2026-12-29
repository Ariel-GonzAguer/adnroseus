# Validation

## Automated checks

### VAL-020 (REQ-013) — Servicio PocketBase

- [x] `pnpm test` incluye tests del servicio con mock del SDK (mapeo, top ordenado con límite, signUpOrIn idempotente, round-trip de run, error de red manejable) y `pnpm typecheck` en 0

### VAL-021 (REQ-014) — Instancia, colecciones y reglas

- [x] Evidencia de la instancia real (agente `vps-windows`): colecciones `players`/`scores`/`runs` con las reglas acordadas y rate limits activos, documentada en validation.md

### VAL-022 (REQ-015) — Integración con el juego

- [x] `pnpm test` incluye tests de envío best-effort al game over, leaderboard remoto con fallback offline y guardar/retomar partida; `pnpm lint`/`pnpm format:check`/`pnpm build` en 0

## Manual checks

### VAL-023 (REQ-016) — Validación contra la instancia real

- [x] Flujo real documentado con evidencia: jugador creado, score visible en el top, partida guardada y retomada; reglas verificadas (anónimo no crea scores ni lee runs ajenos)

## Results

| VAL     | Resultado | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VAL-020 | PASS      | Ronda 1 PASS; ronda 2 (post-fixes): `pnpm typecheck` 0; suite 139/139 tests en 17 archivos (14 de `pb.test.ts` + tests de wave/nombre agregados tras la revisión)                                                                                                                                                                                                                                                                                                                 |
| VAL-021 | PASS      | Agente `vps-windows`: instancia `pocketbase@adn` en `https://api-adn.gatorojolab.com` (health 200, TLS, backup diario, panel solo SSH). Colecciones + reglas verificadas por API; rate limits: players:create 3/10min, players:auth 3/10min, *:auth 10/min, *:create 30/min, /api/ 600/min                                                                                                                                                                                        |
| VAL-022 | PASS      | Ronda 1: PARTIAL (wave restaurada se reseteaba a 1 al bootear la escena; nombre remoto ≠ nombre local). Corregido: `initialWave()` + `OrganismManager.seekWave()` hacen que la escena spawnee en la wave guardada (4 tests nuevos en engine.test.ts); el envío remoto ahora se dispara al confirmar el nombre o al salir del game over, con el nombre de la entrada local (2 tests nuevos en menus.test.tsx). Suite 139/139; `pnpm lint` 0, `pnpm format:check` 0, `pnpm build` 0 |
| VAL-023 | PASS      | Script QA persistido en el repo (`scripts/pb-validate.mjs`, reproducible con `node scripts/pb-validate.mjs`): 11/11 PASS contra la instancia real (2026-12-28). Anónimo no crea scores (400), no lee run ajena (404), no lista runs (400 tras hook `adn_runs_guard`); signup+auth 200; score autenticado 200 y visible en top público; run del dueño round-trip 200. Hallazgo corregido en ronda 1: list de `runs` devolvía 200 anónimo (items vacíos); fix con hook, re-QA 11/11 |

Nota de proceso: el script de QA (`scripts/pb-validate.mjs`) corre por HTTP directo (fetch de Node) contra la instancia; el flujo "retomar partida" a nivel API queda cubierto por el round-trip del run (create + read del dueño con payload íntegro), y el flujo de UI ("Continuar") por los tests de integración de VAL-022.

## Validation log

- **Ronda 1 (validator independiente)**: VAL-020 PASS, VAL-021 PASS con reserva (server-side no re-ejecutable desde su sesión; orquestador proveió salidas reales), VAL-022 PARTIAL (wave restaurada se reseteaba a 1 en `GameScene.create()` vía `spawnWave()` + `setWave`; nombre remoto no siempre igual al local), VAL-023 PARTIAL (script QA no persistido en el repo + bug de wave). Secundarios registrados: `RUN_ID_KEY` global sin scope por jugador, tests sensibles a `.env` local, credenciales de perfil único (MVP, documentado).
- **Fixes ronda 1**: `initialWave()` + `seekWave()` en el engine con 4 tests; envío remoto movido al game over (confirmación de nombre y salida) con 2 tests; run-id por jugador (`adn-run-id:<playerId>`); setup de tests fuerza `VITE_POCKETBASE_URL` vacío; QA script persistido en `scripts/pb-validate.mjs`.
- **Ronda 2 (validator independiente)**: veredicto general PASS, sin bloqueantes. VAL-020 PASS; VAL-021 PASS con reserva (server-side no re-ejecutable desde su sesión; orquestador corrió el QA con salidas reales); VAL-022 PASS con reserva; VAL-023 PASS con reserva. Confirmó resueltos los 4 hallazgos de ronda 1 y la limpieza de "Doom" (0 matches en código vivo/constitución). Residual menor detectado: el submit del form no bloqueaba re-envíos con estado `sending`/`sent` → corregido con guard (retry permitido tras `failed`), 1 test nuevo. Suite 140/140; typecheck/lint/format/build 0.

## Definition of done

- 0 VAL en FAIL/PARTIAL/NOT EXECUTED, 0 BLOCKING, `trace.js` sin gaps, changelog actualizado, `state: validated`.
