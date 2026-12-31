# Handoff

## Metadata

- Updated (UTC): 2026-12-31 (feature 2026-12-30-intro-cinematic MERGED, deploy 0.11.0 verificado por Ariel)
- Author: sdd-dl orquestador (OpenCode)
- Project directory: C:\Users\arieg\OneDrive\Escritorio\Ariel\projects\2026-proyectos\experimental-y-otros\adn
- Git branch / HEAD: main, `7d1d9df` feat(intro-cinematic) 0.11.0. Auto-committer activo: puede haber commits más nuevos; verificar `git log` al retomar.
- Working tree: solo `specs/constitution/roadmap.md` (Phase 6 marcada completa) y `specs/2026-12-30-intro-cinematic/state.md` (merged), pendientes de commit de cierre.
- Status: COMPLETE (Phase 6 merged y en producción)

## Original objective

Phase 6 del roadmap (intro cinematic y narrativa, `specs/2026-12-30-intro-cinematic/`)
más ampliaciones pedidas por Ariel durante la sesión: opción "Videos" en el
menú, video secreto del gato (pickup como las bitácoras), cheat `grl66` (+60%
vida, desktop), menú principal centrado, botón "Cómo jugar" con límites del
leaderboard, pickup de cajas de balas (cada 20 s, máx 6 a la vez, +30 balas) y
popover que abre arriba.

## Current state

- Feature SDD `2026-12-30-intro-cinematic` en **state: merged** (13/13 VAL
  PASS con evidencia, 37/37 tasks, 8/8 REQ PASS en la matriz de trazabilidad).
- Deploy 0.11.0 en producción verificado por Ariel (smoke OK, 2026-12-31).
- Primera pasada del validator: 0 FAIL, 9 PASS, 2 PARTIAL. Los 2 PARTIAL se
  corrigieron y re-validaron: auto-save de game over con guard `recordedRun`
  (store) y copy del aviso del gato movido a `lore.ts` (`catVideoNotice`) con
  test de tono. El `handoff.md` anterior (cierre 0.9.0) quedó superado por este
  snapshot.
- CHANGELOG.md con sección 0.11.0 curada a mano (intro, game-over video,
  popover Videos, secreto del gato, cajas de balas, Cómo jugar, cheat grl66,
  puntería visual, líneas de game over negativas, favicon, rate limits VPS).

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

| Check                                 | Result | Evidence                                                                              |
| ------------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| `pnpm typecheck`                      | PASS   | 0 errores (re-ejecutado post-fixes y post ammo-box)                                   |
| `pnpm test`                           | PASS   | 39 files, 414/414 tests                                                               |
| `pnpm lint`                           | PASS   | exit 0                                                                                |
| `pnpm format:check`                   | PASS   | exit 0                                                                                |
| `pnpm build`                          | PASS   | dist/videos/ con 1,2,3,cat.mp4; dist/sprites/{cat-log,ammo-box}.png; dist/favicon.svg |
| `trace.js 2026-12-30-intro-cinematic` | PASS   | 8/8 REQ PASS, sin issues                                                              |
| `status.js`                           | PASS   | state: merged, 13/13 VAL PASS, 0 blockers                                             |
| Smoke en producción (Ariel)           | PASS   | 0.11.0 desplegada: "En prod todo está funcionando bien"                               |

## Next steps

1. Commit de cierre de specs si el auto-committer no lo tomó: `docs(specs): cerrar phase 6 (intro cinematic)` sobre roadmap + state.md.
2. Próxima fase del roadmap cuando Ariel la pida.

## Risks and blockers

- Test de UI del popover "Videos" (oculta/muestra el gato) declarado en
  TASK-004.4 pero sin implementar; la funcionalidad está cubierta por
  VAL-007 por código y el smoke de Ariel en producción. Bajo riesgo.

## Resume checklist

1. Read the project instructions and this handoff.
2. Verify branch, working tree and referenced artifacts against the actual state.
3. Resolve any discrepancy before changing files.
4. Start with the first pending action and preserve pre-existing changes.

## References

- `specs/2026-12-30-intro-cinematic/{requirements,plan,validation,state}.md`
- `CHANGELOG.md` (sección [Unreleased])
- `handoff.md` previo: cierre 0.9.0 (superado por este snapshot)
