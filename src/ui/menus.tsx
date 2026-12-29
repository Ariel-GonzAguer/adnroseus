/**
 * Accessible menu overlays (start, pause, game over) as React layers above
 * the canvas. All dialogs trap focus (via `useFocusTrap`), are labelled and
 * are fully keyboard-operable.
 */
import { useState } from "react";
import { useFocusTrap } from "./FocusTrap";
import { Leaderboard } from "./Leaderboard";
import { AmbientBackground } from "./AmbientBackground";
import { version } from "../constants/version";
import { useGameStore } from "../stores/gameStore";
import { latestEntry, useScoresStore } from "../stores/scoresStore";
import { peekSavedRun } from "../services/savedRun";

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
}: {
  title: string;
  children: React.ReactNode;
  labelledBy: string;
}) {
  const ref = useFocusTrap<HTMLDivElement>(true);
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden p-4 sm:p-6">
      <AmbientBackground />
      <div className="scanlines absolute inset-0" aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`${membraneFrame} relative z-10 flex max-h-full w-full max-w-lg flex-col items-center gap-5 overflow-y-auto p-8`}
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
 * Start screen: title, play button, settings and the leaderboard.
 *
 * @example
 * ```tsx
 * <StartMenu onOpenSettings={() => setOverlay("settings")} />
 * ```
 */
export function StartMenu({ onOpenSettings }: MenuProps) {
  const [saved] = useState(peekSavedRun);

  return (
    <Dialog title="Main menu" labelledBy="start-menu-title">
      <p
        id="start-menu-title"
        className="font-display text-3xl text-sanguis-400 drop-shadow-[0_0_14px_rgba(255,77,109,0.55)] sm:text-4xl"
      >
        adnroseus
      </p>
      <p className="max-w-md text-center text-sm leading-relaxed text-bio-300/80">
        El organismo abisal sanguis roseus muta al recibir daño. Detenelo.
      </p>
      <button type="button" className={menuButton} onClick={() => useGameStore.getState().start()}>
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
      <div className="flex gap-3">
        <button type="button" className={secondaryButton} onClick={onOpenSettings}>
          Ajustes
        </button>
        <button
          type="button"
          className={secondaryButton}
          onClick={() =>
            document.getElementById("leaderboard-panel")?.scrollIntoView({ block: "nearest" })
          }
        >
          Leaderboard
        </button>
      </div>
      <p className="text-xs text-bio-300/60">
        WASD mover · mouse girar · Espacio disparar · Esc pausa
      </p>
      <Leaderboard />
      <footer className="mt-2 flex flex-col items-center gap-1 text-xs text-bio-300/60">
        <span data-testid="app-version">v{version}</span>
        <span>
          creado por{" "}
          <a
            href="https://gatorojolab.com"
            target="_blank"
            rel="noreferrer"
            className="text-sanguis-400 underline decoration-dotted hover:text-sanguis-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguis-300"
          >
            Gato Rojo Lab
          </a>
        </span>
      </footer>
    </Dialog>
  );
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
        <button
          type="button"
          className={secondaryButton}
          onClick={() => useGameStore.getState().toMenu()}
        >
          Menú principal
        </button>
      </div>
    </Dialog>
  );
}

/**
 * Game over overlay: final score/wave, optional name for the leaderboard and
 * retry / menu actions.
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
  const { renameLatest } = useScoresStore();

  /**
   * Sends the pending score remotely (once), with the name of the local
   * leaderboard entry so both boards always match.
   */
  const flushRemote = () => {
    const state = useScoresStore.getState();
    if (state.remoteStatus !== "idle") return;
    void state.submitRemote({ score, wave, name: latestEntry(state.entries)?.name });
  };

  return (
    <Dialog title="Game over" labelledBy="gameover-menu-title">
      <p id="gameover-menu-title" className="font-display text-2xl text-sanguis-400">
        Game over
      </p>
      <p className="text-zinc-100">
        Score <span className="font-bold">{score}</span> · Wave {wave}
      </p>
      <p aria-live="polite" className="text-xs text-bio-300/70" data-testid="remote-status">
        {remoteStatus === "sent"
          ? "Score enviado al leaderboard global"
          : remoteStatus === "sending"
            ? "Enviando score…"
            : remoteStatus === "failed"
              ? "Sin conexión: score guardado solo local"
              : ""}
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem(
            "player-name",
          ) as HTMLInputElement | null;
          const name = input?.value.trim();
          if (!name) return;
          renameLatest(name);
          // Block while sending or already sent (no duplicate rows); a failed
          // submission can always be retried.
          const status = useScoresStore.getState().remoteStatus;
          if (status === "sending" || status === "sent") return;
          void useScoresStore.getState().submitRemote({ score, wave, name });
        }}
      >
        <label htmlFor="player-name" className="sr-only">
          Tu nombre para el leaderboard
        </label>
        <input
          id="player-name"
          name="player-name"
          type="text"
          maxLength={20}
          placeholder="Tu nombre"
          className="rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 bg-abyss-950 px-3 py-2 text-zinc-100 placeholder:text-bio-300/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
        />
        <button type="submit" className={secondaryButton}>
          Guardar nombre
        </button>
      </form>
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
