import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { version } from "../constants/version";
import { useGameStore } from "../stores/gameStore";
import { useVersionStore } from "../stores/versionStore";
import { VersionBanner } from "./VersionBanner";

describe("VersionBanner", () => {
  beforeEach(() => {
    useGameStore.setState({ phase: "menu" });
    useVersionStore.setState({ remote: null, status: "idle" });
    vi.restoreAllMocks();
  });

  it("renders nothing when there is no update", () => {
    render(<VersionBanner />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("renders the update banner with reload action outside playing", async () => {
    // The mount effect runs check(); make it resolve to a version strictly
    // greater than the current one (derived, so the test survives bumps).
    const [major, minor, patch] = version.split(".").map(Number);
    const remoteVersion = `${major}.${minor}.${patch + 1}`;
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ version: remoteVersion }),
    } as Response);
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });

    render(<VersionBanner />);
    const banner = await screen.findByRole("status");
    expect(banner.textContent).toContain(remoteVersion);
    fireEvent.click(screen.getByRole("button", { name: "Recargar" }));
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("stays hidden during a run even with an update available", () => {
    useGameStore.setState({ phase: "playing" });
    useVersionStore.setState({ status: "update-available", remote: "0.5.0" });
    render(<VersionBanner />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("checks the remote version when the player returns to the menu", () => {
    useGameStore.setState({ phase: "playing" });
    const spy = vi.spyOn(useVersionStore.getState(), "check").mockResolvedValue();
    const { rerender } = render(<VersionBanner />);
    useGameStore.setState({ phase: "menu" });
    rerender(<VersionBanner />);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
