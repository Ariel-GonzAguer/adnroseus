# Requirements — Cambio climático en el juego

## Scope

Integrar el cambio climático como contexto de gameplay y narrativa sin convertirlo en villano
ni en discurso: un medidor diegético de estrés oceánico (pH y anomalía térmica) que sube por
oleada, y que acelera la mutación de _sanguis roseus_ (decisión de Ariel: los organismos mutan
más rápido por oleada). Bitácoras de campo coleccionables con datos reales y fuentes citadas,
y copy corto en landing y game over. Todo offline y accesible.

## Requirements

### REQ-047 — Medidor diegético de estrés oceánico por oleada

Función pura `oceanStress(wave)` que devuelve el estado del océano en esa oleada: `ph` (baja
desde 8.1), `tempAnomaly` (sube desde 0.0 °C) y un `level` 0..1 normalizado con tope. La
oleada 1 devuelve el estado base (`ph 8.1`, `+0.0 °C`, `level 0`); el resto sube de forma
monótona hasta saturar en `MAX_STRESS_WAVE` (p. ej. 10). El HUD muestra los valores junto a
los del juego (pH y °C, no solo color) con una etiqueta accesible. El medidor se deriva de la
oleada: al restaurar una partida guardada se recalcula sin agregar campos a `runs`.

**Acceptance criteria**:

- [x] `oceanStress(1)` devuelve `level 0`, `ph 8.1`, `tempAnomaly 0`; `oceanStress(MAX_STRESS_WAVE)` y las oleadas mayores devuelven `level 1` (monótona no decreciente, 0..1) (test unitario con 1..15).
- [x] `oceanStress` es determinista y pura (sin estado global ni `Math.random`).
- [x] El HUD muestra `pH` y anomalía (`+x.x °C`) con `data-testid`, texto legible y contraste AA; no depende solo del color.
- [x] `restore()` de una partida guardada de oleada N produce el mismo medidor que jugar hasta N (test).

### REQ-048 — El estrés climático acelera la mutación

Al spawnear cada oleada, los organismos reciben mutaciones extra según el estrés climático:
`stressMutations(wave)` (p. ej. 0 en oleadas 1-2, +1 cada 2 oleadas, tope en 4). Cada mutación
extra aplica `specimen.mutate()` y re-deriva stats; el contador `organism.mutations` lo
refleja. El comportamiento base (`damageOrganism` muta al recibir daño) no cambia. Las oleadas
bajas no cambian: el arranque del juego se siente igual.

**Acceptance criteria**:

- [x] `stressMutations(1) === 0` y `stressMutations(2) === 0`; nunca decrece con la oleada; tiene tope explícito `MAX_STRESS_MUTATIONS` (test unitario 1..15).
- [x] `spawnWave()` aplica `stressMutations(wave)` mutaciones a cada organismo nuevo y re-deriva stats (`stats.life` igual a `deriveStats(dna).life`; `mutations === stressMutations(wave)`) (test).
- [x] `damageOrganism` sigue mutando exactamente 1 vez por disparo sobreviviente sin importar la oleada (test de regresión).
- [x] El HUD o la línea de oleada comunica que la mutación se acelera (texto corto, sin culpar al jugador).

### REQ-049 — Bitácoras de campo coleccionables con datos y fuentes

Cuatro bitácoras de campo (`src/content/climateLogs.ts` o equivalente), cada una con `id`,
`title`, `body` corto (<= 220 caracteres), `source` (nombre + URL) y `data` real: pH del
océano (NOAA PMEL: 8.1 actual, -0.1 desde la era preindustrial, ~30% más ácido), arrecifes
(IPCC SR15: 1.5 °C -> 70-90% perdidos, 2 °C -> >99%), calor y desoxigenación (90% del exceso
de calor absorbido por el océano; >2% de pérdida de oxígeno desde 1960), y vents hidrotermales
(descubiertos en 1977 a ~2500 m, fluidos >400 °C, ecosistemas por quimiosíntesis). Aparecen
en puntos caminables del mapa, se recogen al contacto (mecánica similar al gato) y se leen en
un diálogo accesible. No dan puntos ni curan: son contexto. Persisten en localStorage por
navegador; un botón en el menú de pausa o inicio muestra las encontradas. Si faltan datos,
el juego sigue sin errores.

**Acceptance criteria**:

- [x] Módulo con >= 4 entradas; cada una con `title`, `body` <= 220 caracteres, `source.name`, `source.url` (https), y `data` numérico/citable (tests de estructura y longitudes).
- [x] Función pura `pickupSpots(logs, map, random)` (o equivalente) devuelve celdas caminables válidas y sin repetir; test con `buildLabMap()`.
- [x] Recoger una bitácora la marca como leída (store + localStorage), muestra un diálogo con su body y su fuente como link accesible; el diálogo atrapa foco y se cierra con Escape (tests de UI estilo `hud.test.tsx`).
- [x] Si el módulo de bitácoras viene vacío o el almacenamiento falla, el juego arranca y juega normal (test).
- [x] Sin fetch en runtime: todos los datos y URLs viajan en el bundle; offline sigue funcionando.

### REQ-050 — Copy narrativo en landing y game over

La landing muestra el gancho corto "El océano se calienta. Algo despierta." junto a la premisa
de _sanguis roseus_; el game over suma una frase de contexto según la oleada alcanzada (p. ej.
el océano se vuelve más hostil y los organismos mutan más rápido). Tono informativo, nunca
predicador ni culpabilizador, y nunca sugiere que disparar "soluciona el clima".

**Acceptance criteria**:

- [x] `StartMenu` incluye el gancho "El océano se calienta. Algo despierta." con contraste AA y sin romper ARIA/focus (test).
- [x] `GameOverMenu` muestra una frase de contexto según la oleada (test con 2 oleadas distintas).
- [x] Ningún texto del módulo de copy contiene imperativos morales o culpa ("tú", "deberías", "salva el planeta") (test de lista negra).

### REQ-051 — Accesibilidad, coherencia y calidad global

Los elementos climáticos respetan `reduceMotion` (sin animaciones nuevas, el medidor es
estático) y `highContrast` (el medidor y las bitácoras usan tokens con contraste AA); el
medidor no es la única señal de la aceleración de mutación (hay texto). Las bitácoras y el
medidor no alteran el rendimiento del render ni el modelo de guardado actual; la suite, el
typecheck, el lint, el format y el build quedan en 0.

**Acceptance criteria**:

- [x] Test: con `reduceMotion` y `highContrast` el HUD/diálogo de bitácoras conservan contraste AA y no animan.
- [x] `npm run typecheck`, `npm run test`, `npm run lint`, `npm run format` y `npm run build` en 0.
- [x] El render no agrega draw calls por frame (test con ctx espía: mismo conteo que antes de la fase).
- [x] `runs`/leaderboard siguen guardando/restaurando sin campos nuevos obligatorios (tests existentes en verde).

### REQ-052 — Contador de gatos encontrados (agregado por change control)

Contador persistente por navegador de cuántos gatos naranjas de curación rescató quien
juega: suma 1 en cada recogida (junto al `heal` existente, sin tocar el modelo del gato ni
el gameplay) y se muestra en el menú principal ("Gatos encontrados: N"). Almacenamiento en
localStorage con degradación silenciosa, igual que el progreso de bitácoras. No se guarda en
PocketBase ni viaja en `runs`/scores.

**Acceptance criteria**:

- [x] Servicio puro `loadCatsRescued`/`saveCatsRescued`/`rememberCatRescued` con round-trip y sanitización de valores inválidos (test).
- [x] El contador degrada en silencio si localStorage falla: el juego sigue corriendo (test).
- [x] Recoger el gato en el engine suma exactamente 1 al contador persistente (hook en `updateCat`, junto a `heal`).
- [x] El menú principal muestra "Gatos encontrados: N" (`data-testid="cats-counter"`) con el valor persistido, y N = 0 en un navegador nuevo (test).

### REQ-053 — Giro táctil en móvil (agregado por change control)

En dispositivos táctiles el juego debe permitir girar la cámara: hoy solo existen joystick de
movimiento y botón de disparo, y el giro depende del mouse (`movementX` con pointer lock), así
que en móvil no se puede apuntar. Arrastrar horizontalmente en la mitad derecha de la pantalla
(patrón estándar de FPS móvil) gira la cámara, conviviendo con joystick y disparo simultáneos
(multi-touch) y respetando la sensibilidad de ajustes igual que el mouse.

**Acceptance criteria**:

- [x] `externalInput` incluye `lookDx` acumulado en unidades de px de mouse (`drag px × TOUCH_LOOK_SCALE`) con `addLookDelta`/`consumeLookDelta` (consume una vez por frame) y `resetExternalInput` lo pone en 0 (test).
- [x] `TouchControls` renderiza una zona de giro en la mitad derecha con `aria-label="Zona de giro"`, `touch-action: none`, captura del pointer y un solo pointer de giro a la vez; el drag horizontal acumula delta y el vertical se ignora; soltar deja de acumular (tests de UI).
- [x] `handleInput` del engine suma `consumeLookDelta()` al `movementX` del mouse y pasa el total a `nextDir`, así la sensibilidad de ajustes escala mouse y touch por igual (unit test de `consumeLookDelta` + `nextDir`).
- [x] Un swipe de borde a borde (~390 px) gira ~180° con la sensibilidad base (test).

### REQ-054 — Bitácoras ATCG y avisos (agregado por change control)

El juego debe tener 6 bitácoras de campo: las 4 de REQ-049 más una que explique las letras
del ADN (A, T, C, G y el genoma de 15 bases de sanguis roseus) y otra sobre los avisos
tempranos a los gobiernos que no se atendieron por prioridad económica.

**Acceptance criteria**:

- [x] `CLIMATE_LOGS` tiene 6 entradas con ids únicos: se agregan `adn-atcg` y `avisos` después de las 4 de REQ-049 (test).
- [x] `adn-atcg` explica las cuatro bases (A, T, C, G), los pares A-T / C-G y el genoma de 15 bases, con fuente https (NHGRI) y datos citables (test).
- [x] `avisos` recoge los avisos tempranos ignorados por los gobiernos frente a las ganancias, con fuente https (Science, Supran et al. 2022) y datos citables (test).
- [x] El contador del botón y la lista usan `CLIMATE_LOGS.length` (Bitácoras n/6) sin cambios de UI adicionales (tests actualizados).

## Assumptions

- El medidor y el acoplamiento a mutación viven en un módulo puro (`src/game/climate.ts`) testeable sin Phaser.
- Las bitácoras son 6: las 4 temáticas de REQ-049 más `adn-atcg` y `avisos` (REQ-054); se pueden ampliar sin cambiar el modelo.
- Las bitácoras no se guardan en PocketBase: progreso local por navegador (localStorage, clave propia, solo ids de bitácoras leídas).
- Los valores son ilustrativos para el tono del juego y no pretenden ser modelo científico; las cifras citadas son las reales con su fuente.
- La intro en video (Phase 6) consume el lore de Phase 10; el gancho climático no se mete en ese video salvo pedido de Ariel.

Decisiones de implementación cerradas en el clarification gate (2026-12-29, 0 bloqueantes):

- `oceanStress`: `level = min(1, (wave - 1) / (MAX_STRESS_WAVE - 1))` con `MAX_STRESS_WAVE = 10`; `ph = 8.1 - 0.4 * level` (baja hasta 7.7) y `tempAnomaly = 2.0 * level` (sube hasta +2.0 °C, conectando con la bitácora de IPCC SR15 sobre 2 °C).
- `stressMutations`: `min(MAX_STRESS_MUTATIONS, floor((wave - 1) / 2))` con `MAX_STRESS_MUTATIONS = 4`: oleadas 1-2 = 0, 3-4 = 1, 5-6 = 2, 7-8 = 3, 9+ = 4.
- Bitácoras: al iniciar cada partida (start o restore) se colocan solo las no leídas en celdas caminables (una vez por partida, no respawn por intervalo); al recogerlas el juego se pausa mientras el diálogo está abierto y se reanuda al cerrarlo; el botón del menú lista solo las encontradas (título y estado), sin spoilers de las que faltan.
- Visual de la bitácora en el mundo: PNG procedural pequeño generado con el pipeline existente (`@napi-rs/canvas`, sin dependencias nuevas) + bump del service worker; si falta el asset, el renderer usa el fallback procedural de sprites ya existente. Sin fetch en runtime.
- La frase climática del game over es una línea adicional (módulo de copy propio de esta fase), separada de `gameOverLine` de Phase 10.
- Los checks de REQ-051 corren con `pnpm` (la plantilla dice `npm` por defecto del curso).

## Open questions

- Ninguna bloqueante. (¿Las bitácoras deben dar algún beneficio o quedan puramente narrativas? Cerrado como supuesto: narrativas, sin puntos ni curación, según REQ-049.)

## Clarifications

- Decisión de Ariel: el efecto climático sí toca gameplay, mutación más rápida por oleada.
- Regla ética acordada: clima como contexto, no villano; datos reales solo en bitácoras etiquetadas; evitar tono predicador.
- El efecto entra donde ya existen los ganchos de mutación (`damageOrganism`) y de oleada (`spawnWave`/`seekWave`), sin tocar el modelo de `deriveStats`.
- No se requiere servidor para las bitácoras: bundle offline.
- AC de draw calls de REQ-051 interpretado así: `drawWorld` y el presupuesto base (piso/techo/paredes/espía de `render-ocean.test.ts`) no cambian; las bitácoras se dibujan por el path de sprites ya existente (como el gato), no agregan capas ni overlays, y el test compara el conteo del mismo frame base contra el de antes de la fase.

## Change log

- 2026-12-29: REQ-052 (contador de gatos encontrados) agregado por change control a pedido
  de Ariel y aprobado en el mismo mensaje ("agreguemos también un contador de cuantos gatos
  se han encontrado el jugador/a"). Alcance: servicio de contador + hook en `updateCat` +
  línea en el menú principal. No afecta a REQ-047..051 ni a sus VALs.
- 2026-12-29: cambio de presentación aprobado por Ariel en conversación (no agrega REQ): el
  leaderboard y el listado de bitácoras pasan de estar siempre visibles en el menú a abrirse
  como popovers accesibles (dialog con focus trap, Escape y botón Cerrar) desde sus botones;
  el menú pasa a columna única alineada a la izquierda en desktop (`wide` lg:max-w-2xl) con
  título grande. Tests de menú actualizados en consecuencia.
- 2026-12-29: ajustes de gameplay/UX aprobados por Ariel en conversación (no agregan REQ):
  cono de disparo más cerrado (`SHOT_CONE_FOV_RATIO = 6`, ±10° con FOV 60°) y alcance
  `SHOT_RANGE = 12` (antes ±20° y 14 celdas); el teclado Phaser solo captura en partida
  (`keyboardEnabled(phase, readingLog)`) para no comerse WASD al escribir el nombre en game
  over; el formulario de envío de score desaparece tras la confirmación (antes quedaba
  deshabilitado) y reaparece como reintento si falla. Tests de `engine` y `menus`
  actualizados.
- 2026-12-30: REQ-053 (giro táctil en móvil) agregado por change control a pedido de Ariel
  ("en móvil no hay cómo girar, hay que arreglar eso"), aprobado al anotar el pedido para
  arrancar el día siguiente. Alcance: `src/game/touchInput.ts` (`lookDx` + `addLookDelta`/
  `consumeLookDelta` + `TOUCH_LOOK_SCALE`), zona de giro en `TouchControls.tsx` (mitad
  derecha, multi-touch con joystick y FIRE) y suma en `handleInput` de `engine.ts`. No
  afecta a REQ-047..052 ni a sus VALs.
- 2026-12-30: REQ-054 (bitácoras ATCG y avisos, total 6) agregado por change control a
  pedido de Ariel ("agreguemos una bitácora explicando lo de las letras ATCG. Quiero un
  total de 6 bitácoras"; la sexta: "avisamos de esto a los gobiernos a tiempo, pero dijeron
  que no era prioridad, que no generaba ganancias"). Alcance: `src/content/climateLogs.ts`
  (+2 entradas) y tests de contenido/UI. No afecta a REQ-047..053 ni a sus VALs.

## Decisions

- Derivar el medidor de la oleada (no guardar estado nuevo): partidas guardadas viejas lo muestran correcto al instante.
- Mutaciones extra al spawnear en vez de multiplicar mutaciones por disparo: predecible, testeable y con tope.
- Datos y fuentes en un módulo TypeScript estático: sin red, citable y accesible offline.
- El diálogo de bitácora reutiliza el patrón de overlays accesibles de `menus.tsx`.

## Context

- Fuentes: NOAA PMEL (pH 8.1, -0.1 desde preindustrial, ~30% más ácido), IPCC SR15 (1.5 °C -> 70-90% arrecifes; 2 °C -> >99%), IPCC/IUCN (90% del calor excedente al océano; >2% desoxigenación desde 1960), NOAA vents (descubiertos 1977, ~2500 m, >400 °C).
- Tonos: "El océano se calienta. Algo despierta."; el game over admite una línea de contexto por oleada.
- Dirección visual: abismo bioluminiscente; las bitácoras usan los mismos tokens de menús.
