# Requirements

## Scope

Backend PocketBase en la VPS y su integración con el juego: colecciones `players`, `scores` y `runs` con reglas de acceso y rate limits, servicio de cliente tipado (`src/services/`), envío de puntuaciones al terminar la partida, leaderboard remoto con fallback al local y guardado/retomado de partida. La instancia de PocketBase se opera con el agente `vps-windows`.

## Requirements

### REQ-013 — Servicio de cliente PocketBase tipado

Servicio en `src/services/` con el SDK JS oficial de PocketBase, URL configurable por variable de entorno, sin filtrar la lógica de PocketBase hacia stores ni UI.

**Acceptance criteria**:

- [ ] `src/services/pb.ts` exporta un cliente único creado desde `import.meta.env.VITE_POCKETBASE_URL`; si la variable falta, la app arranca igual y las funciones remotas fallan con un error manejable (no explota en import).
- [ ] `submitScore({ name, score, wave })` crea un registro en `scores` y devuelve el registro creado.
- [ ] `fetchTopScores(limit = 10)` devuelve el top N de `scores` ordenado por score descendente.
- [ ] `saveRun(state)` crea o actualiza el registro `runs` del jugador actual; `loadRun()` lo recupera; ambos operan solo sobre el registro propio (regla de ownership en el backend).
- [ ] `signUpOrIn(name)` hace sign-up silencioso del jugador: si no existe, crea el usuario `players` con contraseña generada y persistida en localStorage; si existe, inicia sesión. Idempotente entre recargas.

### REQ-014 — Instancia PocketBase con colecciones, reglas y rate limits

Instancia de PocketBase operada con el agente `vps-windows`, con las tres colecciones del roadmap y reglas de acceso mínimas.

**Acceptance criteria**:

- [ ] Colección `players` (auth): username único; creación solo vía sign-up propio; nadie puede leer perfiles ajenos.
- [ ] Colección `scores`: campos `name`, `score`, `wave`, `player`; lectura pública (leaderboard), creación solo de usuarios autenticados, sin update/delete público.
- [ ] Colección `runs`: estado de partida serializado (JSON), ownership estricto (list/view/update solo del dueño).
- [ ] Rate limits activos en la instancia para frenar spam de creación de scores.
- [ ] La configuración queda documentada en el proyecto (URL de la instancia en `.env.example`, reglas resumidas en el spec o wiki).

### REQ-015 — Integración con el juego: leaderboard remoto y partida guardable

El juego envía puntuaciones al backend y permite retomar una partida guardada, con degradación elegante sin conexión.

**Acceptance criteria**:

- [ ] Al terminar la partida (game over) el score se envía a `scores` con el nombre del jugador (el mismo del leaderboard local); el envío es best-effort: si falla, la partida ya quedó en el leaderboard local y la UI lo indica.
- [ ] El panel de leaderboard del menú muestra el top remoto; si el backend no responde, muestra el local con una nota de modo offline.
- [ ] Al pausar o volver al menú se guarda el estado de la partida en `runs` (fase, wave, score, vida, ammo); el menú de inicio ofrece "Continuar" cuando existe partida guardada y la restaura fielmente.
- [ ] Sin `VITE_POCKETBASE_URL` o sin red, el juego sigue 100% funcional con el leaderboard local (comportamiento Phase 3).

### REQ-016 — Tests del servicio y validación contra la instancia

Cobertura automatizada del servicio con el SDK mockeado y verificación manual contra la instancia real.

**Acceptance criteria**:

- [ ] Tests del servicio con mock del SDK: submitScore mapea campos, fetchTopScores ordena y respeta el límite, signUpOrIn es idempotente (2ª llamada no crea usuario), saveRun/loadRun hacen round-trip, y todos degradan con error de red.
- [ ] Validación manual documentada contra la instancia real: crear jugador, enviar score, verlo en el top, guardar y retomar partida (evidencia en validation.md).

## Assumptions

- La instancia de PocketBase sigue el patrón multi-app de la VPS existente (`gatorojo-vps`): una instancia dedicada para esta app con subdominio propio; la URL exacta la define el agente `vps-windows` durante la implementación y se persiste en `.env` (`VITE_POCKETBASE_URL`).
- Sin cuentas visibles para el jugador: el sign-up es silencioso (username = nombre elegido, contraseña aleatoria persistida en localStorage). Si el nombre ya existe en `players`, se inicia sesión con la contraseña guardada localmente; si la contraseña no coincide, se pide otro nombre.
- El SDK correcto es el paquete npm `pocketbase` (el tech-stack lo anota como `@pocketbase/js`, que no existe; se corrige en clarifications).
- Anti-spam MVP: rate limits + scores creados solo por jugadores autenticados; sin verificación anti-trampa de scores (quedan como mejora futura).

## Open questions

- Ninguno bloqueante. El subdominio/URL final lo confirma `vps-windows` en implementación.

## Clarifications

- BLOCKING: ninguno, resuelto en clarification gate (2026-12-28): identidad de jugador resuelta con sign-up silencioso (`players` como auth collection) para poder aplicar ownership en `runs` sin pedir cuentas al usuario.
- IMPORTANT: paquete del SDK corregido a `pocketbase` (nombre real del SDK oficial; el tech-stack decía `@pocketbase/js`, que no existe en npm).
- OPTIONAL: fallback offline → leaderboard local con nota (assumption); envío best-effort del score (assumption).

## Change log

<!-- Solo post-aprobación: fecha, cambio propuesto, motivo, aprobación humana, VALs invalidados. -->

## Decisions

- `players` como auth collection con sign-up silencioso: da identidad estable y ownership real en `runs` sin fricción de registro.
- Un único cliente PB en `src/services/pb.ts`; stores y UI nunca importan el SDK directo.
- El leaderboard remoto reemplaza la vista del local cuando responde; el local queda como fuente de verdad offline (se mantiene escribiendo siempre).
- `runs` guarda un snapshot serializable del estado de partida (no referencias a objetos Phaser).

## Context

- Continúa de Phase 3 (UI + leaderboard local). Estética y patrones de stores Zustand ya establecidos.
- Operación de la VPS delegada al agente `vps-windows` (SSH, no rutas locales); el código del proyecto solo consume la API HTTP del SDK.
- Restricción: sin ORM, SDK oficial; secretos nunca en el repo (`.env` fuera de git, `.env.example` con la doc).
