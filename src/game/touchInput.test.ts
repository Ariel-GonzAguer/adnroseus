import { describe, expect, it } from "vitest";
import {
  addLookDelta,
  consumeLookDelta,
  externalInput,
  isTouchDevice,
  joystickVector,
  resetExternalInput,
  TOUCH_LOOK_SCALE,
} from "./touchInput";

describe("joystickVector", () => {
  it("is zero at the center", () => {
    expect(joystickVector(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it("normalizes to 1 at the joystick radius", () => {
    expect(joystickVector(48, 0)).toEqual({ x: 1, y: 0 });
    expect(joystickVector(0, -48)).toEqual({ x: 0, y: -1 }); // up = forward
  });

  it("scales proportionally inside the radius", () => {
    const v = joystickVector(24, 0);
    expect(v.x).toBeCloseTo(0.5, 6);
    expect(v.y).toBeCloseTo(0, 6);
  });

  it("clamps beyond the radius (no faster than 1)", () => {
    const v = joystickVector(96, 96);
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 6);
  });
});

describe("externalInput", () => {
  it("resets to neutral", () => {
    externalInput.move = { x: 0.7, y: -0.4 };
    externalInput.fire = true;
    addLookDelta(25);
    resetExternalInput();
    expect(externalInput.move).toEqual({ x: 0, y: 0 });
    expect(externalInput.fire).toBe(false);
    expect(externalInput.lookDx).toBe(0);
  });
});

describe("look delta", () => {
  it("accumulates drag px scaled to mouse-pixel units", () => {
    resetExternalInput();
    addLookDelta(10);
    addLookDelta(5);
    expect(externalInput.lookDx).toBeCloseTo(15 * TOUCH_LOOK_SCALE, 6);
  });

  it("keeps the sign (negative = turn left)", () => {
    resetExternalInput();
    addLookDelta(-8);
    expect(consumeLookDelta()).toBeCloseTo(-8 * TOUCH_LOOK_SCALE, 6);
  });

  it("consume returns the delta once and clears it", () => {
    resetExternalInput();
    addLookDelta(10);
    expect(consumeLookDelta()).toBeCloseTo(10 * TOUCH_LOOK_SCALE, 6);
    expect(consumeLookDelta()).toBe(0);
  });

  it("a full edge-to-edge swipe turns ~180° at base sensitivity", () => {
    resetExternalInput();
    addLookDelta(390); // typical phone width
    const radians = consumeLookDelta() * 0.0022; // MOUSE_SENSITIVITY
    expect(radians).toBeCloseTo(Math.PI, 0);
  });
});

describe("isTouchDevice", () => {
  it("is false in jsdom (fine pointer)", () => {
    expect(isTouchDevice()).toBe(false);
  });
});
