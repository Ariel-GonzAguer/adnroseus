/**
 * Single source of truth for the app version, kept in sync with
 * `package.json` by `scripts/bump-version.mjs` and verified by
 * `scripts/publicar-version.mjs`. The build exposes it as `dist/version.json`.
 */
export const version = "0.11.0";
