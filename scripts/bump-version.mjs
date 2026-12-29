#!/usr/bin/env node

/**
 * Keeps the app version in sync between `package.json` and
 * `src/constants/version.ts`.
 *
 * Usage:
 *   node scripts/bump-version.mjs patch        # 0.4.0 -> 0.4.1
 *   node scripts/bump-version.mjs minor        # 0.4.0 -> 0.5.0
 *   node scripts/bump-version.mjs major        # 0.4.0 -> 1.0.0
 *   node scripts/bump-version.mjs 1.2.3        # explicit semver
 *
 * (npm aliases: pnpm version:patch, version:minor, version:major, version:set)
 */

import { readFile, writeFile } from "node:fs/promises";

const PACKAGE_URL = new URL("../package.json", import.meta.url);
const VERSION_SOURCE_URL = new URL("../src/constants/version.ts", import.meta.url);

/** Strict semver accepted as an explicit version. */
const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

/**
 * Validates a CLI argument.
 *
 * @param {string|undefined} arg - Raw CLI argument.
 * @returns {string|null} Error message, or null when the argument is valid.
 *
 * @example
 * validateArg('patch'); // null
 * validateArg('oops');  // "Invalid argument: 'oops'. Use patch, minor, major or an x.y.z version."
 */
export function validateArg(arg) {
  if (!arg) return "Usage: node scripts/bump-version.mjs <patch|minor|major|x.y.z>";
  if (!["patch", "minor", "major"].includes(arg) && !SEMVER_REGEX.test(arg)) {
    return `Invalid argument: '${arg}'. Use patch, minor, major or an x.y.z version.`;
  }
  return null;
}

/**
 * Computes the next version from the current one.
 *
 * @param {string} version - Current version in `x.y.z` format.
 * @param {'patch'|'minor'|'major'|string} kind - Bump kind or explicit version.
 * @returns {string} Resulting version.
 *
 * @example
 * bumpVersion('0.4.0', 'minor'); // '0.5.0'
 * bumpVersion('0.4.0', '1.2.3'); // '1.2.3'
 */
export function bumpVersion(version, kind) {
  const [major, minor, patch] = version.split(".").map(Number);
  switch (kind) {
    case "major":
      return `${major + 1}.0.0`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
    default:
      return kind;
  }
}

/** Version source file content for a given version. */
function versionSource(next) {
  return `/**
 * Single source of truth for the app version, kept in sync with
 * \`package.json\` by \`scripts/bump-version.mjs\` and verified by
 * \`scripts/publicar-version.mjs\`. The build exposes it as \`dist/version.json\`.
 */
export const version = "${next}";
`;
}

/**
 * Reads the current version from package.json.
 *
 * @param {URL} [pkgUrl] - package.json location (tests inject a temp copy).
 * @returns {Promise<string>} Current version.
 */
export async function readPackageVersion(pkgUrl = PACKAGE_URL) {
  const pkg = JSON.parse(await readFile(pkgUrl, "utf8"));
  if (typeof pkg.version !== "string" || !SEMVER_REGEX.test(pkg.version)) {
    throw new Error(`package.json has no valid semver version: ${String(pkg.version)}`);
  }
  return pkg.version;
}

/**
 * Writes the new version to package.json and src/constants/version.ts.
 *
 * @param {string} next - New version.
 * @param {string|URL} [pkgUrl] - package.json location (tests inject a temp copy).
 * @param {string|URL} [srcUrl] - version.ts location (tests inject a temp copy).
 * @returns {Promise<void>}
 *
 * @example
 * await writeVersions('0.5.0')
 */
export async function writeVersions(next, pkgUrl = PACKAGE_URL, srcUrl = VERSION_SOURCE_URL) {
  const pkg = JSON.parse(await readFile(pkgUrl, "utf8"));
  pkg.version = next;
  await writeFile(pkgUrl, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
  await writeFile(srcUrl, versionSource(next), "utf8");
}

/**
 * Main entry: parses the argument, bumps and syncs both files.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const error = validateArg(process.argv[2]);
  if (error) {
    console.error(error);
    process.exitCode = 1;
    return;
  }
  const current = await readPackageVersion();
  const next = bumpVersion(current, process.argv[2]);
  await writeVersions(next);
  console.log(`Version updated: ${current} -> ${next}`);
}

// Only run when executed directly (not when imported by tests).
if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href
) {
  await main();
}
