# Handoff

## Metadata

- Updated (UTC): 2026-12-31 (feature 2026-12-30-intro-cinematic validada, esperando deploy de Ariel)
- Author: sdd-dl orquestador (OpenCode)
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn
- Git branch / HEAD: main, `3ba6941` feat(ammo). Auto-committer activo: puede haber commits más nuevos; verificar `git log` al retomar.
- Working tree: 5 archivos sin commit, todos de cierre de feature (specs marcadas + bump de versión a 0.11.0 en `package.json` y `src/constants/version.ts`, hecho por Ariel o el auto-committer durante el deploy).
- Status: VALIDATED_WAITING_DEPLOY

## Original objective

Phase 6 del roadmap (intro cinematic y narrativa, `specs/2026-12-30-intro-cinematic/`)
más ampliaciones pedidas por Ariel durante la sesión: opción "Videos" en el
menú, video secreto del gato (pickup como las bitácoras), cheat `grl66` (+60%
vida, desktop), menú principal centrado, botón "Cómo jugar" con límites del
leaderboard, pickup de cajas de balas (cada 20 s, máx 6 a la vez, +30 balas) y
popover que abre arriba.

## Current state

- Feature SDD `2026-12-30-intro-cinematic` en **state: validated** (13/13 VAL
  PASS con evidencia, 37/37 tasks, 8/8 REQ PASS en la matriz de trazabilidad).
- Primera pasada del validator: 0 FAIL, 9 PASS, 2 PARTIAL. Los 2 PARTIAL se
  corrigieron y re-validaron: auto-save de game over con guard `recordedRun`
  (store) y copy del aviso del gato movido a `lore.ts` (`catVideoNotice`) con
  test de tono. El `handoff.md` anterior (cierre 0.9.0) quedó superado por este
  snapshot.
- CHANGELOG.md con sección [Unreleased] curada a mano (intro, game-over video,
  popover Videos, secreto del gato, cajas de balas, Cómo jugar, cheat grl66,
  puntería visual, líneas de game over negativas, favicon, rate limits VPS).
- Version bump a 0.11.0 sin commit. Deploy lo ejecuta Ariel.

## Decisions and constraints

- Ariel generó `public/videos/cat.mp4` con SandBase (864x496, 24 fps); el slot
  y el fallback ya están en el código.
- Dos pickups separados: gato naranja solo cura 30; data pad naranja solo
  desbloquea el video (aviso estilo bitácora, sin reproductor dentro del juego,
  por el bug de teclado de dialogs anidados).
- El video del gato aparece en el popover "Videos" solo después de encontrarlo.
- Intro: videos 1 y 2 al Start, video 3 al perder (store con `introMode`).
- Reduce-motion y touch: sin autoplay, reproducción manual explícita.
- Rate limits de PocketBase en la VPS ajustados (10/600s en players:auth y
  players:create) con backups en `/root/adn-settings-backup-ratelimits-*.json`
  y `pb_data.bak-ratelimits-*`; cambio hecho por el agente vps-windows.
- Commits solo con aprobación explícita; el auto-committer del repo puede
  commitear sin pedirlo (verificar `git log` al retomar).

## Changes made

### Files

- `src/stores/gameStore.ts`: fase `intro` + `introMode`, `playIntro/finishIntro/abortIntro`, cheat `cheatLife`/`armCheat`/`freshVitals`, guard `recordedRun`.
- `src/ui/VideoPlayer.tsx`: reproductor accesible único (secuencia, Saltar, manual, fallback).
- `src/ui/playbackPolicy.ts`: `manualPlayback()` (única fuente, sin duplicado).
- `src/ui/CatVideoDialog.tsx` + store `catVideoStore.ts`: aviso del secreto.
- `src/services/seenVideos.ts`: clips vistos + descubrimiento del gato (localStorage `adnroseus.seenVideos`).
- `src/game/cheatCode.ts`: secuencia `grl66`, `CHEAT_MAX_LIFE = 160`.
- `src/game/engine.ts`: spawn/update del data pad, cajas de balas (`updateAmmoBoxes`), sprite `cat-log`/`ammo-box` en manifest.
- `src/game/pickup.ts`: `shouldSpawnAmmo`, `AMMO_*` constantes.
- `public/sprites/{cat-log,ammo-box}.png`: sprites nuevos (cat-log derivado de field-log a naranja; ammo-box generado proceduralemente).
- `public/sw.js`: precache ampliada, cache `adn-shell-v8`, favicon precacheado.
- `public/favicon.svg`: ahora el sanguis-drifter (PNG 64x64 embebido en el SVG).
- `src/ui/menus.tsx`: botón Videos, popover Cómo jugar (con límites y cajas de balas), `startAtTop`, cheat listener, todo centrado.
- `src/content/lore.ts`: `introClips`, `startClips()`, `catVideoTitle`, `catVideoNotice`, `gameOverLines` en clave derrotista.
- `CHANGELOG.md`: sección [Unreleased] completa.
- `specs/2026-12-30-intro-cinematic/*`: requirements/plan/validation marcados con evidencia, state validated.

### Environment or external systems

- VPS PocketBase `adn` (pocketbase@adn.service, api-adn.gatorojolab.com):
  rate limits `players:auth` y `players:create` subidos de 3/600s a 10/600s.
  Backups: settings JSON en /root y copia de pb_data previa al cambio.
- Deploy en Netlify: lo ejecuta Ariel (pendiente al momento de este handoff).

## Verification

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm typecheck` | PASS | 0 errores (re-ejecutado post-fixes y post ammo-box) |
| `pnpm test` | PASS | 39 files, 414/414 tests |
| `pnpm lint` | PASS | exit 0 |
| `pnpm format:check` | PASS | exit 0 |
| `pnpm build` | PASS | dist/videos/ con 1,2,3,cat.mp4; dist/sprites/{cat-log,ammo-box}.png; dist/favicon.svg |
| `trace.js 2026-12-30-intro-cinematic` | PASS | 8/8 REQ PASS, sin issues |
| `status.js` | PASS | state: validated, 13/13 VAL PASS, 0 blockers |
| Walkthroughs manuales en navegador | NOT EXECUTED | Pendientes del humano: intro completa, video 3 al perder, pickup del gato + teclado tras cerrar, cheat `grl66` en vivo, cajas de balas en 20 s |

## Next steps

1. Ariel termina el deploy a Netlify (ya subió versión a 0.11.0).
2. Post-deploy: smoke test en producción (intro, video 3, pickup del gato y teclado, cheat `grl66`, cajas de balas, envío de score sin 429).
3. Si el smoke pasa: commit de cierre de specs + bump (`chore(specs): cerrar feature intro-cinematic` o el prefijo que Ariel prefiera) y marcar Phase 6 completa en `specs/constitution/roadmap.md` + state.md en `merged`.
4. Opcional en una pasada posterior: test de UI del popover Videos (oculta/muestra el gato) que quedó declarado pero sin implementar (TASK-004.4).

## Risks and blockers

- El teclado tras cerrar el aviso del gato solo está verificado por diseño
  (un solo dialog, sin reproductor anidado); falta confirmarlo en vivo.
- Si el deploy aún no corrió, el sitio en producción sigue en 0.9.0/0.10.0
  sin la intro; no confundir con un fallo de la feature.
- `pnpm lint` deja 2 warnings no bloqueantes ya corregidos en la última pasada
  (solo quedan los históricos si el validator los vio antes del fix).

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch, working tree and referenced artifacts against the actual state.
3. Resolve any discrepancy before changing files.
4. Start with the first pending action and preserve pre-existing changes.

## References

- `specs/2026-12-30-intro-cinematic/{requirements,plan,validation,state}.md`
- `CHANGELOG.md` (sección [Unreleased])
- `handoff.md` previo: cierre 0.9.0 (superado por este snapshot)
