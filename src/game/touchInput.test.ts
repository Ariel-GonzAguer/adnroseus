import { describe, expect, it } from "vitest";
import { externalInput, isTouchDevice, joystickVector, resetExternalInput } from "./touchInput";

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
    resetExternalInput();
    expect(externalInput.move).toEqual({ x: 0, y: 0 });
    expect(externalInput.fire).toBe(false);
  });
});

describe("isTouchDevice", () => {
  it("is false in jsdom (fine pointer)", () => {
    expect(isTouchDevice()).toBe(false);
  });
});
