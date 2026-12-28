/**
 * Root page of the app. In Phase 1 it only renders the shell;
 * game menus and HUD overlay arrive in later phases.
 *
 * @example
 * ```tsx
 * <App />
 * ```
 */
function App() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-zinc-950 p-6 text-zinc-100">
      <h1 className="text-3xl font-bold tracking-tight">ADN</h1>
      <p className="max-w-md text-center text-zinc-400">
        Un shooter tipo Doom donde los organismos mutan. En construcción.
      </p>
    </main>
  );
}

export default App;
