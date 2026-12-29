/**
 * Root page: routes game phases to menus and the game canvas. Menus are
 * accessible overlays; Escape toggles pause; finishing a run auto-saves the
 * score to the local leaderboard.
 */
import { useEffect, useRef, useState } from "react";
import { GameCanvas } from "./ui/GameCanvas";
import { GameOverMenu, PauseMenu, StartMenu } from "./ui/menus";
import { SettingsMenu } from "./ui/SettingsMenu";
import { TouchControls } from "./ui/TouchControls";
import { VersionBanner } from "./ui/VersionBanner";
import { useGameStore } from "./stores/gameStore";
import { useScoresStore } from "./stores/scoresStore";
import { useSettingsStore } from "./stores/settingsStore";
import { clearLocalRun, snapshotRun } from "./services/savedRun";

/**
 * Root component of the app.
 *
 * @example
 * ```tsx
 * <App />
 * ```
 */
function App() {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const wave = useGameStore((s) => s.wave);
  const highContrast = useSettingsStore((s) => s.highContrast);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const prevPhase = useRef(phase);

  // Escape: pause while playing; close settings first, then resume from pause.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      const store = useGameStore.getState();
      if (settingsOpen) {
        setSettingsOpen(false);
      } else if (store.phase === "playing") {
        store.pause();
      } else if (store.phase === "paused") {
        store.resume();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen]);

  // Auto-save the finished run to the local leaderboard (once per run) and
  // drop any stale snapshot. Remote submission happens from the game-over
  // screen (name confirm or leaving), so the sent name matches the local one.
  useEffect(() => {
    if (phase !== "gameOver") return;
    useScoresStore.getState().addEntry({ score, wave });
    clearLocalRun();
  }, [phase, score, wave]);

  // Snapshot the run when pausing or leaving to the menu (Continuar support).
  useEffect(() => {
    if (prevPhase.current === "playing" && (phase === "paused" || phase === "menu")) {
      snapshotRun();
    }
    prevPhase.current = phase;
  }, [phase]);

  const openSettings = () => setSettingsOpen(true);
  const closeSettings = () => setSettingsOpen(false);

  const menus =
    phase === "menu" ? (
      <StartMenu onOpenSettings={openSettings} />
    ) : phase === "paused" ? (
      <PauseMenu onOpenSettings={openSettings} />
    ) : phase === "gameOver" ? (
      <GameOverMenu onOpenSettings={openSettings} />
    ) : null;

  return (
    <main
      className={`relative h-dvh w-full overflow-hidden bg-black ${highContrast ? "high-contrast" : ""} ${reduceMotion ? "reduce-motion" : ""}`}
    >
      {phase !== "menu" && <GameCanvas />}
      {phase === "playing" && <TouchControls />}
      {menus}
      {settingsOpen && <SettingsMenu onClose={closeSettings} />}
      <VersionBanner />
    </main>
  );
}

export default App;
