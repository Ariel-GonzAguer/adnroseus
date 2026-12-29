import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchRemoteVersion, isUpdateAvailable, useVersionStore } from "./versionStore";

describe("isUpdateAvailable", () => {
  it("is true only for strictly greater remote versions", () => {
    expect(isUpdateAvailable("0.4.0", "0.4.1")).toBe(true);
    expect(isUpdateAvailable("0.4.0", "1.0.0")).toBe(true);
    expect(isUpdateAvailable("0.4.0", "0.4.0")).toBe(false);
    expect(isUpdateAvailable("0.4.1", "0.4.0")).toBe(false);
  });
});

describe("fetchRemoteVersion", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the version from a valid payload", async () => {
    const stub = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ version: "0.5.0" }),
    });
    await expect(fetchRemoteVersion(stub as unknown as typeof fetch)).resolves.toBe("0.5.0");
  });

  it("returns null on HTTP error, invalid JSON shape or network failure", async () => {
    const httpFail = vi.fn().mockResolvedValue({ ok: false });
    const badShape = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ nope: 1 }) });
    const networkFail = vi.fn().mockRejectedValue(new TypeError("offline"));
    await expect(fetchRemoteVersion(httpFail as unknown as typeof fetch)).resolves.toBeNull();
    await expect(fetchRemoteVersion(badShape as unknown as typeof fetch)).resolves.toBeNull();
    await expect(fetchRemoteVersion(networkFail as unknown as typeof fetch)).resolves.toBeNull();
  });
});

describe("useVersionStore.check", () => {
  beforeEach(() => {
    useVersionStore.setState({ remote: null, status: "idle" });
    vi.restoreAllMocks();
  });

  it("marks update-available when the remote version is greater", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ version: "9.9.9" }),
    } as Response);
    await useVersionStore.getState().check();
    expect(useVersionStore.getState().status).toBe("update-available");
    expect(useVersionStore.getState().remote).toBe("9.9.9");
  });

  it("stays idle when remote is equal or lower", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ version: "0.1.0" }),
    } as Response);
    await useVersionStore.getState().check();
    expect(useVersionStore.getState().status).toBe("idle");
    expect(useVersionStore.getState().remote).toBe("0.1.0");
  });

  it("degrades to error (no exception, no banner) when the fetch fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("offline"));
    await useVersionStore.getState().check();
    expect(useVersionStore.getState().status).toBe("error");
    expect(useVersionStore.getState().remote).toBeNull();
  });

  it("reset returns to idle", () => {
    useVersionStore.setState({ status: "update-available", remote: "9.9.9" });
    useVersionStore.getState().reset();
    expect(useVersionStore.getState().status).toBe("idle");
  });
});
