# adnroseus

Shooter en primera persona con estética retro abisal, jugable en el navegador (desktop y móvil). El enemigo es _sanguis roseus_, un organismo de las chimeneas hidrotermales cuyo genoma de 15 bases (A/T/C/G) muta al recibir daño y cambia sus stats en combate.

Jugalo en https://adnroseus.gatorojolab.com

> **Primera versión completa** (0.11.0): intro cinematic con videos, video
> secreto del gato, bitácoras coleccionables con datos reales, medidor de
> estrés oceánico, leaderboard global y accesibilidad WCAG 2.2 AA. Las 11
> fases del roadmap están cerradas.

## Cómo se juega

- **Desktop**: `WASD` o flechas para moverte, mouse para girar la vista, click para disparar, `Esc` para pausa.
- **Móvil**: joystick para moverte, botón `FIRE` para disparar y arrastrar el dedo en la mitad derecha de la pantalla para girar la cámara.
- Cada oleada sube el estrés del océano (pH y anomalía térmica) y acelera la mutación de los organismos.
- Las bitácoras de campo se recogen en el mapa y traen datos reales con su fuente. El contador de gatos encontrados se guarda en el navegador.

## Lore

_Sanguis roseus_ nace en una chimenea hidrotermal del fondo abisal y se expande por el arrecife:
cada ejemplar que sobrevive a un disparo muta, y si el fondo no se limpia llega a la costa. La
historia completa, la ficha del organismo y los datos reales detrás de las bitácoras están en
[`lore/`](lore/README.md).

## Stack

- Phaser 3 (raycasting 2.5D en canvas) + React 19 para la UI, Vite 8 y TypeScript estricto.
- Zustand para estado local, Tailwind CSS v4 para estilos.
- PocketBase (VPS) para leaderboard y partidas guardadas.
- Vitest + Testing Library, oxlint y oxfmt.

## Requisitos

- Node.js 22 o superior.
- pnpm.

## Desarrollo

```bash
pnpm install
pnpm dev
```

Sin configuración extra el juego corre offline: el leaderboard y el guardado remoto se desactivan si falta `VITE_POCKETBASE_URL`. Copiá `.env.example` a `.env` y completá la URL de PocketBase si querés usarlos.

## Comandos

| Comando               | Qué hace                                   |
| --------------------- | ------------------------------------------ |
| `pnpm dev`            | Servidor de desarrollo                     |
| `pnpm build`          | Typecheck y build de producción            |
| `pnpm preview`        | Sirve el build localmente                  |
| `pnpm test`           | Suite de Vitest                            |
| `pnpm test:watch`     | Vitest en modo watch                       |
| `pnpm typecheck`      | TypeScript sin emitir                      |
| `pnpm lint`           | oxlint                                     |
| `pnpm format`         | Formatea con oxfmt                         |
| `pnpm format:check`   | Verifica formato                           |
| `pnpm version:patch`  | Sube la versión (también `minor`, `major`) |
| `pnpm deploy:netlify` | Deploy a Netlify y publica la versión      |

## Estructura

- `src/game/`: motor puro (raycasting, render, organismos, clima, touch input), testeable sin canvas.
- `src/ui/`: componentes React (menús, HUD, diálogos, controles táctiles).
- `src/stores/`: stores de Zustand.
- `src/services/`: PocketBase, partidas guardadas, bitácoras y contador de gatos.
- `src/logic/`: lógica de ADN y reglas del juego.
- `src/content/`: lore, copy climático y bitácoras con fuentes.
- `public/`: sprites, fuentes, service worker y videos.
- `lore/`: historia, ficha de _sanguis roseus_ y mundo con sus fuentes.
- `specs/`: constitución del proyecto (`specs/constitution/`) y specs de cada fase.
- `scripts/`: bump de versión, deploy, generación de sprites y validación de PocketBase.

## Proceso

El proyecto se desarrolla con Spec-Driven Development: constitución en `specs/constitution/` (misión, stack, roadmap), una spec por fase en `specs/YYYY-MM-DD-nombre/` (requirements, plan, validation, state) y cambios registrados en `CHANGELOG.md`.

## Accesibilidad

La UI apunta a WCAG 2.2 AA: foco visible, diálogos con focus trap, `prefers-reduced-motion` desactiva animaciones ambientales y el modo de alto contraste remapea los tokens de color.

## Licencia

GPL-3.0-only. Ver `LICENSE`.

Basado en el ejercicio `mysterious-organism`: la lógica de mutación y selección de ADN es el motor del gameplay, no un script de consola.
