# Requirements — Océano 3D y lore

## Scope

Romper el look plano tipo Doom del raycaster 2.5D: darle al mundo sensación de profundidad
oceánica real (piso y techo con perspectiva, niebla de agua por distancia, partículas
suspendidas, cáusticas, algas y animales adheridos a las paredes en 3D) y cerrar el lore que
explica quién es _sanguis roseus_ y por qué se extermina. Deja listo el texto de premisa para
el video de la intro (Phase 6). No incluye el video en sí ni cambio climático (Phase 11).

## Requirements

### REQ-039 — Piso y techo texturizados con perspectiva

El piso y el techo dejan de ser dos bandas planas: cada scanline horizontal se proyecta al
mapa (proyección de piso clásica `rowDistance = camZ / (y - horizon)`), muestrea un tile
autorrepetido (arena/roca abisal con guijarros bioluminiscentes) y se oscurece con la
distancia. El horizonte queda en `h/2`. El techo usa el mismo muestreo con un tile propio y
tinte más oscuro (superficie del agua vista desde abajo).

**Acceptance criteria**:

- [ ] Función pura `floorTexel(worldX, worldY, texSize)` (o equivalente) exportada: devuelve la celda entera del tile para una coordenada del mapa, con wrap correcto en valores negativos (test unitario).
- [ ] Render de píxeles: en una mirada sin paredes (pasillo despejado) la mitad inferior tiene variación de color dentro de la misma fila y entre filas (desviación por canal > 0 en fila lejana y cercana); la fila pegada al horizonte es más oscura que la del borde inferior.
- [ ] El piso no se dibuja sobre las columnas ocupadas por una pared más cercana que la fila (test de píxeles: detrás de una pared cercana el color de piso no aparece).
- [ ] Coste: el piso/techo agrega como máximo `h/2` llamadas `drawImage` de 1 px de alto por frame (una escala vertical del tile), sin `getImageData` ni `filter` en el hot path.

### REQ-040 — Niebla submarina por distancia

Cada columna (pared, sprite) y cada scanline (piso/techo) se mezcla hacia un color de agua
(`#0a1a2a` familia) según la distancia: la absorción depende del canal (el rojo se pierde
antes que el azul, como en el agua real), de modo que lo lejano vira a azul verdoso y nunca
se vuelve negro plano. A partir de una distancia de corte (> 8 celdas) la silueta se disuelve
en el color de agua (principio `fog + silhouette range` de ABZÛ).

**Acceptance criteria**:

- [ ] Función pura `fogMix(color, dist)` (o equivalente) exportada: devuelve el color mezclado; a `dist = 0` devuelve el color original, a `dist >= FOG_CUTOFF` devuelve el color de agua; el canal rojo se atenúa más rápido que el azul a igual distancia (test unitario con 3 distancias).
- [ ] Test de píxeles: dos paredes del mismo material a distancias 2 y 8 muestran el rojo del lejano reducido en mayor proporción que el azul.
- [ ] El sombreado de alto contraste (REQ-046) conserva la pared legible y no aplica niebla sobre paredes planas.

### REQ-041 — Atmósfera: gradiente, cáusticas, nieve marina y burbujas

El agua se ve viva sin tocar gameplay: gradiente de profundidad por columna (más claro
arriba, más oscuro abajo), cáusticas suaves animadas sobre el techo y el piso cercano,
nieve marina (motas que flotan con paralaje respecto al giro del jugador) y burbujas
ocasionales que suben. Con `reduceMotion: true` la atmósfera queda estática (un solo frame
sin animación) y se conservan gradiente y niebla.

**Acceptance criteria**:

- [ ] Función pura `causticPhase(time, x, y)` (o equivalente) exportada: determinista (mismo input, mismo output) y periódica; test unitario de determinismo y periodo.
- [ ] La fase de las partículas depende de `dir` del jugador (el paralaje cambia al girar) y de `time`; con `reduceMotion` la fase no depende de `time`.
- [ ] Render de píxeles: con la atmósfera activa, el cielo de un frame con `time = t` difiere del de `time = t + 500` (cáusticas/gradiente animados), y con `reduceMotion` son idénticos.
- [ ] Nada de `filter`, `shadowBlur` ni `getImageData` en el path de frame; las partículas son como máximo 60 `fillRect` por frame (o un único `drawImage` de un sprite de mota).

### REQ-042 — Paredes con algas y animales en 3D

Las paredes dejan de ser un plano texturizado uniforme: encima del tile de arrecife se
precompone una capa de crecimiento (algas, anémonas, percebes, pequeños peces adheridos)
generada con sprites alpha; el tipo de crecimiento varía por celda de pared (hash estable de
`(mapX, mapY, side)`) para que dos paredes contiguas no se vean idénticas. Además, algunas
celdas de pared tienen billboards adheridos (kelp alto, anémonas con tentáculos) que se
dibujan con occlusión del z-buffer, balanceo por `time` y se desvanecen con `reduceMotion`.

**Acceptance criteria**:

- [ ] Función pura `growthVariant(mapX, mapY, side, count)` (o equivalente) exportada: estable, uniforme y sin variación visible entre frames (test unitario con 100 celdas).
- [ ] `wall-reef` + capa de crecimiento se precompone en cache de variantes por celda (generadas una vez); el render por columna sigue en `<= 3 drawImage` por columna.
- [ ] Test de píxeles: dos paredes a la misma distancia con celdas distintas muestran diferencias de color superiores a las de dos columnas de la misma celda.
- [ ] Los billboards adheridos se ocultan cuando una pared está más cerca que ellos (occlusión con `zBuffer`) y su balanceo usa una fase pura dependiente de coordenadas y `time` (sin `Math.random` en el render).
- [ ] Con `highContrast: true` no se dibuja capa de crecimiento ni billboards decorativos: pared plana legible (solo las vetas planas actuales).

### REQ-043 — Sprites nuevos y pipeline

Los sprites nuevos (tile de piso, tile de techo, mota de nieve marina, kelp, anémona) se
generan con nano banana y se procesan con los scripts existentes (`scripts/process-*.mjs`)
a tamaños de 128-256 px, PNG con fondo transparente real cuando corresponde. Se suman a
`SPRITE_MANIFEST` y al precache del service worker con bump de cache (`adn-shell-v5`).
Si algún asset falta en runtime, el render cae a los colores planos actuales sin errores.

**Acceptance criteria**:

- [ ] Los archivos existen en `public/sprites/` con el tamaño declarado; los transparentes tienen alpha real (test de píxeles del PNG: al menos una esquina con alpha 0).
- [ ] `SPRITE_MANIFEST` incluye los nuevos sprites y `sw.js` los precachea con `adn-shell-v5`.
- [ ] Test: render sin ninguno de los sprites nuevos cae a piso/techo planos y no lanza errores.
- [ ] Tamaño total agregado a `public/sprites/` <= 900 KB (los sprites son opacos salvo kelp/anémona/mota).

### REQ-044 — Lore: _sanguis roseus_ como amenaza marina y terrestre

La premisa queda escrita en un módulo de copy reutilizable (`src/content/lore.ts` o
equivalente): _sanguis roseus_ coloniza los vents hidrotermales, devora la vida marina que
encuentra (algas, corales, peces) y, al mutar, gana la capacidad de tolerar oxígeno y
sobrevivir fuera del agua: si no se extermina en el fondo, llega a la costa y después a
tierra. Por eso el jugador lo destruye: es defensa, no caza. El texto se muestra en la
pantalla de inicio (resumen corto de 2 líneas) y en el game over (variante de cierre),
pensado para que el guion del video de la intro (Phase 6) lo consuma tal cual.

**Acceptance criteria**:

- [ ] Módulo de lore exporta al menos `premiseShort` (<= 220 caracteres, pantalla de inicio), `premiseLong` (guion para el video, <= 900 caracteres, en 3 actos: vent → invasión marina → amenaza terrestre) y `gameOverLines` (>= 3 frases por oleada alcanzada).
- [ ] Test unitario: `premiseShort` menciona _sanguis roseus_ y la amenaza marina/terrestre; `premiseLong` incluye los 3 actos en orden; ninguna cadena supera el límite.
- [ ] `StartMenu` muestra `premiseShort` en un párrafo con `text-zinc-100`/contraste AA; `GameOverMenu` muestra una línea de `gameOverLines` según la oleada.
- [ ] Tests de menús actualizados en verde y accesibles (no se pierde ningún `aria`/focus actual).
- [ ] El lore no contradice `mission.md` ni `PRODUCT.md`: se deja nota en `handoff.md` y en `specs/constitution/mission.md` solo si hace falta.

### REQ-045 — Accesibilidad intacta y reduce-motion

Todo lo nuevo respeta los ajustes existentes: `highContrast` vuelve al path plano legible,
`reduceMotion` desactiva cáusticas animadas, burbujas y balanceo de kelp sin quitar gradiente,
niebla ni piso texturizado. Nada del efecto es información de juego: la legibilidad de
paredes, sprites y HUD no depende de la atmósfera.

**Acceptance criteria**:

- [ ] Test: con `reduceMotion: true` dos renders con `time` distinto son idénticos píxel a píxel.
- [ ] Test: con `highContrast: true` el render es el path plano (piso/techo planos, pared plana con vetas, sin niebla ni cáusticas).
- [ ] Contraste del HUD y menús no cambia (sin regresiones en los tests de HUD/menús).

### REQ-046 — Presupuesto de render y regresión cero

El rediseño no degrada los 120 fps del render a 320 columnas ni la suite de tests: sin
`filter`, `shadowBlur`, `getImageData`, ni `createLinearGradient` por frame en el hot path;
los degradados y texturas se cachean. El gameplay, la trazabilidad y los tests existentes
siguen en verde.

**Acceptance criteria**:

- [ ] Test con contexto espía: durante un `drawWorld` no se llama `getImageData`, `filter` ni `shadowBlur`; `drawImage` por columna de pared <= 3; piso/techo <= `h/2` draw calls.
- [ ] Suite completa, `typecheck`, `lint`, `format` y `build` en 0.
- [ ] Verificación en partida real (DevTools): fps promedio >= 100 en desktop con atmósfera activa y presupuesto de frame sin regresión visible.

## Assumptions

- Los tiles de piso/techo pueden ser opacos (no necesitan chroma-key); kelp, anémona y mota sí.
- La capa de crecimiento se compone en canvas fuera del hot path, al cargar texturas (lazy, una vez por celda/variante).
- El horizonte sigue en `h/2`: no se agrega mira libre (pitch) en esta fase.
- Las partículas son ambientales: no colisionan, no dan puntos, no son coleccionables.
- El logo sprite del gato y los organismos no cambian.
- La animación de kelp/nieve usa el reloj de la escena (`time`) como única fuente temporal.

## Open questions

- Ninguna que bloquee. Queda para después decidir si las paredes espejan algo más (p. ej. peces de cardumen como sprites de fondo lejano); no entra en esta fase.

## Clarifications

- El pedido original decía "paredes como algas y animales en 3D (no coral plano)" y "escena más oceánica (no Doom)": cubierto por REQ-039 a REQ-042.
- "Algo sobre el cambio climático": es Phase 11, no esta.
- "Lore ... puede ir en el video de la intro": REQ-044 entrega el texto y lo conecta a menús; el video es Phase 6.
- Se descartó MIPMAP/WebGL por costo: el raycaster es Canvas 2D y se mantiene 320 columnas.
- El hallazgo de rendimiento (nada de `filter`/`shadowBlur`/`getImageData` en el hot path) se convirtió en AC medible (REQ-046).

## Change log

(vacío; solo después de aprobación)

## Decisions

- Reutilizar `drawWorld` y el `zBuffer` existentes en lugar de un renderer nuevo: menos riesgo y tests existentes siguen valiendo.
- Piso/techo por scanline con `drawImage` escalado de una banda de 1 px en vez de `fillRect` por píxel: cae dentro de un presupuesto que el Canvas 2D aguanta a 120 fps.
- Crecimiento por celda precompuesto en cache: variación visual sin más draw calls por columna.
- La variación de pared usa hash estable, no `Math.random`, para que sea testeable.
- Lore en módulo puro (`src/content/lore.ts`) para que Phase 6 y los menús lo lean del mismo lado.

## Context

- Dirección: abismo bioluminiscente (PRODUCT.md). La niebla acercará la escena a un océano real sin traicionar la paleta: el agua de fondo es azul abismo y la bioluminiscencia cian sobrevive a la niebla.
- Referencias técnicas: lodev raycasting2/4 (piso texturizado y fog), ABZÛ GDC (fog lineal + silhouette range), soyouwannagame (marine snow).
- El jugador ya conoce a los organismos rosas; la novedad es el entorno. Nada de tono de caza deportiva en el lore: es una infestación y el jugador es la barrera.
