import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TouchControls } from "./TouchControls";
import {
  consumeLookDelta,
  externalInput,
  resetExternalInput,
  TOUCH_LOOK_SCALE,
} from "../game/touchInput";

/** Stubs matchMedia as a coarse pointer (touch device). */
function stubCoarsePointer(coarse: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: coarse,
      media: coarse ? "(pointer: coarse)" : "(pointer: fine)",
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  );
}

describe("TouchControls", () => {
  beforeEach(() => {
    resetExternalInput();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetExternalInput();
  });

  it("renders nothing on non-touch devices (jsdom default)", () => {
    const { container } = render(<TouchControls />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders joystick and fire button on coarse pointers", () => {
    stubCoarsePointer(true);
    render(<TouchControls />);
    expect(screen.getByLabelText("Joystick de movimiento")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Disparar" })).toBeInTheDocument();
  });

  it("dragging the joystick updates the move vector", () => {
    stubCoarsePointer(true);
    render(<TouchControls />);
    const stick = screen.getByLabelText("Joystick de movimiento");
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 148, clientY: 100 }); // 48px right
    expect(externalInput.move.x).toBeCloseTo(1, 6);
    expect(externalInput.move.y).toBeCloseTo(0, 6);
    fireEvent.pointerUp(stick, { pointerId: 1 });
    expect(externalInput.move).toEqual({ x: 0, y: 0 });
  });

  it("holding the fire button sets externalInput.fire", () => {
    stubCoarsePointer(true);
    render(<TouchControls />);
    const fire = screen.getByRole("button", { name: "Disparar" });
    fireEvent.pointerDown(fire, { pointerId: 2 });
    expect(externalInput.fire).toBe(true);
    fireEvent.pointerUp(fire, { pointerId: 2 });
    expect(externalInput.fire).toBe(false);
  });

  it("dragging the look zone accumulates horizontal look delta", () => {
    stubCoarsePointer(true);
    render(<TouchControls />);
    const look = screen.getByLabelText("Zona de giro");
    fireEvent.pointerDown(look, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(look, { pointerId: 1, clientX: 330, clientY: 220 });
    fireEvent.pointerMove(look, { pointerId: 1, clientX: 340, clientY: 260 });
    // 40px total horizontal drag; vertical movement is ignored.
    expect(consumeLookDelta()).toBeCloseTo(40 * TOUCH_LOOK_SCALE, 6);
  });

  it("stops accumulating look after pointer up", () => {
    stubCoarsePointer(true);
    render(<TouchControls />);
    const look = screen.getByLabelText("Zona de giro");
    fireEvent.pointerDown(look, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerUp(look, { pointerId: 1 });
    fireEvent.pointerMove(look, { pointerId: 1, clientX: 380, clientY: 200 });
    expect(consumeLookDelta()).toBe(0);
  });

  it("ignores a second pointer while one look drag is active", () => {
    stubCoarsePointer(true);
    // jsdom only models pointerId 1 as an active pointer for setPointerCapture.
    const capture = vi
      .spyOn(HTMLElement.prototype, "setPointerCapture")
      .mockImplementation(() => {});
    render(<TouchControls />);
    const look = screen.getByLabelText("Zona de giro");
    fireEvent.pointerDown(look, { pointerId: 5, clientX: 300, clientY: 200 });
    fireEvent.pointerDown(look, { pointerId: 6, clientX: 500, clientY: 400 });
    fireEvent.pointerMove(look, { pointerId: 6, clientX: 600, clientY: 400 });
    expect(consumeLookDelta()).toBe(0); // second pointer ignored
    fireEvent.pointerMove(look, { pointerId: 5, clientX: 320, clientY: 200 });
    expect(consumeLookDelta()).toBeCloseTo(20 * TOUCH_LOOK_SCALE, 6);
    capture.mockRestore();
  });
});
