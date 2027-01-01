# Estrés climático y bitácoras

La capa narrativa-científica del juego: un medidor diegético de estrés oceánico que sube por
oleada y acelera la mutación de los organismos, más seis bitácoras de campo coleccionables
con datos climáticos reales y fuentes citadas.

## ¿Qué es y por qué está aquí?

Spec `2026-12-29-cambio-climatico` (fase 11 del roadmap): llevar el cambio climático al
juego sin tono predicador ni culpa al jugador. El estrés oceánico es contexto y mecánica (el
océano estresado acelera la mutación del enemigo), y las bitácoras traen cifras reales de
NOAA, IPCC, IUCN, NHGRI y Science. Todo viaja en el bundle: sin fetch en runtime, el juego
sigue offline.

## Cómo funciona (flujo técnico)

### Medidor de estrés

```
Ola N empieza (OrganismManager.spawnWave)
        │
        ▼
oceanStress(wave)                        src/game/climate.ts (puro, determinista)
        │ { ph: BASE_PH - PH_DROP*..., tempAnomaly, level 0..1 }
        │ nivel 1 (MAX_STRESS_WAVE = 10) = saturación
        ▼
Hud: medidor con texto + valores (pH, °C), nunca solo color
        │
        ▼
stressMutations(wave) → al spawnear organismos:
        │ applyStressMutations(organism, count)   (tope MAX_STRESS_MUTATIONS = 4)
        ▼
Más mutaciones por oleada → enemigos más duros/rápidos/agresivos antes
```

`oceanStress` y `stressMutations` son funciones puras del número de ola: sin estado global ni
`Math.random`, restaurar una partida guardada no requiere campos nuevos.

### Bitácoras coleccionables

```
GameScene: contacto con pickup de bitácora (LOG_PICKUP_RADIUS)
        │ useClimateStore.getState().openLog(id)
        │   ├─ markRead(id) → persiste en localStorage (adn-climate-logs-read)
        │   └─ openLogId = id → setReadingLog(true) → el motor congela update()
        ▼
ClimateLogDialog: título, cuerpo (<= 220 chars), <dl> de datos, link a la fuente
        │ Cerrar → closeLog() + setReadingLog(false) → reanuda
        ▼
Progreso "Bitácoras (n/6)" en StartMenu/PauseMenu; lista con panel inline
(una no encontrada muestra hint bloqueado sin filtrar sus datos)
```

## Archivos involucrados

| Archivo | Rol en esta funcionalidad |
|---------|---------------------------|
| `src/game/climate.ts` | `oceanStress(wave)`, `stressMutations(wave)`, constantes (`BASE_PH = 8.1`, `MAX_STRESS_WAVE = 10`, `MAX_STRESS_MUTATIONS = 4`). Puro. |
| `src/content/climateLogs.ts` | `CLIMATE_LOGS`: 6 bitácoras con `id`, `title`, `body`, `source {name, url}`, `data[]`; `MAX_LOG_BODY_CHARS = 220`. |
| `src/content/climateCopy.ts` | `climateHook` (landing), `climateGameOverLine(wave)` (línea de derrota por banda de estrés: 1-2 calma, 3-5 subiendo, 6-9 acelerando, 10+ saturado). |
| `src/stores/climateStore.ts` | `readIds` (persistido), `openLogId`, `openLog`/`closeLog` (congelan/reanudan el juego). |
| `src/services/readLogs.ts` | Persistencia de ids leídos con degradación silenciosa. |
| `src/ui/ClimateLogDialog.tsx` | Diálogo de lectura + `ClimateLogsButton` (progreso) + `ClimateLogsList` (con detalle inline). |
| `src/ui/GameCanvas.tsx` (`Hud`) | Render del medidor de estrés. |
| `src/game/engine.ts` | Detección de contacto y spawn de spots de bitácoras (`pickupSpots`). |

## API / Interfaz pública

```ts
// src/game/climate.ts (firmas reales)
export function oceanStress(wave: number): OceanStress;   // { ph, tempAnomaly, level }
export function stressMutations(wave: number): number;

// src/content/climateLogs.ts
export const CLIMATE_LOGS: readonly ClimateLog[];
```

Las seis bitácoras y sus fuentes reales:

| id | Título | Fuente |
|----|--------|--------|
| `acidificacion` | Acidificación | NOAA PMEL (pH 8.1, ~30% más ácido) |
| `arrecifes` | Arrecifes | IPCC SR15 (70-90% / >99% de corales a 1.5/2 °C) |
| `calor-oxigeno` | Calor y oxígeno | IUCN (>90% del calor, ~2% oxígeno desde 1960) |
| `vents` | Vents | NOAA Ocean Exploration (1977, ~2500 m, >400 °C) |
| `adn-atcg` | ADN y A/T/C/G | NHGRI (explica el genoma de 15 bases del gameplay) |
| `avisos` | Avisos | Science / Supran 2022 (proyecciones Exxon 1977) |

## Dependencias externas

Ninguna en runtime. Los enlaces a fuentes son anchors externos (no recursos embebidos), por
lo que no requieren directivas CSP adicionales; `Referrer-Policy: strict-origin-when-cross-origin`
envía solo el origen.

## Limitaciones y consideraciones

- **Tono regulado por tests**: los tests de contenido tienen blacklist de frases ("tu culpa",
  "salva el planeta", etc.); el clima nunca es villano ni responsabilidad del jugador.
- **Cuerpos acotados**: `body` <= 220 caracteres por diseño (presupuesto verificado en tests).
- **El medidor satura en la ola 10**: `level` llega a 1 y se mantiene; las mutaciones extra
  tienen tope de 4 por oleada.
- **Sin descubrimiento remoto**: el progreso de bitácoras es por navegador (localStorage),
  no hay cuenta.

## Referencias

- [Mutación de ADN](dna-mutation.md) (efecto de las mutaciones extra)
- [Componentes UI](../components/overview.md)
- Documentos del mundo: `lore/mundo.md`, `src/content/climateLogs.ts`
- Archivos fuente: `src/game/climate.ts`, `src/content/climateLogs.ts`, `src/stores/climateStore.ts`
