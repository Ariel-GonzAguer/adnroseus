# Roadmap

## Phase 1 — Fundación y lógica de ADN

- [x] Scaffold del proyecto: Vite + React + TypeScript + pnpm + Tailwind + oxlint + oxfmt + Vitest.
- [x] Módulo de ADN portado del repo (`returnRandBase`, `mockUpStrand`, `mutate`, `compareDNA`, `willLikelySurvive`) con tests.
- [x] Tipos y lógica pura de stats derivadas del ADN (vida, daño, velocidad del organismo).
- [x] Zustand stores base (ajustes accesibles, estado de partida) con tests.

## Phase 2 — Motor FPS y gameplay

- [x] Escena Phaser con raycasting (mapa, texturas procedurales, colisiones).
- [x] Movimiento del jugador (WASD/flechas + mouse look), disparo y colisión con enemigos.
- [x] Enemigos-organismos: spawns, IA simple, mutación de ADN al recibir daño, stats derivados.
- [x] HUD en React sobre el canvas (vida, ammo, puntuación, indicador de mutación) accesible y responsivo.
- [x] Tests de lógica de raycasting, combate y mutación.

## Phase 3 — UI, accesibilidad y móviles

- [x] Menús React: inicio, pausa, game over, leaderboard (focus trap, teclado, ARIA).
- [x] Controles táctiles para móvil (joystick virtual + botón de disparo) y layout responsivo.
- [x] Ajustes de accesibilidad: reducir movimiento, contraste alto, sensibilidad.
- [x] Auditoría WCAG 2.2 AA y prueba de flujo completo desktop/móvil.

## Phase 4 — Backend PocketBase y leaderboard

- [x] Instancia PocketBase en la VPS con el agente `vps-windows` (superusuario de operación, reglas).
- [x] Colecciones `players`, `scores`, `runs` con reglas de acceso y rate limits.
- [x] Servicio de cliente: enviar puntuación, leer top leaderboard, guardar retomar partida.
- [x] Tests del servicio con mock del SDK; validación manual contra la instancia.

## Phase 5 — Integración, QA y entrega

- [x] Loop completo: partida → puntuación → leaderboard → reinicio, sin errores de consola.
- [x] QA de rendimiento (fps, tamaño del bundle) y accesibilidad final.
- [x] Build de producción y despliegue (Netlify estático; backend ya en VPS): custom domain `adnroseus.gatorojolab.com` en Netlify (rename del sitio desde `adnadn`, CNAME en Cloudflare y CORS del backend actualizados).
- [x] Scripts de versión (patrón pasaporte-birra): `bump-version.mjs` sincronizando `package.json` ↔ `src/constants/version.ts`, con `version:patch|minor|major|set`.
- [x] Service worker y aviso de actualización: `sw.js` + `offline.html`, registro solo en producción, y banner/toast de nueva versión cuando cambia la versión publicada.
- [x] Script de deploy `deploy-netlify.sh` (checks previos: audit, test, lint, format, build; deploy `--prod` con `NETLIFY_SITE_ID`) y atajos npm (`deploy:netlify`, `deploy:version`, `deploy:full`).
- [x] Rename del juego a `adnroseus` (REQ-022): copy, claves de localStorage, LICENSE GPL-3.0-only, sitio Netlify, dominio con TLS y CORS.

## Phase 6 — Intro cinematic y narrativa

- [x] Spec SDD propia para la intro cinematic: guion que explica el origen (fondo del mar junto a vents hidrotermales, donde se encontró _sanguis roseus_) y cómo funciona la mutación del ADN.
- [x] Producción de los videos de intro con SandBase (cuenta de Ariel): máximo 3 clips de hasta 15 segundos cada uno.
- [x] Integración en el juego: reproducción al iniciar (con opción de saltar), respeta "reducir movimiento" y degrade con gracia si el video falla o falta.

## Phase 7 — Rediseño visual abisal

- [x] Sistema visual completo (PRODUCT.md, dirección aprobada por Ariel): menús, HUD, paleta del motor y sprites de enemigos generados con nano banana (organismos abisales, no demonios).
- [x] Rediseño de menús y landing: identidad abisal (paleta abyss/sanguis/bioluminiscencia, tipografía pixel self-hosted, scanlines sutiles, fondo ambiental con partículas).
- [x] Rediseño del HUD con los mismos tokens.
- [x] Paleta del motor: paredes/fondo abisales con vetas bioluminiscentes; enemigos como sprites billboard en el raycaster.
- [x] Accesibilidad intacta: WCAG 2.2 AA, high-contrast y reduce-motion sobre la nueva paleta; suite en verde.

## Phase 8 — Feedback de combate, radar y créditos

- [x] Feedback de daño en organismos: el color del enemigo cambia con cada disparo recibido (interpolación por vida restante).
- [x] Barra de vida flotante sobre cada organismo visible (ancho proporcional a la vida restante).
- [x] Flash de daño del jugador: overlay rojo transparente de ~500 ms al recibir daño.
- [x] Radar de proximidad centrado en el jugador (organismos cercanos como puntos).
- [x] Créditos y versión: "creado por Gato Rojo Lab" (link a gatorojolab.com) en la landing; versión visible en landing y menú.
- [x] Gato naranja de curación (sprite nano banana): aparece periódicamente y cura al contacto.

## Phase 9 — Paredes con vida marina

- [x] Spec SDD propia para las paredes: reemplazar las caras planas de roca por texturas de vida marina (corales, anémonas, mantas bioluminiscentes) manteniendo la legibilidad del raycaster.
- [x] Sprites/tileables generados con nano banana y procesados al pipeline existente.
- [x] Texturizado por distancia en el raycaster sin perder rendimiento (60 fps objetivo) ni accesibilidad (high-contrast mantiene paredes legibles).

## Phase 10 — Océano 3D y lore

- [x] Spec SDD propia (`2026-12-29-oceano-3d`): romper el look Doom con profundidad oceánica real en el raycaster 2.5D.
- [x] Piso y techo texturizados con perspectiva (scanlines), niebla submarina con absorción por canal y rango de silueta.
- [x] Atmósfera: gradiente de agua por columna, cáusticas suaves, nieve marina y burbujas con paralaje.
- [x] Paredes de algas y animales en 3D: capa de crecimiento alpha por celda y billboards de kelp/anémonas adheridas con vaivén.
- [x] Lore: _sanguis roseus_ devora la vida marina y al mutar gana capacidad de pasar a tierra; el exterminio es defensa. Texto de premisa reutilizable por el video de la intro (Phase 6).

## Phase 11 — Cambio climático en el juego

- [x] Spec SDD propia (`2026-12-29-cambio-climatico`): medidor diegético de estrés oceánico (pH, anomalía térmica) que sube por oleada.
- [x] El estrés climático acelera la mutación de los organismos (más mutaciones por oleada, con tope).
- [x] Bitácoras de campo coleccionables con datos reales y fuentes citadas (NOAA PMEL, IPCC SR15, etc.).
- [x] Copy narrativo en landing y game over; sin tono predicador ni culpar al jugador.

---

**Estado del juego: PRIMERA VERSIÓN COMPLETA.** Las 11 fases del roadmap están
cerradas y desplegadas en producción (0.11.0, smoke verificado por Ariel el
2026-12-31). Fases futuras, si las hubiera, se planificarán en una nueva tanda
de este documento.
