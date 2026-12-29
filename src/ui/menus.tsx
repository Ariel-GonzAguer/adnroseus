/**
 * Accessible menu overlays (start, pause, game over) as React layers above
 * the canvas. All dialogs trap focus (via `useFocusTrap`), are labelled and
 * are fully keyboard-operable.
 */
import { useState } from "react";
import { useFocusTrap } from "./FocusTrap";
import { Leaderboard } from "./Leaderboard";
import { useGameStore } from "../stores/gameStore";
import { latestEntry, useScoresStore } from "../stores/scoresStore";
import { peekSavedRun } from "../services/savedRun";

/** Shared props of every menu dialog. */
interface MenuProps {
  /** Called when the player opens the settings screen. */
  onOpenSettings: () => void;
}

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
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-zinc-950/95 p-6"
    >
      {children}
      <h2 id={labelledBy} className="sr-only">
        {title}
      </h2>
    </div>
  );
}

/** Shared button styles (focus-visible ring included). */
export const menuButton =
  "rounded-md bg-red-600 px-8 py-3 font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400";
const secondaryButton =
  "rounded-md border border-zinc-500 px-6 py-2 font-bold text-zinc-100 transition-colors hover:border-zinc-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400";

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
      <p id="start-menu-title" className="text-4xl font-bold tracking-tight text-zinc-100">
        adnroseus
      </p>
      <p className="max-w-md text-center text-zinc-400">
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
      <p className="text-xs text-zinc-400">
        WASD mover · mouse girar · Espacio disparar · Esc pausa
      </p>
      <Leaderboard />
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
      <p id="pause-menu-title" className="text-3xl font-bold text-zinc-100">
        Pausa
      </p>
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
      <p id="gameover-menu-title" className="text-3xl font-bold text-red-400">
        Game over
      </p>
      <p className="text-zinc-100">
        Score <span className="font-bold">{score}</span> · Wave {wave}
      </p>
      <p aria-live="polite" className="text-xs text-zinc-400" data-testid="remote-status">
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
          className="rounded-md border border-zinc-500 bg-zinc-900 px-3 py-2 text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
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
