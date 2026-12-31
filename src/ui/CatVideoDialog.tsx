/**
 * Cat-video secret notice (Phase 6 spec REQ-004/REQ-005): the pickup shows a
 * field-log style notice ("Se encontró un video no esperado"), cures like
 * the ginger cat and marks the secret found. The video itself is played
 * later from the Videos popover (no player inside the game to avoid the
 * nested-dialog focus bug that killed the keyboard).
 */
import { useFocusTrap } from "./FocusTrap";
import { useCatVideoStore } from "../stores/catVideoStore";
import { useGameStore } from "../stores/gameStore";

/** Shared button style (matches the secondary button of menus.tsx). */
const secondaryButton =
  "rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 px-6 py-2 font-bold tracking-wide text-bio-300 uppercase transition-colors hover:border-bio-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300";

/** Same membrane frame as the menus, minus the ambient menu background. */
const membraneFrame =
  "rounded-[28px_10px_30px_14px/14px_30px_10px_28px] border border-bio-500/25 bg-abyss-900/95 shadow-[0_0_40px_rgba(6,182,212,0.08),inset_0_0_60px_rgba(4,8,15,0.9)]";

/**
 * Pickup notice rendered over the frozen game while the cat-video secret is
 * open. Renders nothing until the pickup is touched; closing resumes the
 * game (keyboard included: same single dialog pattern as the field logs).
 *
 * @example
 * ```tsx
 * <CatVideoDialog /> // renders nothing while the secret is not open
 * ```
 */
export function CatVideoDialog() {
  const open = useCatVideoStore((s) => s.open);
  const close = useCatVideoStore((s) => s.close);
  const ref = useFocusTrap<HTMLDivElement>(open);

  if (!open) return null;

  /** Closes the notice and resumes the frozen game. */
  function closeDialog(): void {
    close();
    useGameStore.getState().setReadingLog(false);
  }

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4 sm:p-6"
      data-testid="cat-video-overlay"
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cat-video-title"
        className={`${membraneFrame} flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto p-8`}
      >
        <p
          id="cat-video-title"
          data-testid="cat-video-title"
          className="font-bold text-zinc-100"
        >
          Se encontró un video no esperado
        </p>
        <p className="text-sm leading-relaxed text-zinc-100">
          Entre los registros del laboratorio hay una grabación que no figura en ninguna bitácora.
          Quedó guardada en tu lista de videos: podés verla desde el menú principal, cuando quieras.
        </p>
        <button type="button" className={secondaryButton} onClick={closeDialog}>
          Seguir
        </button>
      </div>
    </div>
  );
}
