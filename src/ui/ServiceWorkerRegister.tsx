import { useEffect } from "react";
import { useVersionStore } from "../stores/versionStore";

/**
 * Registers the service worker in production builds only. When a new worker
 * is found and installed (waiting), the version store flips to
 * `update-available` so the shared banner offers "Recargar".
 *
 * Renders nothing; safe when `navigator.serviceWorker` is missing.
 *
 * @example
 * ```tsx
 * <ServiceWorkerRegister />
 * ```
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            // The new worker is ready but waiting: offer the reload.
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              useVersionStore.setState({ status: "update-available" });
            }
          });
        });
      })
      .catch(() => {
        // Registration failures are silent: the game works without a SW.
      });
  }, []);

  return null;
}
