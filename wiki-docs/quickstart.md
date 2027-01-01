# adnroseus — Wiki

Shooter en primera persona para navegador con estética abisal retro: el enemigo _sanguis
roseus_ tiene un genoma de 15 bases (A/T/C/G) que muta al recibir daño y cambia sus stats en
combate. Jugable en desktop y móvil, en español, en `adnroseus.gatorojolab.com`.

## Inicio rápido

1. Requisitos: Node.js 22+ y pnpm.
2. `pnpm install`
3. `pnpm dev` (sin configuración extra: el juego corre offline; leaderboard y guardado
   remoto se desactivan si falta `VITE_POCKETBASE_URL`).
4. Opcional: copiar `.env.example` a `.env` y completar `VITE_POCKETBASE_URL`
   (`http://127.0.0.1:8090` para PocketBase local).
5. Validar cambios: `pnpm typecheck && pnpm lint && pnpm test`.

## Stack

| Capa | Tecnología |
|------|------------|
| Motor de juego | Phaser 3 (raycasting 2.5D en canvas) |
| UI | React 19 + Tailwind CSS v4 |
| Bundler | Vite 8 + TypeScript estricto |
| Estado | Zustand 5 |
| Backend | PocketBase en VPS (leaderboard, runs) |
| Tests | Vitest + Testing Library |
| Lint/formato | oxlint + oxfmt |
| Despliegue | Netlify (estático) + scripts locales |

## Mapa de la wiki

### Arquitectura
- [Arquitectura](architecture/overview.md): capas, máquina de estados de fases, decisiones estructurales.
- [Data flow](architecture/data-flow.md): flujos por operación clave (run, disparo, pickups, score, versión).

### Motor
- [Motor del juego](engine/overview.md): inventario completo de `src/game/`, raycaster, organismos, clima, táctil.

### Backend
- [PocketBase](backend/pocketbase.md): colecciones, servicio `pb.ts`, anti-abuse, offline-first.

### Componentes
- [Componentes UI](components/overview.md): inventario completo de `src/ui/` y conexiones.
- [Accesibilidad](components/accessibility.md): WCAG 2.2 AA, focus traps, reduce-motion, high-contrast.

### Funcionalidades destacadas
- [Mutación de ADN](features/dna-mutation.md): la mecánica central.
- [Leaderboard y partidas guardadas](features/leaderboard.md).
- [Cinemática de intro y videos](features/intro-cinematic.md).
- [Estrés climático y bitácoras](features/climate-stress.md).
- [Offline y actualización de versión](features/offline-version.md).

### Seguridad
- [Seguridad](security/implementation.md): CSP, headers, validaciones anti-abuse.

### Despliegue
- [Plataforma de despliegue](deployment/platform.md): Netlify, scripts, variables de entorno.
- [Troubleshooting](deployment/troubleshooting.md): incidentes reales con causa y solución.

### Desarrollo
- [Testing](development/testing.md): Vitest + Testing Library, patrones.
- [Workflow](development/workflow.md): proceso SDD, convenciones, commits.

### Docs del repo
- [Documentación del repo](docs/overview.md): mapa de README, PRODUCT.md, specs/, lore/.

## Funcionalidades destacadas

| Feature | Documento |
|---------|-----------|
| Genoma de 15 bases que muta al recibir daño y re-deriva stats | [Mutación de ADN](features/dna-mutation.md) |
| Leaderboard local + remoto con anti-abuse y "Continuar" offline | [Leaderboard](features/leaderboard.md) |
| Cinemática de 3 actos, video embebido en game over y secreto del gato | [Cinemática de intro](features/intro-cinematic.md) |
| Medidor de estrés oceánico y bitácoras con datos reales citados | [Estrés climático](features/climate-stress.md) |
| Service worker, fallback offline y banner de actualización | [Offline y versión](features/offline-version.md) |

## CI/CD

No hay GitHub Actions: el pipeline corre localmente con gates en
`scripts/deploy-netlify.sh` (lint, formato, tests, build, auditoría de seguridad) antes de
publicar a Netlify. Detalle en [Plataforma de despliegue](deployment/platform.md).

## Próximos pasos para devs nuevos

1. Leer [Arquitectura](architecture/overview.md) y la misión en `specs/constitution/mission.md`.
2. Jugar una run completa en desktop y en móvil (los controles cambian).
3. Recorrer [Motor del juego](engine/overview.md) y [Mutación de ADN](features/dna-mutation.md):
   son el corazón del proyecto.
4. Antes del primer cambio: leer [Workflow](development/workflow.md) (spec por fase,
   commits semánticos, nunca a `main`).
5. Para depurar problemas conocidos: [Troubleshooting](deployment/troubleshooting.md).

## Referencias

- `README.md`, `PRODUCT.md`
- [Mapa de documentos del repo](docs/overview.md)
