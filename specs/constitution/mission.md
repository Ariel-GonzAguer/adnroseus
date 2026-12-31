# Mission

## Overview

adnroseus es un shooter en primera persona (FPS) con estética retro oscura basado en el repositorio `mysterious-organism`. El juego gira alrededor de _sanguis roseus_ (S. roseus), un organismo abisal encontrado junto a vents hidrotermales cuyo genoma (arreglo de 15 bases A/T/C/G) muta según la lógica del repo original (`mutate`, `compareDNA`, `willLikelySurvive`), y esas mutaciones determinan sus stats en combate. Sirve a jugadores que buscan una experiencia arcade corta, accesible y jugable desde el navegador, tanto en desktop como en móvil.

## Motivation

El ejercicio `mysterious-organism` es lógica pura sin UI. Este producto lo convierte en una experiencia visual y jugable, demostrando que la mecánica de datos (mutación y selección de ADN) puede ser el motor del gameplay y no solo un script de consola.

## Success metrics

- El juego corre a 60 fps en desktop y es jugable en móvil (controles táctiles) con Lighthouse performance ≥ 80.
- Los tests (Vitest) cubren la lógica de ADN y la lógica de juego pura (raycasting, combate, mutación de enemigos).
- `pnpm typecheck`, `pnpm lint` y `pnpm test` pasan limpios.
- Un jugador puede: arrancar una partida, moverse, disparar, matar organismos cuyo ADN muta, ver el HUD y terminar con una puntuación.
- El leaderboard persiste en PocketBase y es accesible sin cuenta (nombre de jugador).

## Scope

### In scope (MVP)

- Motor FPS con raycasting en canvas (Phaser).
- Enemigos-organismos con ADN que muta al recibir daño/ser dañado; stats derivados del ADN.
- HUD accesible: vida, ammo, puntuación, estado del ADN del jugador.
- Menús React (inicio, pausa, game over, leaderboard) con accesibilidad WCAG 2.2 AA.
- Estado local con Zustand; persistencia de partida y leaderboard en PocketBase (VPS).
- Responsivo: desktop con mouse/teclado, móvil con controles táctiles.
- Tooling: TypeScript, pnpm, oxlint, oxfmt, Vitest.

### Out of scope

- Multiplayer, cuentas con contraseña y red social.
- Texturas 3D reales o motor 3D (solo raycasting 2.5D).
- Niveles editoriales o generación procedural de mapas complejos (mapas fijos por fase).
- Móvil como plataforma de lanzamiento prioritario (es soporte, no el target principal).

## Estado de la primera versión

**COMPLETA.** El MVP y las 11 fases del roadmap (incluida la intro cinematic con
los videos generados por Ariel, el video secreto del gato y el ecosistema de
colecciones: bitácoras, cajas de balas, gato de curación) están desplegados en
producción desde la 0.11.0 (smoke verificado por Ariel el 2026-12-31). Cualquier
trabajo futuro arranca como una nueva fase o un nuevo documento de alcance.
