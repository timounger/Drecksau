/**
 * An online game in progress: the lockstep session wired to the room -
 * turns in and out, waiting for slow players, handing players who dropped
 * out to the computer and back when they return, pause, resync from the
 * authority's snapshot, host hand-over and chat.
 *
 * @module
 * @remarks
 * The **authority** is the first human seat still present; it alone
 * decides about drop-outs, rejoins and snapshots. A drop-out is handed to
 * the computer race-free: the authority fills the leaver's empty turn
 * slots up to a cut-off turn (slots are written once, so whatever reached
 * the room first stays) and announces the cut-off; from it on nobody waits
 * for the leaver. A rejoin goes the other way: the authority writes a
 * snapshot for the returning player and names them in its own next turn,
 * from which on they play again - every machine reads that from the turn
 * it has to run anyway.
 */
import { TICK } from "@/games/dawn-of-kingdoms/engine/config/world";
import {
  advance,
  createSession,
  currentTurn,
  INPUT_DELAY,
  receive,
  receiveControl,
  resync,
  TURN_TICKS,
  type LockstepSession,
} from "@/games/dawn-of-kingdoms/engine/lockstep";
import { fromSave, toSave } from "@/games/dawn-of-kingdoms/engine/save";
import type { Command, Game } from "@/games/dawn-of-kingdoms/engine/types";
import type { OnlineStart } from "@/games/dawn-of-kingdoms/components/online-lobby";
import type {
  ChatLine,
  DokNet,
  Lobby,
  Member,
} from "@/games/dawn-of-kingdoms/online/net";

/** What the screen shows of the online game. */
export type OnlineView = {
  /** Names of the players the game waits for. */
  readonly waiting: readonly string[];
  readonly desync: boolean;
  /** True on the machine that decides about leavers and snapshots. */
  readonly authority: boolean;
  /** Name of who paused, null while running. */
  readonly pausedBy: string | null;
  /** Name of who last let the game go on, null if nobody yet. */
  readonly resumedBy: string | null;
  readonly chat: readonly ChatLine[];
  /** Whether this machine leads the lobby (rematch, settings). */
  readonly host: boolean;
};

/** Most steps run per frame when catching up. */
const MAX_STEPS = 8;

/** Milliseconds of waiting before the screen names who it waits for. */
const SHOW_WAIT_MS = 800;

/** Milliseconds of waiting for an absent player before the computer takes over. */
const STALL_MS = 5000;

/** Milliseconds a host may be gone before the authority takes the lobby over. */
const HOST_GONE_MS = 2500;

/** Milliseconds between two clean-ups of old turns in the room. */
const PRUNE_MS = 30000;

/** Turns kept in the room behind the current one. */
const PRUNE_KEEP = 150;

/** Chat lines kept. */
const CHAT_KEEP = 30;

/**
 * The cut-off for a drop-out, counted from the turn everybody waits at:
 * past anything the leaver can have sent (it can be at most this far ahead).
 */
const DROP_AHEAD = INPUT_DELAY * 2 + 2;

/** An online game. */
export type OnlineGame = {
  /**
   * Runs the steps of one frame.
   *
   * @param dt - seconds since the last frame
   * @param now - milliseconds, for timeouts
   * @returns the share of the way to the next step, for drawing
   */
  readonly frame: (dt: number, now: number) => number;
  readonly issue: (command: Command) => void;
  readonly view: () => OnlineView;
  readonly pause: (on: boolean) => void;
  readonly requestResync: () => void;
  readonly chat: (text: string) => void;
  /** This machine's fingerprints by turn, for checking. */
  readonly checks: () => [number, string][];
  /** Stops this match's listeners, keeping the room. */
  readonly close: () => void;
  readonly dispose: () => void;
};

/**
 * Starts the online game on this machine.
 *
 * @param start - what the lobby handed over
 * @param game - the game: fresh from the start, or a rejoiner's snapshot
 * @param name - this player's name, for chat
 * @param onGame - called when a resync replaces the game
 * @param rejoining - true when coming back into a running match
 * @returns the online game
 */
export function createOnlineGame(
  start: OnlineStart,
  game: Game,
  name: string,
  onGame: (game: Game) => void,
  rejoining = false,
): OnlineGame {
  const net: DokNet = start.net;
  net.useGame(start.start.id);
  const session: LockstepSession = createSession(
    game,
    start.humans,
    start.local,
    rejoining,
  );
  const names = start.start.settings.players.map((p) => p.name ?? "");
  const seats = start.start.seats;
  const members = new Map<string, Member>();
  for (const uid of seats) {
    if (uid !== null) {
      members.set(uid, { uid, name: "", joinedAt: 0 });
    }
  }
  const chat: ChatLine[] = [];
  const opened = Date.now();
  let acc = 0;
  let pausedBy: string | null = null;
  let resumedBy: string | null = null;
  let stallSince: number | null = null;
  let waitingShown: string[] = [];
  let resyncWanted = false;
  let lastSnapshot = 0;
  let lastPrune = 0;
  let lobby: Lobby | null = null;
  let hostGoneSince: number | null = null;
  /** Players being dropped, with their cut-off turn. */
  const dropping = new Map<number, number>();
  /** Players asking to come back. */
  const rejoins = new Set<number>();

  /** Whether this machine decides: the first human still present. */
  const authority = () => {
    const first = start.humans.find(
      (p) => !session.left.has(p) && members.has(seats[p] ?? ""),
    );
    return first === start.local;
  };

  /** Hands absent players to the computer from a safe cut-off on. */
  const drop = (players: readonly number[]) => {
    const fresh = players.filter(
      (p) => !dropping.has(p) && !session.left.has(p),
    );
    if (fresh.length > 0) {
      const from = currentTurn(session.game);
      const cutoff = from + DROP_AHEAD;
      for (const player of fresh) {
        for (let turn = from; turn < cutoff; turn += 1) {
          net.fillTurn(turn, player);
        }
        dropping.set(player, cutoff);
      }
      net.writeControl(cutoff, fresh);
    }
  };

  net.onTurn((turn) => receive(session, turn));
  net.onControl((turn, players) => receiveControl(session, turn, players));
  net.onMembers((present) => {
    members.clear();
    for (const member of present) {
      members.set(member.uid, member);
    }
  });
  net.onLobby((next) => {
    lobby = next;
  });
  net.onPause((state) => {
    pausedBy = state.by === null ? null : nameOf(state.by);
    resumedBy = state.last === null ? null : nameOf(state.last);
  });
  net.onResync((at) => {
    if (at > opened && authority()) {
      resyncWanted = true;
    }
  });
  net.onRejoin((uid, at) => {
    const player = seats.indexOf(uid);
    if (at > opened && player >= 0 && player !== start.local) {
      rejoins.add(player);
    }
  });
  net.onSnapshot((shot) => {
    if (shot.for === null && shot.id > lastSnapshot && shot.id > opened) {
      lastSnapshot = shot.id;
      const loaded = fromSave(shot.data);
      if (loaded !== null && !authority()) {
        resync(session, loaded);
        onGame(loaded);
      }
    }
  });
  net.onChat((line) => {
    chat.push(line);
    chat.splice(0, Math.max(0, chat.length - CHAT_KEEP));
  });

  /** The name of a player by uid. */
  function nameOf(uid: string): string {
    const index = seats.indexOf(uid);
    return index >= 0 ? names[index] : (members.get(uid)?.name ?? "?");
  }

  /** The authority's chores at a turn boundary, before the turn runs. */
  const chores = (now: number) => {
    if (session.game.tick % TURN_TICKS === 0) {
      if (resyncWanted) {
        resyncWanted = false;
        lastSnapshot = Date.now();
        net.writeSnapshot({
          id: lastSnapshot,
          data: toSave(session.game),
          for: null,
        });
        // Everybody now takes this state: the old difference is settled.
        session.desync = null;
        session.remote.clear();
        session.checks.clear();
        session.syncedFrom = currentTurn(session.game);
      }
      for (const player of rejoins) {
        if (!session.left.has(player)) {
          // Back after a reload before anybody noticed: drop first, then return.
          drop([player]);
        } else {
          rejoins.delete(player);
          dropping.delete(player);
          const uid = seats[player];
          if (uid !== null && uid !== undefined) {
            // The snapshot is this turn's state; the player plays again from
            // the turn sent now, which is named in it.
            net.writeSnapshot({
              id: Date.now(),
              data: toSave(session.game),
              for: uid,
            });
            session.pendingBack.push(player);
          }
        }
      }
    }
    // The lobby follows the authority once its host is gone.
    if (lobby !== null && !members.has(lobby.host)) {
      hostGoneSince = hostGoneSince ?? now;
      if (now - hostGoneSince > HOST_GONE_MS) {
        hostGoneSince = null;
        void net.writeLobby({ ...lobby, host: net.uid });
      }
    } else {
      hostGoneSince = null;
    }
  };

  return {
    frame: (dt, now) => {
      if (pausedBy === null && session.game.over === null) {
        acc += dt;
      }
      let steps = 0;
      let stalled = false;
      while (acc >= TICK && steps < MAX_STEPS && !stalled) {
        if (authority()) {
          chores(now);
        }
        if (advance(session, net.sendTurn)) {
          acc -= TICK;
          steps += 1;
        } else {
          stalled = true;
        }
      }
      if (authority()) {
        // Also while paused or over: rejoins, snapshots and the lobby host.
        chores(now);
        if (
          session.game.over !== null &&
          lobby !== null &&
          lobby.running === start.start.id
        ) {
          // The match is over: the room is a lobby again.
          void net.writeLobby({ ...lobby, running: null });
          lobby = { ...lobby, running: null };
        }
      }
      if (stalled) {
        acc = Math.min(acc, TICK);
        stallSince = stallSince ?? now;
        const missing = session.waitingFor.filter(
          (p) => !members.has(seats[p] ?? ""),
        );
        if (authority() && missing.length > 0 && now - stallSince > STALL_MS) {
          drop(missing);
          stallSince = now;
        }
        waitingShown =
          now - stallSince > SHOW_WAIT_MS
            ? session.waitingFor.map((p) => names[p])
            : [];
      } else {
        stallSince = null;
        waitingShown = [];
      }
      if (authority() && now - lastPrune > PRUNE_MS) {
        lastPrune = now;
        net.pruneTurns(currentTurn(session.game) - PRUNE_KEEP);
      }
      return acc / TICK;
    },
    issue: (command) => {
      session.pending.push(command);
    },
    view: () => ({
      waiting: waitingShown,
      desync: session.desync !== null,
      authority: authority(),
      pausedBy,
      resumedBy,
      chat: [...chat],
      host: lobby?.host === net.uid,
    }),
    pause: (on) => net.setPause(on),
    requestResync: () => net.requestResync(),
    chat: (text) => net.sendChat(name, text),
    checks: () => [...session.checks],
    close: () => net.leaveGame(),
    dispose: () => {
      void net.disconnect();
    },
  };
}
