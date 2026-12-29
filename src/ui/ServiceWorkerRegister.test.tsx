import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVersionStore } from "../stores/versionStore";
import { ServiceWorkerRegister } from "./ServiceWorkerRegister";

/** Event-emitter fake for ServiceWorker/Registration listeners. */
function makeEmitter() {
  const listeners = new Map<string, Set<() => void>>();
  return {
    state: "installing",
    addEventListener: (type: string, cb: () => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(cb);
    },
    fire: (type: string) => {
      listeners.get(type)?.forEach((cb) => cb());
    },
  };
}

/** Fake registration exposing its installing worker and updatefound. */
function makeRegistration() {
  const installing = makeEmitter();
  const reg = {
    installing,
    addEventListener: installing.addEventListener,
    fireUpdateFound: () => installing.fire("updatefound"),
  };
  return { reg, installing };
}

describe("ServiceWorkerRegister", () => {
  const originalSw = Object.getOwnPropertyDescriptor(Navigator.prototype, "serviceWorker");

  beforeEach(() => {
    useVersionStore.setState({ remote: null, status: "idle" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("does not register when serviceWorker is unsupported", () => {
    vi.stubEnv("PROD", true);
    const register = vi.fn();
    // No serviceWorker property at all.
    if (originalSw) delete (navigator as { serviceWorker?: unknown }).serviceWorker;

    render(<ServiceWorkerRegister />);
    expect(register).not.toHaveBeenCalled();
    expect(useVersionStore.getState().status).toBe("idle");

    if (originalSw) Object.defineProperty(navigator, "serviceWorker", originalSw);
  });

  it("registers in production and flags update-available when a worker installs", async () => {
    vi.stubEnv("PROD", true);
    const { reg, installing } = makeRegistration();
    const register = vi.fn().mockResolvedValue(reg);
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register, controller: { postMessage: vi.fn() } },
      configurable: true,
    });

    render(<ServiceWorkerRegister />);
    await vi.waitFor(() => expect(register).toHaveBeenCalledWith("/sw.js"));

    reg.fireUpdateFound();
    installing.state = "installed";
    installing.fire("statechange");
    expect(useVersionStore.getState().status).toBe("update-available");
  });

  it("stays idle when the new worker installs without a controller (first visit)", async () => {
    vi.stubEnv("PROD", true);
    const { reg, installing } = makeRegistration();
    const register = vi.fn().mockResolvedValue(reg);
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register, controller: null },
      configurable: true,
    });

    render(<ServiceWorkerRegister />);
    await vi.waitFor(() => expect(register).toHaveBeenCalled());

    reg.fireUpdateFound();
    installing.state = "installed";
    installing.fire("statechange");
    expect(useVersionStore.getState().status).toBe("idle");
  });

  it("does not throw when registration fails", async () => {
    vi.stubEnv("PROD", true);
    const register = vi.fn().mockRejectedValue(new Error("quota"));
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register, controller: null },
      configurable: true,
    });

    expect(() => render(<ServiceWorkerRegister />)).not.toThrow();
    await vi.waitFor(() => expect(register).toHaveBeenCalled());
  });

  it("does not register in development", () => {
    vi.stubEnv("PROD", false);
    const register = vi.fn();
    Object.defineProperty(navigator, "serviceWorker", {
      value: { register, controller: null },
      configurable: true,
    });

    render(<ServiceWorkerRegister />);
    expect(register).not.toHaveBeenCalled();
  });
});
