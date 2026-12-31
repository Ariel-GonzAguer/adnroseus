/**
 * Climate field-log UI (Phase 11): the pickup dialog shown over the frozen
 * game and the collected/found list used by the start and pause menus.
 * Same membrane dialog pattern as `menus.tsx` (focus trap, AA contrast,
 * keyboard-operable, no new animations).
 */
import { useState } from "react";
import { useFocusTrap } from "./FocusTrap";
import { CLIMATE_LOGS } from "../content/climateLogs";
import { useClimateStore } from "../stores/climateStore";
import { useGameStore } from "../stores/gameStore";

/** Shared button style (matches the secondary button of menus.tsx). */
const secondaryButton =
  "rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 px-6 py-2 font-bold tracking-wide text-bio-300 uppercase transition-colors hover:border-bio-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300";

/** Same membrane frame as the menus, minus the ambient menu background. */
const membraneFrame =
  "rounded-[28px_10px_30px_14px/14px_30px_10px_28px] border border-bio-500/25 bg-abyss-900/95 shadow-[0_0_40px_rgba(6,182,212,0.08),inset_0_0_60px_rgba(4,8,15,0.9)]";

/**
 * Pickup dialog rendered over the frozen game while a field log is being
 * read. Closes via the button or Escape (handled by App); closing resumes
 * the game.
 *
 * @example
 * ```tsx
 * <ClimateLogDialog /> // renders nothing while no log is open
 * ```
 */
export function ClimateLogDialog() {
  const openLogId = useClimateStore((s) => s.openLogId);
  const closeLog = useClimateStore((s) => s.closeLog);
  const log = CLIMATE_LOGS.find((entry) => entry.id === openLogId) ?? null;
  const ref = useFocusTrap<HTMLDivElement>(log !== null);

  if (!log) return null;

  /** Closes the dialog and resumes the frozen game. */
  function close(): void {
    closeLog();
    useGameStore.getState().setReadingLog(false);
  }

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4 sm:p-6"
      data-testid="climate-log-overlay"
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="climate-log-title"
        className={`${membraneFrame} flex max-h-full w-full max-w-md flex-col items-center gap-4 overflow-y-auto p-8`}
      >
        <p
          id="climate-log-title"
          data-testid="climate-log-title"
          className="font-bold text-zinc-100"
        >
          Bitácora: {log.title}
        </p>
        <p className="text-sm leading-relaxed text-zinc-100">{log.body}</p>
        <dl className="w-full" data-testid="climate-log-data">
          {log.data.map((datum) => (
            <div key={datum.label} className="flex justify-between gap-3 py-0.5">
              <dt className="text-xs text-bio-300/70">{datum.label}</dt>
              <dd className="text-xs font-bold text-zinc-100">{datum.value}</dd>
            </div>
          ))}
        </dl>
        <a
          href={log.source.url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-bio-300 underline decoration-dotted hover:text-bio-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
        >
          Fuente: {log.source.name}
        </a>
        <button type="button" className={secondaryButton} onClick={close}>
          Seguir
        </button>
      </div>
    </div>
  );
}

/**
 * Menu button that opens the collected-logs popover: shows the found count
 * (n of total) so the player always knows their progress.
 *
 * @param onClick Opens the popover (owned by the parent menu).
 * @param className Button styling (the menus pass their secondary style).
 *
 * @example
 * ```tsx
 * <ClimateLogsButton className={secondaryButton} onClick={() => setPopover("logs")} />
 * ```
 */
export function ClimateLogsButton({
  onClick,
  className,
}: {
  onClick: () => void;
  className: string;
}) {
  const readIds = useClimateStore((s) => s.readIds);
  return (
    <button type="button" onClick={onClick} className={className} data-testid="climate-logs-toggle">
      Bitácoras ({readIds.length}/{CLIMATE_LOGS.length})
    </button>
  );
}

/**
 * List of every field log, marking the ones found in this browser. Each
 * entry is a button: clicking (or touching) an undiscovered log previews a
 * locked hint, and a found one opens its full content as an inline panel
 * below the list (no new dialog layer, so the menu keeps a single focus
 * trap). The panel closes with its own button or when another entry opens.
 *
 * @example
 * ```tsx
 * <ClimateLogsList />
 * ```
 */
export function ClimateLogsList() {
  const readIds = useClimateStore((s) => s.readIds);
  const read = new Set(readIds);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="flex w-full flex-col gap-1 text-left text-sm text-zinc-100">
      <ul data-testid="climate-logs-list" className="flex w-full flex-col gap-1">
        {CLIMATE_LOGS.map((log) => (
          <li key={log.id}>
            <button
              type="button"
              onClick={() => setOpenId((current) => (current === log.id ? null : log.id))}
              aria-expanded={openId === log.id}
              data-testid={`climate-log-entry-${log.id}`}
              className="w-full rounded-[10px_4px_12px_6px/6px_12px_4px_10px] px-2 py-1 text-left transition-colors hover:bg-bio-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
            >
              {log.title}
              <span className="text-xs text-bio-300/70">
                {read.has(log.id) ? " · encontrada" : " · sin descubrir"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {openId !== null &&
        (() => {
          const log = CLIMATE_LOGS.find((entry) => entry.id === openId);
          if (!log) return null;
          const found = read.has(log.id);
          return (
            <div
              data-testid={`climate-log-detail-${log.id}`}
              className={`${membraneFrame} mt-2 flex w-full flex-col gap-2 p-4 text-left`}
            >
              <p className="font-bold text-zinc-100">{log.title}</p>
              {found ? (
                <>
                  <p className="text-sm leading-relaxed">{log.body}</p>
                  <dl data-testid="climate-log-data">
                    {log.data.map((datum) => (
                      <div key={datum.label} className="flex justify-between gap-3 py-0.5">
                        <dt className="text-xs text-bio-300/70">{datum.label}</dt>
                        <dd className="text-xs font-bold text-zinc-100">{datum.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <a
                    href={log.source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-bio-300 underline decoration-dotted hover:text-bio-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
                  >
                    Fuente: {log.source.name}
                  </a>
                </>
              ) : (
                <p
                  className="text-sm leading-relaxed text-bio-300/70"
                  data-testid="climate-log-locked"
                >
                  Todavía no la encontraste en el fondo. Sigue buscando entre las chimeneas y el
                  arrecife: las bitácoras sin abrir no revelan su contenido.
                </p>
              )}
              <button
                type="button"
                className="self-start rounded-[10px_4px_12px_6px/6px_12px_4px_10px] border border-bio-500/40 px-4 py-1 text-xs font-bold tracking-wide text-bio-300 uppercase transition-colors hover:border-bio-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
                onClick={() => setOpenId(null)}
              >
                Cerrar detalle
              </button>
            </div>
          );
        })()}
    </div>
  );
}
