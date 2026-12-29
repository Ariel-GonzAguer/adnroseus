# Handoff

## Metadata

- Updated (UTC): 2026-12-28T23:59:00Z (aprox.)
- Author: sdd-dl (orquestador SDD) en OpenCode con GLM 5.3 Flash (River: `river/zai-org/GLM-5.3-Flash`)
- Project directory: `C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn`
- Git branch / HEAD: `main` @ docs de cierre de Phase 4 (ver abajo). Working tree limpio tras commits.
- Status: COMPLETE (Phase 4 merged) / NEXT: Phase 5 (integración, QA y entrega en Netlify)

## Original objective

Crear un juego web FPS con estética retro oscura basado en el repo `mysterious-organism`
(https://github.com/Ariel-GonzAguer/mysterious-organism), usando SDD completo:
Phaser (motor), Vite + React, Zustand, TypeScript + pnpm + oxlint + oxfmt + Vitest,
backend PocketBase en la VPS con el agente `vps-windows` para leaderboard + guardado
de partidas, con foco en accesibilidad, UX, responsivo y web.

## Current state

- Fases 1 a 4 mergeadas a `main` (releases 0.1.0, 0.2.0, 0.3.0 y 0.4.0). CHANGELOG al día.
- Phase 4 (`specs/2026-12-28-backend-leaderboard/`) en `state: merged`: 4/4 VAL PASS,
  roadmap con Phase 4 [x], trazabilidad limpia, 0 BLOCKING.
- Commits de Phase 4: `9b943e1` (feat: código + specs), `af486dc` (chore(release): 0.4.0)
  y el commit docs de este handoff.
- Working tree limpio tras el cierre.

## SDD state

- Feature cerrada: `specs/2026-12-28-backend-leaderboard/` (Phase 4 del roadmap),
  `state: merged` con aprobación de Ariel para commits, merge y corrección de constitución
  (`@pocketbase/js` → `pocketbase` en `specs/constitution/tech-stack.md`), 2026-12-28.
- Próxima feature: Phase 5 del roadmap (integración, QA y despliegue en Netlify).

## Verified results (última corrida, 2026-12-28)

- `pnpm typecheck` → exit 0
- `pnpm lint` (oxlint) → exit 0
- `pnpm test` (vitest) → 17 archivos, 140/140 tests, exit 0
- `pnpm format:check` (oxfmt --check) → exit 0
- `pnpm build` (tsc + vite) → exit 0
- QA HTTP contra la instancia real (`node scripts/pb-validate.mjs`): 11/11 PASS
- Validación independiente: ronda 1 (2 PARTIAL corregidos) y ronda 2 PASS sin bloqueantes;
  evidencia en `specs/2026-12-28-backend-leaderboard/validation.md`.

## Decisions (Phase 4)

- SDK oficial de PocketBase: paquete `pocketbase` 0.29.0 (el tech-stack decía `@pocketbase/js`,
  que no existe; corregido en clarifications y ahora también en la constitución).
- Identidad sin cuentas visibles: sign-up silencioso, credenciales en localStorage
  (`adn-pb-credentials`); run-id por jugador (`adn-run-id:<playerId>`).
- Instancia dedicada `pocketbase@adn` en la VPS (patrón multi-app, systemd, puerto 8093):
  `https://api-adn.gatorojolab.com`, TLS automático, backup diario, panel `/_/` solo por
  túnel SSH (`superuserIPs` loopback). Colecciones: `players` (auth), `scores` (lectura
  pública, creación solo del dueño autenticado), `runs` (ownership estricto; el list anónimo
  se bloquea además con el hook `adn_runs_guard.pb.js`).
- Rate limits: players:create 3/10min, players:auth 3/10min, *:auth 10/min, *:create 30/min,
  batch 5/10s, /api/ 600/min.
- CORS por allowlist en TODAS las instancias PB (adn, michicoins, estadobirra, glutencorp):
  ADN acepta localhost/127.0.0.1:5173, `https://adnadn.netlify.app` y `https://adn.gatorojolab.com`.
  Backups de la VPS en `/root/cors-backups-20261228-234322/`.
- DNS: `adn.gatorojolab.com` CNAME → `adnadn.netlify.app` (DNS only, Netlify emite el cert).
  `api-adn.gatorojolab.com` A → 68.168.30.189 (backend).
- El envío del score al leaderboard global se dispara al confirmar el nombre en el game over
  o al salir de esa pantalla (Reintentar/Menú), con guard anti-duplicado (bloquea `sending`/`sent`,
  permite retry tras `failed`); el nombre enviado es el de la entrada local.
- El leaderboard local (localStorage) sigue siendo la fuente offline; el remoto es fallback
  en pantalla con nota "Sin conexión". Snapshot de partida: local siempre, remoto best-effort.

## Files of Phase 4 (commiteados)

- Nuevos: `src/services/pb.ts`, `src/services/pb.test.ts`, `src/services/savedRun.ts`,
  `scripts/pb-validate.mjs`, `.env.example`, `specs/2026-12-28-backend-leaderboard/` (spec).
- Modificados: `src/stores/gameStore.ts` (`restore`), `src/stores/scoresStore.ts`
  (`submitRemote`, `latestEntry`, persist selectivo), `src/ui/Leaderboard.tsx` (top remoto +
  fallback), `src/ui/menus.tsx` (Continuar, estado de envío, guard), `src/App.tsx`
  (snapshot/limpieza), `src/game/engine.ts` (`initialWave`), `src/game/organism.ts`
  (`seekWave`), `src/test/setup.ts` (env determinista), `index.html` (meta sin Doom),
  `src/game/raycaster.ts` (comentario), constitución (tech-stack corregido, roadmap Phase 4
  [x] + Phase 6 intro cinematic), `handoff.md`.
- Locales NO commiteados (en `.gitignore`): `.env` con `VITE_POCKETBASE_URL=https://api-adn.gatorojolab.com`
  (creado por Ariel a mano; la política del entorno bloquea escribirlo por tool).

## Pending / next steps

1. Phase 5 (integración, QA y entrega): loop completo sin errores de consola, QA de
   rendimiento y accesibilidad final, y despliegue Netlify. Pendiente del lado de Ariel:
   agregar `adn.gatorojolab.com` como custom domain en el sitio Netlify (el DNS ya está
   apuntado); después, verificación final de cert.
2. Phase 6 (nueva, ya en el roadmap): intro cinematic con guion del origen y la mutación,
   videos con SandBase (máx. 3 clips de hasta 15 s), reproducción con opción de saltar y
   respeto de "reducir movimiento". Spec SDD propia.
3. Residuales menores documentados por el validator (no bloqueantes): credenciales single-profile
   (cambiar de nombre pisa la password local del anterior), oráculo de enumeración en el alta
   (400 vs 200 en username duplicado, aceptado), score/wave escribibles por el cliente
   (anti-cheat server-side sería el siguiente paso si se quiere top honesto).

## Commits de Phase 4

- `9b943e1` feat: phase 4 pocketbase leaderboard and saved runs
- `af486dc` chore(release): 0.4.0
- docs: handoff + roadmap Phase 4 [x] (este commit)

## Gotchas (leídos del proyecto, vigentes)

- Los writes largos de archivos salen con texto corrupto: escribir en partes cortas y
  verificar con `grep` después (en Phase 4 hubo 4 corrupciones: `一场`, `attention`, ` schwund`, `icol`).
- PowerShell: usar redirección a archivo de log (`> "$env:TEMP\log" 2>&1`) en vez de pipes.
- Editar md a mano rompe `oxfmt --check`: correr `pnpm oxfmt <archivo>` tras editar; oxfmt
  además convierte em dashes de encabezados md a guión ASCII.
- Tablas md de validation.md: oxfmt + edits parciales pueden dejar celdas extra (`|     |`);
  `status.js` cuenta las celdas y deja de ver la evidencia. Verificar con
  `node -e "...split('|').length"`.
- `trace.js` espera solo el nombre del directorio (`node trace.js 2026-12-28-backend-leaderboard`);
  si se pasa `specs/<dir>` el script duplica el prefijo y lee una ruta inexistente. Sin
  argumento toma alfabéticamente el primer feature (puede no ser el activo).
- Git en Windows emite warnings LF→CRLF al hacer add (inofensivos).
- Phaser no bootea escenas en jsdom/vitest: extraer gates/helpers puros es el camino
  (patrón `nextDir`/`shotFeedback`/`initialWave`; import dinámico de engine DESPUÉS de
  preparar el canvas global en engine.test.ts).
- `.env` está bloqueado por política del entorno (lectura y escritura); pedirle a Ariel
  que lo cree a mano.
- `status.js` da falso positivo BLOCKING si la línea de Clarifications en requirements.md
  no contiene la palabra "resuelto".
- Chrome DevTools MCP necesita Chrome con `--remote-debugging-port=9222` (headless con
  `--user-data-dir` temporal; cerrar la página al terminar).
- Subagentes con River (`river/zai-org/GLM-5.3-Flash`); Infron free agotó su límite diario.
- El agente `vps-windows` opera DNS de Cloudflare y pide permiso por cada tool sensible;
  anunciar parámetros antes de ejecutar.
