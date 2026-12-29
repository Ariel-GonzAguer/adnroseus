/**
 * Leaderboard panel: the PocketBase top 10 when configured and reachable,
 * with the local board as offline fallback (clearly noted).
 */
import { useEffect, useState } from "react";
import { fetchTopScores, isConfigured, type ScoreRecord } from "../services/pb";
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
  const localEntries = useScoresStore((s) => s.entries);
  const [remote, setRemote] = useState<ScoreRecord[] | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!isConfigured()) return; // Local-only deployment (Phase 3 behavior).
    let alive = true;
    fetchTopScores(10)
      .then((items) => {
        if (alive) setRemote(items);
      })
      .catch(() => {
        if (alive) setOffline(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const source = remote ? "global" : offline ? "offline" : "local";
  const rows: Array<{ name: string; score: number; wave: number; created?: string }> =
    remote ??
    localEntries.map((e) => ({
      name: e.name ?? "Anónimo",
      score: e.score,
      wave: e.wave,
      created: e.date,
    }));

  return (
    <section aria-labelledby="leaderboard-title" id="leaderboard-panel" className="w-full max-w-sm">
      <h3 id="leaderboard-title" className="text-xs uppercase tracking-widest text-bio-300/70">
        Leaderboard
      </h3>
      <p aria-live="polite" className="text-xs text-bio-300/70" data-testid="leaderboard-source">
        {source === "global"
          ? "Top global"
          : source === "offline"
            ? "Sin conexión: top local"
            : "Top local"}
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-bio-300/70">Todavía no hay partidas guardadas.</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-1">
          {rows.map((entry, i) => (
            <li
              key={`${entry.name}-${entry.score}-${entry.created ?? ""}-${i}`}
              title={entry.created ? `UTC ${entry.created}` : undefined}
              className="flex justify-between text-sm text-zinc-100"
            >
              <span>
                {i + 1}. {entry.name}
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
