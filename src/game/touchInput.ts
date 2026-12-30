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
  /**
   * Horizontal look delta accumulated since the last frame, in mouse-pixel
   * units (drag px × TOUCH_LOOK_SCALE). The scene consumes it per frame.
   */
  lookDx: number;
}

/** Mutable touch state shared between the UI and the Phaser scene. */
export const externalInput: ExternalInput = {
  move: { x: 0, y: 0 },
  fire: false,
  lookDx: 0,
};

/** Joystick travel radius in px (vector reaches 1 at this distance). */
export const JOYSTICK_RADIUS = 48;

/**
 * Drag px → mouse-pixel conversion for touch look. With MOUSE_SENSITIVITY
 * (0.0022 rad/px) a full edge-to-edge swipe (~390px) turns ~177°, so the
 * settings sensitivity scales mouse and touch the same way.
 */
export const TOUCH_LOOK_SCALE = 3.6;

/** Resets the touch input to neutral (e.g. when controls unmount). */
export function resetExternalInput(): void {
  externalInput.move = { x: 0, y: 0 };
  externalInput.fire = false;
  externalInput.lookDx = 0;
}

/**
 * Accumulates a horizontal drag delta (px) for the look controls.
 *
 * @param dx Horizontal drag delta in CSS px (positive = turn right).
 *
 * @example
 * ```ts
 * addLookDelta(10); // externalInput.lookDx += 36 mouse-px
 * ```
 */
export function addLookDelta(dx: number): void {
  externalInput.lookDx += dx * TOUCH_LOOK_SCALE;
}

/**
 * Returns the accumulated look delta and clears it (one read per frame).
 *
 * @returns Mouse-pixel delta accumulated since the last consume.
 *
 * @example
 * ```ts
 * addLookDelta(10);
 * consumeLookDelta(); // 36
 * consumeLookDelta(); // 0: already consumed
 * ```
 */
export function consumeLookDelta(): number {
  const dx = externalInput.lookDx;
  externalInput.lookDx = 0;
  return dx;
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
