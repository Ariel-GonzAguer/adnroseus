/**
 * Local leaderboard panel: top 10 runs from the persisted scores store.
 */
import { useScoresStore } from "../stores/scoresStore";

/**
 * Renders the leaderboard as a semantic ordered list.
 *
 * @example
 * ```tsx
 * <Leaderboard />
 * ```
 */
export function Leaderboard() {
  const entries = useScoresStore((s) => s.entries);

  return (
    <section aria-labelledby="leaderboard-title" id="leaderboard-panel" className="w-full max-w-sm">
      <h3 id="leaderboard-title" className="text-xs uppercase tracking-widest text-zinc-400">
        Leaderboard local
      </h3>
      {entries.length === 0 ? (
        <p className="text-sm text-zinc-400">Todavía no hay partidas guardadas.</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-1">
          {entries.map((entry, i) => (
            <li
              key={`${entry.date}-${entry.score}-${i}`}
              className="flex justify-between text-sm text-zinc-100"
            >
              <span>
                {i + 1}. {entry.name ?? "Anónimo"}
              </span>
              <span>
                {entry.score} pts · wave {entry.wave}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
