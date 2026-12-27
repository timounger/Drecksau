/**
 * Runs ToonShooter in the page: loads the models, starts a mission, steps the
 * engine every frame, draws it, plays the sounds, feeds the HUD and counts the
 * statistics.
 *
 * @module
 * @remarks
 * Each mission gets a fresh canvas (keyed by the run) and a fresh view, so
 * nothing of one mission's WebGL state can leak into the next; the models are
 * loaded once and kept until the page is left.
 *
 * The HUD is React state, refreshed ten times a second - often enough for
 * numbers, and far less than re-rendering the page sixty times a second would
 * cost. Only the crosshair moves every frame, and it is moved directly.
 */
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  createSoundPlayer,
  type SoundPlayer,
} from "@/games/toon-shooter/audio/sounds";
import { PICKUP_KINDS, PLAYER } from "@/games/toon-shooter/engine/combat";
import {
  createGame,
  enemiesLeft,
  stepGame,
} from "@/games/toon-shooter/engine/game";
import { LEVELS } from "@/games/toon-shooter/engine/levels";
import { WEAPONS, WEAPON_IDS } from "@/games/toon-shooter/engine/weapons";
import type {
  Difficulty,
  GameState,
  InputFrame,
  WeaponId,
} from "@/games/toon-shooter/engine/types";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";
import type { ShooterAssets } from "@/games/toon-shooter/render/assets";
import type { ShooterView } from "@/games/toon-shooter/render/view";
import {
  invertSetting,
  mutedSetting,
  progressSetting,
  sensitivitySetting,
} from "@/games/toon-shooter/settings/preferences";
import {
  updateShooterStats,
  withMission,
} from "@/games/toon-shooter/stats/shooter-stats";
import {
  recordGameFinished,
  recordGameStarted,
  recordPlayTime,
} from "@/lib/stats/stats-recorder";
import { invalidateStats } from "@/lib/stats/stats-store";
import {
  PITCH_REST,
  attachDesktop,
  createControls,
  readControls,
  releaseAll,
  type Controls,
} from "./controls";

/** This game's id in the collection. */
const GAME_ID = "toon-shooter";

/** Milliseconds between HUD refreshes. */
const HUD_EVERY_MS = 100;

/** Milliseconds a toast stays. */
const TOAST_MS = 2200;

/** Seconds after the end before the result panel shows. */
const RESULT_AFTER = 1.6;

/** The longest frame stepped in one go, seconds. */
const MAX_FRAME = 0.1;

/** Milliseconds of play time gathered before it is written down. */
const FLUSH_MS = 30_000;

/** Distance at which a far sound has half its loudness. */
const HALF_LOUD = 18;

/** Spreads the runs' seeds apart. */
const SEED_STEP = 7919;

/** Half of the screen, in percent. */
const HALF_SCREEN = 50;

/** Milliseconds per second. */
const MS = 1000;

/** What the screen shows besides the mission. */
export type Screen = "menu" | "loading" | "playing" | "error" | "nogl";

/** The HUD's numbers. */
export type Hud = {
  readonly hp: number;
  readonly weapon: WeaponId;
  readonly mag: number;
  readonly reserve: number;
  /** Which weapons are owned, in number-key order. */
  readonly owned: readonly boolean[];
  /** Share of the reload done, or null when not reloading. */
  readonly reload: number | null;
  readonly enemiesLeft: number;
  readonly objective: string;
  readonly hasKey: boolean;
  /** Seconds played. */
  readonly time: number;
  /** Counts up with every hit landed, for the hit marker. */
  readonly hits: number;
  /** Counts up with every hit taken, for the red flash. */
  readonly hurts: number;
  readonly zoom: boolean;
  readonly scoped: boolean;
};

/** How a mission ended, for the result panel. */
export type Result = {
  readonly won: boolean;
  readonly seconds: number;
  readonly kills: number;
  readonly shots: number;
  readonly hits: number;
  readonly levelIndex: number;
};

/** A message shown for a moment. */
export type Toast = { readonly id: number; readonly text: string };

/** One mission being played. */
type Run = {
  readonly id: number;
  readonly levelIndex: number;
  readonly difficulty: Difficulty;
};

/** What the screen gets from the hook. */
export type ToonShooter = {
  readonly screen: Screen;
  readonly run: Run | null;
  readonly loaded: number;
  readonly hud: Hud | null;
  readonly toast: Toast | null;
  readonly paused: boolean;
  readonly locked: boolean;
  /** Whether the mission waits for its first click. */
  readonly fresh: boolean;
  readonly result: Result | null;
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly crosshairRef: RefObject<HTMLDivElement | null>;
  readonly controls: Controls;
  readonly sound: SoundPlayer;
  readonly start: (levelIndex: number, difficulty: Difficulty) => void;
  readonly restart: () => void;
  readonly toMenu: () => void;
  readonly setPaused: (paused: boolean) => void;
  /** Takes the pointer lock and resumes, from a click. */
  readonly enter: () => void;
};

/**
 * The game's whole runtime.
 *
 * @returns what the screen needs
 */
export function useToonShooter(): ToonShooter {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const crosshairRef = useRef<HTMLDivElement | null>(null);
  const [controls] = useState(createControls);
  const [sound] = useState(() => createSoundPlayer(true));
  const [screen, setScreen] = useState<Screen>("menu");
  const [run, setRun] = useState<Run | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [paused, setPausedState] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const assetsRef = useRef<Promise<ShooterAssets> | null>(null);
  const live = useRef({ paused: false, playing: false, runId: 0 });

  const setPaused = useCallback(
    (want: boolean) => {
      live.current.paused = want;
      setPausedState(want);
      releaseAll(controls);
      if (want && document.pointerLockElement !== null) {
        document.exitPointerLock();
      }
    },
    [controls],
  );

  const enter = useCallback(() => {
    sound.resume();
    const canvas = canvasRef.current;
    if (canvas !== null && document.pointerLockElement !== canvas) {
      void Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
    }
    live.current.paused = false;
    setPausedState(false);
    setFresh(false);
  }, [sound]);

  // Sound follows the stored switch.
  useEffect(() => {
    const apply = () => sound.setMuted(mutedSetting.load());
    apply();
    return mutedSetting.subscribe(apply);
  }, [sound]);

  // Keyboard and mouse, for the whole time the page is open.
  useEffect(() => {
    const detach = attachDesktop(controls, {
      canvas: () => canvasRef.current,
      active: () => live.current.playing && !live.current.paused,
      sensitivity: () => sensitivitySetting.load(),
      inverted: () => invertSetting.load(),
      onPause: () => setPaused(!live.current.paused),
      onUnlock: () => setPaused(true),
    });
    const onLock = () => setLocked(document.pointerLockElement !== null);
    document.addEventListener("pointerlockchange", onLock);
    return () => {
      detach();
      document.removeEventListener("pointerlockchange", onLock);
    };
  }, [controls, setPaused]);

  // The models go when the page goes.
  useEffect(
    () => () => {
      void assetsRef.current
        ?.then((assets) => assets.dispose())
        .catch(() => undefined);
    },
    [],
  );

  const start = useCallback(
    (levelIndex: number, difficulty: Difficulty) => {
      sound.resume();
      setResult(null);
      setScreen("loading");
      if (assetsRef.current === null) {
        assetsRef.current = import("@/games/toon-shooter/render/assets").then(
          ({ loadAssets }) => loadAssets(setLoaded),
        );
      }
      assetsRef.current
        .then(() => {
          // With a mouse the mission waits for the click that locks the
          // pointer; on a touch screen it starts right away.
          const waits = !window.matchMedia("(pointer: coarse)").matches;
          live.current.paused = waits;
          setPausedState(waits);
          setFresh(waits);
          live.current.runId++;
          setRun({ id: live.current.runId, levelIndex, difficulty });
          setScreen("playing");
        })
        .catch(() => {
          assetsRef.current = null;
          setScreen("error");
        });
    },
    [sound],
  );

  const restart = useCallback(() => {
    if (run !== null) {
      start(run.levelIndex, run.difficulty);
    }
  }, [run, start]);

  const toMenu = useCallback(() => {
    setRun(null);
    setResult(null);
    setHud(null);
    setScreen("menu");
    live.current.paused = false;
    setPausedState(false);
    if (document.pointerLockElement !== null) {
      document.exitPointerLock();
    }
  }, []);

  // One mission: its state, its view and the frame loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const assetsPromise = assetsRef.current;
    let cleanup: (() => void) | undefined;
    if (run !== null && canvas !== null && assetsPromise !== null) {
      cleanup = playMission({
        run,
        canvas,
        assetsPromise,
        controls,
        sound,
        live: live.current,
        crosshairRef,
        setScreen,
        setToast,
        setHud,
        setResult,
      });
    }
    return cleanup;
  }, [run, controls, sound]);

  // Toasts fade on their own.
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    if (toast !== null) {
      const timer = window.setTimeout(() => setToast(null), TOAST_MS);
      cleanup = () => window.clearTimeout(timer);
    }
    return cleanup;
  }, [toast]);

  return {
    screen,
    run,
    loaded,
    hud,
    toast,
    paused,
    locked,
    fresh,
    result,
    canvasRef,
    crosshairRef,
    controls,
    sound,
    start,
    restart,
    toMenu,
    setPaused,
    enter,
  };
}

/** What a mission needs from the hook around it. */
type MissionContext = {
  readonly run: Run;
  readonly canvas: HTMLCanvasElement;
  readonly assetsPromise: Promise<ShooterAssets>;
  readonly controls: Controls;
  readonly sound: SoundPlayer;
  readonly live: { paused: boolean; playing: boolean };
  readonly crosshairRef: RefObject<HTMLDivElement | null>;
  readonly setScreen: (screen: Screen) => void;
  readonly setToast: (toast: Toast) => void;
  readonly setHud: (hud: Hud) => void;
  readonly setResult: (result: Result) => void;
};

/**
 * Sets up one mission and runs its frame loop.
 *
 * @param context - the mission and the hook's pieces it reports to
 * @returns what ends it
 */
function playMission(context: MissionContext): () => void {
  const { run, canvas, assetsPromise, controls, sound, live, crosshairRef } =
    context;
  const { setScreen, setToast, setHud, setResult } = context;
  let stopped = false;
  let frame = 0;
  let view: ShooterView | null = null;
  const state = createGame(
    run.levelIndex,
    run.difficulty,
    run.id * SEED_STEP + 1,
  );
  const input: InputFrame = {
    moveX: 0,
    moveZ: 0,
    yaw: 0,
    fire: false,
    reload: false,
    sprint: false,
    jump: false,
    select: null,
    cycle: 0,
    swap: false,
  };
  controls.yaw = 0;
  controls.pitch = PITCH_REST;
  releaseAll(controls);
  const aim = { x: 0, y: 0 };
  const counters = { hits: 0, hurts: 0, toastId: 0, lastHud: 0 };
  const time = { spent: 0, began: Date.now(), ended: false };
  let resultShown = false;
  live.playing = true;
  recordGameStarted(GAME_ID, Date.now());
  invalidateStats();

  const say = (text: string) => {
    counters.toastId++;
    setToast({ id: counters.toastId, text });
  };

  const finish = () => {
    if (!time.ended) {
      time.ended = true;
      const won = state.phase === "won";
      recordPlayTime(GAME_ID, time.spent, Date.now());
      time.spent = 0;
      recordGameFinished(GAME_ID, {
        won,
        durationMs: Date.now() - time.began,
        finishedAt: Date.now(),
      });
      updateShooterStats((stats) =>
        withMission(stats, {
          levelId: state.level.id,
          won,
          seconds: state.time,
          kills: state.kills,
          shots: state.shotsFired,
          hits: state.shotsHit,
        }),
      );
      if (won && progressSetting.load() < run.levelIndex + 1) {
        progressSetting.save(run.levelIndex + 1);
      }
      invalidateStats();
    }
  };

  void assetsPromise.then((assets) =>
    import("@/games/toon-shooter/render/view").then(({ createShooterView }) => {
      if (!stopped) {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        view = createShooterView(
          canvas,
          state,
          assets,
          coarse ? "low" : "high",
        );
        if (view === null) {
          setScreen("nogl");
        }
        exposeForDevelopment(state, controls);
      }
    }),
  );

  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(MAX_FRAME, (now - last) / MS);
    last = now;
    const running = !live.paused;
    if (running) {
      readControls(controls, input, dt);
      const before = state.phase;
      stepGame(state, input, dt);
      hearEvents(state, sound, say, counters);
      if (state.phase === "playing") {
        time.spent += dt * MS;
        if (time.spent >= FLUSH_MS) {
          recordPlayTime(GAME_ID, time.spent, Date.now());
          time.spent = 0;
        }
      } else if (before === "playing") {
        finish();
      }
      if (
        state.phase !== "playing" &&
        state.overFor > RESULT_AFTER &&
        !resultShown
      ) {
        resultShown = true;
        live.playing = false;
        if (document.pointerLockElement !== null) {
          document.exitPointerLock();
        }
        setResult({
          won: state.phase === "won",
          seconds: state.time,
          kills: state.kills,
          shots: state.shotsFired,
          hits: state.shotsHit,
          levelIndex: run.levelIndex,
        });
      }
    } else {
      state.eventCount = 0;
    }
    if (view !== null) {
      view.render(
        state,
        { yaw: controls.yaw, pitch: controls.pitch, zoom: controls.zoom },
        running ? dt : 0,
        aim,
      );
      const cross = crosshairRef.current;
      if (cross !== null) {
        cross.style.left = `${(aim.x + 1) * HALF_SCREEN}%`;
        cross.style.top = `${(1 - aim.y) * HALF_SCREEN}%`;
      }
    }
    if (now - counters.lastHud > HUD_EVERY_MS) {
      counters.lastHud = now;
      setHud(hudOf(state, counters, controls));
    }
    frame = window.requestAnimationFrame(tick);
  };
  frame = window.requestAnimationFrame(tick);

  return () => {
    stopped = true;
    window.cancelAnimationFrame(frame);
    live.playing = false;
    if (!time.ended && time.spent > 0) {
      recordPlayTime(GAME_ID, time.spent, Date.now());
      invalidateStats();
    }
    view?.dispose();
    view = null;
  };
}

/** Plays the sounds of a step's events and counts hits for the HUD. */
function hearEvents(
  state: GameState,
  sound: SoundPlayer,
  say: (text: string) => void,
  counters: { hits: number; hurts: number },
): void {
  const p = state.player;
  for (let i = 0; i < state.eventCount; i++) {
    const event = state.events[i];
    const far =
      HALF_LOUD / (HALF_LOUD + Math.hypot(event.x - p.x, event.z - p.z));
    switch (event.type) {
      case "shot":
        if (event.first) {
          sound.play(
            event.who === PLAYER ? event.weapon : "enemyShot",
            event.who === PLAYER ? 1 : far,
          );
        }
        break;
      case "explosion":
        sound.play("explosion", Math.min(1, far * 2));
        break;
      case "enemyHit":
        counters.hits++;
        sound.play("hitmarker");
        break;
      case "enemyDown":
        counters.hits++;
        sound.play("kill");
        break;
      case "hurt":
        counters.hurts++;
        sound.play("hurt");
        break;
      case "reload":
        sound.play("reload");
        break;
      case "switch":
        sound.play("switch");
        break;
      case "empty":
        sound.play("empty");
        break;
      case "alert":
        sound.play("alert", far);
        break;
      case "pickup": {
        const kind = PICKUP_KINDS[event.who] ?? "ammo";
        sound.play(kind === "key" ? "key" : "pickup");
        say(T.pickups[kind]);
        break;
      }
      case "keyDrop":
        say(T.keyDropped);
        break;
      case "gateOpen":
        sound.play("gate");
        say(T.gateOpen);
        break;
      case "won":
        sound.play("victory");
        break;
      case "lost":
        sound.play("defeat");
        break;
      default:
        break;
    }
  }
}

/** The HUD's numbers from the state. */
function hudOf(
  state: GameState,
  counters: { hits: number; hurts: number },
  controls: Controls,
): Hud {
  const p = state.player;
  const load = p.loads[p.weapon];
  const keyLying = state.pickups.some(
    (item) => item.active && item.kind === "key",
  );
  let objective: string = T.objectiveKey;
  if (state.gateOpen) {
    objective = T.objectiveOut;
  } else if (p.hasKey) {
    objective = T.objectiveGate;
  } else if (keyLying) {
    objective = T.objectiveKeyLying;
  }
  return {
    hp: Math.ceil(p.hp),
    weapon: p.weapon,
    mag: load.mag,
    reserve: load.reserve,
    owned: WEAPON_IDS.map((id) => p.loads[id].owned),
    reload: p.reloading > 0 ? 1 - p.reloading / WEAPONS[p.weapon].reload : null,
    enemiesLeft: enemiesLeft(state),
    objective,
    hasKey: p.hasKey,
    time: state.time,
    hits: counters.hits,
    hurts: counters.hurts,
    zoom: controls.zoom,
    scoped: controls.zoom && p.weapon === "sniper",
  };
}

/**
 * In development only: lets a browser test read the state and turn the view.
 *
 * @param state - the mission
 * @param controls - the hands
 */
function exposeForDevelopment(state: GameState, controls: Controls): void {
  if (process.env.NODE_ENV !== "production") {
    (window as unknown as { toonShooter?: unknown }).toonShooter = {
      state,
      look: (yaw: number) => {
        controls.yaw = yaw;
      },
      levels: LEVELS.length,
    };
  }
}
