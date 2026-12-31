/**
 * React wrapper that mounts the Phaser game into a canvas and renders the
 * HUD overlay. The game itself never touches React state except via the
 * Zustand stores, so the two layers stay decoupled.
 */
import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { GameScene } from "../game/engine";
import { isTouchDevice } from "../game/touchInput";
import { useGameStore } from "../stores/gameStore";
import { oceanStress, stressMutations } from "../game/climate";

/**
 * Renders the game canvas + HUD overlay.
 *
 * @example
 * ```tsx
 * <GameCanvas />
 * ```
 */
export function GameCanvas() {
  const parentRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (!parentRef.current || gameRef.current) return;
    const parent = parentRef.current;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      // Load images as HTMLImageElement instead of XHR+blob: Phaser's XHR
      // path decodes textures through blob: object URLs, which a strict CSP
      // (img-src without blob:) blocks and the renderer falls back to flat
      // procedural art. The image-element path loads same-origin URLs
      // directly and needs no CSP exception. `imageLoadType` is a valid
      // Phaser.Core.Config key (loader.imageLoadType, default "XHR"); the
      // GameConfig type definition omits it, hence the narrowing below.
      ...({ imageLoadType: "HTMLImageElement" } as object),
      width: parent.clientWidth || 800,
      height: parent.clientHeight || 600,
      backgroundColor: "#04080f",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: parent.clientWidth || 800,
        height: parent.clientHeight || 600,
        resizeInterval: 100,
      },
      scene: [GameScene],
    });
    gameRef.current = game;

    // Pause on blur to respect the spec (VAL-015 / blur rule).
    const onBlur = () => {
      const store = useGameStore.getState();
      if (store.phase === "playing") store.pause();
    };
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("blur", onBlur);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="scanlines relative h-dvh w-full bg-abyss-950" ref={parentRef}>
      <Hud />
    </div>
  );
}

/**
 * HUD overlay: reads the store with per-field selectors (no extra renders).
 */
export function Hud() {
  const life = useGameStore((s) => s.life);
  const maxLife = useGameStore((s) => s.maxLife);
  const ammo = useGameStore((s) => s.ammo);
  const score = useGameStore((s) => s.score);
  const wave = useGameStore((s) => s.wave);
  const mutations = useGameStore((s) => s.mutations);
  const [touch] = useState(isTouchDevice);

  const lifePct = Math.round((life / maxLife) * 100);
  const critical = lifePct <= 30;
  // Derived from the wave: restoring a saved run shows the right meter.
  const climate = oceanStress(wave);
  const stressExtra = stressMutations(wave);

  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col justify-between font-mono text-zinc-100"
      style={{
        padding:
          "calc(1rem + env(safe-area-inset-top, 0px)) calc(1rem + env(safe-area-inset-right, 0px)) calc(1rem + env(safe-area-inset-bottom, 0px)) calc(1rem + env(safe-area-inset-left, 0px))",
      }}
      data-testid="hud"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-bio-300/70">Health</p>
          {/* aria-live announces critical health changes to screen readers. */}
          <p
            aria-live={critical ? "assertive" : "off"}
            className={`text-3xl font-bold ${
              critical
                ? "text-sanguis-400 drop-shadow-[0_0_8px_rgba(255,77,109,0.6)]"
                : "text-zinc-100"
            }`}
          >
            {lifePct}%
          </p>
          <p className="text-xs text-bio-300/70">
            {life}/{maxLife} HP
            {critical ? " — critical" : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-widest text-bio-300/70">Score</p>
          <p className="text-2xl font-bold">{score}</p>
          <p className="text-xs text-bio-300/70">
            Wave {wave}
            {mutations > 0 ? (
              <>
                {" · "}
                {/* Mutation accent: sanguis when organisms have mutated. */}
                <span className="text-sanguis-400" data-testid="hud-mutations">
                  Mut {mutations}
                </span>
              </>
            ) : null}
          </p>
          {/* Ocean stress meter (REQ-047): text + values, never color-only. */}
          <p
            data-testid="hud-climate"
            aria-label={`Estrés oceánico: pH ${climate.ph.toFixed(1)}, anomalía térmica ${climate.tempAnomaly.toFixed(1)} grados Celsius`}
            className="text-xs text-bio-300/70"
          >
            pH {climate.ph.toFixed(1)} · +{climate.tempAnomaly.toFixed(1)} °C
          </p>
          {stressExtra > 0 && (
            <p data-testid="hud-stress-hint" className="text-xs text-sanguis-400">
              Mutación acelerada por oleada
            </p>
          )}
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-bio-300/70">Ammo</p>
          <p className="text-2xl font-bold">{ammo}</p>
        </div>
        {!touch && <p className="text-xs text-bio-300/50">WASD move · mouse turn · Space shoot</p>}
      </div>
      {/* Accessible crosshair: decorative, pinned to the exact screen center. */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2"
      >
        <span className="absolute top-0 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-bio-300/70" />
        <span className="absolute top-1/2 left-0 h-0.5 w-8 -translate-y-1/2 bg-bio-300/70" />
      </div>
    </div>
  );
}
