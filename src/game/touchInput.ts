/**
 * Shared touch input state and pure helpers. The React touch UI writes into
 * `externalInput`; `GameScene` reads it each frame and combines it with the
 * keyboard. Pure helpers are unit-testable without a browser.
 */

/** External (touch) input read by the game scene every frame. */
export interface ExternalInput {
  /** Move vector: x = strafe, y = forward (up is negative y). Length <= 1. */
  move: { x: number; y: number };
  /** Whether the fire button is currently held. */
  fire: boolean;
}

/** Mutable touch state shared between the UI and the Phaser scene. */
export const externalInput: ExternalInput = {
  move: { x: 0, y: 0 },
  fire: false,
};

/** Joystick travel radius in px (vector reaches 1 at this distance). */
export const JOYSTICK_RADIUS = 48;

/** Resets the touch input to neutral (e.g. when controls unmount). */
export function resetExternalInput(): void {
  externalInput.move = { x: 0, y: 0 };
  externalInput.fire = false;
}

/**
 * Converts a pixel offset from the joystick center into a normalized move
 * vector, clamped to the joystick radius.
 *
 * @param dx Horizontal offset in px.
 * @param dy Vertical offset in px (screen coords: down is positive).
 * @param radius Radius in px where the vector reaches 1 (default 48).
 * @returns Normalized vector {x, y} with length <= 1 (y: up = -1 forward).
 *
 * @example
 * ```ts
 * joystickVector(24, 0) // { x: 0.5, y: 0 } : half strafe right
 * joystickVector(0, 96) // { x: 0, y: 1 } : clamped, full down
 * ```
 */
export function joystickVector(
  dx: number,
  dy: number,
  radius = JOYSTICK_RADIUS,
): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len === 0) return { x: 0, y: 0 };
  const scale = Math.min(1, len / radius) / len;
  return { x: dx * scale, y: dy * scale };
}

/**
 * Whether the current device should show touch controls: coarse pointer
 * (touch screens) and no hover. Safe in non-DOM environments.
 *
 * @returns True when touch controls should render.
 *
 * @example
 * ```ts
 * isTouchDevice() // true on phones, false on desktop
 * ```
 */
export function isTouchDevice(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}
