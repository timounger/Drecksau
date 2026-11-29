/**
 * The living arena: the animation loop, the replay of every throw in 3D, the
 * camera, and the aiming by drag, finger and keyboard.
 *
 * @module
 * @remarks
 * The match itself is handed in from outside - the local hook or the online
 * room - and only ever changes there. This hook watches it: whenever a new
 * throw appears in it, the throw is traced again with the very engine that
 * decided it, and played back step by step - the flight, the hit, the push,
 * the slide and the fall - against the real clock, so it looks the same at 30
 * and at 144 frames a second. The HUD shows the numbers of the moment: the
 * target's weakness grows the instant the throw lands, not before. Only once
 * everything has come to rest does the hook report the throw as settled,
 * which is what the computer and the hand-over between two players wait for.
 *
 * **Aiming** works like a slingshot: press anywhere on the field, pull back
 * away from the opponent, and let go. The direction of the pull is the angle,
 * its length the power; the arrow and the dotted path show both while
 * pulling. A tap without a pull throws nothing. On the keyboard the arrows set
 * the angle (up/down) and the power (left/right), holding the space bar swings
 * the power up and down and letting go throws, Enter throws as set and S
 * switches the special on or off.
 */
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import {
  PLATFORM_DEPTH,
  PLATFORM_HEIGHT,
  backEdgeX,
  worldX,
} from "@/games/wurfduell/engine/arena";
import {
  characterById,
  itemFor,
  specialOf,
} from "@/games/wurfduell/engine/characters";
import {
  MAX_WEAKNESS,
  snapshotOf,
  specialReady,
  throwSetup,
  traceOf,
} from "@/games/wurfduell/engine/game";
import {
  ANGLE_MAX,
  ANGLE_MIN,
  HOP_DISTANCE,
  STEPS_PER_SECOND,
  previewPath,
  type ThrowTrace,
} from "@/games/wurfduell/engine/physics";
import type {
  DuelGame,
  GuardKind,
  ThrowInput,
  ThrowRecord,
} from "@/games/wurfduell/engine/types";
import type { SoundPlayer } from "@/games/wurfduell/audio/sounds";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import type { PoseKind } from "@/games/wurfduell/render3d/fighters";
import type { QualityChoice } from "@/games/wurfduell/render3d/quality";
import type {
  FighterFrame,
  Shot,
  ViewStats,
  WurfView,
} from "@/games/wurfduell/render3d/view";
import type { CameraMode } from "@/games/wurfduell/settings/preferences";

/** What the arena needs from its owner. */
export type ArenaOptions = {
  readonly game: DuelGame;
  /** The seats this screen throws for: none, one, or both at a shared device. */
  readonly controlSeats: readonly number[];
  /** Called with a finished throw; the owner applies or sends it. */
  readonly onThrow: (input: ThrowInput) => void;
  readonly sound: SoundPlayer;
  /** Whether the camera follows the throw or shows the whole field. */
  readonly cameraMode: CameraMode;
  /** Whether the dotted start of the arc is shown while aiming. */
  readonly aimDots: boolean;
  /** How much the 3D view draws. */
  readonly quality: QualityChoice;
  /**
   * Whether two players share this device: then every turn waits behind a
   * hand-over prompt until the player on turn confirms it.
   */
  readonly handover: boolean;
};

/** One fighter's numbers as the HUD shows them right now. */
export type HudFighter = {
  readonly weakness: number;
  readonly meter: number;
  readonly ready: boolean;
  readonly guard: GuardKind | null;
  readonly iced: boolean;
  readonly shaky: boolean;
  readonly roundWins: number;
  /** How close to the back edge, 0 to 1. */
  readonly danger: number;
};

/** What the HUD shows right now. */
export type HudState = {
  readonly fighters: readonly HudFighter[];
  /** Whether a throw is being played back. */
  readonly flying: boolean;
  /** A big word over the field ("Runde 2"), or null. */
  readonly banner: string | null;
  /** The round, the throw of the round and the wind shown. */
  readonly round: number;
  readonly turnNumber: number;
  readonly wind: number;
};

/** What the arena hands back to the screen around it. */
export type Arena = {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The aimed angle, in degrees. */
  readonly angle: number;
  /** The aimed power, 0 to 1. */
  readonly power: number;
  /** Whether the special goes with the next throw. */
  readonly special: boolean;
  /** Switches the special for the next throw on or off. */
  readonly toggleSpecial: () => void;
  /** Whether this screen may throw right now. */
  readonly canAim: boolean;
  /** Whether a pull or a keyboard swing is under way. */
  readonly pulling: boolean;
  /** The id of the last throw whose animation has finished. */
  readonly settledId: number;
  readonly hud: HudState;
  /** Whether WebGL could not be started. */
  readonly noGl: boolean;
  /** Whether the device waits to be handed to the player on turn. */
  readonly waitingHand: boolean;
  /** The player on turn has the device: the controls open. */
  readonly takeHand: () => void;
  readonly pointer: {
    readonly onPointerDown: (
      event: ReactPointerEvent<HTMLCanvasElement>,
    ) => void;
    readonly onPointerMove: (
      event: ReactPointerEvent<HTMLCanvasElement>,
    ) => void;
    readonly onPointerUp: () => void;
    readonly onPointerCancel: () => void;
  };
};

/** How long the arm winds up before the thing leaves the hand. */
const RELEASE_DELAY = 0.22;

/** Where the angle and the power start before anybody has touched them. */
const START_ANGLE = 35;
const START_POWER = 0.6;

/** The weakest pull that still throws; anything less was a tap. */
const MIN_POWER = 0.05;

/** How long the space bar takes to swing the power from empty to full. */
const SWING_SECONDS = 1.2;

/** How long the field rests after a throw, and after a fall. */
const REST_SECONDS = 0.7;
const FALL_REST_SECONDS = 1.3;
/** How long the round banner shows before the next round. */
const BANNER_SECONDS = 1.9;

/** How long a throw or a hit pose plays before standing again. */
const POSE_SECONDS = 1.1;

/** Above this the target counts as sliding (m/s), for the dust and the pose. */
const SLIDE_SPEED = 0.25;

/** How much of the arc the aiming help shows. */
const PREVIEW_SHARE = 0.38;

/** The pull, in CSS pixels, that means full power - within these bounds. */
const PULL_SHARE = 0.32;
const PULL_MIN = 110;
const PULL_MAX = 280;

/** Keyboard steps: angle in degrees and power, fine and with Shift. */
const ANGLE_STEP = 1;
const ANGLE_STEP_BIG = 5;
const POWER_STEP = 0.02;
const POWER_STEP_BIG = 0.1;

/** Rounding of what is sent, so the wire carries short numbers. */
const ANGLE_PRECISION = 10;
const POWER_PRECISION = 1000;

/** Longest frame step the effects take, so a hidden tab does not explode. */
const MAX_FRAME_SECONDS = 0.05;

/** The camera boxes. */
const FIELD_MARGIN = 0.8;
const VIEW_BELOW = 1.3;
const VIEW_ABOVE = 3.6;
const FOLLOW_HALF = 7;
const TARGET_HALF = 4.5;
const CAMERA_CALM = 2.4;
const CAMERA_FOLLOW = 3.4;

/** Where the words pop up above the feet. */
const POPUP_HEIGHT = 2.3;
const POPUP_LINE = 0.5;

/** How dusty a slide is, puffs per second. */
const DUST_RATE = 22;

/** Colours of the words. */
const WEAKEN_COLOR = "#fca5a5";
const HEAD_COLOR = "#fde047";
const SPECIAL_COLOR = "#c4b5fd";
const DODGE_COLOR = "#7dd3fc";
const FALL_COLOR = "#f87171";

/** Milliseconds in a second; degrees in half a turn; a whole in per cent. */
const MS_PER_SECOND = 1000;
const HALF_TURN_DEGREES = 180;
const PERCENT = 100;

/** A throw being played back. */
type Replay = {
  readonly record: ThrowRecord;
  readonly trace: ThrowTrace;
  /** When the thing leaves the hand, on the view's clock. */
  readonly release: number;
  /** Whether the game was already in a new round when this was decided. */
  readonly roundChanged: boolean;
  impactShown: boolean;
  dodgeShown: boolean;
  fallShown: boolean;
  landShown: boolean;
  releaseShown: boolean;
  /** When everything has come to rest, once known. */
  restAt: number | null;
  /** When the next round's banner ends, for a fall that is not the last. */
  bannerUntil: number | null;
  dust: number;
};

/** One fighter's pose, as remembered between frames. */
type PoseMemory = { kind: PoseKind; since: number };

/** Everything the loop keeps between frames. */
type ViewState = {
  replay: Replay | null;
  poses: PoseMemory[];
  seenId: number;
  match: string;
  overShown: boolean;
  previewKey: string;
  preview: readonly number[];
  /** Swing of the space bar: when it started, or null. */
  swingStart: number | null;
  hudKey: string;
  /** Where the one who fell off lies, once the match is over. */
  fallen: { readonly seat: number; readonly x: number } | null;
};

/** What the loop needs from React, refreshed after every render. */
type Latest = {
  options: ArenaOptions;
  angle: number;
  power: number;
  special: boolean;
  canAim: boolean;
  pulling: boolean;
  clock: number;
};

/**
 * Runs the arena.
 *
 * @param options - the match and what may be done with it here
 * @returns the canvas ref, the aim, the HUD numbers and the input handlers
 */
export function useArena(options: ArenaOptions): Arena {
  const { game, controlSeats } = options;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<WurfView | null>(null);
  const currentId = game.lastThrow?.id ?? 0;
  const [settledId, setSettledId] = useState(currentId);
  const [angle, setAngle] = useState(START_ANGLE);
  const [power, setPower] = useState(START_POWER);
  const [special, setSpecial] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [sentFor, setSentFor] = useState<number | null>(null);
  const [noGl, setNoGl] = useState(false);
  const [handedFor, setHandedFor] = useState<string | null>(null);
  const [hud, setHud] = useState<HudState>(() => hudOf(null, game, 0));
  const view = useRef<ViewState>(freshView(game, currentId));
  const pull = useRef<{ x: number; y: number; reach: number } | null>(null);
  const fps = useRef({ frames: 0, since: 0, value: 0 });
  const latest = useRef<Latest>({
    options,
    angle,
    power,
    special,
    canAim: false,
    pulling: false,
    clock: 0,
  });

  const handKey = `${game.seed}-${game.table}-${currentId}`;
  const waitingHand =
    options.handover &&
    game.phase === "throw" &&
    settledId === currentId &&
    handedFor !== handKey;
  const canAim =
    game.phase === "throw" &&
    controlSeats.includes(game.turn) &&
    settledId === currentId &&
    sentFor !== currentId &&
    !waitingHand;

  useEffect(() => {
    latest.current = {
      ...latest.current,
      options,
      angle,
      power,
      special,
      canAim,
      pulling,
    };
  });

  // A fresh turn starts with the special off and nothing being pulled.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- resetting the controls when a turn begins */
    setSpecial(false);
    setPulling(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    pull.current = null;
    view.current.swingStart = null;
  }, [currentId, game.round, game.table]);

  // The little "your turn" chime.
  useEffect(() => {
    if (canAim) {
      latest.current.options.sound.play("turn");
    }
  }, [canAim]);

  // A new throw, or a new match, appearing in the state.
  const record = game.lastThrow;
  const matchKey = `${game.seed}-${game.table}`;
  useEffect(() => {
    const state = view.current;
    const now = latest.current.clock;
    if (matchKey !== state.match) {
      view.current = freshView(game, currentId);
      viewRef.current?.clean();
      setSettledId(currentId);
    } else if (record !== null && record.id > state.seenId) {
      state.seenId = record.id;
      state.replay = startReplay(game, record, now);
      state.poses[record.by] = { kind: "throw", since: now };
      if (record.input.special) {
        announceSpecial(viewRef.current, game, record, latest.current.options);
      }
    }
    // Only a new throw or a new match restarts anything here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, matchKey]);

  // The 3D view: loaded on demand, rebuilt for a new light or quality, and
  // freed with the GPU memory when the arena goes.
  const scenery = game.scenery;
  const quality = options.quality;
  useEffect(() => {
    let dropped = false;
    const canvas = canvasRef.current;
    if (canvas !== null) {
      Promise.all([
        import("@/games/wurfduell/render3d/view"),
        import("@/games/wurfduell/render3d/quality"),
      ])
        .then(([{ createWurfView }, { pickQuality }]) => {
          if (!dropped) {
            const made = createWurfView(canvas, scenery, pickQuality(quality));
            viewRef.current = made;
            setNoGl(made === null);
          }
        })
        .catch(() => {
          if (!dropped) {
            setNoGl(true);
          }
        });
    }
    return () => {
      dropped = true;
      viewRef.current?.dispose();
      viewRef.current = null;
    };
  }, [scenery, quality]);

  // The animation loop.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const origin = last;
    const tick = (time: number) => {
      const dt = Math.min(MAX_FRAME_SECONDS, (time - last) / MS_PER_SECOND);
      last = time;
      const clock = (time - origin) / MS_PER_SECOND;
      latest.current.clock = clock;
      countFrame(fps.current, clock);
      const state = view.current;
      const now = latest.current;
      swingPower(state, now, clock, setPower);
      const settled = advance(state, now.options, viewRef.current, clock, dt);
      if (settled !== null) {
        setSettledId(settled);
      }
      const shown = hudOf(state.replay, now.options.game, clock);
      const key = JSON.stringify(shown);
      if (key !== state.hudKey) {
        state.hudKey = key;
        setHud(shown);
      }
      viewRef.current?.render(frameOf(state, now, clock, dt));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const throwNow = useCallback((asked: number) => {
    const now = latest.current;
    if (now.canAim && asked >= MIN_POWER) {
      setSentFor(now.options.game.lastThrow?.id ?? 0);
      now.canAim = false;
      now.options.onThrow({
        angle: Math.round(now.angle * ANGLE_PRECISION) / ANGLE_PRECISION,
        power:
          Math.round(Math.min(1, asked) * POWER_PRECISION) / POWER_PRECISION,
        special: now.special,
      });
    }
  }, []);

  const toggleSpecial = useCallback(() => {
    const { options: current, canAim: may } = latest.current;
    if (may && specialReady(current.game, current.game.turn)) {
      current.sound.play("pick");
      setSpecial((on) => !on);
    }
  }, []);

  useKeyboard(
    canAim,
    setAngle,
    setPower,
    toggleSpecial,
    throwNow,
    view,
    latest,
  );

  const pointer = {
    onPointerDown: (event: ReactPointerEvent<HTMLCanvasElement>) => {
      options.sound.resume();
      if (canAim) {
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.setPointerCapture(event.pointerId);
        pull.current = {
          x: event.clientX,
          y: event.clientY,
          reach: Math.min(
            PULL_MAX,
            Math.max(PULL_MIN, Math.min(box.width, box.height) * PULL_SHARE),
          ),
        };
        setPulling(true);
        setPower(0);
        latest.current.power = 0;
      }
    },
    onPointerMove: (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const from = pull.current;
      if (from !== null && canAim) {
        const way = game.turn === 0 ? 1 : -1;
        const dx = (from.x - event.clientX) * way;
        const dy = event.clientY - from.y;
        const reach = Math.hypot(dx, dy);
        const degrees = (Math.atan2(dy, dx) * HALF_TURN_DEGREES) / Math.PI;
        if (reach > 2) {
          const next = Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, degrees));
          setAngle(next);
          latest.current.angle = next;
        }
        const strength = Math.min(1, reach / from.reach);
        setPower(strength);
        latest.current.power = strength;
      }
    },
    onPointerUp: () => {
      if (pull.current !== null) {
        pull.current = null;
        setPulling(false);
        throwNow(latest.current.power);
      }
    },
    onPointerCancel: () => {
      pull.current = null;
      setPulling(false);
    },
  };

  // A handle for the browser scripts that check the game. Development only.
  useEffect(() => {
    const debug = process.env.NODE_ENV !== "production";
    if (debug) {
      Object.assign(window, {
        wurfArena: {
          fps: () => fps.current.value,
          stats: (): ViewStats | null => viewRef.current?.stats() ?? null,
          canAim: () => latest.current.canAim,
          aim: (a: number, p: number, s: boolean) => {
            latest.current.angle = a;
            latest.current.special = s;
            throwNow(p);
          },
        },
      });
    }
    return () => {
      if (debug) {
        Reflect.deleteProperty(window, "wurfArena");
      }
    };
  }, [throwNow]);

  const takeHand = () => {
    options.sound.resume();
    setHandedFor(handKey);
  };

  return {
    canvasRef,
    waitingHand,
    takeHand,
    angle,
    power,
    special,
    toggleSpecial,
    canAim,
    pulling,
    settledId,
    hud,
    noGl,
    pointer,
  };
}

/**
 * The power the space bar shows after being held for a while.
 *
 * @param start - when the press began, in seconds
 * @param now - the moment asked about, in seconds
 * @returns 0 to 1, rising to full and falling back again
 */
export function swingAt(start: number, now: number): number {
  const phase = ((now - start) / SWING_SECONDS) % 2;
  return phase <= 1 ? phase : 2 - phase;
}

/* eslint-disable @typescript-eslint/no-magic-numbers -- the playback's
   small tuning values: heights in metres, shares and timings in seconds */

/** Counts frames for the frame rate the debug handle reports. */
function countFrame(
  meter: { frames: number; since: number; value: number },
  clock: number,
): void {
  meter.frames += 1;
  if (clock - meter.since >= 1) {
    meter.value = meter.frames / (clock - meter.since);
    meter.frames = 0;
    meter.since = clock;
  }
}

/** Moves the keyboard's swinging power on. */
function swingPower(
  state: ViewState,
  now: Latest,
  clock: number,
  setPower: (power: number) => void,
): void {
  if (state.swingStart !== null && now.canAim) {
    const value = swingAt(state.swingStart, clock);
    now.power = value;
    setPower(value);
  }
}

/** The arrow keys, the space bar, Enter and S. */
function useKeyboard(
  canAim: boolean,
  setAngle: (change: (angle: number) => number) => void,
  setPower: (change: (power: number) => number) => void,
  toggleSpecial: () => void,
  throwNow: (power: number) => void,
  view: RefObject<ViewState>,
  latest: RefObject<Latest>,
): void {
  useEffect(() => {
    const typing = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      return (
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      );
    };
    const onDown = (event: KeyboardEvent) => {
      const big = event.shiftKey;
      const handled = canAim && !typing(event);
      if (handled) {
        switch (event.key) {
          case "ArrowUp":
            setAngle((a) =>
              Math.min(ANGLE_MAX, a + (big ? ANGLE_STEP_BIG : ANGLE_STEP)),
            );
            break;
          case "ArrowDown":
            setAngle((a) =>
              Math.max(ANGLE_MIN, a - (big ? ANGLE_STEP_BIG : ANGLE_STEP)),
            );
            break;
          case "ArrowRight":
            setPower((p) =>
              Math.min(1, p + (big ? POWER_STEP_BIG : POWER_STEP)),
            );
            break;
          case "ArrowLeft":
            setPower((p) =>
              Math.max(0, p - (big ? POWER_STEP_BIG : POWER_STEP)),
            );
            break;
          case " ":
            if (!event.repeat && view.current.swingStart === null) {
              view.current.swingStart = latest.current.clock;
            }
            break;
          case "Enter":
            if (!event.repeat) {
              throwNow(latest.current.power);
            }
            break;
          case "s":
          case "S":
            if (!event.repeat) {
              toggleSpecial();
            }
            break;
          default:
            break;
        }
      }
      if (
        handled &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(
          event.key,
        )
      ) {
        event.preventDefault();
      }
    };
    const onUp = (event: KeyboardEvent) => {
      if (event.key === " " && view.current.swingStart !== null) {
        event.preventDefault();
        view.current.swingStart = null;
        throwNow(latest.current.power);
      }
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [canAim, setAngle, setPower, toggleSpecial, throwNow, view, latest]);
}

/** A view with nothing in the air, matching a match as it is. */
function freshView(game: DuelGame, seenId: number): ViewState {
  return {
    replay: null,
    poses: [
      { kind: "idle", since: 0 },
      { kind: "idle", since: 0 },
    ],
    seenId,
    match: `${game.seed}-${game.table}`,
    overShown: false,
    previewKey: "",
    preview: [],
    swingStart: null,
    hudKey: "",
    fallen: null,
  };
}

/** Starts playing a throw back. */
function startReplay(game: DuelGame, record: ThrowRecord, now: number): Replay {
  return {
    record,
    trace: traceOf(game, record),
    release: now + RELEASE_DELAY,
    roundChanged: record.round !== game.round,
    impactShown: false,
    dodgeShown: false,
    fallShown: false,
    landShown: false,
    releaseShown: false,
    restAt: null,
    bannerUntil: null,
    dust: 0,
  };
}

/** The sparkle, the word and the chime of a special. */
function announceSpecial(
  view: WurfView | null,
  game: DuelGame,
  record: ThrowRecord,
  options: ArenaOptions,
): void {
  const def = specialOf(
    characterById(game.players[record.by].character ?? "koch"),
  );
  const x = worldX(record.by, record.before[record.by].back);
  options.sound.play("special");
  view?.effects.sparkle(x, PLATFORM_HEIGHT, SPECIAL_COLOR);
  view?.effects.popup(
    x,
    PLATFORM_HEIGHT + POPUP_HEIGHT + POPUP_LINE,
    `${def.icon} ${def.name}!`,
    SPECIAL_COLOR,
    true,
  );
}

/**
 * Moves the playback on by one frame and sets off what happens in it.
 *
 * @returns the id of a throw that has just settled, or null
 */
function advance(
  state: ViewState,
  options: ArenaOptions,
  view: WurfView | null,
  clock: number,
  dt: number,
): number | null {
  let settled: number | null = null;
  const replay = state.replay;
  const game = options.game;
  if (replay !== null) {
    const step = (clock - replay.release) * STEPS_PER_SECOND;
    showMoments(state, replay, options, view, clock, step, dt);
    if (replay.restAt === null && step >= replay.trace.steps) {
      replay.restAt =
        clock + (replay.trace.fell ? FALL_REST_SECONDS : REST_SECONDS);
    }
    if (replay.restAt !== null && clock >= replay.restAt) {
      if (replay.record.fell && !replay.record.matchOver) {
        if (replay.bannerUntil === null) {
          replay.bannerUntil = clock + BANNER_SECONDS;
          options.sound.play("round");
        } else if (clock >= replay.bannerUntil) {
          view?.clean();
          state.poses = [
            { kind: "idle", since: clock },
            { kind: "idle", since: clock },
          ];
          settled = replay.record.id;
          state.replay = null;
        }
      } else {
        if (replay.record.fell) {
          const at = replay.trace.target;
          state.fallen = { seat: 1 - replay.record.by, x: at[at.length - 2] };
        }
        settled = replay.record.id;
        state.replay = null;
      }
    }
  }
  if (game.phase === "over" && state.replay === null && !state.overShown) {
    state.overShown = true;
    const winner = game.winner ?? 0;
    state.poses[winner] = { kind: "win", since: clock };
    state.poses[1 - winner] = {
      kind: game.endReason === "fall" ? "mud" : "lose",
      since: clock,
    };
    if (game.endReason === "fall" && state.fallen === null) {
      state.fallen = { seat: 1 - winner, x: fallenX(1 - winner, game) };
    }
    const seats = options.controlSeats;
    const cheer = seats.length !== 1 || seats.includes(winner);
    options.sound.play(cheer ? "victory" : "defeat");
  }
  return settled;
}

/** Sets off the release, the dodge, the impact, the slide and the fall. */
function showMoments(
  state: ViewState,
  replay: Replay,
  options: ArenaOptions,
  view: WurfView | null,
  clock: number,
  step: number,
  dt: number,
): void {
  const { record, trace } = replay;
  const target = 1 - record.by;
  const sound = options.sound;
  if (!replay.releaseShown && step >= 0) {
    replay.releaseShown = true;
    sound.play("throw");
    sound.play("flight");
  }
  if (
    !replay.dodgeShown &&
    trace.dodgeStep !== null &&
    step >= trace.dodgeStep
  ) {
    replay.dodgeShown = true;
    sound.play("dodge");
    state.poses[target] = {
      kind: trace.dodge === "leap" ? "salto" : "hop",
      since: clock,
    };
    const [x, y] = pointAt(trace.target, trace.dodgeStep);
    view?.effects.popup(
      x,
      y + POPUP_HEIGHT,
      trace.dodge === "leap" ? T.leapPopup : T.hopPopup,
      DODGE_COLOR,
      false,
    );
  }
  if (!replay.impactShown && step >= trace.endStep) {
    replay.impactShown = true;
    showImpact(state, replay, options, view, clock);
  }
  if (replay.impactShown && !trace.fell) {
    slideDust(replay, view, step, dt);
  }
  if (!replay.fallShown && trace.fellStep !== null && step >= trace.fellStep) {
    replay.fallShown = true;
    state.poses[target] = { kind: "fall", since: clock };
    sound.play("fall");
  }
  if (replay.fallShown && !replay.landShown) {
    const [x, y] = pointAt(trace.target, step);
    if (y <= 0.01) {
      replay.landShown = true;
      state.poses[target] = { kind: "mud", since: clock };
      sound.play("splash");
      view?.effects.splash(x, 0);
      view?.effects.popup(x, POPUP_HEIGHT, T.fellPopup, FALL_COLOR, true);
    }
  }
}

/** The splash, the words, the stain and the sounds of the landing. */
function showImpact(
  state: ViewState,
  replay: Replay,
  options: ArenaOptions,
  view: WurfView | null,
  clock: number,
): void {
  const { record, trace } = replay;
  const target = 1 - record.by;
  const item = trace.item;
  const strength = Math.min(1.4, Math.abs(trace.knock) / 3);
  view?.effects.burst(
    trace.impactX,
    trace.impactY,
    item.look,
    item.color,
    record.hit === null ? 0.3 : 0.6 + strength,
  );
  options.sound.play(item.look);
  if (record.hit === null) {
    options.sound.play("miss");
  } else {
    state.poses[target] = { kind: "hit", since: clock };
    options.sound.play("ouch");
    if (Math.abs(trace.knock) > 1) {
      options.sound.play("knock");
    }
    const [x, y] = pointAt(trace.target, trace.endStep);
    const top = y + POPUP_HEIGHT;
    view?.effects.popup(
      x,
      top,
      T.weakenPopup(record.weaken),
      WEAKEN_COLOR,
      false,
    );
    let word: string | null = null;
    if (record.hit === "head") {
      word = item.sticky ? T.faceHit : T.headHit;
    } else if (record.hit === "blast") {
      word = T.blastHit;
    } else if (record.before[target].guard === "roots") {
      word = T.rootsHeld;
    } else if (onIce(options.game, record)) {
      word = T.icePopup;
    }
    if (word !== null) {
      view?.effects.popup(x, top + POPUP_LINE, word, HEAD_COLOR, true);
    }
    if (item.sticky && record.hit !== "blast") {
      view?.stain(target, item.color, record.hit === "head");
    }
  }
}

/** Whether a throw's target slid on ice. */
function onIce(game: DuelGame, record: ThrowRecord): boolean {
  const thrower = characterById(game.players[record.by].character ?? "koch");
  return (
    record.before[1 - record.by].iced > 0 ||
    (record.input.special && specialOf(thrower).ice !== undefined)
  );
}

/** Dust from the feet of a target sliding back. */
function slideDust(
  replay: Replay,
  view: WurfView | null,
  step: number,
  dt: number,
): void {
  const trace = replay.trace;
  const [x0, y0] = pointAt(trace.target, step - 1);
  const [x1, y1] = pointAt(trace.target, step);
  const speed = Math.abs(x1 - x0) * STEPS_PER_SECOND;
  if (
    speed > SLIDE_SPEED &&
    Math.abs(y1 - PLATFORM_HEIGHT) < 0.02 &&
    y0 === y1
  ) {
    replay.dust += DUST_RATE * dt * Math.min(2, speed);
    if (replay.dust >= 1) {
      view?.effects.dust(x1, PLATFORM_HEIGHT, replay.dust);
      replay.dust = 0;
    }
  }
}

/** A position from a recorded path, between two steps. */
function pointAt(points: readonly number[], step: number): [number, number] {
  const last = points.length / 2 - 1;
  const s = Math.min(last, Math.max(0, step));
  const i = Math.floor(s);
  const j = Math.min(last, i + 1);
  const k = s - i;
  return [
    points[i * 2] + (points[j * 2] - points[i * 2]) * k,
    points[i * 2 + 1] + (points[j * 2 + 1] - points[i * 2 + 1]) * k,
  ];
}

/**
 * The HUD's numbers at this moment of the playback.
 *
 * @param replay - the throw being played back, if any
 * @param game - the match as it stands after it
 * @param clock - now
 * @returns what the HUD shows
 */
function hudOf(replay: Replay | null, game: DuelGame, clock: number): HudState {
  const fighters = game.players.map((player, seat): HudFighter => {
    const def =
      player.character === null ? null : characterById(player.character);
    const charge = def === null ? 1 : specialOf(def).charge;
    let weakness = player.weakness;
    let meter = player.meter;
    let guard = player.guard;
    let iced = player.iced > 0;
    let shaky = player.shaky;
    let roundWins = player.roundWins;
    let back = player.back;
    if (replay !== null) {
      const { record, trace } = replay;
      const before = record.before[seat];
      const landed = replay.impactShown;
      if (seat !== record.by) {
        weakness = landed
          ? Math.min(MAX_WEAKNESS, before.weakness + record.weaken)
          : before.weakness;
        guard = landed ? null : before.guard;
        back = before.back;
      } else if (replay.roundChanged) {
        weakness = before.weakness;
        back = before.back;
      }
      if (replay.roundChanged) {
        meter = seat === record.by && record.input.special ? 0 : meter;
        iced = before.iced > 0;
        shaky = false;
      }
      if (record.fell && !replay.fallShown && seat === record.by) {
        roundWins -= 1;
      }
      if (seat !== record.by && trace.fellStep === null) {
        back = landed ? trace.finalBack : back;
      }
    }
    return {
      weakness: Math.round(weakness),
      meter,
      ready: meter >= charge,
      guard,
      iced,
      shaky,
      roundWins,
      danger:
        Math.round(Math.max(0, Math.min(1, back / PLATFORM_DEPTH)) * PERCENT) /
        PERCENT,
    };
  });
  return {
    fighters,
    round: replay === null ? game.round : replay.record.round,
    turnNumber:
      replay === null ? game.turnNumber + 1 : replay.record.turnNumber,
    wind: replay === null ? game.wind : replay.record.wind,
    flying: replay !== null,
    banner:
      replay !== null && replay.bannerUntil !== null && clock >= 0
        ? T.roundBanner(replay.record.round + 1)
        : null,
  };
}

/** Builds the frame the 3D view draws. */
function frameOf(
  state: ViewState,
  latest: Latest,
  clock: number,
  dt: number,
): Parameters<WurfView["render"]>[0] {
  const { game, controlSeats, cameraMode, aimDots } = latest.options;
  const replay = state.replay;
  const aiming = latest.canAim && replay === null && game.phase === "throw";
  const hud = hudOf(replay, game, clock);
  let projectile: Parameters<WurfView["render"]>[0]["projectile"] = null;
  let step = -1;
  if (replay !== null) {
    step = (clock - replay.release) * STEPS_PER_SECOND;
    const trace = replay.trace;
    if (step >= 0 && step < trace.endStep) {
      const [x, y] = pointAt(trace.points, step);
      projectile = {
        item: trace.item.id,
        x,
        y,
        turn: -(step / STEPS_PER_SECOND) * trace.item.spin * Math.PI * 2,
        glow: replay.record.input.special,
      };
    }
  }

  const fighters = game.players.map((player, seat): FighterFrame => {
    const character = player.character ?? "koch";
    let x = worldX(seat, player.back);
    let y = PLATFORM_HEIGHT;
    if (replay !== null) {
      const before = replay.record.before[seat];
      x = worldX(seat, before.back);
      if (seat !== replay.record.by) {
        [x, y] = pointAt(replay.trace.target, step);
      }
    }
    const memory = state.poses[seat];
    let kind = memory.kind;
    let t = clock - memory.since;
    if ((kind === "throw" || kind === "hit") && t > POSE_SECONDS) {
      kind = "idle";
    }
    if (
      replay !== null &&
      seat !== replay.record.by &&
      replay.impactShown &&
      kind !== "fall" &&
      kind !== "mud"
    ) {
      kind = poseAfterHit(replay, step, kind);
    }
    if (
      (kind === "hop" || kind === "salto") &&
      Math.abs(y - PLATFORM_HEIGHT) < 0.005 &&
      t > 0.2
    ) {
      kind = "idle";
    }
    if (aiming && seat === game.turn) {
      kind = "aim";
      t = 0;
    }
    if (replay === null && state.fallen?.seat === seat && kind === "mud") {
      y = 0;
      x = state.fallen.x;
    }
    const def = characterById(character);
    const held =
      kind === "aim" || (kind === "throw" && t < RELEASE_DELAY)
        ? itemFor(
            def,
            aiming ? latest.special : (replay?.record.input.special ?? false),
          ).id
        : null;
    return {
      character,
      x,
      y,
      pose: {
        kind,
        t,
        clock,
        aim: aiming
          ? latest.angle
          : (replay?.record.input.angle ?? latest.angle),
        power: latest.power,
        danger: hud.fighters[seat].danger,
        spin: spinOf(replay, seat, step, kind),
      },
      held,
      guard: hud.fighters[seat].guard,
      iced: hud.fighters[seat].iced,
      shaky: hud.fighters[seat].shaky,
      active: game.phase === "throw" && replay === null && game.turn === seat,
    };
  });

  let aim: Parameters<WurfView["render"]>[0]["aim"] = null;
  if (aiming && controlSeats.includes(game.turn)) {
    const seat = game.turn;
    const points = aimDots ? previewFor(state, game, seat, latest) : [];
    const guard = game.players[1 - seat].guard;
    const otherBack = game.players[1 - seat].back;
    aim = {
      seat,
      angle: latest.angle,
      power: latest.power,
      points,
      hopTo:
        guard === "hop"
          ? worldX(1 - seat, Math.max(0.2, otherBack - HOP_DISTANCE))
          : null,
    };
  }

  return {
    dt,
    time: clock,
    fighters,
    projectile,
    aim,
    wind: game.windOn ? (replay?.record.wind ?? game.wind) : 0,
    shot: shotOf(replay, game, fighters, projectile, cameraMode, step),
  };
}

/** What a pushed target is doing at a step: sliding, flying or standing. */
function poseAfterHit(replay: Replay, step: number, kind: PoseKind): PoseKind {
  const trace = replay.trace;
  const [x0, y0] = pointAt(trace.target, step - 1);
  const [x1, y1] = pointAt(trace.target, step);
  let next = kind;
  if (y1 > PLATFORM_HEIGHT + 0.03 && kind !== "salto" && kind !== "hop") {
    next = "air";
  } else if (Math.abs(x1 - x0) * STEPS_PER_SECOND > SLIDE_SPEED && y1 === y0) {
    next = "slide";
  } else if (kind === "slide" || kind === "air") {
    next = "idle";
  }
  return next;
}

/** How far through a flip or a tumble a fighter is. */
function spinOf(
  replay: Replay | null,
  seat: number,
  step: number,
  kind: PoseKind,
): number {
  let spin = 0;
  if (replay !== null && seat !== replay.record.by) {
    const trace = replay.trace;
    if (kind === "salto" && trace.dodgeStep !== null) {
      spin = Math.min(
        1,
        Math.max(0, (step - trace.dodgeStep) / (STEPS_PER_SECOND * 1.15)),
      );
    } else if (kind === "air") {
      spin = Math.min(
        1,
        Math.max(0, (step - trace.endStep) / (STEPS_PER_SECOND * 0.9)),
      );
    }
  }
  return spin;
}

/** Where somebody who fell off lies in the mud. */
function fallenX(seat: number, game: DuelGame): number {
  const record = game.lastThrow;
  let x = backEdgeX(seat) - (seat === 0 ? 1.6 : -1.6);
  if (record !== null && record.fell) {
    const trace = traceOf(game, record);
    x = trace.target[trace.target.length - 2];
  }
  return x;
}

/** The aiming arc for the current aim, worked out only when it changes. */
function previewFor(
  state: ViewState,
  game: DuelGame,
  seat: number,
  latest: Latest,
): readonly number[] {
  const power = Math.round(latest.power * PERCENT) / PERCENT;
  const angle = Math.round(latest.angle);
  const key = `${seat}|${angle}|${power}|${latest.special}|${game.lastThrow?.id ?? 0}|${game.round}`;
  if (key !== state.previewKey) {
    state.previewKey = key;
    state.preview = previewPath(
      throwSetup(
        game,
        seat,
        { angle, power, special: latest.special },
        0,
        snapshotOf(game),
      ),
      PREVIEW_SHARE,
    );
  }
  return state.preview;
}

/** The part of the field the camera shows this frame. */
function shotOf(
  replay: Replay | null,
  game: DuelGame,
  fighters: readonly FighterFrame[],
  projectile: { readonly x: number; readonly y: number } | null,
  mode: CameraMode,
  step: number,
): Shot {
  const left = backEdgeX(0) - FIELD_MARGIN;
  const right = backEdgeX(1) + FIELD_MARGIN;
  let shot: Shot = {
    minX: left,
    maxX: right,
    minY: PLATFORM_HEIGHT - VIEW_BELOW,
    maxY: PLATFORM_HEIGHT + VIEW_ABOVE,
    rate: CAMERA_CALM,
  };
  if (replay === null && game.phase === "over") {
    // The end: the winner on the fortress and the loser wherever they lie.
    const xs = fighters.map((f) => f.x);
    const ys = fighters.map((f) => f.y);
    shot = {
      minX: Math.min(...xs) - TARGET_HALF,
      maxX: Math.max(...xs) + TARGET_HALF,
      minY: Math.min(...ys) - 1,
      maxY: PLATFORM_HEIGHT + VIEW_ABOVE,
      rate: CAMERA_CALM,
    };
  }
  if (replay !== null) {
    const target = fighters[1 - replay.record.by];
    if (replay.fallShown) {
      // A fall is always followed down into the mud.
      shot = {
        minX: target.x - FOLLOW_HALF,
        maxX: target.x + FOLLOW_HALF,
        minY: -0.5,
        maxY: PLATFORM_HEIGHT + 2.5,
        rate: CAMERA_FOLLOW,
      };
    } else if (mode === "follow" && projectile !== null && step > 0) {
      const middle = Math.min(
        right - FOLLOW_HALF,
        Math.max(left + FOLLOW_HALF, projectile.x),
      );
      shot = {
        minX: middle - FOLLOW_HALF,
        maxX: middle + FOLLOW_HALF,
        minY: Math.min(projectile.y - 2, PLATFORM_HEIGHT - VIEW_BELOW),
        maxY: Math.max(projectile.y + 1.5, PLATFORM_HEIGHT + VIEW_ABOVE),
        rate: CAMERA_FOLLOW,
      };
    } else if (
      mode === "follow" &&
      replay.impactShown &&
      replay.record.hit !== null &&
      replay.restAt === null
    ) {
      shot = {
        minX: target.x - TARGET_HALF,
        maxX: target.x + TARGET_HALF,
        minY: PLATFORM_HEIGHT - VIEW_BELOW,
        maxY: PLATFORM_HEIGHT + VIEW_ABOVE,
        rate: CAMERA_FOLLOW,
      };
    }
  }
  return shot;
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
