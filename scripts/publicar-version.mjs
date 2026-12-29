#!/usr/bin/env node

/**
 * Release consistency gate (no Firebase in this project): verifies that the
 * version agrees across `package.json`, `src/constants/version.ts` and
 * `dist/version.json` (when present), then creates the annotated git tag
 * `v<version>` if it does not exist yet.
 *
 * Run after `deploy:netlify`, never before: the deployed site must already
 * serve the matching `version.json`.
 *
 * Usage: `pnpm deploy:version`
 */

import { readFile, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const PACKAGE_URL = new URL("../package.json", import.meta.url);
const VERSION_SOURCE_URL = new URL("../src/constants/version.ts", import.meta.url);
const VERSION_JSON_URL = new URL("../dist/version.json", import.meta.url);

/** Strict semver accepted as a release version. */
const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

/**
 * Extracts `export const version = "x.y.z"` from the TS source.
 *
 * @param {string} source - Content of `src/constants/version.ts`.
 * @returns {string|null} The version, or null when absent/invalid.
 *
 * @example
 * readVersionSource('export const version = "0.4.0";') // '0.4.0'
 */
export function readVersionSource(source) {
  const match = source.match(/export const version = "([^"]+)"/);
  return match && SEMVER_REGEX.test(match[1]) ? match[1] : null;
}

/**
 * Checks that every provided version agrees. The optional dist value is only
 * compared when present (the check can run before a build).
 *
 * @param {Object} parts - Version sources.
 * @param {string} parts.packageVersion - Version from package.json.
 * @param {string|null} parts.sourceVersion - Version from version.ts (null = invalid).
 * @param {string|null} parts.distVersion - Version from dist/version.json (null = missing).
 * @returns {{ ok: boolean, version: string|null, problems: string[] }} Result.
 *
 * @example
 * checkConsistency({ packageVersion: '0.4.0', sourceVersion: '0.4.0', distVersion: null })
 * // { ok: true, version: '0.4.0', problems: [] }
 */
export function checkConsistency({ packageVersion, sourceVersion, distVersion }) {
  const problems = [];
  if (!SEMVER_REGEX.test(packageVersion))
    problems.push(`package.json version invalid: ${packageVersion}`);
  if (!sourceVersion) problems.push("src/constants/version.ts missing or has no valid version");
  if (distVersion === null) {
    console.warn("dist/version.json not found (run pnpm build before deploying).");
  } else if (distVersion !== packageVersion) {
    problems.push(
      `dist/version.json (${distVersion}) does not match package.json (${packageVersion})`,
    );
  }
  if (sourceVersion && sourceVersion !== packageVersion) {
    problems.push(
      `src/constants/version.ts (${sourceVersion}) does not match package.json (${packageVersion})`,
    );
  }
  return { ok: problems.length === 0, version: packageVersion, problems };
}

/**
 * Returns true when the git tag exists.
 *
 * @param {string} tag - Tag name, e.g. `v0.4.0`.
 * @param {Object} [io] - Injectable runner (tests).
 * @returns {boolean} Whether the tag exists.
 */
export function tagExists(
  tag,
  io = { run: (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }) },
) {
  try {
    io.run("git", ["rev-parse", "-q", "--verify", `refs/tags/${tag}`]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Creates an annotated git tag.
 *
 * @param {string} tag - Tag name, e.g. `v0.4.0`.
 * @param {Object} [io] - Injectable runner (tests).
 * @returns {void}
 */
export function createTag(
  tag,
  io = { run: (cmd, args) => execFileSync(cmd, args, { stdio: "ignore" }) },
) {
  io.run("git", ["tag", "-a", tag, "-m", `Release ${tag.slice(1)}`]);
}

/**
 * Main entry: reads the three sources, checks consistency and tags the release.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const pkg = JSON.parse(await readFile(PACKAGE_URL, "utf8"));
  let sourceVersion = null;
  try {
    sourceVersion = readVersionSource(await readFile(VERSION_SOURCE_URL, "utf8"));
  } catch {
    // reported by checkConsistency
  }
  let distVersion = null;
  try {
    await access(VERSION_JSON_URL);
    distVersion = JSON.parse(await readFile(VERSION_JSON_URL, "utf8")).version ?? null;
  } catch {
    // optional pre-build
  }

  const result = checkConsistency({ packageVersion: pkg.version, sourceVersion, distVersion });
  if (!result.ok) {
    console.error("Version consistency check failed:");
    for (const problem of result.problems) console.error(`- ${problem}`);
    process.exitCode = 1;
    return;
  }

  const tag = `v${result.version}`;
  if (tagExists(tag)) {
    console.log(`Tag ${tag} already exists; nothing to do.`);
  } else {
    createTag(tag);
    console.log(`Created tag ${tag}`);
  }
  console.log(`Release ${result.version} verified and tagged.`);
}

// Only run when executed directly (not when imported by tests).
if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href
) {
  await main();
}
