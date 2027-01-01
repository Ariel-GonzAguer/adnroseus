# Documentación del repo

Mapa de los documentos que ya existen en el repositorio, con su propósito y cuándo
consultarlos. La wiki no los duplica: los referencia.

## 1. Resumen

adnroseus tiene tres capas documentales: la orientada a producto (`README.md`, `PRODUCT.md`),
la del proceso SDD (`specs/`) y la de mundo/lore (`lore/`). A ellas se suman los registros
operativos (`handoff.md`, `CHANGELOG.md`).

## 2. Componentes / Archivos / Servicios

| Documento | Propósito |
|-----------|-----------|
| `README.md` | Portada del proyecto: qué es, cómo jugar, stack, comandos, estructura, proceso. |
| `PRODUCT.md` | Dirección de producto: qué es, audiencia, mundo visual aprobado (abisal + FPS retro), constraints (WCAG 2.2 AA, offline, motor puro). |
| `specs/constitution/mission.md` | Misión, motivación, métricas de éxito, scope y cierre de la primera versión. |
| `specs/constitution/tech-stack.md` | Stack oficial, librerías clave, comandos de validación y convenciones. |
| `specs/constitution/roadmap.md` | Roadmap por fases (11, todas cerradas). |
| `specs/2026-MM-DD-nombre/` | 11 specs de fase SDD (requirements, plan, validation, state). |
| `lore/README.md` | Índice del lore. |
| `lore/historia.md` | Arco narrativo en tres actos: del vent hidrotermal a la amenaza terrestre. |
| `lore/sanguis-roseus.md` | Ficha del organismo: genoma de 15 bases y mapeo a vida/daño/velocidad. |
| `lore/mundo.md` | Escenario abisal, agua, pH/anomalía térmica y las bitácoras con fuentes reales. |
| `handoff.md` | Handoff entre sesiones: estado, decisiones y constraints vigentes. |
| `CHANGELOG.md` | Historial de releases curado (última entrada: 0.11.0). |
| `cont.md` | Marcador de una sesión previa de OpenCode (una línea); no es documentación. |

## 3. Relación con otros dominios

- `PRODUCT.md` es la fuente de verdad de las decisiones visuales y de accesibilidad que
  [Componentes](../components/overview.md) y [Accesibilidad](../components/accessibility.md)
  implementan.
- `specs/` documenta el *por qué* de cada feature; esta wiki documenta el *cómo* quedó el
  código. El [Workflow](../development/workflow.md) explica el proceso SDD.

## 4. Decisiones y convenciones

- El lore del juego (`lore/`) y el copy jugable (`src/content/`) se mantienen alineados a
  propósito: `lore.ts` consume la misma historia en tres actos que `lore/historia.md`.
- `CHANGELOG.md` se escribe en inglés (convención keep-a-changelog); el resto de la
  documentación de producto está en español.

## 5. Problemas comunes

- **Buscar documentación de una feature y no encontrarla**: revisar primero la spec de su
  fase en `specs/` y luego esta wiki; el README solo cubre lo esencial.

## Referencias

- [Workflow de desarrollo](../development/workflow.md)
- [Quickstart](../quickstart.md)
- Archivos fuente: `README.md`, `PRODUCT.md`, `specs/`, `lore/`
