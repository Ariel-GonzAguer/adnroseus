# Roadmap

## Phase 1 — Fundación y lógica de ADN

- [x] Scaffold del proyecto: Vite + React + TypeScript + pnpm + Tailwind + oxlint + oxfmt + Vitest.
- [x] Módulo de ADN portado del repo (`returnRandBase`, `mockUpStrand`, `mutate`, `compareDNA`, `willLikelySurvive`) con tests.
- [x] Tipos y lógica pura de stats derivadas del ADN (vida, daño, velocidad del organismo).
- [x] Zustand stores base (ajustes accesibles, estado de partida) con tests.

## Phase 2 — Motor FPS y gameplay

- [x] Escena Phaser con raycasting estilo Doom (mapa, texturas procedurales, colisiones).
- [x] Movimiento del jugador (WASD/flechas + mouse look), disparo y colisión con enemigos.
- [x] Enemigos-organismos: spawns, IA simple, mutación de ADN al recibir daño, stats derivados.
- [x] HUD en React sobre el canvas (vida, ammo, puntuación, indicador de mutación) accesible y responsivo.
- [x] Tests de lógica de raycasting, combate y mutación.

## Phase 3 — UI, accesibilidad y móviles

- [ ] Menús React: inicio, pausa, game over, leaderboard (focus trap, teclado, ARIA).
- [ ] Controles táctiles para móvil (joystick virtual + botón de disparo) y layout responsivo.
- [ ] Ajustes de accesibilidad: reducir movimiento, contraste alto, sensibilidad.
- [ ] Auditoría WCAG 2.2 AA y prueba de flujo completo desktop/móvil.

## Phase 4 — Backend PocketBase y leaderboard

- [ ] Instancia PocketBase en la VPS con el agente `vps-windows` (superusuario de operación, reglas).
- [ ] Colecciones `players`, `scores`, `runs` con reglas de acceso y rate limits.
- [ ] Servicio de cliente: enviar puntuación, leer top leaderboard, guardar retomar partida.
- [ ] Tests del servicio con mock del SDK; validación manual contra la instancia.

## Phase 5 — Integración, QA y entrega

- [ ] Loop completo: partida → puntuación → leaderboard → reinicio, sin errores de consola.
- [ ] QA de rendimiento (fps, tamaño del bundle) y accesibilidad final.
- [ ] Build de producción y despliegue (Netlify estático; backend ya en VPS).
