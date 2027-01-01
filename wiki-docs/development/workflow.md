# Workflow de desarrollo

Proceso de trabajo del repo: Spec-Driven Development (SDD) con constitución y una spec por
fase, convenciones de commit y de código, y el ciclo de release.

## 1. Resumen

El proyecto se desarrolla por fases definidas en `specs/constitution/roadmap.md`. Cada fase
arranca como una spec propia en `specs/YYYY-MM-DD-nombre/` con cuatro documentos, y los IDs
son trazables de extremo a extremo: `REQ-NNN` (requirements) → `TASK-NNN (REQ-NNN)` (plan) →
`VAL-NNN (REQ-NNN)` (validación). La primera versión (11 fases) está cerrada; cualquier
trabajo futuro arranca como nueva fase o nuevo documento de alcance.

## 2. Componentes / Archivos / Servicios

| Elemento | Descripción |
|----------|-------------|
| `specs/constitution/mission.md` | Misión, métricas de éxito, scope in/out, cierre de la primera versión. |
| `specs/constitution/tech-stack.md` | Stack oficial, convenciones y comandos de validación. |
| `specs/constitution/roadmap.md` | Las 11 fases, todas cerradas. |
| `specs/YYYY-MM-DD-nombre/` | 11 specs de fase, cada una con: `requirements.md` (REQ-NNN + criterios), `plan.md` (TASK-NNN trazados), `validation.md` (VAL-NNN con evidencia), `state.md` (frontmatter con estado y bitácora de decisiones). |
| `CHANGELOG.md` | Keep-a-changelog en inglés, curado a mano por release. |
| `handoff.md` | Estado de transferencia entre sesiones de agentes (metadata, decisiones, next steps). |
| `lore/` | Worldbuilding: `historia.md`, `sanguis-roseus.md`, `mundo.md` con fuentes. |

## 3. Relación con otros dominios

Ciclo de una fase:

```
Constitución (fija)
        │ nueva fase
        ▼
specs/2026-MM-DD-nombre/
        │ requirements.md → plan.md → implementación
        ▼
validation.md (VAL-NNN con evidencia, validación independiente)
        │
        ▼
state.md: state: merged → CHANGELOG.md → release (bump + deploy)
```

- Con [Testing](testing.md): la validación (`VAL-NNN`) exige evidencia; la suite y los
  comandos de `tech-stack.md` son la base.
- Con [Despliegue](../deployment/platform.md): el release corta con
  `pnpm version:*` + `pnpm deploy:netlify`.

## 4. Decisiones y convenciones

- **Git**: prefijos semánticos (`feat:`, `fix:`, `docs:`, `chore(specs):`); nunca subir
  directo a `main`; sin atribuciones de AI en commits.
- **Código**: funciones declaradas con JSDoc (incluye `@example`) en lógica compartida;
  comentarios técnicos en inglés, copy de UI en español; módulos camelCase, constantes
  SCREAMING_SNAKE con unidades.
- **Estructura fija**: `src/game/` (motor puro), `src/ui/` (React), `src/stores/` (Zustand),
  `src/services/` (PocketBase + persistencia), `src/logic/` (ADN), `src/content/` (copy).
- **Accesibilidad como requisito**: WCAG 2.2 AA en toda la UI, verificada por fase.
- **Tooling**: pnpm, oxlint (lint), oxfmt (formato), TypeScript estricto
  (`noUnusedLocals`, `verbatimModuleSyntax`).
- **Una feature grande = una spec**: las fases que crecieron (intro cinematic, océano 3D,
  paredes, clima) tienen spec propia con el mismo layout de 4 archivos.

## 5. Problemas comunes

- **No sé si algo requiere spec**: si agrega REQ-NNN nuevos o cambia comportamiento visible,
  sí; ajustes internos sin cambio de contrato, no.
- **El changelog quedó atrás de `package.json`**: pasó entre 0.11.0 y 0.12.0; curar la
  entrada antes del próximo release.

## Referencias

- [Testing](testing.md)
- [Despliegue](../deployment/platform.md)
- Archivos fuente: `specs/constitution/`, `specs/`, `handoff.md`, `CHANGELOG.md`
