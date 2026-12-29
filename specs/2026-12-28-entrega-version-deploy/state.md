---
state: merged
feature: entrega-version-deploy
branch:
base: main
updated: 2026-12-29
blockers: []
---

# Estado de la feature

- Fase del roadmap: Phase 5 (integración, QA y entrega) — completa.
- Decisión clave aprobada por Ariel: versión remota como `version.json` estático de Netlify.
- Deploy a producción aprobado y ejecutado por Ariel con `pnpm deploy:netlify`.

## Decisiones aprobadas

- 2026-12-28: Spec aprobada por Ariel. Alcance REQ-017..021: scripts de versión sincronizados
  (package.json ↔ src/constants/version.ts ↔ dist/version.json), store de versión con banner
  accesible, service worker propio con offline.html y registro solo en producción, y
  deploy-netlify.sh con checks previos. publicar-version.mjs adaptado a verificador de
  consistencia + git tag (sin Firebase). Deploy a producción solo con aprobación explícita.
- 2026-12-28: Rename del juego a **adnroseus** (REQ-022) aprobado por Ariel: copy/código/
  claves localStorage, sitio Netlify, dominio `adnroseus.gatorojolab.com` y CORS del backend.
- 2026-12-29: LICENSE GNU GPL v3 a pedido de Ariel (texto SPDX GPL-3.0-only).
- 2026-12-29: VAL-028 ejecutado: deploy a producción verificado (title, version.json 0.4.0,
  sw.js, offline.html, CORS). Todos los VAL PASS → validated → merged. Phase 5 [x] en roadmap.
