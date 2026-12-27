/**
 * The HUD over the 3D view: health, weapon and ammo, enemies left, the
 * objective, the key, the crosshair with its hit marker, and the red flash
 * when the soldier is hit.
 *
 * @module
 */
"use client";

import type { ReactElement, RefObject } from "react";
import { WEAPONS, WEAPON_IDS } from "@/games/toon-shooter/engine/weapons";
import type { Hud, Toast } from "@/games/toon-shooter/hooks/use-toon-shooter";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";

/** Health below which the bar turns red. */
const LOW_HEALTH = 35;

/** How much the crosshair closes up while aiming down the sights. */
const ZOOM_SPREAD = 0.6;

/** A whole, in percent. */
const PERCENT = 100;

/** Seconds per minute, for the clock. */
const MINUTE = 60;

/** Digits of the seconds on the clock. */
const SECOND_DIGITS = 2;

/** Props of {@link ShooterHud}. */
export type ShooterHudProps = {
  readonly hud: Hud;
  readonly toast: Toast | null;
  /** The crosshair, moved every frame by the hook. */
  readonly crosshairRef: RefObject<HTMLDivElement | null>;
};

/**
 * Renders the HUD.
 *
 * @param props - the numbers and the crosshair
 * @returns the HUD layer
 */
export function ShooterHud({
  hud,
  toast,
  crosshairRef,
}: ShooterHudProps): ReactElement {
  const spec = WEAPONS[hud.weapon];
  return (
    <div className="pointer-events-none absolute inset-0 select-none text-white">
      {/* Red flash when hit: re-mounted by its key, so it plays each time. */}
      {hud.hurts > 0 && (
        <div
          key={`hurt-${hud.hurts}`}
          className="ts-hurt absolute inset-0"
          style={{
            boxShadow: "inset 0 0 120px 40px rgba(220, 30, 30, 0.75)",
          }}
        />
      )}
      {hud.scoped && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, transparent 0 28%, rgba(0,0,0,0.92) 29%)",
          }}
        />
      )}
      <div
        ref={crosshairRef}
        data-testid="ts-crosshair"
        className="absolute h-0 w-0"
        style={{ left: "50%", top: "50%" }}
      >
        <Crosshair spread={hud.zoom ? ZOOM_SPREAD : 1} />
        {hud.hits > 0 && (
          <div
            key={`hit-${hud.hits}`}
            className="ts-hit absolute -left-3 -top-3 h-6 w-6"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6">
              <path
                d="M3 3 L8 8 M21 3 L16 8 M3 21 L8 16 M21 21 L16 16"
                stroke="#ffef7a"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>

      <div className="absolute left-3 top-3 flex flex-col gap-1.5">
        <div className="rounded-lg bg-black/45 px-3 py-1.5 text-sm font-semibold drop-shadow">
          {hud.objective}
        </div>
        <div className="flex gap-1.5">
          <span
            data-testid="ts-enemies"
            className="rounded-lg bg-black/45 px-3 py-1 text-sm"
          >
            {T.enemiesLeft(hud.enemiesLeft)}
          </span>
          <span className="rounded-lg bg-black/45 px-3 py-1 text-sm tabular-nums">
            {clock(hud.time)}
          </span>
          {hud.hasKey && (
            <span className="rounded-lg bg-amber-500/80 px-3 py-1 text-sm font-semibold">
              {"\u{1F511}"} {T.hasKey}
            </span>
          )}
        </div>
      </div>

      {toast !== null && (
        <div
          key={toast.id}
          className="absolute left-1/2 top-[22%] -translate-x-1/2 rounded-xl bg-black/55 px-4 py-2 text-lg font-bold drop-shadow"
        >
          {toast.text}
        </div>
      )}

      <div className="absolute bottom-3 left-3 w-48 sm:w-60">
        <div className="mb-1 flex justify-between text-xs font-semibold drop-shadow">
          <span>{T.health}</span>
          <span data-testid="ts-health" className="tabular-nums">
            {hud.hp}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-black/50">
          <div
            className={`h-full rounded-full transition-[width] ${
              hud.hp < LOW_HEALTH ? "bg-red-500" : "bg-emerald-400"
            }`}
            style={{ width: `${hud.hp}%` }}
          />
        </div>
      </div>

      <div className="absolute bottom-3 right-3 flex flex-col items-end gap-1">
        <div className="flex gap-1">
          {WEAPON_IDS.map((id, index) => (
            <span
              key={id}
              className={`rounded px-1.5 text-xs font-bold ${
                id === hud.weapon
                  ? "bg-amber-400 text-black"
                  : hud.owned[index]
                    ? "bg-black/50"
                    : "bg-black/20 text-white/30"
              }`}
            >
              {index + 1}
            </span>
          ))}
        </div>
        <div className="rounded-lg bg-black/45 px-3 py-1.5 text-right">
          <div className="text-xs drop-shadow">{spec.name}</div>
          <div
            data-testid="ts-ammo"
            className="text-2xl font-bold tabular-nums drop-shadow"
          >
            {hud.mag}
            <span className="text-base text-white/70"> / {hud.reserve}</span>
          </div>
          {hud.reload !== null && (
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full bg-amber-300"
                style={{ width: `${Math.round(hud.reload * PERCENT)}%` }}
              />
            </div>
          )}
        </div>
      </div>
      <style>{HUD_CSS}</style>
    </div>
  );
}

/** The four ticks of the crosshair, spread by how steady the aim is. */
function Crosshair({ spread }: { readonly spread: number }): ReactElement {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- pixel sizes of the
     crosshair's ticks */
  const gap = 5 * spread;
  const tick = 7;
  const lines = [
    { x1: 0, y1: -gap, x2: 0, y2: -gap - tick },
    { x1: 0, y1: gap, x2: 0, y2: gap + tick },
    { x1: -gap, y1: 0, x2: -gap - tick, y2: 0 },
    { x1: gap, y1: 0, x2: gap + tick, y2: 0 },
  ];
  /* eslint-enable @typescript-eslint/no-magic-numbers */
  return (
    <svg
      viewBox="-16 -16 32 32"
      className="absolute -left-4 -top-4 h-8 w-8 overflow-visible"
    >
      {lines.map((line, index) => (
        <line
          key={index}
          {...line}
          stroke="black"
          strokeOpacity="0.5"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
      {lines.map((line, index) => (
        <line
          key={`w${index}`}
          {...line}
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ))}
      <circle r="1.2" fill="white" />
    </svg>
  );
}

/**
 * Seconds as a clock.
 *
 * @param seconds - time played
 * @returns minutes and seconds, e.g. "3:07"
 */
export function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / MINUTE);
  const rest = String(whole % MINUTE).padStart(SECOND_DIGITS, "0");
  return `${minutes}:${rest}`;
}

/** The two short animations of the HUD. */
const HUD_CSS = `
.ts-hurt { animation: ts-hurt 0.5s ease-out forwards; }
@keyframes ts-hurt { from { opacity: 1; } to { opacity: 0; } }
.ts-hit { animation: ts-hit 0.25s ease-out forwards; }
@keyframes ts-hit { from { opacity: 1; transform: scale(0.7); } to { opacity: 0; transform: scale(1.3); } }
`;
