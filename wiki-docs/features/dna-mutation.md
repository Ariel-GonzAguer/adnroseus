# Mutación de ADN

La mecánica central del juego: el enemigo _sanguis roseus_ tiene un genoma de 15 bases
(A/T/C/G) cuyas mutaciones al recibir daño re-derivan sus stats de combate en tiempo real.

## ¿Qué es y por qué está aquí?

adnroseus nace del ejercicio `mysterious-organism` de Codecademy: lógica pura de ADN sin UI.
La decisión fundacional del producto (spec `2026-12-28-fundacion-adn`, mission.md) fue usar
esa mecánica de datos como motor del gameplay, no como script de consola: cada disparo
recibido muta el genoma del organismo y sus stats (vida, daño, velocidad) cambian en combate.
Es la identidad técnica del juego.

## Cómo funciona (flujo técnico)

```
Disparo conecta (cone SHOT_MIN_CONE_ANGLE + línea de visión)
        │
        ▼
damageOrganism(organism, SHOOT_DAMAGE)          src/game/organism.ts
        │
        ▼
specimen.mutate()                               src/logic/dna.ts
        │ elige un índice aleatorio (fix sobre el original:
        │ indexOf siempre golpeaba la primera ocurrencia)
        │ reemplaza la base por una distinta (rejection sampling)
        ▼
deriveStats(dna)                                src/logic/stats.ts
        │ life   = 60 + (C+G)/n * 60   (GC = resistencia)
        │ damage = 8  + T/n * 17       (T = agresión)
        │ speed  = 70 + A/n * 50       (A = agilidad)
        ▼
Organism re-derivado: vida restante, color por daño, velocidad de chase
        │
        ├─ sobrevive → feedback visual (damageColor por vida restante)
        └─ muere → KILL_SCORE (100) → gameStore.addScore
```

Además del daño, cada oleada agrega mutaciones por estrés climático
(`stressMutations(wave)` en `src/game/climate.ts`, aplicadas vía `applyStressMutations` al
spawnear), con tope de `MAX_STRESS_MUTATIONS = 4`.

Reglas heredadas del ejercicio original (verificadas en `dna.test.ts`):

- `willLikelySurvive()`: sobrevive si **C sola >= 60% o G sola >= 60%** (no se suman).
- `compareDNA(other)`: porcentaje de posiciones coincidentes, simétrico.
- Propiedad clave de `deriveStats`: hebras con >= 60% de similitud (9/15 posiciones) producen
  deltas acotados (life <= 24, damage <= 7, speed <= 20), así una mutación nunca cambia
  drásticamente al organismo.

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---------|---------------------------|
| `src/logic/dna.ts` | Tipos (`DnaBase`, `Strand`, `Specimen`), `returnRandBase`, `mockUpStrand`, factory `createSpecimen` con `mutate`/`compareDNA`/`willLikelySurvive`. Módulo puro. |
| `src/logic/stats.ts` | `deriveStats(dna): OrganismStats` determinista y `STAT_RANGES` (life 60-120, damage 8-25, speed 70-120). Módulo puro. |
| `src/game/organism.ts` | `Organism` (envuelve `Specimen` + stats + vida + IA), `damageOrganism`, `applyStressMutations`, `OrganismManager` (olas, `applyShot`). |
| `src/game/climate.ts` | `stressMutations(wave)`: mutaciones extra por estrés oceánico. |
| `src/game/combatFeedback.ts` | `damageColor(lifeFrac)`: el color del organismo comunica su vida restante. |

## API / Interfaz pública

```ts
// src/logic/dna.ts (firmas reales)
export function returnRandBase(): DnaBase;
export function mockUpStrand(): DnaBase[];
export function createSpecimen(number: number, dna: DnaBase[]): Specimen;

// src/logic/stats.ts
export function deriveStats(dna: Strand): OrganismStats;
```

| Parámetro | Tipo | Requerido | Descripción |
|-----------|------|-----------|-------------|
| `number` | `number` | Sí | Número secuencial del espécimen. |
| `dna` | `DnaBase[]` | Sí | Hebra inicial de 15 bases (se copia). |
| `dna` (deriveStats) | `Strand` | Sí | Hebra cuyo conteo de bases define los stats (tolera cualquier longitud). |

Ejemplo real del JSDoc del repo:

```ts
const s = createSpecimen(1, mockUpStrand());
s.mutate();
s.compareDNA(other); // 73.33
const stats = deriveStats(mockUpStrand()); // { life: 92, damage: 15, speed: 97 }
```

## Dependencias externas

Ninguna: ambos módulos son puros y sin dependencias, por diseño (`PRODUCT.md`: "engine stays
pure"). `src/game/organism.ts` no importa Phaser; la escena maneja las entidades por frame.

## Limitaciones y consideraciones

- La hebra tiene longitud fija 15 (`STRAND_LENGTH`), herencia del ejercicio original.
- `mutate()` cambia exactamente una base por invocación; varias mutaciones por oleada se
  aplican con `applyStressMutations(organism, count)`.
- Los stats son deterministas: mismo genoma, mismas stats. No hay aleatoriedad en combate
  fuera de la mutación misma.

## Referencias

- [Estrés climático](climate-stress.md) (mutaciones por oleada)
- [Motor del juego](../engine/overview.md)
- [Data flow](../architecture/data-flow.md)
- Ficha del organismo: `lore/sanguis-roseus.md`
- Archivos fuente: `src/logic/dna.ts`, `src/logic/stats.ts`, `src/game/organism.ts`
