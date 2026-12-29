import { useEffect } from "react";
import { useGameStore } from "../stores/gameStore";
import { useVersionStore } from "../stores/versionStore";

/**
 * Discreet "new version" banner. Rendered only when a strictly greater remote
 * version was detected AND the player is not mid-run; "Recargar" reloads the
 * page (which also activates a waiting service worker via the SW flow).
 *
 * @example
 * ```tsx
 * <VersionBanner />
 * ```
 */
export function VersionBanner() {
  const status = useVersionStore((s) => s.status);
  const remote = useVersionStore((s) => s.remote);
  const current = useVersionStore((s) => s.current);
  const phase = useGameStore((s) => s.phase);

  // Check on mount and every time the player returns to the menu (not per
  // render, and never mid-run).
  useEffect(() => {
    if (phase === "playing") return;
    void useVersionStore.getState().check();
  }, [phase]);

  if (status !== "update-available" || phase === "playing") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-400/40 bg-abyss-900/95 px-4 py-2 text-sm text-white shadow-[0_0_24px_rgba(34,211,238,0.25)]"
    >
      Hay una nueva versión ({remote}) disponible. Estás en {current}.{" "}
      <button
        type="button"
        className="ml-1 rounded border border-white/40 px-2 py-0.5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
        onClick={() => {
          // Activate a waiting service worker (if any), then reload.
          navigator.serviceWorker?.controller?.postMessage({ type: "SKIP_WAITING" });
          window.location.reload();
        }}
      >
        Recargar
      </button>
    </div>
  );
}
