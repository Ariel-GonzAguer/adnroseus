import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { SettingsMenu } from "./SettingsMenu";
import { useSettingsStore } from "../stores/settingsStore";

describe("SettingsMenu", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().reset();
  });

  it("renders labelled controls bound to the store", () => {
    render(<SettingsMenu onClose={() => {}} />);
    const motion = screen.getByLabelText("Reducir movimiento") as HTMLInputElement;
    const contrast = screen.getByLabelText("Contraste alto") as HTMLInputElement;
    const sens = screen.getByLabelText("Sensibilidad") as HTMLInputElement;
    expect(motion.checked).toBe(false);
    expect(contrast.checked).toBe(false);
    expect(sens.value).toBe("1");
  });

  it("toggling reduce motion and high contrast updates the store", () => {
    render(<SettingsMenu onClose={() => {}} />);
    fireEvent.click(screen.getByLabelText("Reducir movimiento"));
    fireEvent.click(screen.getByLabelText("Contraste alto"));
    expect(useSettingsStore.getState().reduceMotion).toBe(true);
    expect(useSettingsStore.getState().highContrast).toBe(true);
  });

  it("moving the sensitivity slider updates the store", () => {
    render(<SettingsMenu onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Sensibilidad"), { target: { value: "1.5" } });
    expect(useSettingsStore.getState().sensitivity).toBe(1.5);
  });

  it("Volver closes the dialog via the callback", () => {
    let closed = false;
    render(<SettingsMenu onClose={() => (closed = true)} />);
    fireEvent.click(screen.getByRole("button", { name: "Volver" }));
    expect(closed).toBe(true);
  });
});
