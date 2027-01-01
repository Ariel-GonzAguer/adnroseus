# Plan de la wiki — adnroseus

> Estado: COMPLETA. Generada el 2026-12-31 (19 documentos, 9 dominios). Ver
> `.last-update.json` para el commit de referencia.

## Contexto del proyecto

Shooter en primera persona (FPS) para navegador con estética abisal retro. El enemigo,
_sanguis roseus_, tiene un genoma de 15 bases (A/T/C/G) que muta al recibir daño y cambia sus
stats en combate. Stack: Phaser 3 + React 19 + Vite 8 + TypeScript estricto, Zustand para estado,
PocketBase (VPS) para leaderboard y partidas guardadas, Netlify como hosting estático.
Desarrollado con Spec-Driven Development (constitución + 11 specs de fase, todas merged).

## Configuración

- `wiki_dir`: `wiki-docs/`
- `language`: `es` (inferido del usuario y del repo)
- `scope`: `standard` (repo mediano, ~40 archivos fuente, un dominio de juego + UI + backend)

## Estructura propuesta

| Documento | Contenido |
|-----------|-----------|
| `quickstart.md` | Mapa de la wiki, inicio rápido, stack resumido, features destacadas |
| `architecture/overview.md` | Capas (motor puro / React / stores / servicios), sin router: fases como máquina de estados |
| `architecture/data-flow.md` | Flujos por operación clave: run, disparo/mutación, pickup, score, actualización de versión |
| `engine/overview.md` | `src/game/`: raycaster DDA, render oceánico, organismos, clima, pickups, input táctil |
| `backend/pocketbase.md` | Colecciones `players`/`scores`/`runs`, servicio `pb.ts`, anti-abuse, offline-first |
| `components/overview.md` | `src/ui/`: inventario de componentes, conexiones con stores y motor |
| `components/accessibility.md` | WCAG 2.2 AA: focus trap, aria, reduce-motion, high-contrast |
| `features/dna-mutation.md` | Mecánica central: ADN de 15 bases → stats → mutación al recibir daño |
| `features/leaderboard.md` | Leaderboard local + remoto, partidas guardadas, validaciones anti-abuse |
| `features/intro-cinematic.md` | Cinemática de 3 actos, InlineVideo en game over, video secreto del gato, popover Videos |
| `features/climate-stress.md` | Medidor de estrés oceánico y bitácoras coleccionables con datos reales citados |
| `features/offline-version.md` | Service worker, offline.html, `version.json`, banner de actualización |
| `security/implementation.md` | CSP y headers de `public/_headers`, anti-abuse del cliente, decisiones de seguridad |
| `deployment/platform.md` | Netlify + dominio, scripts de deploy y versión, variables de entorno |
| `deployment/troubleshooting.md` | Incidentes con evidencia: CSP blob:, rate limits 429, robo de teclado, diálogos anidados |
| `development/testing.md` | Vitest + Testing Library: configuración, patrones, qué se testea |
| `development/workflow.md` | Proceso SDD (constitución + specs), convenciones de commit, versionado |
| `docs/overview.md` | Mapa de documentos del repo: README, PRODUCT.md, specs/, lore/, handoff, CHANGELOG |

## Exclusiones justificadas

- `ci-cd/`: no existe `.github/workflows/`; el pipeline corre por scripts locales (`deploy-netlify.sh`), documentado en `deployment/platform.md`.
- `routing.md`: no hay router; la navegación es una máquina de estados en `gameStore`, documentada en `architecture/overview.md`.
- `utils/`: no existe directorio de utilidades transversales.
- `deployment/pwa.md`: cubierto dentro de `features/offline-version.md`.
- `deployment/monitoring.md`: no hay observabilidad configurada; los checks de seguridad post-deploy están en `deployment/platform.md`.

## Fuentes principales

- `README.md`, `PRODUCT.md`, `handoff.md`, `CHANGELOG.md`
- `specs/constitution/{mission,tech-stack,roadmap}.md` y 11 specs de fase en `specs/`
- `src/game/*`, `src/ui/*`, `src/stores/*`, `src/services/*`, `src/logic/*`, `src/content/*`
- `public/_headers`, `public/sw.js`, `scripts/*`, `vite.config.ts`, `.env.example`
