/**
 * Root page: routes game phases to menus and the game canvas. Menus are
 * accessible overlays; Escape toggles pause; finishing a run auto-saves the
 * score to the local leaderboard. The intro phase (Phase 6) plays the
 * cinematic clips between menu/gameOver and playing.
 */
import { useEffect, useRef, useState } from "react";
import { GameCanvas } from "./ui/GameCanvas";
import { GameOverMenu, PauseMenu, StartMenu } from "./ui/menus";
import { SettingsMenu } from "./ui/SettingsMenu";
import { TouchControls } from "./ui/TouchControls";
import { VersionBanner } from "./ui/VersionBanner";
import { ClimateLogDialog } from "./ui/ClimateLogDialog";
import { CatVideoDialog } from "./ui/CatVideoDialog";
import { VideoPlayer } from "./ui/VideoPlayer";
import { useGameStore } from "./stores/gameStore";
import { useScoresStore } from "./stores/scoresStore";
import { useSettingsStore } from "./stores/settingsStore";
import { useClimateStore } from "./stores/climateStore";
import { useCatVideoStore } from "./stores/catVideoStore";
import { clearLocalRun, snapshotRun } from "./services/savedRun";
import { markClipSeen } from "./services/seenVideos";
import { introClips, startClips } from "./content/lore";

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

  // Load the collected field-log progress once (per browser, localStorage).
  useEffect(() => {
    useClimateStore.getState().hydrate();
    useCatVideoStore.getState().hydrate();
  }, []);

  // Escape: close the open field log or the cat video, then settings, then
  // pause/resume. In intro, Escape aborts back to the menu.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      const store = useGameStore.getState();
      const climate = useClimateStore.getState();
      const catVideo = useCatVideoStore.getState();
      if (climate.openLogId !== null) {
        climate.closeLog();
        store.setReadingLog(false);
      } else if (catVideo.open) {
        catVideo.close();
        store.setReadingLog(false);
      } else if (store.phase === "intro") {
        store.abortIntro();
      } else if (settingsOpen) {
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
  // drop any stale snapshot. Runs when the player dies (the phase goes to
  // the act-3 intro first) and when re-entering gameOver: the `recordedRun`
  // guard prevents duplicates and keeps the remote submission status.
  // Remote submission happens from the game-over screen (name confirm or
  // leaving), so the sent name matches the local one.
  useEffect(() => {
    if (phase !== "gameOver" && phase !== "intro") return;
    const store = useGameStore.getState();
    if (store.recordedRun !== null && store.recordedRun === `${score}:${wave}`) return;
    if (phase === "intro" && store.introMode !== "gameover") return; // opening acts: fresh run, nothing to record
    useGameStore.setState({ recordedRun: `${score}:${wave}` });
    useScoresStore.getState().addEntry({ score, wave });
    clearLocalRun();
  }, [phase, score, wave]);

  // Snapshot the run when pausing or leaving to the menu (Continuar
  // support). The death intro (act 3) is NOT a snapshot moment: the run
  // ended, and the auto-save effect just cleared the stale snapshot.
  useEffect(() => {
    if (
      prevPhase.current === "playing" &&
      (phase === "paused" ||
        phase === "menu" ||
        (phase === "intro" && useGameStore.getState().introMode === "start"))
    ) {
      snapshotRun();
    }
    prevPhase.current = phase;
  }, [phase]);

  const openSettings = () => setSettingsOpen(true);
  const closeSettings = () => setSettingsOpen(false);

  /** Marks a finished or skipped intro clip as seen for the Videos list. */
  const markSeen = (id: string) => markClipSeen(id);

  const introMode = useGameStore((s) => s.introMode);

  const introPlayer =
    phase === "intro" ? (
      <VideoPlayer
        clips={introMode === "gameover" ? [introClips[2]] : startClips()}
        onClose={() => useGameStore.getState().finishIntro()}
        onClipWatched={markSeen}
      />
    ) : null;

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
      {phase !== "menu" && phase !== "intro" && <GameCanvas />}
      {phase === "playing" && <TouchControls />}
      {introPlayer}
      {menus}
      <ClimateLogDialog />
      <CatVideoDialog />
      {settingsOpen && <SettingsMenu onClose={closeSettings} />}
      <VersionBanner />
    </main>
  );
}

export default App;
