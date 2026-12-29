import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { version } from "./src/constants/version.js";

/**
 * Emits `dist/version.json` on build so the deployed site serves the release
 * version that `src/stores/versionStore.ts` fetches for update checks.
 *
 * @returns Vite plugin emitting the version asset.
 *
 * @example
 * plugins: [react(), tailwindcss(), versionJson()]
 */
function versionJson(): Plugin {
  return {
    name: "version-json",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: `${JSON.stringify({ version })}\n`,
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), versionJson()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
  },
});
