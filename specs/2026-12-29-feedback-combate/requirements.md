# Requirements — Feedback de combate, radar y créditos

## Scope

Phase 8 del roadmap: feedback visual de combate (color de organismos al recibir
disparos, flash rojo al recibir daño el jugador), radar de proximidad centrado
en el jugador, y créditos + versión visibles en la UI. No cambia gameplay:
todo es presentación e información.

## Requirements

### REQ-029 — Color del organismo cambia con cada disparo recibido

El color del organismo refleja el daño acumulado: interpola de rosa
(`0xff7590`, sano) a carmesí profundo (`0x8f1d33`, casi muerto) según la vida
restante. Cada disparo que reduce vida produce un cambio de color visible.

**Acceptance criteria**:

- [ ] Cada disparo que reduce vida cambia el color visible del organismo.
- [ ] El tint del sprite billboard preserva la transparencia del PNG (no
      añade píxeles opacos en el fondo) y no filtra el color de chroma-key.
- [ ] El fallback procedural usa la misma interpolación de color.
- [ ] La interpolación es una función pura con tests.

### REQ-030 — Flash de daño del jugador

Cuando el jugador recibe daño, la pantalla se tiñe de rojo transparente por
medio segundo (~500 ms, con fundido de salida). No se acumula más allá del
medio segundo aunque haya daño repetido, y no bloquea la vista ni el control.

**Acceptance criteria**:

- [ ] Overlay rojo transparente visible ~500 ms tras cada daño recibido.
- [ ] El overlay desaparece por completo después del fundido (sin residuo).
- [ ] Bajo reduce-motion no hay animación de parpadeo: overlay estático con
      alpha menor durante el mismo periodo.
- [ ] La lógica del timer es una función pura con tests.

### REQ-031 — Radar de proximidad centrado en el jugador

Durante la partida, un radar circular con el jugador en el centro muestra los
organismos vivos cercanos como puntos. "Arriba" del radar es la dirección de
vista del jugador; el rango efectivo es 8 unidades (igual al chase range). Se
dibuja en el canvas del raycaster, con estética abisal (anillo bio, puntos
sanguis).

**Acceptance criteria**:

- [ ] El radar aparece durante la partida con el jugador al centro.
- [ ] Cada organismo vivo dentro del rango aparece como un punto cuya
      posición relativa (y rotación según la vista) es correcta.
- [ ] Los organismos fuera del rango no aparecen (o se recortan al borde).
- [ ] La proyección del radar es una función pura con tests.

### REQ-033 — Barra de vida sobre cada organismo

Cada organismo visible muestra una barra de vida sobre su cabeza: el ancho de
la barra es proporcional a la vida restante (fracción de `life`/`stats.life`)
y el relleno usa la misma interpolación de color del REQ-029. La barra sigue
al organismo en pantalla y se oculta con él cuando una pared lo tapa.

**Acceptance criteria**:

- [ ] Todo organismo visible muestra una barra sobre su sprite con ancho
      proporcional a su vida restante.
- [ ] El relleno de la barra usa el gradiente de daño (REQ-029); a vida llena
      es rosa y a punto de morir es rojo profundo.
- [ ] La barra no aparece si el organismo está completamente oculto por una
      pared.
- [ ] La geometría de la barra es una función pura con tests.

### REQ-032 — Créditos y versión en la UI

La landing muestra el crédito "creado por Gato Rojo Lab" con enlace a
https://gatorojolab.com. La versión del juego (`v{version}` de
`src/constants/version.ts`) es visible en la landing y en el menú de pausa.

**Acceptance criteria**:

- [ ] La landing tiene el crédito con link accesible (nombre accesible claro,
      `target="_blank"` + `rel="noreferrer"`).
- [ ] La versión visible coincide con `src/constants/version.ts`.
- [ ] La versión aparece en la landing y en el menú de pausa.
- [ ] Tests cubren presencia del crédito y de la versión.

### REQ-034 — Gato rojo de curación

Un "gato rojo" (sprite generado con nano banana) aparece ocasionalmente en el
mapa durante la partida. Al tocarlo, el jugador recupera vida (hasta el
máximo de su run). El sprite se precarga con el resto del manifest y se
renderiza como billboard con la misma ruta de sprites.

**Acceptance criteria**:

- [ ] El gato rojo aparece como billboard visible durante la partida y no
      bloquea el movimiento del jugador.
- [ ] Al contacto, el jugador recupera vida (tope = vida máxima de la run)
      y el gato desaparece.
- [ ] La curación usa la store existente (`health` con tope correcto).
- [ ] El sprite está precacheado en el SW y en el manifest de preload.
- [ ] La lógica de aparición/curación es testeada.

## Assumptions

- Interpolación de color por vida restante (equivale a "por disparo": cada
  disparo reduce vida y el color avanza en el gradiente).
- El radar se ubica en el centro superior del HUD, ~110 px de diámetro,
  puntos recortados al borde del círculo (sin flechas de fuera de rango).
- Reduce-motion: el flash de daño se muestra sin animación de fade (overlay
  estático de alpha menor por 500 ms); es información de juego, no decoración.
- El tint por etapas del sprite se genera una vez por textura (caché de
  variantes), no por columna por frame.
- Barra de vida: altura ~5 px, ancho igual al del billboard, ~6 px por encima
  del sprite, con fondo abyss-950 translúcido; visibilidad decidida por la
  columna central del zBuffer (suficiente para el caso "totalmente oculto").

## Open questions

- Ninguna pendiente que bloquee.

## Clarifications

- 2026-12-29: Gate inicial. Sin hallazgos bloqueantes: los detalles de posición
  del radar, gradiente de color y comportamiento en reduce-motion se registran
  como assumptions (OPTIONAL) alineadas con PRODUCT.md y las convenciones
  existentes (shotFeedback, chase range 8).

## Change log

- 2026-12-29: Se agrega REQ-034 (gato rojo de curación) a pedido de Ariel
  durante la implementación; aprobado en el mismo mensaje. VALs afectados:
  ninguno invalidado, se suma VAL-042.

## Decisions

- Interpolación de color en dos tramos (rosa → carmesí → rojo profundo) para
  que cada disparo sea perceptible en todo el rango de vida.
- Tint por etapas cuantizadas (p. ej. 10) pre-generadas por textura: dibujar
  por columna con blend en tiempo real sería demasiado caro a 320 columnas.
- Radar dibujado en el canvas del raycaster (una sola ruta de render); el
  fallback procedural (sin canvas) lo omite silenciosamente.

## Context

- Dirección visual: PRODUCT.md (abismo bioluminiscente, acentos sanguis).
- Estética del radar coherente con el HUD: anillo bio-300/70, fondo
  abyss-950/70, puntos sanguis-400, jugador marcado en bio-300.
- Los tests de menús usan copy exacto: los textos nuevos (crédito, versión)
  se agregan sin modificar los existentes.
