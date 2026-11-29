/**
 * Mouse, touch and wheel on the map: clicks, double-clicks, box
 * selection, right-click orders, dragging walls, edge scrolling, and on
 * touch screens tapping to select or order, dragging to pan and pinching
 * to zoom.
 *
 * @module
 * @remarks
 * Turns raw pointer events into a few intentions the game hook handles;
 * it knows nothing of the game itself.
 */

/** What the pointer means. */
export type PointerIntent =
  | {
      readonly type: "click";
      readonly x: number;
      readonly y: number;
      readonly shift: boolean;
      readonly double: boolean;
      /** True for a tap on a touch screen. */
      readonly touch: boolean;
    }
  | {
      readonly type: "box";
      readonly x0: number;
      readonly y0: number;
      readonly x1: number;
      readonly y1: number;
      readonly shift: boolean;
    }
  | {
      readonly type: "command";
      readonly x: number;
      readonly y: number;
      readonly shift: boolean;
    }
  | {
      readonly type: "drag";
      readonly x0: number;
      readonly y0: number;
      readonly x1: number;
      readonly y1: number;
      readonly done: boolean;
    }
  | { readonly type: "hover"; readonly x: number; readonly y: number }
  | { readonly type: "pan"; readonly dx: number; readonly dy: number }
  | { readonly type: "zoom"; readonly factor: number }
  | { readonly type: "rotate"; readonly dx: number; readonly done: boolean };

/** Callbacks and settings of the input. */
export type InputOptions = {
  readonly onIntent: (intent: PointerIntent) => void;
  /** True while a wall is being drawn: left drags draw instead of boxing. */
  readonly drawing: () => boolean;
  /** True when a tap on a touch screen should start a selection box. */
  readonly boxMode: () => boolean;
};

/** Pixels a press may move and still be a click. */
const CLICK_SLOP = 6;

/** Milliseconds between two clicks of a double-click. */
const DOUBLE_MS = 320;

/** Zoom per wheel notch. */
const WHEEL_ZOOM = 1.12;

/** Wheel delta of one notch. */
const WHEEL_NOTCH = 100;

/** Middle mouse button. */
const MIDDLE = 1;

/** Right mouse button. */
const RIGHT = 2;

/**
 * Listens to an element.
 *
 * @param element - the map element
 * @param options - what to call
 * @returns a function that stops listening
 */
export function attachInput(
  element: HTMLElement,
  options: InputOptions,
): () => void {
  let down: {
    x: number;
    y: number;
    button: number;
    shift: boolean;
    touch: boolean;
  } | null = null;
  let moved = false;
  let lastClick = 0;
  // A middle-button or Alt drag turns the camera instead of selecting.
  let turning: { x: number } | null = null;
  const touches = new Map<number, { x: number; y: number }>();
  let pinch = 0;

  const local = (event: PointerEvent | WheelEvent | MouseEvent) => {
    const rect = element.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onDown = (event: PointerEvent) => {
    const p = local(event);
    const touch = event.pointerType === "touch";
    if (touch) {
      touches.set(event.pointerId, p);
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
        down = null;
      }
    }
    if (
      !touch &&
      (event.button === MIDDLE || (event.button === 0 && event.altKey))
    ) {
      turning = { x: p.x };
      event.preventDefault();
    } else if (!touch || touches.size === 1) {
      down = {
        x: p.x,
        y: p.y,
        button: event.button,
        shift: event.shiftKey,
        touch,
      };
      moved = false;
    }
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      // A pointer the browser no longer tracks cannot be captured; it ends soon.
    }
  };

  const onMove = (event: PointerEvent) => {
    const p = local(event);
    if (turning !== null) {
      options.onIntent({ type: "rotate", dx: p.x - turning.x, done: false });
      turning.x = p.x;
    }
    if (event.pointerType === "touch" && touches.has(event.pointerId)) {
      const before = touches.get(event.pointerId) ?? p;
      touches.set(event.pointerId, p);
      if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && distance > 0) {
          options.onIntent({ type: "zoom", factor: pinch / distance });
        }
        pinch = distance;
      } else if (down !== null && !options.boxMode() && !options.drawing()) {
        if (Math.hypot(p.x - down.x, p.y - down.y) > CLICK_SLOP) {
          moved = true;
        }
        if (moved) {
          options.onIntent({
            type: "pan",
            dx: p.x - before.x,
            dy: p.y - before.y,
          });
        }
      }
    }
    if (
      down !== null &&
      !down.touch &&
      Math.hypot(p.x - down.x, p.y - down.y) > CLICK_SLOP
    ) {
      moved = true;
    }
    if (
      down !== null &&
      moved &&
      (!down.touch || options.boxMode() || options.drawing()) &&
      down.button === 0
    ) {
      options.onIntent({
        type: "drag",
        x0: down.x,
        y0: down.y,
        x1: p.x,
        y1: p.y,
        done: false,
      });
    }
    if (down === null || down.button !== 0) {
      options.onIntent({ type: "hover", x: p.x, y: p.y });
    } else if (options.drawing()) {
      options.onIntent({ type: "hover", x: p.x, y: p.y });
    }
  };

  const onUp = (event: PointerEvent) => {
    const p = local(event);
    const touch = event.pointerType === "touch";
    if (touch) {
      touches.delete(event.pointerId);
    }
    if (turning !== null) {
      turning = null;
      options.onIntent({ type: "rotate", dx: 0, done: true });
    }
    if (down !== null) {
      const start = down;
      down = null;
      const shift = start.shift || event.shiftKey;
      if (start.button === RIGHT) {
        if (!moved) {
          options.onIntent({ type: "command", x: p.x, y: p.y, shift });
        }
      } else if (
        moved &&
        (!start.touch || options.boxMode() || options.drawing())
      ) {
        options.onIntent({
          type: "drag",
          x0: start.x,
          y0: start.y,
          x1: p.x,
          y1: p.y,
          done: true,
        });
        if (!options.drawing()) {
          options.onIntent({
            type: "box",
            x0: start.x,
            y0: start.y,
            x1: p.x,
            y1: p.y,
            shift,
          });
        }
      } else if (!moved) {
        const now = performance.now();
        const double = now - lastClick < DOUBLE_MS;
        lastClick = now;
        options.onIntent({
          type: "click",
          x: p.x,
          y: p.y,
          shift,
          double,
          touch: start.touch,
        });
      }
    }
    if (touches.size < 2) {
      pinch = 0;
    }
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    options.onIntent({
      type: "zoom",
      factor: WHEEL_ZOOM ** (event.deltaY / WHEEL_NOTCH),
    });
  };

  const onMenu = (event: MouseEvent) => event.preventDefault();

  element.addEventListener("pointerdown", onDown);
  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerup", onUp);
  element.addEventListener("pointercancel", onUp);
  element.addEventListener("wheel", onWheel, { passive: false });
  element.addEventListener("contextmenu", onMenu);
  return () => {
    element.removeEventListener("pointerdown", onDown);
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerup", onUp);
    element.removeEventListener("pointercancel", onUp);
    element.removeEventListener("wheel", onWheel);
    element.removeEventListener("contextmenu", onMenu);
  };
}
