/**
 * Deterministic lockstep for online games: every machine runs the same
 * commands at the same step, so only commands travel and the games stay
 * identical. Fingerprints catch a game drifting apart.
 *
 * @module
 * @remarks
 * Time is cut into turns of {@link TURN_TICKS} steps. A player's commands
 * given now are sent for the turn {@link INPUT_DELAY} turns ahead, which
 * hides the network's delay. A turn only runs once every player still in
 * the game has sent theirs. A player who leaves is handed to the computer
 * from an agreed turn on (a control message), after which nobody waits for
 * them any more. The transport (Firebase rooms, see `online/net.ts`) only
 * carries {@link Turn}s and controls; this module knows nothing about it.
 */
import { applyCommand } from "./commands";
import { stepGame } from "./game";
import { checksum } from "./save";
import type { Command, Game } from "./types";

/** Steps per turn: 0.2 seconds. */
export const TURN_TICKS = 2;

/** Turns between giving a command and running it. */
export const INPUT_DELAY = 2;

/** Turns between two fingerprints. */
export const CHECK_EVERY = 25;

/** Turns kept after they ran, for a resync to replay from. */
const KEEP_TURNS = 300;

/** The commands of one player for one turn. */
export type Turn = {
  readonly player: number;
  readonly turn: number;
  readonly commands: readonly Command[];
  /** The sender's fingerprint after an earlier turn. */
  readonly check?: { readonly turn: number; readonly sum: string };
  /** Players taking their seat back from the computer at this turn. */
  readonly back?: readonly number[];
};

/** A running lockstep session. */
export type LockstepSession = {
  game: Game;
  /** Player ids of the humans (computer players need no turns). */
  readonly humans: readonly number[];
  /** The player at this machine. */
  readonly local: number;
  /** Turns received, by turn and player. */
  readonly turns: Map<number, Map<number, Turn>>;
  /** Players handed to the computer, by the turn it happens at. */
  readonly controls: Map<number, number[]>;
  /** Players no longer waited for. */
  readonly left: Set<number>;
  /** The highest turn this machine has sent. */
  sent: number;
  /** Commands given locally, not sent yet. */
  readonly pending: Command[];
  /** Own fingerprints by turn. */
  readonly checks: Map<number, string>;
  /** Others' fingerprints by turn and player. */
  readonly remote: Map<number, Map<number, string>>;
  /** The turn at which a fingerprint differed, null while all agree. */
  desync: number | null;
  /** Who held the last turn up, empty when it ran. */
  waitingFor: number[];
  /** Fingerprints of turns before this one are ignored (after a resync). */
  syncedFrom: number;
  /** Players to hand back with the next own turn sent (authority only). */
  readonly pendingBack: number[];
};

/**
 * Starts a session on a game that is the same on every machine.
 *
 * @param game - the game
 * @param humans - the human players' ids
 * @param local - the player at this machine
 * @returns the session
 */
export function createSession(
  game: Game,
  humans: readonly number[],
  local: number,
  rejoining = false,
): LockstepSession {
  const session: LockstepSession = {
    game,
    humans,
    local,
    turns: new Map(),
    controls: new Map(),
    left: new Set(),
    sent: currentTurn(game) - 1,
    pending: [],
    checks: new Map(),
    remote: new Map(),
    desync: null,
    waitingFor: [],
    pendingBack: [],
    syncedFrom: 0,
  };
  // Nobody can have given commands for the first turns: they are empty.
  // A rejoiner instead takes the others' turns from the room, and its own
  // seat stays with the computer until the turn it is handed back.
  for (
    let turn = currentTurn(game);
    turn < currentTurn(game) + INPUT_DELAY && !rejoining;
    turn += 1
  ) {
    for (const player of humans) {
      receive(session, { player, turn, commands: [] });
    }
  }
  if (rejoining) {
    markLeft(session);
  }
  session.sent = currentTurn(game) + INPUT_DELAY - 1;
  return session;
}

/**
 * The turn a game is at.
 *
 * @param game - the game
 * @returns the turn index
 */
export function currentTurn(game: Game): number {
  return Math.floor(game.tick / TURN_TICKS);
}

/**
 * Takes in a turn, from the network or the local player.
 *
 * @param session - the session
 * @param turn - the turn
 */
export function receive(session: LockstepSession, turn: Turn): void {
  let forTurn = session.turns.get(turn.turn);
  if (forTurn === undefined) {
    forTurn = new Map();
    session.turns.set(turn.turn, forTurn);
  }
  forTurn.set(turn.player, turn);
  if (
    turn.check !== undefined &&
    turn.player !== session.local &&
    turn.check.turn >= session.syncedFrom
  ) {
    let sums = session.remote.get(turn.check.turn);
    if (sums === undefined) {
      sums = new Map();
      session.remote.set(turn.check.turn, sums);
    }
    sums.set(turn.player, turn.check.sum);
    compare(session, turn.check.turn);
  }
}

/**
 * Takes in a control: a player handed to the computer from a turn on.
 *
 * @param session - the session
 * @param turn - from which turn
 * @param players - who left
 */
export function receiveControl(
  session: LockstepSession,
  turn: number,
  players: readonly number[],
): void {
  const known = session.controls.get(turn) ?? [];
  session.controls.set(turn, [...new Set([...known, ...players])]);
}

/**
 * Runs the next step if the turn it belongs to is complete.
 *
 * @param session - the session
 * @param send - sends a local turn to everybody
 * @returns true when the game stepped
 */
export function advance(
  session: LockstepSession,
  send: (turn: Turn) => void,
): boolean {
  const game = session.game;
  const turn = currentTurn(game);
  const boundary = game.tick % TURN_TICKS === 0;
  let ready = true;
  if (boundary) {
    // Our own turn for later goes out now, with what we ordered meanwhile.
    while (session.sent < turn + INPUT_DELAY) {
      session.sent += 1;
      const latest = [...session.checks.keys()].reduce(
        (a, b) => Math.max(a, b),
        -1,
      );
      const own: Turn = {
        player: session.local,
        turn: session.sent,
        commands: session.pending.splice(0),
        ...(session.pendingBack.length > 0
          ? { back: session.pendingBack.splice(0) }
          : {}),
        ...(latest >= 0
          ? { check: { turn: latest, sum: session.checks.get(latest) ?? "" } }
          : {}),
      };
      receive(session, own);
      send(own);
    }
    // Leavers are cut off exactly at their control turn; anything they
    // sent for later turns is ignored on every machine alike.
    const leaving = session.controls.get(turn) ?? [];
    const forTurn = session.turns.get(turn);
    // Who comes back at this turn is in the turn messages themselves, so
    // nobody can run this turn without knowing it.
    const backNow = [...(forTurn?.values() ?? [])].flatMap((t) => t.back ?? []);
    const waiting = session.humans.filter(
      (p) =>
        !leaving.includes(p) &&
        (!session.left.has(p) || backNow.includes(p)) &&
        forTurn?.has(p) !== true,
    );
    session.waitingFor = waiting;
    ready = waiting.length === 0;
    if (ready) {
      for (const player of leaving) {
        if (!session.left.has(player)) {
          session.left.add(player);
          applyCommand(game, { type: "leave", player });
        }
      }
      for (const player of backNow) {
        if (session.left.has(player) && !leaving.includes(player)) {
          session.left.delete(player);
          applyCommand(game, { type: "rejoin", player });
        }
      }
      for (const player of [...session.humans].sort((a, b) => a - b)) {
        if (!session.left.has(player)) {
          for (const command of forTurn?.get(player)?.commands ?? []) {
            // Only commands for the sender's own player count.
            if (command.player === player) {
              applyCommand(game, command);
            }
          }
        }
      }
    }
  }
  if (ready) {
    stepGame(game);
    if (game.tick % TURN_TICKS === 0) {
      const done = currentTurn(game) - 1;
      if (done % CHECK_EVERY === 0) {
        session.checks.set(done, checksum(game));
        compare(session, done);
      }
      session.turns.delete(done - KEEP_TURNS);
      session.checks.delete(done - KEEP_TURNS);
      session.remote.delete(done - KEEP_TURNS);
    }
  }
  return ready;
}

/**
 * Puts a game from a snapshot in place (resync), keeping the turns.
 *
 * @param session - the session
 * @param game - the snapshot's game, at a turn boundary
 */
export function resync(session: LockstepSession, game: Game): void {
  session.game = game;
  session.desync = null;
  session.checks.clear();
  session.remote.clear();
  session.syncedFrom = currentTurn(game);
  session.sent = Math.max(session.sent, currentTurn(game) + INPUT_DELAY - 1);
  session.left.clear();
  markLeft(session);
}

/**
 * Counts every human whom the computer plays as left (after loading a
 * snapshot, where the game itself says who that is).
 *
 * @param session - the session
 */
function markLeft(session: LockstepSession): void {
  for (const player of session.humans) {
    if (session.game.players[player]?.ai !== null) {
      session.left.add(player);
    }
  }
}

/**
 * Compares fingerprints of a turn.
 *
 * @param session - the session
 * @param turn - the turn
 */
function compare(session: LockstepSession, turn: number): void {
  const own = session.checks.get(turn);
  const theirs = session.remote.get(turn);
  if (
    own !== undefined &&
    theirs !== undefined &&
    [...theirs.values()].some((sum) => sum !== own)
  ) {
    session.desync = session.desync ?? turn;
  }
}
