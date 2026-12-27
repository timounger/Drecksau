/**
 * What the player's hands are doing: keyboard, mouse with pointer lock, and
 * the touch controls, all folded into one set of numbers.
 *
 * @module
 * @remarks
 * The listeners only write down what happened; once per frame the game hook
 * reads {@link Controls} into the engine's input and clears the one-shot
 * wishes. Keyboard, mouse and touch write into the same fields, so the engine
 * never learns which device was used.
 */
import { WEAPON_IDS } from "@/games/toon-shooter/engine/weapons";
import type { InputFrame, WeaponId } from "@/games/toon-shooter/engine/types";

/** Everything the hands are doing right now. */
export type Controls = {
  /** Keys held, by `KeyboardEvent.code`. */
  readonly keys: Set<string>;
  /** Where the view looks, radians. */
  yaw: number;
  /** How far it looks down, radians. */
  pitch: number;
  fire: boolean;
  zoom: boolean;
  jump: boolean;
  reload: boolean;
  swap: boolean;
  cycle: number;
  select: WeaponId | null;
  /** The touch stick, -1 to 1 sideways. */
  stickX: number;
  /** The touch stick, -1 to 1 forwards. */
  stickZ: number;
  /** Whether a touch fire button is held. */
  touchFire: boolean;
};

/** How the listeners are told about the page around them. */
export type ControlOptions = {
  /** The canvas that takes the pointer lock. */
  readonly canvas: () => HTMLCanvasElement | null;
  /** Whether the mission runs and wants input. */
  readonly active: () => boolean;
  /** Mouse speed factor. */
  readonly sensitivity: () => number;
  /** Whether up and down are swapped. */
  readonly inverted: () => boolean;
  /** Pause or resume was asked for. */
  readonly onPause: () => void;
  /** The pointer lock was given up while playing. */
  readonly onUnlock: () => void;
};

/** Radians per pixel of mouse movement at sensitivity 1. */
const MOUSE_TURN = 0.0024;

/** Radians per second the arrow keys turn. */
const KEY_TURN = 2.4;

/** How far the view may look up. */
const PITCH_UP = -0.3;

/** How far it may look down. */
const PITCH_DOWN = 0.55;

/** The resting pitch: a little from above. */
export const PITCH_REST = 0.12;

/** Mouse button numbers. */
const LEFT_BUTTON = 0;
const RIGHT_BUTTON = 2;

/**
 * Fresh controls.
 *
 * @returns nothing held
 */
export function createControls(): Controls {
  return {
    keys: new Set(),
    yaw: 0,
    pitch: PITCH_REST,
    fire: false,
    zoom: false,
    jump: false,
    reload: false,
    swap: false,
    cycle: 0,
    select: null,
    stickX: 0,
    stickZ: 0,
    touchFire: false,
  };
}

/**
 * Listens to the keyboard and the mouse.
 *
 * @param controls - where to write
 * @param options - the page around
 * @returns a function that stops listening
 */
export function attachDesktop(
  controls: Controls,
  options: ControlOptions,
): () => void {
  const locked = () => {
    const canvas = options.canvas();
    return canvas !== null && document.pointerLockElement === canvas;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (options.active()) {
      const code = event.code;
      const digit = /^Digit([1-6])$/.exec(code);
      if (digit !== null) {
        controls.select = WEAPON_IDS[Number(digit[1]) - 1];
      }
      switch (code) {
        case "Space":
          controls.jump = !event.repeat || controls.jump;
          break;
        case "KeyR":
          controls.reload = true;
          break;
        case "KeyQ":
          controls.swap = true;
          break;
        case "KeyP":
          options.onPause();
          break;
        default:
          break;
      }
      controls.keys.add(code);
      // Keep the page from scrolling under the game.
      if (code === "Space" || code.startsWith("Arrow")) {
        event.preventDefault();
      }
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    controls.keys.delete(event.code);
  };
  const onMove = (event: MouseEvent) => {
    if (locked() && options.active()) {
      const speed = MOUSE_TURN * options.sensitivity();
      controls.yaw -= event.movementX * speed;
      const flip = options.inverted() ? -1 : 1;
      controls.pitch = clampPitch(
        controls.pitch + event.movementY * speed * flip,
      );
    }
  };
  const onDown = (event: MouseEvent) => {
    const canvas = options.canvas();
    if (canvas !== null && event.target === canvas && options.active()) {
      if (!locked()) {
        void Promise.resolve(canvas.requestPointerLock()).catch(
          () => undefined,
        );
      }
      if (event.button === LEFT_BUTTON) {
        controls.fire = true;
      } else if (event.button === RIGHT_BUTTON) {
        controls.zoom = true;
      }
    }
  };
  const onUp = (event: MouseEvent) => {
    if (event.button === LEFT_BUTTON) {
      controls.fire = false;
    } else if (event.button === RIGHT_BUTTON) {
      controls.zoom = false;
    }
  };
  const onWheel = (event: WheelEvent) => {
    if (locked() && options.active()) {
      controls.cycle = event.deltaY > 0 ? 1 : -1;
    }
  };
  const onLockChange = () => {
    if (!locked()) {
      controls.fire = false;
      controls.zoom = false;
      if (options.active()) {
        options.onUnlock();
      }
    }
  };
  const onMenu = (event: MouseEvent) => {
    if (event.target === options.canvas()) {
      event.preventDefault();
    }
  };
  const onBlur = () => {
    controls.keys.clear();
    controls.fire = false;
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mousedown", onDown);
  window.addEventListener("mouseup", onUp);
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("contextmenu", onMenu);
  window.addEventListener("blur", onBlur);
  document.addEventListener("pointerlockchange", onLockChange);
  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mousedown", onDown);
    window.removeEventListener("mouseup", onUp);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("contextmenu", onMenu);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("pointerlockchange", onLockChange);
  };
}

/**
 * Reads the controls into the engine's input for one frame, and clears the
 * one-shot wishes.
 *
 * @param controls - the hands
 * @param input - the engine's input, filled in place
 * @param dt - seconds since the last frame, for turning by keys
 */
export function readControls(
  controls: Controls,
  input: InputFrame,
  dt: number,
): void {
  const keys = controls.keys;
  const held = (a: string, b: string) => keys.has(a) || keys.has(b);
  let mx = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
  let mz =
    (held("KeyW", "ArrowUp") ? 1 : 0) - (held("KeyS", "ArrowDown") ? 1 : 0);
  if (mx === 0 && mz === 0) {
    mx = controls.stickX;
    mz = controls.stickZ;
  }
  const turn =
    (keys.has("ArrowLeft") ? 1 : 0) - (keys.has("ArrowRight") ? 1 : 0);
  controls.yaw += turn * KEY_TURN * dt;
  input.moveX = mx;
  input.moveZ = mz;
  input.yaw = controls.yaw;
  input.fire = controls.fire || controls.touchFire || keys.has("KeyF");
  input.sprint = held("ShiftLeft", "ShiftRight");
  input.jump = controls.jump;
  input.reload = controls.reload;
  input.swap = controls.swap;
  input.cycle = controls.cycle;
  input.select = controls.select;
  controls.jump = false;
  controls.reload = false;
  controls.swap = false;
  controls.cycle = 0;
  controls.select = null;
}

/**
 * Keeps the pitch within what the camera allows.
 *
 * @param pitch - wanted pitch
 * @returns the pitch within the limits
 */
export function clampPitch(pitch: number): number {
  return Math.max(PITCH_UP, Math.min(PITCH_DOWN, pitch));
}

/**
 * Lets go of everything held, for a pause.
 *
 * @param controls - the hands
 */
export function releaseAll(controls: Controls): void {
  controls.keys.clear();
  controls.fire = false;
  controls.zoom = false;
  controls.touchFire = false;
  controls.stickX = 0;
  controls.stickZ = 0;
}

/** The one-shot wishes the touch buttons can make. */
export type TouchWish = "jump" | "reload" | "cycle" | "zoom";

/**
 * A touch button was pressed.
 *
 * @param controls - the hands
 * @param wish - what it asks for
 */
export function touchPress(controls: Controls, wish: TouchWish): void {
  switch (wish) {
    case "jump":
      controls.jump = true;
      break;
    case "reload":
      controls.reload = true;
      break;
    case "cycle":
      controls.cycle = 1;
      break;
    default:
      controls.zoom = !controls.zoom;
      break;
  }
}

/**
 * The touch fire button went down or up.
 *
 * @param controls - the hands
 * @param held - whether it is held
 */
export function touchFire(controls: Controls, held: boolean): void {
  controls.touchFire = held;
}

/**
 * The touch stick moved.
 *
 * @param controls - the hands
 * @param x - sideways, -1 to 1
 * @param z - forwards, -1 to 1
 */
export function touchStick(controls: Controls, x: number, z: number): void {
  controls.stickX = x;
  controls.stickZ = z;
}

/**
 * The look-pad was wiped.
 *
 * @param controls - the hands
 * @param turn - radians to turn left
 * @param tilt - radians to look further down
 */
export function touchLook(
  controls: Controls,
  turn: number,
  tilt: number,
): void {
  controls.yaw += turn;
  controls.pitch = clampPitch(controls.pitch + tilt);
}
