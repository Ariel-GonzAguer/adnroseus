import { create } from "zustand";
import { version } from "../constants/version";

/** Lifecycle of the remote version check. */
export type VersionStatus = "idle" | "checking" | "update-available" | "error";

/** Version check state: compares the deployed `version.json` against the running build. */
export interface VersionState {
  /** Version currently running (from the build-time constant). */
  current: string;
  /** Latest version published by the deploy, when known. */
  remote: string | null;
  /** Check lifecycle; `update-available` only when remote is strictly greater. */
  status: VersionStatus;
  /**
   * Fetches `./version.json` (cache-busted), compares semver and updates status.
   * Network or JSON failures degrade to `status: "error"` silently.
   */
  check: () => Promise<void>;
  /** Back to idle (used by the service worker flow when reload is declined). */
  reset: () => void;
}

/**
 * Compares two semver strings; only a strictly greater remote counts as an
 * update (equal or lower builds are already up to date).
 *
 * @param current Running version, e.g. "0.4.0".
 * @param remote Published version, e.g. "0.5.0".
 * @returns True when remote is a strictly greater semver.
 *
 * @example
 * ```ts
 * isUpdateAvailable("0.4.0", "0.5.0"); // true
 * isUpdateAvailable("0.5.0", "0.5.0"); // false
 * isUpdateAvailable("0.4.0", "oops"); // false
 * ```
 */
export function isUpdateAvailable(current: string, remote: string | null): boolean {
  if (!remote) return false;
  const a = current.split(".").map(Number);
  const b = remote.split(".").map(Number);
  if (a.length !== 3 || b.length !== 3 || a.some(Number.isNaN) || b.some(Number.isNaN))
    return false;
  return b[0] !== a[0] ? b[0] > a[0] : b[1] !== a[1] ? b[1] > a[1] : b[2] > a[2];
}

/**
 * Fetches and parses the deployed version.json.
 *
 * @param fetchImpl Fetch-compatible function (tests inject a stub).
 * @returns Published version, or null when the fetch/parse fails.
 *
 * @example
 * ```ts
 * const remote = await fetchRemoteVersion(fetch); // "0.5.0" | null
 * ```
 */
export async function fetchRemoteVersion(fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await fetchImpl(`./version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (
      typeof data !== "object" ||
      data === null ||
      typeof (data as { version?: unknown }).version !== "string"
    ) {
      return null;
    }
    return (data as { version: string }).version;
  } catch {
    return null;
  }
}

/** Global version-check store (banner + service worker share it). */
export const useVersionStore = create<VersionState>((set) => ({
  current: version,
  remote: null,
  status: "idle",
  reset: () => set({ status: "idle" }),
  check: async () => {
    set({ status: "checking" });
    const remote = await fetchRemoteVersion();
    if (remote === null) {
      // Fetch or parse failure: no exception, no banner, just an error state.
      set({ remote: null, status: "error" });
      return;
    }
    set(
      isUpdateAvailable(version, remote)
        ? { remote, status: "update-available" }
        : { remote, status: "idle" },
    );
  },
}));
