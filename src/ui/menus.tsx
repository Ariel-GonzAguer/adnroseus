/**
 * Accessible menu overlays (start, pause, game over) as React layers above
 * the canvas. All dialogs trap focus (via `useFocusTrap`), are labelled and
 * are fully keyboard-operable.
 */
import { useEffect, useState } from "react";
import type { PlayerClip } from "./VideoPlayer";
import { useFocusTrap } from "./FocusTrap";
import { Leaderboard } from "./Leaderboard";
import { AmbientBackground } from "./AmbientBackground";
import { VideoPlayer } from "./VideoPlayer";
import { InlineVideo } from "./InlineVideo";
import { version } from "../constants/version";
import { useGameStore } from "../stores/gameStore";
import { latestEntry, useScoresStore } from "../stores/scoresStore";
import { peekSavedRun } from "../services/savedRun";
import { loadCatsRescued } from "../services/catCounter";
import { loadCredentials, validateUsername } from "../services/pb";
import { loadSeenVideos, markClipSeen, CAT_VIDEO_ID } from "../services/seenVideos";
import { cheatFeedback, feedCheatKey } from "../game/cheatCode";
import { gameOverLine, introClips, premiseShort } from "../content/lore";
import { catVideoTitle } from "../content/lore";
import { climateGameOverLine, climateHook } from "../content/climateCopy";
import { ClimateLogsButton, ClimateLogsList } from "./ClimateLogDialog";

/** Shared props of every menu dialog. */
interface MenuProps {
  /** Called when the player opens the settings screen. */
  onOpenSettings: () => void;
}

/**
 * Irregular, membrane-like frame radii for dialog surfaces: organic edges
 * instead of plain cards, as per PRODUCT.md.
 */
export const membraneFrame =
  "rounded-[28px_10px_30px_14px/14px_30px_10px_28px] border border-bio-500/25 bg-abyss-900/95 shadow-[0_0_40px_rgba(6,182,212,0.08),inset_0_0_60px_rgba(4,8,15,0.9)]";

/** Shared visual frame for menu overlays. */
function Dialog({
  title,
  children,
  labelledBy,
  wide = false,
  startAtTop = false,
}: {
  title: string;
  children: React.ReactNode;
  labelledBy: string;
  /** Widen the dialog on desktop (landing layout). */
  wide?: boolean;
  /** Scroll the dialog back to the top after mount (long popovers). */
  startAtTop?: boolean;
}) {
  const ref = useFocusTrap<HTMLDivElement>(true);

  // The focus trap focuses the last element (Cerrar) for long popovers,
  // which scrolls the container to the bottom; restore the visual top.
  // jsdom lacks Element.scrollTo: guard with a feature check.
  useEffect(() => {
    if (!startAtTop) return;
    const el = ref.current;
    if (typeof el?.scrollTo === "function") el.scrollTo({ top: 0 });
  }, [startAtTop, ref]);

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden p-4 sm:p-6">
      <AmbientBackground />
      <div className="scanlines absolute inset-0" aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`${membraneFrame} relative z-10 flex max-h-full w-full flex-col items-center gap-5 overflow-y-auto p-6 sm:p-8 ${wide ? "max-w-lg lg:max-w-2xl lg:p-10" : "max-w-lg"}`}
      >
        {children}
        <h2 id={labelledBy} className="sr-only">
          {title}
        </h2>
      </div>
    </div>
  );
}

/** Shared button styles (focus-visible ring included). */
export const menuButton =
  "rounded-[14px_6px_16px_8px/8px_16px_6px_14px] bg-sanguis-600 px-8 py-3 font-bold tracking-wide text-white uppercase shadow-[0_0_18px_rgba(255,77,109,0.35)] transition-colors hover:bg-sanguis-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguis-300";
const secondaryButton =
  "rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 px-6 py-2 font-bold tracking-wide text-bio-300 uppercase transition-colors hover:border-bio-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300";

/**
 * Popover opened from a menu (leaderboard, field logs): a second dialog
 * layered over the menu, focus-trapped, closed with Escape or the Cerrar
 * button.
 *
 * @param title Accessible name (rendered as a screen-reader-only heading).
 * @param labelledBy Id of the visible popover heading.
 * @param onClose Closes the popover.
 * @param children Popover body.
 *
 * @example
 * ```tsx
 * <MenuPopover title="Leaderboard global" labelledBy="lb-title" onClose={close}>
 *   <p id="lb-title">Leaderboard</p>
 * </MenuPopover>
 * ```
 */
function MenuPopover({
  title,
  labelledBy,
  onClose,
  children,
  startAtTop = false,
}: {
  title: string;
  labelledBy: string;
  onClose: () => void;
  children: React.ReactNode;
  /**
   * Scrolls the popover content back to the top after mount: the focus trap
   * focuses the first focusable (the "Cerrar" button at the bottom), which
   * would otherwise open long popovers scrolled to the end.
   */
  startAtTop?: boolean;
}) {
  // Escape closes the popover; App's global handler owns pause/settings.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return (
    <Dialog title={title} labelledBy={labelledBy} startAtTop={startAtTop}>
      {children}
      <button type="button" className={secondaryButton} onClick={onClose}>
        Cerrar
      </button>
    </Dialog>
  );
}

/** Popovers the menus can open (null = none). */
type MenuPopoverKind = "leaderboard" | "logs" | "videos" | "howto";

/**
 * Start screen: hero copy (centered per REQ-007), play actions and the
 * on-demand popovers (leaderboard, field logs, videos). Typing the `grl66`
 * cheat on a physical keyboard arms +60% max life for the next run
 * (REQ-006, desktop only).
 *
 * @example
 * ```tsx
 * <StartMenu onOpenSettings={() => setOverlay("settings")} />
 * ```
 */
export function StartMenu({ onOpenSettings }: MenuProps) {
  const [saved] = useState(peekSavedRun);
  const [catsRescued] = useState(loadCatsRescued);
  const [popover, setPopover] = useState<MenuPopoverKind | null>(null);
  // Single-slot video preview inside the popover (null = list view).
  const [preview, setPreview] = useState<PlayerClip | null>(null);
  const [seen, setSeen] = useState(isVideoSeenList);
  const [cheatReady, setCheatReady] = useState(false);

  // Cheat `grl66`: a rotating 5-key buffer fed by physical keydowns. Not
  // shown anywhere in the UI until it fires (easter egg, desktop only).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.length !== 1) return; // ignore Tab/Escape/modifiers
      const hit = feedCheatKey(e.key);
      if (hit) {
        useGameStore.getState().armCheat();
        setCheatReady(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /** Re-reads the seen list when the popover reopens. */
  function openVideos(): void {
    setSeen(isVideoSeenList());
    setPreview(null);
    setPopover("videos");
  }

  /** Opens the how-to-play popover with instructions and limits. */
  function openHowTo(): void {
    setPopover("howto");
  }

  /**
   * Finishes a preview: marks the clip seen and returns to the popover list.
   *
   * @param id Clip id just watched or skipped.
   */
  function watchedPreview(id: string): void {
    markClipSeen(id);
    setSeen(isVideoSeenList());
    setPreview(null);
  }

  return (
    <Dialog title="Main menu" labelledBy="start-menu-title" wide>
      <div className="flex w-full min-w-0 flex-col items-center gap-4 text-center">
        <p
          id="start-menu-title"
          className="font-display text-3xl text-sanguis-400 drop-shadow-[0_0_14px_rgba(255,77,109,0.55)] sm:text-4xl lg:text-5xl"
        >
          adnroseus
        </p>
        <p data-testid="climate-hook" className="max-w-md text-sm font-bold text-zinc-100">
          {climateHook}
        </p>
        <p data-testid="start-premise" className="max-w-md text-sm leading-relaxed text-zinc-100">
          {premiseShort}
        </p>
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            className={menuButton}
            onClick={() => useGameStore.getState().playIntro("start")}
          >
            Start
          </button>
          {saved && (
            <button
              type="button"
              className={secondaryButton}
              onClick={() => useGameStore.getState().restore(saved)}
            >
              Continuar (wave {saved.wave} · {saved.score} pts)
            </button>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" className={secondaryButton} onClick={onOpenSettings}>
              Ajustes
            </button>
            <button type="button" className={secondaryButton} onClick={openHowTo}>
              Cómo jugar
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => setPopover("leaderboard")}
            >
              Leaderboard
            </button>
            <ClimateLogsButton className={secondaryButton} onClick={() => setPopover("logs")} />
            <button type="button" className={secondaryButton} onClick={openVideos}>
              Videos
            </button>
          </div>
        </div>
        {cheatReady && (
          <p data-testid="cheat-feedback" className="text-xs font-bold text-sanguis-300">
            {cheatFeedback}
          </p>
        )}
        <p data-testid="cats-counter" className="text-xs text-bio-300/70">
          Gatos encontrados: {catsRescued}
        </p>
        <p className="text-xs text-bio-300/60">
          WASD mover · mouse girar · Espacio disparar · Esc pausa
        </p>
      </div>
      <footer className="mt-2 flex w-full flex-col items-center gap-1 text-center text-xs text-bio-300/60">
        <span data-testid="app-version">v{version}</span>
        <span>
          creado por{" "}
          <a
            href="https://gatorojolab.com"
            target="_blank"
            rel="noreferrer"
            className="text-sanguis-400 underline decoration-dotted hover:text-sanguis-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguis-300"
          >
            Gato Rojo Lab
          </a>
        </span>
      </footer>
      {popover === "leaderboard" && (
        <MenuPopover
          title="Leaderboard global"
          labelledBy="leaderboard-popover-title"
          onClose={() => setPopover(null)}
        >
          <p id="leaderboard-popover-title" className="font-display text-2xl text-bio-300">
            Leaderboard
          </p>
          <Leaderboard />
        </MenuPopover>
      )}
      {popover === "logs" && (
        <MenuPopover
          title="Bitácoras de campo"
          labelledBy="climate-logs-popover-title"
          onClose={() => setPopover(null)}
        >
          <p id="climate-logs-popover-title" className="font-display text-2xl text-bio-300">
            Bitácoras
          </p>
          <ClimateLogsList />
        </MenuPopover>
      )}
      {popover === "howto" && (
        <MenuPopover
          title="Cómo jugar"
          labelledBy="howto-popover-title"
          onClose={() => setPopover(null)}
          startAtTop
        >
          <p id="howto-popover-title" className="font-display text-2xl text-bio-300">
            Cómo jugar
          </p>
          <div
            data-testid="howto-body"
            className="flex w-full flex-col gap-4 text-left text-sm text-zinc-100"
          >
            <section>
              <p className="font-bold text-bio-300">Objetivo</p>
              <p className="mt-1 leading-relaxed">
                Sanguis roseus, la colonia rosada del fondo abisal, se reproduce por oleadas. Si
                sobreviven y mutan, llegan a la costa y después a tierra. Tu trabajo es que eso no
                pase: exterminá cada oleada en el arrecife antes de que avance.
              </p>
            </section>
            <section>
              <p className="font-bold text-bio-300">Controles</p>
              <ul className="mt-1 space-y-1 leading-relaxed">
                <li>
                  Desktop: WASD o flechas para moverse, mouse para girar, click o Espacio para
                  disparar.
                </li>
                <li>Esc pausa y reanuda.</li>
                <li>
                  Móvil: joystick virtual a la izquierda, arrastrá a la derecha para mirar, botón
                  para disparar.
                </li>
              </ul>
            </section>
            <section>
              <p className="font-bold text-bio-300">En el mapa</p>
              <ul className="mt-1 space-y-1 leading-relaxed">
                <li>
                  El gato naranja cura 30 de vida al tocarlo; aparece cada tanto y también lo
                  encontrás como secreto.
                </li>
                <li>
                  Las cajas de balas reponen munición: aparece una cada 20 segundos y puede haber
                  hasta 6 a la vez en el mapa.
                </li>
                <li>
                  Las bitácoras de campo suman contexto y datos reales; quedan guardadas en tu
                  navegador.
                </li>
                <li>
                  La mira es precisa: el disparo pega solo si la cruz está sobre el organismo. De
                  cerca es más tolerante, de lejos hay que apuntar.
                </li>
              </ul>
            </section>
            <section>
              <p className="font-bold text-bio-300">Límites del leaderboard</p>
              <ul className="mt-1 space-y-1 leading-relaxed">
                <li>Podés enviar hasta 5 scores por minuto al leaderboard global.</li>
                <li>
                  El envío usa tu nombre: 2 a 30 caracteres (letras, números, espacio, _ o -).
                </li>
                <li>
                  Si el servidor pide espera, el mensaje te avisa; probá de nuevo en unos minutos.
                  Tu score queda guardado localmente igual.
                </li>
                <li>El top visible es de 10 posiciones.</li>
              </ul>
            </section>
          </div>
        </MenuPopover>
      )}
      {popover === "videos" &&
        (preview ? (
          <VideoPlayer clips={[preview]} onClose={() => watchedPreview(preview.id)} />
        ) : (
          <MenuPopover
            title="Videos"
            labelledBy="videos-popover-title"
            onClose={() => setPopover(null)}
          >
            <p id="videos-popover-title" className="font-display text-2xl text-bio-300">
              Videos
            </p>
            <ul
              data-testid="videos-list"
              className="flex w-full flex-col gap-2 text-sm text-zinc-100"
            >
              {introClips.map((clip) => (
                <li key={clip.id} className="flex items-center justify-between gap-3">
                  <span>
                    {clip.title}
                    <span className="text-xs text-bio-300/70">
                      {seen[clip.id] ? " · visto" : " · sin ver"}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={secondaryButton}
                    data-testid={`video-play-${clip.id}`}
                    onClick={() => setPreview(clip)}
                  >
                    Ver
                  </button>
                </li>
              ))}
              {seen[CAT_VIDEO_ID] && (
                <li className="flex items-center justify-between gap-3">
                  <span>
                    {catVideoTitle}
                    <span className="text-xs text-bio-300/70">
                      {seen[CAT_VIDEO_ID] ? " · visto" : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={secondaryButton}
                    data-testid="video-play-cat"
                    onClick={() =>
                      setPreview({ id: CAT_VIDEO_ID, src: "videos/cat.mp4", title: catVideoTitle })
                    }
                  >
                    Ver
                  </button>
                </li>
              )}
            </ul>
          </MenuPopover>
        ))}
    </Dialog>
  );
}

/**
 * Reads every seen video id as a lookup map for the Videos popover.
 *
 * @returns Seen ids.
 *
 * @example
 * ```ts
 * isVideoSeenAll() // ["acto-1"]
 * ```
 */
function isVideoSeenList(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const id of loadSeenVideos()) map[id] = true;
  return map;
}

/**
 * Pause overlay: resume, settings or back to the main menu.
 *
 * @example
 * ```tsx
 * <PauseMenu onOpenSettings={() => setOverlay("settings")} />
 * ```
 */
export function PauseMenu({ onOpenSettings }: MenuProps) {
  const [logsOpen, setLogsOpen] = useState(false);

  return (
    <Dialog title="Paused" labelledBy="pause-menu-title">
      <p id="pause-menu-title" className="font-display text-2xl text-bio-300">
        Pausa
      </p>
      <span className="text-xs text-bio-300/60" data-testid="pause-version">
        v{version}
      </span>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={menuButton}
          onClick={() => useGameStore.getState().resume()}
        >
          Reanudar
        </button>
        <button type="button" className={secondaryButton} onClick={onOpenSettings}>
          Ajustes
        </button>
        <ClimateLogsButton className={secondaryButton} onClick={() => setLogsOpen(true)} />
        <button
          type="button"
          className={secondaryButton}
          onClick={() => useGameStore.getState().toMenu()}
        >
          Menú principal
        </button>
      </div>
      {logsOpen && (
        <MenuPopover
          title="Bitácoras de campo"
          labelledBy="pause-climate-logs-title"
          onClose={() => setLogsOpen(false)}
        >
          <p id="pause-climate-logs-title" className="font-display text-2xl text-bio-300">
            Bitácoras
          </p>
          <ClimateLogsList />
        </MenuPopover>
      )}
    </Dialog>
  );
}

/**
 * Picks the initial username from stored credentials or the latest local
 * entry, falling back to an empty string when the stored value is not a
 * valid backend username (for example the legacy "Anónimo" default).
 *
 * @returns A valid username or an empty string.
 *
 * @example
 * ```ts
 * initialUsername() // "Ariel" or ""
 * ```
 */
function initialUsername(): string {
  const stored = loadCredentials();
  if (stored && validateUsername(stored.name) === null) return stored.name.trim();
  const latest = latestEntry(useScoresStore.getState().entries);
  if (latest?.name && validateUsername(latest.name) === null) return latest.name.trim();
  return "";
}

/**
 * Game over overlay: final score/wave, username for the leaderboard and
 * retry / menu actions. The displayed name is the authenticated username and
 * becomes read-only while sending and after authentication.
 *
 * @example
 * ```tsx
 * <GameOverMenu onOpenSettings={() => setOverlay("settings")} />
 * ```
 */
export function GameOverMenu({ onOpenSettings }: MenuProps) {
  const score = useGameStore((s) => s.score);
  const wave = useGameStore((s) => s.wave);
  const remoteStatus = useScoresStore((s) => s.remoteStatus);
  const remoteError = useScoresStore((s) => s.remoteError);
  const remoteUsername = useScoresStore((s) => s.remoteUsername);
  const [name, setName] = useState(initialUsername);
  const [localError, setLocalError] = useState<string | null>(null);

  const authenticated = remoteUsername !== null;
  const disabled = remoteStatus === "sending" || remoteStatus === "sent";

  /**
   * Validates the username locally and sends the score once; while sending or
   * already sent the action is ignored to avoid duplicate rows.
   *
   * @param rawName Username typed by the player or already authenticated name.
   *
   * @example
   * ```ts
   * sendScore("Ariel") // validates, renames the local entry and submits remotely
   * ```
   */
  function sendScore(rawName: string): void {
    if (disabled) return;
    const username = rawName.trim();
    const validationError = validateUsername(username);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    setLocalError(null);
    const state = useScoresStore.getState();
    if (state.remoteStatus === "sending" || state.remoteStatus === "sent") return;
    state.renameLatest(username);
    void state.submitRemote({ score, wave, username });
  }

  /**
   * Sends the pending score remotely (once) when leaving the game-over screen.
   * Invalid usernames stay local; the store records the validation failure.
   */
  const flushRemote = () => {
    const state = useScoresStore.getState();
    if (state.remoteStatus !== "idle") return;
    const username = (state.remoteUsername ?? name).trim();
    if (validateUsername(username) === null) state.renameLatest(username);
    void state.submitRemote({ score, wave, username });
  };

  const submitLabel =
    authenticated && remoteStatus === "failed" ? "Reintentar envío" : "Enviar score";

  return (
    <Dialog title="Game over" labelledBy="gameover-menu-title">
      <p id="gameover-menu-title" className="font-display text-2xl text-sanguis-400">
        Game over
      </p>
      <p className="text-zinc-100">
        Score <span className="font-bold">{score}</span> · Wave {wave}
      </p>
      <p data-testid="gameover-lore" className="max-w-md text-center text-sm text-zinc-100">
        {gameOverLine(wave)}
      </p>
      <p data-testid="climate-gameover" className="max-w-md text-center text-xs text-bio-300/80">
        {climateGameOverLine(wave)}
      </p>
      {/* Act-3 cinematic, half-screen under the defeat copy and above the
          score form: it plays once (muted fallback if the browser blocks
          autoplay with sound) and marks the clip seen. */}
      <InlineVideo src={introClips[2].src} title={introClips[2].title} id={introClips[2].id} />
      <p
        aria-live="polite"
        role={remoteStatus === "failed" ? "alert" : undefined}
        className="text-xs text-bio-300/70"
        data-testid="remote-status"
      >
        {remoteStatus === "sent"
          ? "Score enviado al leaderboard global"
          : remoteStatus === "sending"
            ? "Enviando score…"
            : remoteStatus === "failed"
              ? (remoteError ?? "Sin conexión: score guardado solo local")
              : ""}
      </p>
      {remoteStatus !== "sent" && (
        <form
          className="flex flex-col items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            sendScore(remoteUsername ?? name);
          }}
        >
          {authenticated ? (
            <p className="text-sm text-zinc-100">
              Jugador: <span data-testid="authenticated-username">{remoteUsername}</span>
            </p>
          ) : (
            <>
              <label htmlFor="player-name" className="sr-only">
                Tu nombre para el leaderboard
              </label>
              <input
                id="player-name"
                name="player-name"
                type="text"
                maxLength={30}
                value={name}
                disabled={disabled}
                onChange={(e) => {
                  setName(e.target.value);
                  setLocalError(null);
                }}
                placeholder="Tu nombre"
                className="rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 bg-abyss-950 px-3 py-2 text-zinc-100 placeholder:text-bio-300/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
              />
            </>
          )}
          <button type="submit" className={secondaryButton} disabled={disabled}>
            {submitLabel}
          </button>
        </form>
      )}
      {localError && (
        <p role="alert" data-testid="username-error" className="text-xs text-sanguis-300">
          {localError}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={menuButton}
          onClick={() => {
            flushRemote();
            useGameStore.getState().start();
          }}
        >
          Reintentar
        </button>
        <button type="button" className={secondaryButton} onClick={onOpenSettings}>
          Ajustes
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={() => {
            flushRemote();
            useGameStore.getState().toMenu();
          }}
        >
          Menú principal
        </button>
      </div>
    </Dialog>
  );
}
