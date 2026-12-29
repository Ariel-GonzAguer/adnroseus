import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { bumpVersion, readPackageVersion, validateArg, writeVersions } from "./bump-version.mjs";

describe("validateArg", () => {
  it("accepts bump kinds and explicit semver", () => {
    expect(validateArg("patch")).toBeNull();
    expect(validateArg("minor")).toBeNull();
    expect(validateArg("major")).toBeNull();
    expect(validateArg("1.2.3")).toBeNull();
  });

  it("rejects missing and invalid arguments", () => {
    expect(validateArg(undefined)).toContain("Usage");
    expect(validateArg("")).toContain("Usage");
    expect(validateArg("oops")).toContain("Invalid argument");
    expect(validateArg("1.2")).toContain("Invalid argument");
    expect(validateArg("1.2.3.4")).toContain("Invalid argument");
  });
});

describe("bumpVersion", () => {
  it("bumps patch, minor and major", () => {
    expect(bumpVersion("0.4.0", "patch")).toBe("0.4.1");
    expect(bumpVersion("0.4.0", "minor")).toBe("0.5.0");
    expect(bumpVersion("0.4.0", "major")).toBe("1.0.0");
  });

  it("accepts an explicit semver as-is", () => {
    expect(bumpVersion("0.4.0", "1.2.3")).toBe("1.2.3");
  });
});

describe("readPackageVersion/writeVersions", () => {
  /** Temp workspace reused by each test. */
  let dir;
  let pkgPath;
  let srcPath;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
    dir = undefined;
  });

  async function makeWorkspace(initial = "0.4.0") {
    dir = await mkdtemp(join(tmpdir(), "adn-version-"));
    pkgPath = join(dir, "package.json");
    srcPath = join(dir, "version.ts");
    await writeFile(pkgPath, JSON.stringify({ name: "adn", version: initial }, null, 2), "utf8");
  }

  it("reads the package version", async () => {
    await makeWorkspace("1.2.3");
    await expect(readPackageVersion(pkgPath)).resolves.toBe("1.2.3");
  });

  it("writes both files in sync", async () => {
    await makeWorkspace();
    await writeVersions("0.5.0", pkgPath, srcPath);
    const pkg = JSON.parse(await readFile(pkgPath, "utf8"));
    expect(pkg.version).toBe("0.5.0");
    const src = await readFile(srcPath, "utf8");
    expect(src).toContain('export const version = "0.5.0"');
  });

  it("creates the version source file when missing", async () => {
    await makeWorkspace();
    await rm(srcPath, { force: true }); // never existed anyway
    await writeVersions("0.4.1", pkgPath, srcPath);
    await expect(readFile(srcPath, "utf8")).resolves.toContain('"0.4.1"');
  });
});
