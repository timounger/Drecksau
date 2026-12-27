/**
 * Touch controls for phones and tablets: a stick under the left thumb, a
 * look-pad under the right one, and buttons to fire, reload, switch, jump and
 * aim.
 *
 * @module
 * @remarks
 * The controls only write into the shared {@link Controls}; the game hook
 * reads them once a frame like the keyboard and the mouse. The stick appears
 * wherever the left thumb lands, so there is no fixed spot to hit.
 */
"use client";

import {
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  touchFire,
  touchLook,
  touchPress,
  touchStick,
  type Controls,
} from "@/games/toon-shooter/hooks/controls";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";

/** How far the stick's knob may travel, in pixels. */
const STICK_RANGE = 48;

/** Radians the view turns per pixel of wiping. */
const LOOK_TURN = 0.006;

/** Props of {@link TouchControls}. */
export type TouchControlsProps = {
  readonly controls: Controls;
  readonly onPause: () => void;
};

/**
 * Renders the touch layer.
 *
 * @param props - where to write, and how to pause
 * @returns the layer
 */
export function TouchControls({
  controls,
  onPause,
}: TouchControlsProps): ReactElement {
  const [stick, setStick] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const stickId = useRef<number | null>(null);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);

  const onStickDown = (event: PointerEvent<HTMLDivElement>) => {
    if (stickId.current === null) {
      stickId.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      setStick({ x: event.clientX, y: event.clientY, dx: 0, dy: 0 });
    }
  };
  const onStickMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId === stickId.current && stick !== null) {
      let dx = event.clientX - stick.x;
      let dy = event.clientY - stick.y;
      const length = Math.hypot(dx, dy);
      if (length > STICK_RANGE) {
        dx = (dx / length) * STICK_RANGE;
        dy = (dy / length) * STICK_RANGE;
      }
      touchStick(controls, dx / STICK_RANGE, -dy / STICK_RANGE);
      setStick({ ...stick, dx, dy });
    }
  };
  const onStickUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId === stickId.current) {
      stickId.current = null;
      touchStick(controls, 0, 0);
      setStick(null);
    }
  };
  const onLookDown = (event: PointerEvent<HTMLDivElement>) => {
    if (look.current === null) {
      look.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };
  const onLookMove = (event: PointerEvent<HTMLDivElement>) => {
    const at = look.current;
    if (at !== null && event.pointerId === at.id) {
      touchLook(
        controls,
        -(event.clientX - at.x) * LOOK_TURN,
        (event.clientY - at.y) * LOOK_TURN,
      );
      look.current = { id: at.id, x: event.clientX, y: event.clientY };
    }
  };
  const onLookUp = (event: PointerEvent<HTMLDivElement>) => {
    if (look.current !== null && event.pointerId === look.current.id) {
      look.current = null;
    }
  };

  return (
    <div className="absolute inset-0 touch-none select-none">
      <div
        className="absolute bottom-0 left-0 top-16 w-1/2"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
      />
      <div
        className="absolute bottom-0 right-0 top-16 w-1/2"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      />
      {stick !== null && (
        <div
          className="pointer-events-none fixed h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60 bg-white/10"
          style={{ left: stick.x, top: stick.y }}
        >
          <div
            className="absolute left-1/2 top-1/2 h-10 w-10 rounded-full bg-white/60"
            style={{
              transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))`,
            }}
          />
        </div>
      )}
      <div className="absolute bottom-24 right-3 flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <PadButton
            label={T.touchAim}
            onDown={() => touchPress(controls, "zoom")}
          />
          <PadButton
            label={T.touchJump}
            onDown={() => touchPress(controls, "jump")}
          />
        </div>
        <div className="flex gap-2">
          <PadButton
            label={T.touchWeapon}
            onDown={() => touchPress(controls, "cycle")}
          />
          <PadButton
            label={T.touchReload}
            onDown={() => touchPress(controls, "reload")}
          />
          <PadButton
            label={T.touchFire}
            big
            onDown={() => touchFire(controls, true)}
            onUp={() => touchFire(controls, false)}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={onPause}
        className="absolute right-3 top-3 rounded-lg bg-black/50 px-3 py-1.5 text-sm font-semibold text-white"
      >
        {T.pause}
      </button>
    </div>
  );
}

/** One round button of the touch pad. */
function PadButton({
  label,
  onDown,
  onUp,
  big = false,
}: {
  readonly label: ReactNode;
  readonly onDown: () => void;
  readonly onUp?: () => void;
  readonly big?: boolean;
}): ReactElement {
  return (
    <button
      type="button"
      onPointerDown={(event) => {
        event.stopPropagation();
        onDown();
      }}
      onPointerUp={() => onUp?.()}
      onPointerCancel={() => onUp?.()}
      onPointerLeave={() => onUp?.()}
      className={`rounded-full border-2 border-white/60 bg-black/40 font-bold text-white active:bg-white/30 ${
        big ? "h-20 w-20 text-sm" : "h-14 w-14 text-xs"
      }`}
    >
      {label}
    </button>
  );
}
