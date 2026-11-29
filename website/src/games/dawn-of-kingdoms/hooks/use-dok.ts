/**
 * The game loop and controls of Dawn of Kingdoms: starting, stepping the
 * engine at its fixed rate, drawing every frame, turning mouse, touch and
 * keys into commands, messages, sounds, the tutorial, saves and the
 * statistics.
 *
 * @module
 * @remarks
 * Commands go into a queue and are applied at the start of the next step,
 * exactly as a lockstep session would. The screen re-renders a few times
 * per second from the game it holds in a ref; the 3D view draws every
 * frame. three.js is imported only when a game starts.
 */
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { localPlayer, setLocalPlayer } from "./local-player";
import { BUILDINGS } from "@/games/dawn-of-kingdoms/engine/config/buildings";
import { UNITS } from "@/games/dawn-of-kingdoms/engine/config/units";
import { TICK } from "@/games/dawn-of-kingdoms/engine/config/world";
import { applyCommand } from "@/games/dawn-of-kingdoms/engine/commands";
import {
  buildRefusal,
  placementRefusal,
  wallLine,
} from "@/games/dawn-of-kingdoms/engine/construction";
import {
  buildingById,
  unitById,
} from "@/games/dawn-of-kingdoms/engine/entities";
import {
  createGame,
  placeUnit,
  stepGame,
} from "@/games/dawn-of-kingdoms/engine/game";
import { missionById } from "@/games/dawn-of-kingdoms/engine/missions";
import {
  checksum,
  fromSave,
  toSave,
} from "@/games/dawn-of-kingdoms/engine/save";
import {
  TUTORIAL_SEED,
  TUTORIAL_SETTINGS,
  tutorialStep,
  TUTORIAL_STEPS,
} from "@/games/dawn-of-kingdoms/engine/tutorial";
import type {
  BuildingKind,
  Command,
  FormationKind,
  Game,
  GameEvent,
  GameSettings,
  Unit,
  UnitKind,
} from "@/games/dawn-of-kingdoms/engine/types";
import {
  createAudio,
  type Audio,
  type SoundKind,
} from "@/games/dawn-of-kingdoms/audio/sounds";
import {
  AGE_NAMES,
  BUILDING_NAMES,
  MISSION_LINES,
  MISSION_TEXTS,
  REFUSAL_TEXTS,
  TECH_TEXTS,
} from "@/games/dawn-of-kingdoms/i18n/texts";
import type { DokView } from "@/games/dawn-of-kingdoms/render/view";
import {
  loadPreferences,
  savePreferences,
  type Preferences,
} from "@/games/dawn-of-kingdoms/settings/preferences";
import {
  loadSave,
  writeSave,
  type SavedGame,
} from "@/games/dawn-of-kingdoms/storage/save-store";
import {
  recordGameFinished,
  recordGameStarted,
  recordPlayTime,
} from "@/lib/stats/stats-recorder";
import { invalidateStats } from "@/lib/stats/stats-store";
import { attachInput, type PointerIntent } from "./input";
import {
  createOnlineGame,
  type OnlineGame,
  type OnlineView,
} from "./online-game";
import { smartCommand, type OrderMode } from "./orders";
import {
  RUNNING_KEY,
  type OnlineStart,
} from "@/games/dawn-of-kingdoms/components/online-lobby";
import type { DokNet } from "@/games/dawn-of-kingdoms/online/net";

/* eslint-disable @typescript-eslint/no-magic-numbers -- frame timing, milliseconds, zoom steps and sound distances of the game loop */

/** Which screen is shown. */
export type Phase = "menu" | "setup" | "campaign" | "load" | "online" | "play";

/** A message on screen. */
export type Message = {
  readonly id: number;
  readonly text: string;
  readonly level: "info" | "good" | "bad";
  readonly until: number;
  /** Where the camera jumps when it is clicked. */
  readonly at: { readonly x: number; readonly y: number } | null;
};

/** The small windows over the map. */
export type Window =
  "diplomacy" | "market" | "techs" | "objectives" | "help" | null;

/** Gold the debug hook adds to knock one machine out of step. */
const PERTURB_GOLD = 123;

/** Longest wait for an idle moment to autosave in, milliseconds. */
const AUTOSAVE_IDLE_MS = 2000;

/** Seconds of game time between automatic saves. */
const AUTOSAVE_SECONDS = 120;

/** Milliseconds between screen refreshes. */
const UI_MS = 200;

/** How long messages stay, milliseconds. */
const MESSAGE_MS = 5000;

/** Most messages shown. */
const MESSAGES = 6;

/** Most simulation steps per frame, so a slow frame does not snowball. */
const MAX_STEPS = 6;

/** Pixels from the edge where the camera scrolls. */
const EDGE = 14;

/** Camera speed by keys, share of the zoom distance per second. */
const PAN_SPEED = 0.9;

/** Turning by held keys, radians per second, and by dragging, per pixel. */
const TURN_SPEED = 1.6;
const DRAG_TURN = 0.008;

/** Fraction of the screen a touch pan moves per pixel. */
const TOUCH_PAN = 0.0024;

/** Seconds one battle sound adds to the battle mood. */
const BATTLE_DECAY = 0.92;

/** Milliseconds between flushes of the play time. */
const STATS_EVERY = 60000;

/** Speeds offered. */
export const SPEEDS: readonly number[] = [0.5, 1, 1.5, 2, 3];

/** The game id for storage and statistics. */
const GAME_ID = "dawn-of-kingdoms";

/** Keys of the action grid, in button order. */
export const GRID_KEYS: readonly string[] = [
  "z",
  "u",
  "i",
  "o",
  "k",
  "l",
  "n",
  "m",
  "y",
  "c",
  "t",
  "b",
  "g",
  "f",
  "j",
];

/** Everything the screen needs. */
export type DokState = {
  readonly phase: Phase;
  readonly setPhase: (phase: Phase) => void;
  readonly game: Game | null;
  readonly version: number;
  /** Changes with every game, so each gets a fresh canvas and WebGL context. */
  readonly canvasKey: number;
  readonly selection: readonly number[];
  readonly selectedBuildings: readonly number[];
  readonly placing: BuildingKind | null;
  readonly mode: OrderMode;
  readonly formation: FormationKind;
  readonly messages: readonly Message[];
  readonly paused: boolean;
  readonly speed: number;
  readonly window: Window;
  readonly menuOpen: boolean;
  readonly box: { x0: number; y0: number; x1: number; y1: number } | null;
  readonly boxMode: boolean;
  readonly tutorial: number;
  readonly fps: number;
  readonly noWebgl: boolean;
  readonly loading: boolean;
  readonly prefs: Preferences;
  readonly start: (settings: GameSettings, seed: number) => void;
  readonly startMission: (id: string) => void;
  readonly startTutorial: () => void;
  readonly loadFrom: (slot: number) => boolean;
  readonly saveTo: (slot: number) => boolean;
  readonly toMenu: () => void;
  readonly issue: (command: Command) => void;
  readonly select: (
    units: readonly number[],
    buildings: readonly number[],
  ) => void;
  readonly setPlacing: (kind: BuildingKind | null) => void;
  readonly setMode: (mode: OrderMode) => void;
  readonly setFormation: (formation: FormationKind) => void;
  readonly setPaused: (paused: boolean) => void;
  readonly setSpeed: (speed: number) => void;
  readonly setWindow: (window: Window) => void;
  readonly setMenuOpen: (open: boolean) => void;
  readonly setBoxMode: (on: boolean) => void;
  readonly setPrefs: (prefs: Preferences) => void;
  readonly lookAt: (x: number, y: number) => void;
  readonly dismiss: (id: number) => void;
  readonly endTutorial: () => void;
  /** The online game's state, null offline. */
  readonly online: OnlineView | null;
  readonly startOnline: (start: OnlineStart) => void;
  /** Leaves a finished online match for its room's lobby. */
  readonly backToLobby: () => void;
  /** The room to show again after a match, null otherwise. */
  readonly lobbyResume: {
    readonly net: DokNet;
    readonly played: number;
  } | null;
  readonly requestResync: () => void;
  readonly sendChat: (text: string) => void;
};

/** The refs the screen hands to the DOM and the panels. */
export type DokRefs = {
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly stageRef: RefObject<HTMLDivElement | null>;
  readonly viewRef: RefObject<DokView | null>;
  /** Keys of the current action grid, filled in by the panel. */
  readonly gridRef: RefObject<Map<string, () => void>>;
};

/**
 * The game hook.
 *
 * @returns the state and actions of the screen, and the refs
 */
export function useDok(): { readonly state: DokState } & DokRefs {
  const [phase, setPhase] = useState<Phase>("menu");
  const [version, setVersion] = useState(0);
  const [selection, setSelection] = useState<readonly number[]>([]);
  const [selectedBuildings, setSelectedBuildings] = useState<readonly number[]>(
    [],
  );
  const [placing, setPlacingState] = useState<BuildingKind | null>(null);
  const [mode, setMode] = useState<OrderMode>("normal");
  const [formation, setFormation] = useState<FormationKind>("block");
  const [messages, setMessages] = useState<readonly Message[]>([]);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [window_, setWindow] = useState<Window>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [box, setBox] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const [boxMode, setBoxMode] = useState(false);
  const [tutorial, setTutorial] = useState(-1);
  const [fps, setFps] = useState(0);
  const [noWebgl, setNoWebgl] = useState(false);
  const [loading, setLoading] = useState(false);
  const [prefs, setPrefsState] = useState<Preferences>(() => loadPreferences());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const viewRef = useRef<DokView | null>(null);
  const audioRef = useRef<Audio | null>(null);
  const pending = useRef<Command[]>([]);
  const selectionRef = useRef<Set<number>>(new Set());
  const buildingsRef = useRef<number[]>([]);
  const placingRef = useRef<BuildingKind | null>(null);
  const modeRef = useRef<OrderMode>("normal");
  const formationRef = useRef<FormationKind>("block");
  const pausedRef = useRef(false);
  const speedRef = useRef(1);
  const prefsRef = useRef(prefs);
  const boxModeRef = useRef(false);
  const wallRef = useRef<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const groups = useRef(new Map<string, number[]>());
  const keys = useRef(new Set<string>());
  const mouse = useRef<{ x: number; y: number; inside: boolean }>({
    x: 0,
    y: 0,
    inside: false,
  });
  const cameraMoved = useRef(0);
  const commandsGiven = useRef(new Set<string>());
  const tutorialRef = useRef(-1);
  const lastAlarm = useRef<{ x: number; y: number } | null>(null);
  const battle = useRef(0);
  const nextMessage = useRef(1);
  const lastRefusal = useRef({ text: "", at: 0 });
  const lastAutosave = useRef(0);
  const finished = useRef(false);
  const playStart = useRef(0);
  const gridActions = useRef(new Map<string, () => void>());
  const [game, setGame] = useState<Game | null>(null);
  const [online, setOnline] = useState<OnlineView | null>(null);
  const onlineRef = useRef<OnlineGame | null>(null);
  const roomRef = useRef<DokNet | null>(null);
  const playedStart = useRef(-1);
  const pauseSeen = useRef<{ by: string | null; last: string | null }>({
    by: null,
    last: null,
  });
  const [lobbyResume, setLobbyResume] = useState<{
    net: DokNet;
    played: number;
  } | null>(null);
  const [canvasKey, setCanvasKey] = useState(0);

  const say = useCallback(
    (text: string, level: Message["level"], at: Message["at"] = null) => {
      const id = nextMessage.current;
      nextMessage.current += 1;
      setMessages((list) => [
        ...list.filter((m) => m.until > Date.now()).slice(-(MESSAGES - 1)),
        { id, text, level, until: Date.now() + MESSAGE_MS, at },
      ]);
    },
    [],
  );

  const issue = useCallback((command: Command) => {
    if (onlineRef.current !== null) {
      onlineRef.current.issue(command);
    } else {
      pending.current.push(command);
    }
    commandsGiven.current.add(command.type);
    audioRef.current?.resume();
  }, []);

  const select = useCallback(
    (units: readonly number[], buildings: readonly number[]) => {
      selectionRef.current = new Set(units);
      buildingsRef.current = [...buildings];
      setSelection([...units]);
      setSelectedBuildings([...buildings]);
      const g = gameRef.current;
      const first = g === null ? undefined : unitById(g, units[0] ?? -1);
      if (first !== undefined && first.owner === localPlayer()) {
        const info = UNITS[first.kind];
        audioRef.current?.ack(
          info.tags.includes("villager")
            ? 0
            : info.tags.includes("cavalry")
              ? 2
              : first.kind === "monk"
                ? 2 + 1
                : 1,
        );
      }
    },
    [],
  );

  const setPlacing = useCallback((kind: BuildingKind | null) => {
    placingRef.current = kind;
    wallRef.current = null;
    setPlacingState(kind);
    if (kind === null) {
      viewRef.current?.ghost(null, "west", [], false);
    }
  }, []);

  const setPrefs = useCallback((next: Preferences) => {
    prefsRef.current = next;
    setPrefsState(next);
    savePreferences(next);
    audioRef.current?.setVolume(next.volume, next.music);
  }, []);

  const flushStats = useCallback(() => {
    if (playStart.current > 0) {
      const now = Date.now();
      recordPlayTime(GAME_ID, now - playStart.current, now);
      playStart.current = now;
      invalidateStats();
    }
  }, []);

  /** Puts a game on screen. */
  const launch = useCallback(
    (next: Game, fresh: boolean) => {
      onlineRef.current?.dispose();
      onlineRef.current = null;
      setOnline(null);
      setLocalPlayer(0);
      viewRef.current?.dispose();
      viewRef.current = null;
      gameRef.current = next;
      setGame(next);
      setCanvasKey((key) => key + 1);
      pending.current = [];
      selectionRef.current = new Set();
      buildingsRef.current = [];
      setSelection([]);
      setSelectedBuildings([]);
      setPlacing(null);
      finished.current = next.over !== null;
      lastAutosave.current = next.time;
      cameraMoved.current = 0;
      commandsGiven.current = new Set();
      const isTutorial = next.settings.mode === "tutorial";
      tutorialRef.current = isTutorial ? 0 : -1;
      setTutorial(tutorialRef.current);
      setPaused(false);
      pausedRef.current = false;
      setMenuOpen(false);
      setWindow(null);
      setMessages([]);
      setPhase("play");
      setLoading(true);
      if (fresh && !isTutorial) {
        recordGameStarted(GAME_ID, Date.now());
        invalidateStats();
      }
      playStart.current = Date.now();
      if (audioRef.current === null) {
        audioRef.current = createAudio();
      }
      audioRef.current.setVolume(
        prefsRef.current.volume,
        prefsRef.current.music,
      );
      audioRef.current.resume();
    },
    [setPlacing],
  );

  const start = useCallback(
    (settings: GameSettings, seed: number) => {
      launch(createGame(seed, settings), true);
    },
    [launch],
  );

  const startMission = useCallback(
    (id: string) => {
      const mission = missionById(id);
      if (mission !== undefined) {
        launch(createGame(mission.seed, mission.settings), true);
      }
    },
    [launch],
  );

  const startTutorial = useCallback(() => {
    launch(createGame(TUTORIAL_SEED, TUTORIAL_SETTINGS), true);
  }, [launch]);

  const saveTo = useCallback((slot: number) => {
    const g = gameRef.current;
    let ok = false;
    if (g !== null) {
      const saved: SavedGame = {
        savedAt: Date.now(),
        label: labelOf(g),
        data: toSave(g),
      };
      ok = writeSave(slot, saved);
    }
    return ok;
  }, []);

  const loadFrom = useCallback(
    (slot: number) => {
      const saved = loadSave(slot);
      const g = saved === null ? null : fromSave(saved.data);
      if (g !== null) {
        launch(g, false);
      }
      return g !== null;
    },
    [launch],
  );

  const toMenu = useCallback(() => {
    const g = gameRef.current;
    if (g !== null && g.over === null && g.settings.mode !== "tutorial") {
      saveTo(0);
    }
    flushStats();
    playStart.current = 0;
    try {
      window.sessionStorage.removeItem(RUNNING_KEY);
    } catch {
      // Nothing to forget without storage.
    }
    roomRef.current = null;
    setLobbyResume(null);
    onlineRef.current?.dispose();
    onlineRef.current = null;
    setOnline(null);
    setLocalPlayer(0);
    viewRef.current?.dispose();
    viewRef.current = null;
    gameRef.current = null;
    setGame(null);
    setPhase("menu");
  }, [flushStats, saveTo]);

  const startOnline = useCallback(
    (begin: OnlineStart) => {
      // A rejoiner comes in with the authority's snapshot of the match.
      const loaded =
        begin.snapshot === undefined ? null : fromSave(begin.snapshot);
      const next = loaded ?? createGame(begin.start.seed, begin.start.settings);
      launch(next, loaded === null);
      setLocalPlayer(begin.local);
      setLobbyResume(null);
      try {
        window.sessionStorage.setItem(RUNNING_KEY, begin.net.code);
      } catch {
        // Without storage a reload simply cannot find its way back.
      }
      const name = begin.start.settings.players[begin.local]?.name ?? "";
      onlineRef.current = createOnlineGame(
        begin,
        next,
        name,
        (replaced) => {
          gameRef.current = replaced;
          setGame(replaced);
        },
        loaded !== null,
      );
      playedStart.current = begin.start.id;
      roomRef.current = begin.net;
      setOnline(onlineRef.current.view());
    },
    [launch],
  );

  const backToLobby = useCallback(() => {
    const room = roomRef.current;
    onlineRef.current?.close();
    onlineRef.current = null;
    setOnline(null);
    setLocalPlayer(0);
    flushStats();
    viewRef.current?.dispose();
    viewRef.current = null;
    gameRef.current = null;
    setGame(null);
    try {
      window.sessionStorage.removeItem(RUNNING_KEY);
    } catch {
      // Nothing to forget without storage.
    }
    setLobbyResume(
      room === null ? null : { net: room, played: playedStart.current },
    );
    setPhase("online");
  }, [flushStats]);

  const lookAt = useCallback((x: number, y: number) => {
    viewRef.current?.lookAt(x, y);
  }, []);

  const dismiss = useCallback((id: number) => {
    setMessages((list) => list.filter((m) => m.id !== id));
  }, []);

  const endTutorial = useCallback(() => {
    tutorialRef.current = -1;
    setTutorial(-1);
  }, []);

  // The view: made when a game is on screen, freed when it goes.
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (
      phase === "play" &&
      game !== null &&
      canvas !== null &&
      viewRef.current === null
    ) {
      void import("@/games/dawn-of-kingdoms/render/view").then(
        ({ createView }) => {
          if (!cancelled && gameRef.current === game) {
            const view = createView(
              canvas,
              game,
              localPlayer(),
              prefsRef.current.quality,
            );
            if (view === null) {
              setNoWebgl(true);
            } else {
              viewRef.current = view;
            }
            setLoading(false);
          }
        },
      );
    }
    return () => {
      cancelled = true;
    };
  }, [phase, game]);

  // The loop.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let acc = 0;
    let uiClock = 0;
    let frames = 0;
    let fpsClock = 0;
    let soundClock = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      const view = viewRef.current;
      const onlineGame = onlineRef.current;
      if (g !== null && view !== null) {
        if (onlineGame !== null) {
          acc = onlineGame.frame(dt, now) * TICK;
        } else if (!pausedRef.current && g.over === null) {
          acc += dt * speedRef.current;
          let steps = 0;
          while (acc >= TICK && steps < MAX_STEPS) {
            for (const command of pending.current.splice(0)) {
              applyCommand(g, command);
            }
            stepGame(g);
            acc -= TICK;
            steps += 1;
          }
          if (steps >= MAX_STEPS) {
            acc = 0;
          }
        } else if (onlineGame === null) {
          // Paused: orders still go in, so the player can plan.
          for (const command of pending.current.splice(0)) {
            applyCommand(g, command);
          }
        }
        const events = g.events.splice(0);
        handleEvents(g, events);
        view.absorb(g, events);
        panCamera(view, dt);
        view.render(
          g,
          Math.min(1, acc / TICK),
          dt,
          selectionRef.current,
          buildingsRef.current[0] ?? -1,
        );
        soundClock += dt;
        battle.current *= BATTLE_DECAY ** (dt * 10);
        if (soundClock > 0.25) {
          soundClock = 0;
          audioRef.current?.tick(
            Math.min(1, battle.current / 10),
            0,
            g.buildings.some(
              (b) => b.kind === "blacksmith" && b.owner === localPlayer(),
            ),
          );
        }
        frames += 1;
        fpsClock += dt;
        uiClock += dt * 1000;
        if (uiClock >= UI_MS) {
          uiClock = 0;
          refresh(g);
        }
        if (fpsClock >= 1) {
          setFps(Math.round(frames / fpsClock));
          frames = 0;
          fpsClock = 0;
        }
      }
      frame = requestAnimationFrame(loop);
    };

    /** Moves the camera by keys and the screen edge. */
    const panCamera = (view: DokView, dt: number) => {
      const distance = view.camera().distance;
      const step = distance * PAN_SPEED * dt;
      let right = 0;
      let down = 0;
      const held = keys.current;
      if (held.has("a") || held.has("arrowleft")) right -= step;
      if (held.has("d") || held.has("arrowright")) right += step;
      if (held.has("w") || held.has("arrowup")) down -= step;
      if (held.has("s") || held.has("arrowdown")) down += step;
      if (!prefsRef.current.snapRotation) {
        if (held.has("q")) view.rotateBy(TURN_SPEED * dt);
        if (held.has("e")) view.rotateBy(-TURN_SPEED * dt);
      }
      const canvas = canvasRef.current;
      if (
        prefsRef.current.edgeScroll &&
        mouse.current.inside &&
        canvas !== null
      ) {
        const { x, y } = mouse.current;
        if (x < EDGE) right -= step;
        if (x > canvas.clientWidth - EDGE) right += step;
        if (y < EDGE) down -= step;
        if (y > canvas.clientHeight - EDGE) down += step;
      }
      if (right !== 0 || down !== 0) {
        view.pan(right, down);
        cameraMoved.current += Math.hypot(right, down);
      }
    };

    /** What the screen shows a few times per second. */
    const refresh = (g: Game) => {
      const alive = [...selectionRef.current].filter(
        (id) => unitById(g, id) !== undefined,
      );
      if (alive.length !== selectionRef.current.size) {
        selectionRef.current = new Set(alive);
        setSelection(alive);
      }
      const standing = buildingsRef.current.filter(
        (id) => buildingById(g, id) !== undefined,
      );
      if (standing.length !== buildingsRef.current.length) {
        buildingsRef.current = standing;
        setSelectedBuildings(standing);
      }
      if (
        tutorialRef.current >= 0 &&
        tutorialRef.current < TUTORIAL_STEPS.length
      ) {
        const kinds = alive
          .map((id) => unitById(g, id)?.kind)
          .filter((k): k is UnitKind => k !== undefined);
        const next = tutorialStep(
          g,
          {
            cameraMoved: cameraMoved.current,
            selected: kinds,
            commands: commandsGiven.current,
          },
          tutorialRef.current,
        );
        if (next !== tutorialRef.current) {
          tutorialRef.current = next;
          setTutorial(next);
          audioRef.current?.play("researched");
        }
      }
      if (
        g.over === null &&
        g.settings.mode !== "tutorial" &&
        g.time - lastAutosave.current >= AUTOSAVE_SECONDS
      ) {
        lastAutosave.current = g.time;
        // Written when the browser is idle, so the 10 to 20 ms it takes on
        // a large map do not land in a frame that is being drawn.
        const write = () => {
          writeSave(0, {
            savedAt: Date.now(),
            label: labelOf(g),
            data: toSave(g),
          });
        };
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(write, { timeout: AUTOSAVE_IDLE_MS });
        } else {
          write();
        }
      }
      if (g.over !== null && !finished.current) {
        finished.current = true;
        const won =
          g.over.team >= 0 && g.over.team === g.players[localPlayer()].team;
        audioRef.current?.play(won ? "victory" : "defeat");
        if (g.settings.mode !== "tutorial") {
          recordGameFinished(GAME_ID, {
            won,
            durationMs: g.time * 1000,
            finishedAt: Date.now(),
          });
          invalidateStats();
        }
      }
      setMessages((list) => {
        const now = Date.now();
        return list.some((m) => m.until <= now)
          ? list.filter((m) => m.until > now)
          : list;
      });
      if (onlineRef.current !== null) {
        const view = onlineRef.current.view();
        setOnline(view);
        // The pause is the room's: the button and the notice follow it.
        const seen = pauseSeen.current;
        if (view.pausedBy !== seen.by) {
          if (view.pausedBy !== null) {
            say(`Pausiert von ${view.pausedBy}`, "info");
          } else if (view.resumedBy !== null) {
            say(`Fortgesetzt von ${view.resumedBy}`, "info");
          }
          pauseSeen.current = { by: view.pausedBy, last: view.resumedBy };
          pausedRef.current = view.pausedBy !== null;
          setPaused(view.pausedBy !== null);
        }
      }
      setVersion((v) => v + 1);
    };

    /** Messages and sounds for what happened. */
    const handleEvents = (g: Game, events: readonly GameEvent[]) => {
      const view = viewRef.current;
      const cam = view?.camera();
      const me = g.players[localPlayer()];
      const near = (x: number, y: number) => {
        const d = cam === undefined ? 0 : Math.hypot(x - cam.x, y - cam.y);
        return Math.max(0, 1 - d / ((cam?.distance ?? 30) * 1.4));
      };
      const sound = (kind: SoundKind, x: number, y: number) => {
        const tile = Math.floor(y) * g.map.n + Math.floor(x);
        const gain = near(x, y);
        if (gain > 0 && (g.settings.revealed || me.visible[tile] === 1)) {
          audioRef.current?.play(kind, 0, gain);
        }
      };
      for (const event of events) {
        switch (event.type) {
          case "hit":
            battle.current += 1;
            sound(
              event.kind === "melee"
                ? "sword"
                : event.kind === "stone" || event.kind === "fire"
                  ? "impact"
                  : event.kind === "building"
                    ? "hammer"
                    : "arrow",
              event.x,
              event.y,
            );
            break;
          case "chop":
            sound("chop", event.x, event.y);
            break;
          case "destroyed":
            sound("collapse", event.x, event.y);
            if (event.owner === localPlayer()) {
              say(`${BUILDING_NAMES[event.kind]} zerstört`, "bad", {
                x: event.x,
                y: event.y,
              });
            }
            break;
          case "built":
            if (event.owner === localPlayer()) {
              say(`${BUILDING_NAMES[event.kind]} fertig`, "good");
              audioRef.current?.play("hammer");
            }
            break;
          case "trained":
            if (event.owner === localPlayer()) {
              audioRef.current?.play("trained");
            }
            break;
          case "researched":
            if (event.owner === localPlayer()) {
              say(
                `Erforscht: ${TECH_TEXTS[event.tech]?.name ?? event.tech}`,
                "good",
              );
              audioRef.current?.play("researched");
            }
            break;
          case "age":
            if (event.owner === localPlayer()) {
              say(`Du hast die ${AGE_NAMES[event.age]} erreicht!`, "good");
              audioRef.current?.play("age");
            } else {
              say(
                `${g.players[event.owner].name} hat die ${AGE_NAMES[event.age]} erreicht.`,
                "info",
              );
            }
            break;
          case "alarm":
            if (event.owner === localPlayer()) {
              lastAlarm.current = { x: event.x, y: event.y };
              say(
                event.town
                  ? "Dein Stadtzentrum wird angegriffen!"
                  : "Du wirst angegriffen!",
                "bad",
                { x: event.x, y: event.y },
              );
              audioRef.current?.play("alarm");
            }
            break;
          case "refused":
            if (event.owner === localPlayer()) {
              const text = REFUSAL_TEXTS[event.reason];
              if (
                text !== lastRefusal.current.text ||
                Date.now() - lastRefusal.current.at > 1500
              ) {
                lastRefusal.current = { text, at: Date.now() };
                say(text, "bad");
                audioRef.current?.play("refuse");
              }
            }
            break;
          case "defeated":
            say(
              event.owner === localPlayer()
                ? "Du wurdest besiegt."
                : `${g.players[event.owner].name} wurde besiegt.`,
              event.owner === localPlayer() ? "bad" : "good",
            );
            break;
          case "diplomacy": {
            if (event.from === localPlayer() || event.to === localPlayer()) {
              const other =
                g.players[event.from === localPlayer() ? event.to : event.from];
              const words =
                event.relation === "war"
                  ? "Krieg mit"
                  : event.relation === "peace"
                    ? "Frieden mit"
                    : event.relation === "ally"
                      ? "Bündnis mit"
                      : "Handelsabkommen mit";
              say(
                `${words} ${other.name}`,
                event.relation === "war" ? "bad" : "good",
              );
            }
            break;
          }
          case "mission":
            say(missionLine(g, event.text), "info");
            break;
          case "relic":
            if (event.owner === localPlayer()) {
              audioRef.current?.play("relic");
            }
            break;
          case "point":
            say(
              event.owner === localPlayer()
                ? "Strategischer Punkt eingenommen"
                : `${g.players[event.owner].name} nimmt einen strategischen Punkt ein`,
              event.owner === localPlayer() ? "good" : "bad",
            );
            break;
          case "left":
            say(
              `${g.players[event.owner].name} hat das Spiel verlassen - die KI übernimmt.`,
              "info",
            );
            break;
          case "rout":
            if (event.owner === localPlayer()) {
              say("Deine Truppen fliehen!", "bad", { x: event.x, y: event.y });
            }
            break;
          case "died":
          case "fire":
            break;
        }
      }
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [say]);

  // Pointer input on the map.
  useEffect(() => {
    const stage = stageRef.current;
    let detach = () => undefined as void;
    if (phase === "play" && stage !== null) {
      detach = attachInput(stage, {
        drawing: () => placingRef.current === "wall",
        boxMode: () => boxModeRef.current,
        onIntent: (intent) => pointer(intent),
      });
      // Edge scrolling looks at the whole window, so the screen edge works
      // under the bars too.
      const track = (event: PointerEvent) => {
        const canvas = canvasRef.current;
        if (canvas !== null) {
          const rect = canvas.getBoundingClientRect();
          mouse.current.x = event.clientX - rect.left;
          mouse.current.y = event.clientY - rect.top;
          mouse.current.inside =
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom &&
            event.pointerType === "mouse";
        }
      };
      const leave = () => {
        mouse.current.inside = false;
      };
      window.addEventListener("pointermove", track);
      document.documentElement.addEventListener("pointerleave", leave);
      const inner = detach;
      detach = () => {
        inner();
        window.removeEventListener("pointermove", track);
        document.documentElement.removeEventListener("pointerleave", leave);
      };
    }

    /** Handles one pointer intention. */
    const pointer = (intent: PointerIntent) => {
      const g = gameRef.current;
      const view = viewRef.current;
      if (g !== null && view !== null) {
        audioRef.current?.resume();
        switch (intent.type) {
          case "hover":
            ghostAt(
              g,
              view,
              placingRef.current,
              wallRef.current !== null,
              intent.x,
              intent.y,
            );
            break;
          case "rotate":
            view.rotateBy(-intent.dx * DRAG_TURN);
            cameraMoved.current += Math.abs(intent.dx) * DRAG_TURN * 2;
            if (intent.done && prefsRef.current.snapRotation) {
              view.snap();
            }
            break;
          case "zoom":
            view.zoom(intent.factor);
            cameraMoved.current += 1;
            break;
          case "pan": {
            const distance = view.camera().distance;
            view.pan(
              -intent.dx * distance * TOUCH_PAN * 0.5,
              -intent.dy * distance * TOUCH_PAN * 0.5,
            );
            cameraMoved.current +=
              Math.hypot(intent.dx, intent.dy) * distance * TOUCH_PAN * 0.5;
            break;
          }
          case "drag":
            if (placingRef.current === "wall") {
              const a = view.groundAt(intent.x0, intent.y0);
              const b = view.groundAt(intent.x1, intent.y1);
              if (a !== null && b !== null) {
                wallRef.current = {
                  x0: Math.floor(a.x),
                  y0: Math.floor(a.y),
                  x1: Math.floor(b.x),
                  y1: Math.floor(b.y),
                };
                const tiles = wallLine(
                  wallRef.current.x0,
                  wallRef.current.y0,
                  wallRef.current.x1,
                  wallRef.current.y1,
                );
                const ok = buildRefusal(g, localPlayer(), "wall") === null;
                view.ghost("wall", g.players[localPlayer()].civ, tiles, ok);
                if (intent.done) {
                  issue({
                    type: "wall",
                    player: localPlayer(),
                    units: villagersIn(g, selectionRef.current),
                    ...wallRef.current,
                  });
                  wallRef.current = null;
                  setPlacing(null);
                }
              }
            } else {
              setBox(
                intent.done
                  ? null
                  : {
                      x0: intent.x0,
                      y0: intent.y0,
                      x1: intent.x1,
                      y1: intent.y1,
                    },
              );
            }
            break;
          case "box": {
            const ids = view.unitsInRect(
              intent.x0,
              intent.y0,
              intent.x1,
              intent.y1,
            );
            const own = ids.filter(
              (id) => unitById(g, id)?.owner === localPlayer(),
            );
            // Military first: a box over soldiers and villagers takes the soldiers.
            const soldiers = own.filter((id) =>
              UNITS[unitById(g, id)?.kind ?? "villager"].tags.includes(
                "military",
              ),
            );
            const chosen = soldiers.length > 0 ? soldiers : own;
            select(
              intent.shift
                ? [...new Set([...selectionRef.current, ...chosen])]
                : chosen,
              [],
            );
            setBoxMode(false);
            boxModeRef.current = false;
            break;
          }
          case "click":
            click(g, view, intent);
            break;
          case "command":
            command(g, view, intent.x, intent.y, intent.shift);
            break;
        }
      }
    };

    /** A left click or a tap. */
    const click = (
      g: Game,
      view: DokView,
      intent: Extract<PointerIntent, { type: "click" }>,
    ) => {
      const kind = placingRef.current;
      if (kind !== null && kind !== "wall") {
        const spot = spotAt(view, kind, intent.x, intent.y);
        if (spot !== null) {
          issue({
            type: "place",
            player: localPlayer(),
            units: villagersIn(g, selectionRef.current),
            kind,
            x: spot.x,
            y: spot.y,
          });
          if (!intent.shift) {
            setPlacing(null);
          }
        }
      } else if (modeRef.current !== "normal") {
        command(g, view, intent.x, intent.y, intent.shift);
      } else {
        const pick = view.pick(intent.x, intent.y, g);
        const hasSelection =
          selectionRef.current.size > 0 || buildingsRef.current.length > 0;
        const ownUnit =
          pick.type === "unit" && unitById(g, pick.id)?.owner === localPlayer();
        if (
          intent.touch &&
          hasSelection &&
          !ownUnit &&
          pick.type !== "building"
        ) {
          command(g, view, intent.x, intent.y, false);
        } else if (pick.type === "unit") {
          const unit = unitById(g, pick.id);
          if (intent.double && unit !== undefined) {
            const same = view.unitsOnScreen().filter((id) => {
              const other = unitById(g, id);
              return (
                other !== undefined &&
                other.kind === unit.kind &&
                other.owner === unit.owner
              );
            });
            select(same, []);
          } else if (intent.shift && unit?.owner === localPlayer()) {
            const next = new Set(selectionRef.current);
            if (next.has(pick.id)) {
              next.delete(pick.id);
            } else {
              next.add(pick.id);
            }
            select([...next], []);
          } else {
            select([pick.id], []);
          }
        } else if (pick.type === "building") {
          const building = buildingById(g, pick.id);
          if (
            intent.double &&
            building !== undefined &&
            building.owner === localPlayer()
          ) {
            select(
              [],
              g.buildings
                .filter(
                  (b) => b.owner === localPlayer() && b.kind === building.kind,
                )
                .map((b) => b.id),
            );
          } else if (intent.shift && building?.owner === localPlayer()) {
            select([], [...new Set([...buildingsRef.current, pick.id])]);
          } else if (
            intent.touch &&
            hasSelection &&
            building !== undefined &&
            building.owner !== localPlayer()
          ) {
            command(g, view, intent.x, intent.y, false);
          } else {
            select([], [pick.id]);
          }
        } else if (!intent.shift) {
          select([], []);
        }
      }
    };

    /** A right click or an order tap. */
    const command = (
      g: Game,
      view: DokView,
      x: number,
      y: number,
      shift: boolean,
    ) => {
      if (placingRef.current !== null) {
        setPlacing(null);
      } else {
        const pick = view.pick(x, y, g);
        const ownBuildings = buildingsRef.current.filter(
          (id) => buildingById(g, id)?.owner === localPlayer(),
        );
        const cmd = smartCommand(
          g,
          localPlayer(),
          [...selectionRef.current],
          ownBuildings,
          pick,
          modeRef.current,
          formationRef.current,
        );
        if (cmd !== null) {
          issue(cmd);
          const unit = unitById(g, [...selectionRef.current][0] ?? -1);
          if (unit !== undefined) {
            const info = UNITS[unit.kind];
            audioRef.current?.ack(
              info.tags.includes("villager")
                ? 0
                : info.tags.includes("cavalry")
                  ? 2
                  : 1,
            );
          }
        }
        if (!shift) {
          modeRef.current = "normal";
          setMode("normal");
        }
      }
    };

    return () => detach();
  }, [phase, issue, select, setPlacing]);

  // Keys.
  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA");
      const g = gameRef.current;
      const view = viewRef.current;
      if (phase === "play" && g !== null && view !== null && !typing) {
        const key = event.key.toLowerCase();
        keys.current.add(key);
        let handled = true;
        if (/^[0-9]$/.test(key)) {
          if (event.ctrlKey || event.metaKey) {
            groups.current.set(key, [...selectionRef.current]);
            say(`Gruppe ${key} gespeichert`, "info");
          } else {
            const ids = (groups.current.get(key) ?? []).filter(
              (id) => unitById(g, id) !== undefined,
            );
            if (ids.length > 0) {
              select(ids, []);
              if (event.shiftKey) {
                const first = unitById(g, ids[0]);
                if (first !== undefined) {
                  view.lookAt(first.x, first.y);
                }
              }
            }
          }
        } else {
          switch (key) {
            case "q":
            case "e":
              // Snapping turns once per press; otherwise the loop turns
              // smoothly while the key is held.
              if (prefsRef.current.snapRotation && !event.repeat) {
                view.rotate(key === "q" ? 1 : -1);
              }
              cameraMoved.current += 2;
              break;
            case "+":
              view.zoom(1 / 1.15);
              break;
            case "-":
              view.zoom(1.15);
              break;
            case " ":
              centreOnSelection(
                g,
                view,
                selectionRef.current,
                buildingsRef.current,
              );
              break;
            case "h":
            case "home": {
              const town = g.buildings.find(
                (b) => b.owner === localPlayer() && b.kind === "townCenter",
              );
              if (town !== undefined) {
                view.lookAt(town.x + town.w / 2, town.y + town.h / 2);
                select([], [town.id]);
              }
              break;
            }
            case ".": {
              const idle = g.units.filter(
                (u) =>
                  u.owner === localPlayer() &&
                  UNITS[u.kind].tags.includes("villager") &&
                  u.order.type === "idle",
              );
              if (idle.length > 0) {
                const index = idle.findIndex((u) =>
                  selectionRef.current.has(u.id),
                );
                const next = idle[(index + 1) % idle.length];
                select([next.id], []);
                view.lookAt(next.x, next.y);
              }
              break;
            }
            case "backspace":
              if (lastAlarm.current !== null) {
                view.lookAt(lastAlarm.current.x, lastAlarm.current.y);
              }
              break;
            case "x":
              issue({
                type: "stop",
                player: localPlayer(),
                units: [...selectionRef.current],
              });
              break;
            case "v":
              modeRef.current = "attackMove";
              setMode("attackMove");
              break;
            case "p":
              modeRef.current = "patrol";
              setMode("patrol");
              break;
            case "r":
              issue({
                type: "retreat",
                player: localPlayer(),
                units: [...selectionRef.current],
              });
              break;
            case "delete":
              issue({
                type: "delete",
                player: localPlayer(),
                ids: [...selectionRef.current, ...buildingsRef.current],
              });
              break;
            case "escape":
              if (placingRef.current !== null) {
                setPlacing(null);
              } else if (modeRef.current !== "normal") {
                modeRef.current = "normal";
                setMode("normal");
              } else if (
                selectionRef.current.size > 0 ||
                buildingsRef.current.length > 0
              ) {
                select([], []);
              } else {
                setMenuOpen((open) => !open);
              }
              break;
            case "f10":
              setMenuOpen((open) => !open);
              break;
            case "pause":
            case "f3":
              pausedRef.current = !pausedRef.current;
              setPaused(pausedRef.current);
              break;
            default:
              handled = gridActions.current.has(key);
              gridActions.current.get(key)?.();
          }
        }
        if (handled || key.startsWith("arrow") || key === " ") {
          event.preventDefault();
        }
      }
    };
    const onUp = (event: KeyboardEvent) => {
      keys.current.delete(event.key.toLowerCase());
    };
    const onBlur = () => keys.current.clear();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [phase, issue, say, select, setPlacing]);

  // Play time and the debug hooks for the checks.
  useEffect(() => {
    const timer = window.setInterval(flushStats, STATS_EVERY);
    (window as unknown as Record<string, unknown>).dokDebug = {
      game: () => gameRef.current,
      view: () => viewRef.current,
      issue: (command: Command) => issue(command),
      step: (count: number) => {
        const g = gameRef.current;
        for (let k = 0; g !== null && k < count; k += 1) {
          stepGame(g);
        }
      },
      stats: () => viewRef.current?.stats() ?? null,
      // For the resync check: knocks this machine's game out of step.
      perturb: () => {
        const g = gameRef.current;
        if (g !== null) {
          g.players[localPlayer()].res.gold += PERTURB_GOLD;
        }
      },
      checksum: () =>
        gameRef.current === null ? null : checksum(gameRef.current),
      local: () => localPlayer(),
      online: () => onlineRef.current?.view() ?? null,
      checks: () => onlineRef.current?.checks() ?? [],
      // For the performance check: an army out of nowhere.
      spawn: (
        kind: UnitKind,
        owner: number,
        x: number,
        y: number,
        count: number,
      ) => {
        const g = gameRef.current;
        const ids: number[] = [];
        for (let k = 0; g !== null && k < count; k += 1) {
          ids.push(
            placeUnit(g, kind, owner, x + (k % 10), y + Math.floor(k / 10)).id,
          );
        }
        return ids;
      },
      screenOf: (x: number, y: number) =>
        viewRef.current?.screenOf(x, y) ?? null,
      lookAt: (x: number, y: number) => viewRef.current?.lookAt(x, y, true),
    };
    return () => {
      window.clearInterval(timer);
      flushStats();
    };
  }, [flushStats, issue]);

  // Dispose the view and the sound when the page goes.
  useEffect(
    () => () => {
      viewRef.current?.dispose();
      viewRef.current = null;
      audioRef.current?.dispose();
      audioRef.current = null;
    },
    [],
  );

  const state: DokState = {
    phase,
    setPhase,
    game,
    version,
    canvasKey,
    selection,
    selectedBuildings,
    placing,
    mode,
    formation,
    messages,
    paused,
    speed,
    window: window_,
    menuOpen,
    box,
    boxMode,
    tutorial,
    fps,
    noWebgl,
    loading,
    prefs,
    start,
    startMission,
    startTutorial,
    loadFrom,
    saveTo,
    toMenu,
    issue,
    select,
    setPlacing,
    setMode: (next) => {
      modeRef.current = next;
      setMode(next);
    },
    setFormation: (next) => {
      formationRef.current = next;
      setFormation(next);
    },
    setPaused: (next) => {
      onlineRef.current?.pause(next);
      pausedRef.current = next;
      setPaused(next);
    },
    setSpeed: (next) => {
      speedRef.current = next;
      setSpeed(next);
    },
    setWindow,
    setMenuOpen,
    setBoxMode: (on) => {
      boxModeRef.current = on;
      setBoxMode(on);
    },
    setPrefs,
    lookAt,
    dismiss,
    endTutorial,
    online,
    startOnline,
    backToLobby,
    lobbyResume,
    requestResync: () => onlineRef.current?.requestResync(),
    sendChat: (text) => onlineRef.current?.chat(text),
  };
  return { state, canvasRef, stageRef, viewRef, gridRef: gridActions };
}

/**
 * The menu label of a game.
 *
 * @param game - the game
 * @returns mode, map and time in words
 */
function labelOf(game: Game): string {
  const minutes = Math.floor(game.time / 60);
  const mission = MISSION_TEXTS[game.settings.mission]?.title;
  const what =
    mission ??
    (game.settings.mode === "tutorial"
      ? "Tutorial"
      : `Gefecht, ${game.players.length} Spieler`);
  return `${what} - ${minutes} min`;
}

/**
 * The words of a mission event.
 *
 * @param game - the game
 * @param key - the event text key
 * @returns the line
 */
function missionLine(game: Game, key: string): string {
  const [kind, id] = key.split(":");
  const goals = MISSION_TEXTS[game.settings.mission]?.goals ?? {};
  let line: string;
  if (kind === "goal" && id !== undefined) {
    line = `Ziel erreicht: ${goals[id] ?? id}`;
  } else if (kind === "failed" && id !== undefined) {
    line = `Ziel verfehlt: ${goals[id] ?? id}`;
  } else {
    line = MISSION_LINES[key] ?? key;
  }
  return line;
}

/**
 * The selected own villagers.
 *
 * @param g - the game
 * @param selection - selected unit ids
 * @returns their ids
 */
function villagersIn(g: Game, selection: ReadonlySet<number>): number[] {
  return [...selection].filter((id) => {
    const unit = unitById(g, id);
    return (
      unit !== undefined &&
      unit.owner === localPlayer() &&
      UNITS[unit.kind].tags.includes("villager")
    );
  });
}

/**
 * The top-left tile of a building placed under the pointer.
 *
 * @param view - the view
 * @param kind - the building
 * @param x - pointer x, CSS pixels
 * @param y - pointer y, CSS pixels
 * @returns the tile, or null off the map
 */
function spotAt(
  view: DokView,
  kind: BuildingKind,
  x: number,
  y: number,
): { x: number; y: number } | null {
  const ground = view.groundAt(x, y);
  const size = BUILDINGS[kind].size;
  return ground === null
    ? null
    : {
        x: Math.floor(ground.x - size / 2 + 1 / 2),
        y: Math.floor(ground.y - size / 2 + 1 / 2),
      };
}

/**
 * Moves the ghost of the building being placed.
 *
 * @param g - the game
 * @param view - the view
 * @param kind - what is being placed, null for nothing
 * @param drawing - true while a wall line is being drawn
 * @param x - pointer x
 * @param y - pointer y
 */
function ghostAt(
  g: Game,
  view: DokView,
  kind: BuildingKind | null,
  drawing: boolean,
  x: number,
  y: number,
): void {
  if (kind !== null && kind !== "wall") {
    const spot = spotAt(view, kind, x, y);
    if (spot !== null) {
      const ok =
        buildRefusal(g, localPlayer(), kind) === null &&
        placementRefusal(g, localPlayer(), kind, spot.x, spot.y) === null;
      view.ghost(kind, g.players[localPlayer()].civ, [spot], ok);
    }
  } else if (kind === "wall" && !drawing) {
    const ground = view.groundAt(x, y);
    if (ground !== null) {
      view.ghost(
        "wall",
        g.players[localPlayer()].civ,
        [{ x: Math.floor(ground.x), y: Math.floor(ground.y) }],
        buildRefusal(g, localPlayer(), "wall") === null,
      );
    }
  }
}

/**
 * Looks at the middle of the selection.
 *
 * @param g - the game
 * @param view - the view
 * @param selection - selected units
 * @param buildings - selected buildings
 */
function centreOnSelection(
  g: Game,
  view: DokView,
  selection: ReadonlySet<number>,
  buildings: readonly number[],
): void {
  const units = [...selection]
    .map((id) => unitById(g, id))
    .filter((u): u is Unit => u !== undefined);
  const building = buildingById(g, buildings[0] ?? -1);
  if (units.length > 0) {
    view.lookAt(
      units.reduce((s, u) => s + u.x, 0) / units.length,
      units.reduce((s, u) => s + u.y, 0) / units.length,
    );
  } else if (building !== undefined) {
    view.lookAt(building.x + building.w / 2, building.y + building.h / 2);
  }
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
