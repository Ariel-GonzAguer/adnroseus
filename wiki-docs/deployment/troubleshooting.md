# Troubleshooting

Problemas reales encontrados durante el desarrollo del juego, con causa raíz y solución
verificada. Cada entrada está respaldada por el CHANGELOG o los comentarios del código.

## 1. Resumen

Incidentes y límites documentados del stack (Vite + Phaser + CSP estricta, React con
diálogos, PocketBase con rate limits). Si un problema nuevo aparece, documentarlo aquí con
síntoma, causa y solución.

## 2. Problemas

### Texturas del Phaser no cargan y el juego muestra arte plano

**Síntoma**: el mundo se ve con colores planos procedurales; las texturas de paredes, sprites
y piso no aparecen.

**Causa**: el loader por defecto de Phaser (`imageLoadType: "XHR"`) decodifica las imágenes
como blob object URLs, y la CSP estricta (`img-src 'self' data: blob:`) bloquea esa vía
cuando falta `blob:`; con cada textura fallando, el renderer cae al fallback procedural.

**Solución**:
1. Mantener `GameCanvas` configurando `imageLoadType: "HTMLImageElement"` (carga same-origin
   directa, sin blob).
2. Mantener `img-src 'self' data: blob:` en `public/_headers` (el `blob:` cubre el decoder
   interno aunque la carga sea por `<img>`).
3. Verificar con `pnpm security:check-headers` que el sitio desplegado envía la CSP.

**Verificación**: abrir el juego en producción y confirmar paredes texturizadas y sprites
visibles; consola sin violaciones CSP.

**Referencias**: `src/ui/GameCanvas.tsx` (comentario explicativo), `public/_headers`.

### "Demasiados intentos" bloquea partidas normales

**Síntoma**: al terminar una run, el envío de score falla con el mensaje de rate limit
aunque el jugador solo haya jugado normalmente.

**Causa**: los rate limits de PocketBase en la VPS (`players:auth` y `players:create`)
estaban en 3 requests cada 600 s, demasiado bajos para sesiones reales (cada partida hace
signup silencioso o auth).

**Solución**:
1. Subir ambos límites a 10 requests cada 600 s en la VPS (cambio hecho por el agente
   `vps-windows`, con backups en `/root/adn-settings-backup-ratelimits-*.json` y
   `pb_data.bak-ratelimits-*`).
2. Mantener el cooldown local de 30 s tras un 429 (`RATE_LIMIT_COOLDOWN_MS` en
   `scoresStore`), alineado con el límite de 1 score cada 30 s del servidor.

**Verificación**: `node scripts/pb-validate.mjs` (las 11 pruebas de reglas pasan) y jugar dos
runs seguidas con envío de score exitoso.

**Referencias**: `CHANGELOG.md` (0.10.0, notas), `src/stores/scoresStore.ts`, `scripts/pb-validate.mjs`.

### Phaser roba el teclado del formulario de score

**Síntoma**: al escribir el nombre en la pantalla de game over, las teclas WASD/Space no
escriben o disparan acciones del juego.

**Causa**: el plugin keyboard de Phaser captura y hace `preventDefault` de las teclas del
juego aunque el foco esté en un input de la UI.

**Solución**:
1. `keyboardEnabled(phase, readingLog)` en `engine.ts`: el teclado de Phaser solo se
   habilita en `phase === "playing"` sin diálogos abiertos.
2. `GameScene` se suscribe a `useGameStore` para re-aplicar esa condición en cada cambio de
   fase o apertura de diálogo.

**Verificación**: en game over, escribir un nombre con "a", "s", "d", "w" y espacio funciona
normalmente.

**Referencias**: `src/game/engine.ts` (`keyboardEnabled`), `src/ui/GameCanvas.tsx`.

### Diálogos anidados rompen el foco del teclado

**Síntoma**: abrir un diálogo dentro de otro diálogo (por ejemplo, un reproductor de video
dentro del aviso de pickup) deja el foco/atrapado en el estado incorrecto; Tab y Escape se
comportan mal.

**Causa**: dos focus traps activos en la misma capa se disputan el foco y la restauración del
elemento previo.

**Solución**:
1. Regla de proyecto: un solo focus trap por capa. Los detalles largos (bitácoras) son
   paneles inline dentro del mismo diálogo, no diálogos anidados.
2. El aviso del secreto del gato no incluye reproductor: el video se ve desde el popover
   "Videos" del menú.

**Verificación**: recorrer Bitácoras → detalle inline → cerrar; el foco vuelve al trigger y
Escape cierra una sola capa por vez.

**Referencias**: `src/ui/FocusTrap.ts`, `src/ui/ClimateLogDialog.tsx`, `handoff.md` (decisiones).

### Long popover se abre scrolleado al final

**Síntoma**: los popovers largos (Cómo jugar, Bitácoras) se abren mostrando el botón Cerrar
(final del contenido) en lugar del inicio.

**Causa**: el focus trap enfoca el último focusable (Cerrar) al montar, lo que scrollea el
contenedor al fondo.

**Solución**:
1. El componente `Dialog` acepta `startAtTop`: tras el montaje, restaura el scroll del
   contenedor arriba (con feature check, porque jsdom no implementa `Element.scrollTo`).
2. Usar `startAtTop` en todo popover largo nuevo.

**Verificación**: abrir "Cómo jugar": se ve el título y el inicio del contenido.

**Referencias**: `src/ui/menus.tsx` (`Dialog`), `CHANGELOG.md` (0.10.0).

## 3. Límites conocidos (no son bugs)

- **Sin autoplay en móviles**: los navegadores táctiles bloquean autoplay con sonido; el
  player muestra botones manuales por diseño (`playbackPolicy.ts`).
- **El juego se congela con un diálogo abierto**: comportamiento esperado; `readingLog`
  congela el `update()` del motor y se reanuda al cerrar.
- **Banner de versión no aparece en partida**: solo se muestra fuera de `playing`.
- **Version `package.json` (0.12.0) adelante del CHANGELOG (0.11.0)**: el changelog se cura
  por release; verificar al cortar la próxima versión.

## Referencias

- [Seguridad](../security/implementation.md)
- [Despliegue](platform.md)
- `CHANGELOG.md`, `handoff.md` (historial de decisiones e incidentes)
