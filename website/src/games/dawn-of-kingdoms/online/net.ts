/**
 * The online room of Dawn of Kingdoms in the Firebase Realtime Database:
 * who is there, the lobby, the starts, and per game the lockstep turns,
 * controls, pause, resync and rejoin requests, snapshots and chat.
 *
 * @module
 * @remarks
 * Everything lives under `rooms/dawn-of-kingdoms-{code}` - the database
 * rules only allow paths under `rooms/`. Every value is a JSON string, so
 * the database cannot drop empty arrays or nulls from it:
 * - `members/{uid}` - presence, removed when the tab drops off
 * - `picks/{uid}` - a player's civilisation, team, colour and ready flag
 * - `lobby` - slots, map settings and the host, written by the host
 * - `start` - the latest start: id, seed, settings and seats
 * - `chat/{pushId}` - chat lines
 * - `game-{startId}/...` - one match: `turns/{turn}/{player}`,
 *   `control/{turn}`, `pause`, `resync`, `rejoin/{uid}`, `snapshot`
 *
 * Turn slots are **written once**: a transaction only fills an empty slot.
 * So when the authority fills the slots of a player who dropped out, and
 * that player's own queued writes arrive later, the first value at the
 * server stays - every machine sees the same commands.
 */
import {
  get,
  onChildAdded,
  onChildChanged,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  runTransaction,
  set,
  type Database,
  type DataSnapshot,
} from "firebase/database";
import type { Turn } from "@/games/dawn-of-kingdoms/engine/lockstep";
import type {
  CivId,
  Difficulty,
  GameSettings,
  Personality,
} from "@/games/dawn-of-kingdoms/engine/types";

/** The game's prefix of room paths. */
const ROOM_PREFIX = "rooms/dawn-of-kingdoms-";

/** A player present in the room. */
export type Member = {
  readonly uid: string;
  readonly name: string;
  readonly joinedAt: number;
};

/** What a player chose in the lobby. */
export type Pick = {
  readonly civ: CivId;
  readonly team: number;
  readonly color: number;
  readonly ready: boolean;
};

/** One seat of the game being set up. */
export type Slot = Pick &
  (
    | { readonly kind: "human"; readonly uid: string; readonly name: string }
    | {
        readonly kind: "ai";
        readonly personality: Personality;
        readonly difficulty: Difficulty;
      }
  );

/** The lobby as the host keeps it. */
export type Lobby = {
  readonly host: string;
  readonly slots: readonly Slot[];
  readonly settings: Omit<GameSettings, "players" | "mode" | "mission">;
  /** The start id of the match being played, null in the lobby. */
  readonly running?: number | null;
};

/** What starts a game on every machine. */
export type Start = {
  /** Unique per match; names the match's data in the room. */
  readonly id: number;
  readonly seed: number;
  readonly settings: GameSettings;
  /** The uid of each player id, null for computer players. */
  readonly seats: readonly (string | null)[];
};

/** Who paused and who last let the game go on. */
export type PauseState = {
  readonly by: string | null;
  readonly last: string | null;
};

/** A game state to load: for a resync (`for` null) or for one rejoiner. */
export type Snapshot = {
  readonly id: number;
  readonly data: string;
  readonly for: string | null;
};

/** A chat line. */
export type ChatLine = {
  readonly id: string;
  readonly name: string;
  readonly text: string;
};

/** The room connection. */
export type DokNet = {
  readonly code: string;
  readonly uid: string;
  readonly join: (name: string) => Promise<void>;
  readonly onMembers: (listener: (members: readonly Member[]) => void) => void;
  readonly setPick: (pick: Pick) => Promise<void>;
  readonly onPicks: (
    listener: (picks: ReadonlyMap<string, Pick>) => void,
  ) => void;
  readonly writeLobby: (lobby: Lobby) => Promise<void>;
  readonly onLobby: (listener: (lobby: Lobby) => void) => void;
  readonly writeStart: (start: Start) => Promise<void>;
  readonly onStart: (listener: (start: Start) => void) => void;
  /** Whether a match is running in the room, for joining late. */
  readonly readStart: () => Promise<Start | null>;
  /** Points the match data at one start. */
  readonly useGame: (startId: number) => void;
  readonly sendTurn: (turn: Turn) => void;
  /** Fills a player's turn slot with nothing, if it is still empty. */
  readonly fillTurn: (turn: number, player: number) => void;
  readonly onTurn: (listener: (turn: Turn) => void) => void;
  readonly writeControl: (turn: number, players: readonly number[]) => void;
  readonly onControl: (
    listener: (turn: number, players: readonly number[]) => void,
  ) => void;
  readonly setPause: (paused: boolean) => void;
  readonly onPause: (listener: (pause: PauseState) => void) => void;
  readonly requestResync: () => void;
  readonly onResync: (listener: (at: number) => void) => void;
  readonly requestRejoin: () => void;
  readonly onRejoin: (listener: (uid: string, at: number) => void) => void;
  readonly writeSnapshot: (snapshot: Snapshot) => void;
  readonly onSnapshot: (listener: (snapshot: Snapshot) => void) => void;
  readonly sendChat: (name: string, text: string) => void;
  readonly onChat: (listener: (line: ChatLine) => void) => void;
  /** Removes turns that every machine has long run. */
  readonly pruneTurns: (before: number) => void;
  /** Whether the room exists (for joining). */
  readonly exists: () => Promise<boolean>;
  /** Stops the listeners of the running match (back to the lobby). */
  readonly leaveGame: () => void;
  readonly disconnect: () => Promise<void>;
};

/**
 * Connects to a room.
 *
 * @param database - the database
 * @param code - the room code
 * @param uid - this player's anonymous user id
 * @returns the connection
 */
export function connectRoom(
  database: Database,
  code: string,
  uid: string,
): DokNet {
  const root = `${ROOM_PREFIX}${code}`;
  const stops: (() => void)[] = [];
  const gameStops: (() => void)[] = [];
  let gamePath = `${root}/game-0`;
  const watch = (path: string, listener: (snapshot: DataSnapshot) => void) => {
    stops.push(onValue(ref(database, `${root}/${path}`), listener));
  };
  const watchGame = (
    path: string,
    listener: (snapshot: DataSnapshot) => void,
  ) => {
    gameStops.push(onValue(ref(database, `${gamePath}/${path}`), listener));
  };
  const write = (path: string, value: unknown) =>
    set(ref(database, `${root}/${path}`), JSON.stringify(value));
  const writeGame = (path: string, value: unknown) =>
    set(ref(database, `${gamePath}/${path}`), JSON.stringify(value));
  /** Writes a turn slot only while it is empty, judged at the server. */
  const writeOnce = (turn: Turn) => {
    void runTransaction(
      ref(database, `${gamePath}/turns/${turn.turn}/${turn.player}`),
      (current: unknown) =>
        current === null ? JSON.stringify(turn) : undefined,
      { applyLocally: false },
    );
  };
  let memberPath: string | null = null;

  return {
    code,
    uid,
    join: async (name) => {
      memberPath = `${root}/members/${uid}`;
      const member: Member = { uid, name, joinedAt: Date.now() };
      const own = ref(database, memberPath);
      await onDisconnect(own).remove();
      await set(own, JSON.stringify(member));
      // Back after a dropped connection: present again.
      stops.push(
        onValue(ref(database, ".info/connected"), (snapshot) => {
          if (snapshot.val() === true && memberPath !== null) {
            const back = ref(database, memberPath);
            void onDisconnect(back)
              .remove()
              .then(() => set(back, JSON.stringify(member)));
          }
        }),
      );
    },
    onMembers: (listener) =>
      watch("members", (snapshot) => {
        const members = Object.values(
          (snapshot.val() as Record<string, unknown> | null) ?? {},
        )
          .map((raw) => parse<Member>(raw))
          .filter((m): m is Member => m !== null && typeof m.uid === "string")
          .sort(
            (a, b) => a.joinedAt - b.joinedAt || a.uid.localeCompare(b.uid),
          );
        listener(members);
      }),
    setPick: (pick) => write(`picks/${uid}`, pick),
    onPicks: (listener) =>
      watch("picks", (snapshot) => {
        const picks = new Map<string, Pick>();
        for (const [key, raw] of Object.entries(
          (snapshot.val() as Record<string, unknown> | null) ?? {},
        )) {
          const pick = parse<Pick>(raw);
          if (pick !== null) {
            picks.set(key, pick);
          }
        }
        listener(picks);
      }),
    writeLobby: (lobby) => write("lobby", lobby),
    onLobby: (listener) =>
      watch("lobby", (snapshot) => {
        const lobby = parse<Lobby>(snapshot.val());
        if (lobby !== null) {
          listener(lobby);
        }
      }),
    writeStart: (start) => write("start", start),
    onStart: (listener) =>
      watch("start", (snapshot) => {
        const start = parse<Start>(snapshot.val());
        if (start !== null) {
          listener(start);
        }
      }),
    readStart: async () => {
      const snapshot = await get(ref(database, `${root}/start`));
      return parse<Start>(snapshot.val());
    },
    useGame: (startId) => {
      for (const stop of gameStops) {
        stop();
      }
      gameStops.length = 0;
      gamePath = `${root}/game-${startId}`;
    },
    sendTurn: writeOnce,
    fillTurn: (turn, player) => writeOnce({ player, turn, commands: [] }),
    onTurn: (listener) => {
      const take = (snapshot: DataSnapshot) => {
        for (const raw of Object.values(
          (snapshot.val() as Record<string, unknown> | null) ?? {},
        )) {
          const turn = parse<Turn>(raw);
          if (
            turn !== null &&
            typeof turn.turn === "number" &&
            Array.isArray(turn.commands)
          ) {
            listener(turn);
          }
        }
      };
      const turns = ref(database, `${gamePath}/turns`);
      gameStops.push(onChildAdded(turns, take), onChildChanged(turns, take));
    },
    writeControl: (turn, players) => {
      void writeGame(`control/${turn}`, players);
    },
    onControl: (listener) => {
      const take = (snapshot: DataSnapshot) => {
        const players = parse<number[]>(snapshot.val());
        if (players !== null && snapshot.key !== null) {
          listener(Number(snapshot.key), players);
        }
      };
      const control = ref(database, `${gamePath}/control`);
      gameStops.push(
        onChildAdded(control, take),
        onChildChanged(control, take),
      );
    },
    setPause: (paused) => {
      void runTransaction(
        ref(database, `${gamePath}/pause`),
        (current: unknown) => {
          const before = parse<PauseState>(current) ?? { by: null, last: null };
          return JSON.stringify(
            paused ? { by: uid, last: before.last } : { by: null, last: uid },
          );
        },
      );
    },
    onPause: (listener) =>
      watchGame("pause", (snapshot) => {
        listener(parse<PauseState>(snapshot.val()) ?? { by: null, last: null });
      }),
    requestResync: () => {
      void writeGame("resync", { at: Date.now() });
    },
    onResync: (listener) =>
      watchGame("resync", (snapshot) => {
        const request = parse<{ at: number }>(snapshot.val());
        if (request !== null) {
          listener(request.at);
        }
      }),
    requestRejoin: () => {
      void writeGame(`rejoin/${uid}`, { at: Date.now() });
    },
    onRejoin: (listener) => {
      const take = (snapshot: DataSnapshot) => {
        const request = parse<{ at: number }>(snapshot.val());
        if (request !== null && snapshot.key !== null) {
          listener(snapshot.key, request.at);
        }
      };
      const rejoin = ref(database, `${gamePath}/rejoin`);
      gameStops.push(onChildAdded(rejoin, take), onChildChanged(rejoin, take));
    },
    writeSnapshot: (snapshot) => {
      void writeGame("snapshot", snapshot);
    },
    onSnapshot: (listener) =>
      watchGame("snapshot", (snapshot) => {
        const shot = parse<Snapshot>(snapshot.val());
        if (shot !== null) {
          listener(shot);
        }
      }),
    sendChat: (name, text) => {
      void push(ref(database, `${root}/chat`), JSON.stringify({ name, text }));
    },
    onChat: (listener) => {
      stops.push(
        onChildAdded(ref(database, `${root}/chat`), (snapshot) => {
          const line = parse<{ name: string; text: string }>(snapshot.val());
          if (line !== null && snapshot.key !== null) {
            listener({
              id: snapshot.key,
              name: String(line.name),
              text: String(line.text),
            });
          }
        }),
      );
    },
    pruneTurns: (before) => {
      void get(ref(database, `${gamePath}/turns`)).then((snapshot) => {
        for (const key of Object.keys(
          (snapshot.val() as Record<string, unknown> | null) ?? {},
        )) {
          if (Number(key) < before) {
            void remove(ref(database, `${gamePath}/turns/${key}`));
          }
        }
      });
    },
    exists: async () => {
      const snapshot = await get(ref(database, `${root}/lobby`));
      return snapshot.exists();
    },
    leaveGame: () => {
      for (const stop of gameStops) {
        stop();
      }
      gameStops.length = 0;
    },
    disconnect: async () => {
      for (const stop of [...stops, ...gameStops]) {
        stop();
      }
      stops.length = 0;
      gameStops.length = 0;
      if (memberPath !== null) {
        const path = memberPath;
        memberPath = null;
        await onDisconnect(ref(database, path)).cancel();
        await remove(ref(database, path));
      }
    },
  };
}

/**
 * Parses a stored JSON string.
 *
 * @param raw - the stored value
 * @returns the value, or null when it is no valid JSON object
 */
function parse<T>(raw: unknown): T | null {
  let value: T | null = null;
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      value =
        parsed !== null && typeof parsed === "object" ? (parsed as T) : null;
    } catch {
      value = null;
    }
  }
  return value;
}
