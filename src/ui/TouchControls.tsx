/**
 * Touch controls overlay: a virtual joystick (left) and a fire button
 * (right), rendered only on coarse-pointer devices. Writes into the shared
 * `externalInput` consumed by the Phaser scene.
 */
import { useEffect, useRef, useState } from "react";
import {
  addLookDelta,
  externalInput,
  isTouchDevice,
  joystickVector,
  resetExternalInput,
} from "../game/touchInput";

/** Knob offset from joystick center in px (mirrors the clamped vector). */
const MAX_KNOB_PX = 36;

/**
 * Renders the touch controls, or nothing on non-touch devices.
 *
 * @example
 * ```tsx
 * <TouchControls />
 * ```
 */
export function TouchControls() {
  const [visible] = useState(isTouchDevice);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const lookRef = useRef<{ pointerId: number; lastX: number } | null>(null);

  // Never leave stale input behind when the controls unmount.
  useEffect(() => {
    if (visible) return () => resetExternalInput();
  }, [visible]);

  if (!visible) return null;

  /** Starts a drag: the origin is the contact point. */
  function onStickDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    originRef.current = { x: e.clientX, y: e.clientY };
  }

  /** Updates the move vector and the knob position while dragging. */
  function onStickMove(e: React.PointerEvent<HTMLDivElement>) {
    const origin = originRef.current;
    if (!origin) return;
    const v = joystickVector(e.clientX - origin.x, e.clientY - origin.y);
    externalInput.move = v;
    if (knobRef.current) {
      const px = Math.max(-MAX_KNOB_PX, Math.min(MAX_KNOB_PX, v.x * MAX_KNOB_PX));
      const py = Math.max(-MAX_KNOB_PX, Math.min(MAX_KNOB_PX, v.y * MAX_KNOB_PX));
      knobRef.current.style.transform = `translate(${px}px, ${py}px)`;
    }
  }

  /** Ends the drag: neutral vector and centered knob. */
  function onStickUp() {
    originRef.current = null;
    externalInput.move = { x: 0, y: 0 };
    if (knobRef.current) knobRef.current.style.transform = "translate(0, 0)";
  }

  /** Fire button: hold to shoot (same gate as the Space key). */
  function setFire(value: boolean) {
    externalInput.fire = value;
  }

  /** Starts the look drag: remembers the pointer and its last x position. */
  function onLookDown(e: React.PointerEvent<HTMLDivElement>) {
    if (lookRef.current) return; // one look pointer at a time
    e.currentTarget.setPointerCapture(e.pointerId);
    lookRef.current = { pointerId: e.pointerId, lastX: e.clientX };
  }

  /** Accumulates horizontal drag as look delta while the pointer moves. */
  function onLookMove(e: React.PointerEvent<HTMLDivElement>) {
    const look = lookRef.current;
    if (!look || look.pointerId !== e.pointerId) return;
    addLookDelta(e.clientX - look.lastX);
    look.lastX = e.clientX;
  }

  /** Ends the look drag (pointer up or cancelled). */
  function onLookUp(e: React.PointerEvent<HTMLDivElement>) {
    if (lookRef.current?.pointerId === e.pointerId) lookRef.current = null;
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 select-none"
      style={{ touchAction: "none" }}
    >
      <div
        aria-label="Zona de giro"
        role="group"
        className="pointer-events-auto absolute top-0 right-0 h-full w-1/2"
        style={{ touchAction: "none" }}
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />
      <div
        ref={stickRef}
        aria-label="Joystick de movimiento"
        role="group"
        className="pointer-events-auto absolute bottom-24 left-6 h-32 w-32 rounded-full border-2 border-bio-400/50 bg-abyss-900/60"
        style={{
          marginBottom: "env(safe-area-inset-bottom)",
          marginLeft: "env(safe-area-inset-left)",
        }}
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
      >
        <div
          ref={knobRef}
          className="absolute top-1/2 left-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bio-300/80"
        />
      </div>
      <button
        type="button"
        aria-label="Disparar"
        className="pointer-events-auto absolute right-6 bottom-6 h-20 w-20 rounded-full border-2 border-sanguis-300/80 bg-sanguis-600/80 font-bold text-white shadow-[0_0_16px_rgba(255,77,109,0.5)]"
        style={{
          marginBottom: "env(safe-area-inset-bottom)",
          marginRight: "env(safe-area-inset-right)",
        }}
        onPointerDown={() => setFire(true)}
        onPointerUp={() => setFire(false)}
        onPointerCancel={() => setFire(false)}
        onPointerLeave={() => setFire(false)}
      >
        FIRE
      </button>
    </div>
  );
}
