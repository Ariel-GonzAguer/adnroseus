---
state: implementing
feature: entrega-version-deploy
branch:
base: main
updated: 2026-12-28
blockers: []
---

# Estado de la feature

- Fase del roadmap: Phase 5 (integración, QA y entrega).
- Decisión clave aprobada por Ariel: versión remota como `version.json` estático de Netlify.
- Aprobación de deploy a producción: se pedirá explícitamente al llegar a VAL-028.

## Decisiones aprobadas

- 2026-12-28: Spec aprobada por Ariel. Alcance REQ-017..021: scripts de versión sincronizados
  (package.json ↔ src/constants/version.ts ↔ dist/version.json), store de versión con banner
  accesible, service worker propio con offline.html y registro solo en producción, y
  deploy-netlify.sh con checks previos. publicar-version.mjs adaptado a verificador de
  consistencia + git tag (sin Firebase). Deploy a producción solo con aprobación explícita.
