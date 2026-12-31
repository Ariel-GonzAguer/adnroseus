/**
 * Cat-video secret dialog (Phase 6 spec REQ-004/REQ-005): plays the hidden
 * cat video found as a pickup, or shows the narrative text when the file is
 * missing. Same membrane dialog pattern as the climate-log dialog (focus
 * trap, Escape via App, game frozen through `readingLog`).
 */
import { useFocusTrap } from "./FocusTrap";
import { VideoPlayer } from "./VideoPlayer";
import { useCatVideoStore } from "../stores/catVideoStore";
import { useGameStore } from "../stores/gameStore";
import { catVideoTitle } from "../content/lore";

/** Cat video file under `public/` (generated separately with SandBase). */
const CAT_VIDEO_SRC = "videos/cat.mp4";

/**
 * Pickup dialog rendered over the frozen game while the cat video is open.
 * Renders nothing until the pickup is touched; closing resumes the game.
 * No narrative hint for now: the copy for the dialog is still being written
 * by Ariel (the old `catVideoText` was removed from `lore.ts`).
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

  /** Closes the dialog and resumes the frozen game. */
  function closeDialog(): void {
    close();
    useGameStore.getState().setReadingLog(false);
  }

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-video-title"
      data-testid="cat-video-dialog"
      className="absolute inset-0 z-30 flex flex-col bg-black p-4 sm:p-6"
    >
      <VideoPlayer
        clips={[{ id: "cat-video", src: CAT_VIDEO_SRC, title: catVideoTitle }]}
        onClose={closeDialog}
      />
    </div>
  );
}
