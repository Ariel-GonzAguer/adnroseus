/**
 * Accessible settings overlay: reduce motion, high contrast and look
 * sensitivity. Writes straight into the persisted settings store.
 */
import { useFocusTrap } from "./FocusTrap";
import { membraneFrame } from "./menus";
import { useSettingsStore } from "../stores/settingsStore";

const buttonClass =
  "rounded-[14px_6px_16px_8px/8px_16px_6px_14px] bg-sanguis-600 px-8 py-3 font-bold uppercase tracking-wide text-white shadow-[0_0_18px_rgba(255,77,109,0.35)] transition-colors hover:bg-sanguis-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguis-300";
const labelClass = "flex items-center justify-between gap-6 text-sm text-zinc-100";

/**
 * Settings dialog with labelled, keyboard-operable controls.
 *
 * @example
 * ```tsx
 * <SettingsMenu onClose={() => setSettingsOpen(false)} />
 * ```
 */
export function SettingsMenu({ onClose }: { onClose: () => void }) {
  const ref = useFocusTrap<HTMLDivElement>(true);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const highContrast = useSettingsStore((s) => s.highContrast);
  const sensitivity = useSettingsStore((s) => s.sensitivity);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className={`${membraneFrame} absolute inset-0 z-30 mx-auto my-auto flex h-fit max-h-full w-[min(92vw,28rem)] flex-col items-center gap-6 overflow-y-auto p-8`}
    >
      <h2 id="settings-title" className="font-display text-xl text-bio-300">
        Ajustes
      </h2>
      <div className="flex w-full max-w-sm flex-col gap-4">
        <label className={labelClass} htmlFor="setting-reduce-motion">
          Reducir movimiento
          <input
            id="setting-reduce-motion"
            type="checkbox"
            checked={reduceMotion}
            onChange={(e) => useSettingsStore.getState().setReduceMotion(e.target.checked)}
            className="h-5 w-5 accent-sanguis-500"
          />
        </label>
        <label className={labelClass} htmlFor="setting-high-contrast">
          Contraste alto
          <input
            id="setting-high-contrast"
            type="checkbox"
            checked={highContrast}
            onChange={(e) => useSettingsStore.getState().setHighContrast(e.target.checked)}
            className="h-5 w-5 accent-sanguis-500"
          />
        </label>
        <label className={labelClass} htmlFor="setting-sensitivity">
          Sensibilidad
          <input
            id="setting-sensitivity"
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={sensitivity}
            onChange={(e) => useSettingsStore.getState().setSensitivity(Number(e.target.value))}
            className="w-40 accent-bio-400"
          />
        </label>
        <output htmlFor="setting-sensitivity" className="text-right text-xs text-bio-300/70">
          {sensitivity.toFixed(1)}x
        </output>
      </div>
      <button type="button" className={buttonClass} onClick={onClose}>
        Volver
      </button>
    </div>
  );
}
