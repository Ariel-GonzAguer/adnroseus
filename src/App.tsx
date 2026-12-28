/**
 * Root page: renders the game canvas + HUD when a run is active, or the
 * menu placeholder otherwise. Full menus arrive in Phase 3.
 */
import { GameCanvas } from "./ui/GameCanvas";
import { useGameStore } from "./stores/gameStore";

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

  if (phase !== "menu") {
    return <GameCanvas />;
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-4xl font-bold tracking-tight">ADN</h1>
      <p className="max-w-md text-center text-zinc-400">
        Un shooter tipo Doom donde los organismos mutan al recibir daño.
      </p>
      <button
        type="button"
        onClick={() => useGameStore.getState().start()}
        className="rounded-md bg-red-600 px-8 py-3 font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
      >
        Start
      </button>
      <p className="text-xs text-zinc-600">WASD move · mouse turn · Space shoot</p>
    </main>
  );
}

export default App;
