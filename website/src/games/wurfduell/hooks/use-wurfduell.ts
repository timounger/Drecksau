/**
 * A match on this device: against the computer, or two players taking turns
 * at one screen.
 *
 * @module
 * @remarks
 * The match lives in React state and only changes through the engine's
 * reducer. The computer waits for the arena to report that the last throw has
 * settled before it throws back, so a throw is never answered while the first
 * one is still in the air; at a shared device the arena holds the controls
 * back the same way, behind the hand-over prompt.
 *
 * Statistics are booked as moves are made rather than by watching the state,
 * so nothing is ever counted twice by a re-render. Only matches against the
 * computer count as won or lost; a match of two at one device only adds its
 * play time.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { aiThrow, type Difficulty } from "@/games/wurfduell/engine/ai";
import { characterById, specialOf } from "@/games/wurfduell/engine/characters";
import {
  applyMove,
  createGame,
  randomCharacter,
  type MatchRules,
} from "@/games/wurfduell/engine/game";
import { nextSeed } from "@/games/wurfduell/engine/random";
import type {
  CharacterId,
  DuelGame,
  DuelMove,
  ThrowInput,
} from "@/games/wurfduell/engine/types";
import type { GameId } from "@/games/registry";
import type { LocalMode } from "@/games/wurfduell/settings/preferences";
import {
  updateDuelStats,
  withMatch,
  withThrow,
} from "@/games/wurfduell/stats/duel-stats";
import {
  recordGameFinished,
  recordGameStarted,
  recordPlayTime,
} from "@/lib/stats/stats-recorder";

/** What the local screen gets. */
export type LocalDuel = {
  /** The match, or null before the first fighter is chosen. */
  readonly game: DuelGame | null;
  /**
   * Takes a seat's fighter. Against the computer only seat 0 chooses, and
   * the computer picks right after.
   */
  readonly pick: (seat: number, character: CharacterId) => void;
  /** Throws for the seat on turn, if this device plays it. */
  readonly throwFor: (input: ThrowInput) => void;
  /** Gives up for the player at this device (the one on turn at a shared one). */
  readonly resign: () => void;
  /** Another match with the same fighters, keeping the score. */
  readonly playAgain: () => void;
  /** Another match from the fighter choice, keeping the score. */
  readonly changeFighters: () => void;
  /** Throws the table away and starts over from the fighter choice. */
  readonly reset: () => void;
  /** The arena reports a throw that has finished playing. */
  readonly settle: (throwId: number) => void;
  /** Whether the last throw has finished playing. */
  readonly settled: boolean;
  /** The seats this device throws for. */
  readonly seats: readonly number[];
};

/** This game, for the shared statistics. */
const GAME_ID: GameId = "wurfduell";

/** The computer's pause before throwing, so it looks like thinking. */
const AI_DELAY_MS = 1000;

/** Salt for the computer's choice of fighter. */
const AI_PICK_SALT = 31;

/** The human's seat against the computer, and the computer's. */
const HUMAN = 0;
const COMPUTER = 1;

/** Random seeds are 32-bit. */
const SEED_RANGE = 4_294_967_296;

/**
 * Runs a match on this device.
 *
 * @param mode - against the computer or two at one device
 * @param names - how the two seats are called
 * @param difficulty - how well the computer aims
 * @param rules - rounds and wind of a new match
 * @returns the match and what can be done with it
 */
export function useWurfduell(
  mode: LocalMode,
  names: readonly string[],
  difficulty: Difficulty,
  rules: MatchRules,
): LocalDuel {
  const [game, setGame] = useState<DuelGame | null>(null);
  const [settledId, setSettledId] = useState(0);
  const startedAt = useRef(0);
  const seats = mode === "computer" ? [HUMAN] : [0, 1];

  const apply = useCallback(
    (current: DuelGame, seat: number, move: DuelMove): DuelGame => {
      const next = applyMove(current, seat, move) ?? current;
      if (next !== current) {
        book(mode, current, next, seat, move, startedAt);
      }
      return next;
    },
    [mode],
  );

  const pick = useCallback(
    (seat: number, character: CharacterId) => {
      const table =
        game ??
        createGame(names, Math.floor(Math.random() * SEED_RANGE), rules);
      if (table.phase === "pick") {
        setSettledId(0);
        let next = apply(table, seat, { kind: "pick", character });
        if (mode === "computer") {
          next = apply(next, COMPUTER, {
            kind: "pick",
            character: randomCharacter(
              next.seed,
              AI_PICK_SALT + next.table,
              character,
            ),
          });
        }
        setGame(next);
      }
    },
    [apply, game, mode, names, rules],
  );

  const throwFor = useCallback(
    (input: ThrowInput) => {
      if (game !== null && seats.includes(game.turn)) {
        setGame(apply(game, game.turn, { kind: "throw", ...input }));
      }
    },
    // The seats only change with the mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apply, game, mode],
  );

  const resign = useCallback(() => {
    if (game !== null) {
      const seat = mode === "computer" ? HUMAN : game.turn;
      setGame(apply(game, seat, { kind: "resign" }));
    }
  }, [apply, game, mode]);

  const nextMatch = useCallback(
    (keep: boolean) => {
      if (game !== null && game.phase === "over") {
        setSettledId(0);
        // A fresh match at the same table, with the rounds and the wind the
        // settings say now.
        let next = createGame(
          names,
          nextSeed(game.seed),
          rules,
          game.table + 1,
          game.players.map((p) => p.wins),
        );
        if (keep) {
          for (const seat of [0, 1]) {
            next = apply(next, seat, {
              kind: "pick",
              character: game.players[seat].character ?? "koch",
            });
          }
        }
        setGame(next);
      }
    },
    [apply, game, names, rules],
  );

  const reset = useCallback(() => {
    setSettledId(0);
    setGame(null);
  }, []);

  // The computer's turn, once the last throw has come down.
  const currentId = game?.lastThrow?.id ?? 0;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (
      mode === "computer" &&
      game !== null &&
      game.phase === "throw" &&
      game.turn === COMPUTER &&
      settledId === currentId
    ) {
      timer = setTimeout(() => {
        setGame(
          apply(game, COMPUTER, {
            kind: "throw",
            ...aiThrow(game, difficulty),
          }),
        );
      }, AI_DELAY_MS);
    }
    return () => clearTimeout(timer);
  }, [apply, currentId, difficulty, game, mode, settledId]);

  // A handle for the browser scripts that check the game. Development only:
  // it can fill the special meters so every special can be tried at once.
  useEffect(() => {
    const debug = process.env.NODE_ENV !== "production";
    if (debug) {
      Object.assign(window, {
        wurfLocal: {
          game: () => game,
          suggest: () => (game === null ? null : aiThrow(game, "schwer")),
          fillMeters: () =>
            setGame((now) =>
              now === null
                ? now
                : {
                    ...now,
                    players: now.players.map((p) => ({
                      ...p,
                      meter:
                        p.character === null
                          ? 0
                          : specialOf(characterById(p.character)).charge,
                    })),
                  },
            ),
          place: (seat: number, back: number, weakness: number) =>
            setGame((now) =>
              now === null
                ? now
                : {
                    ...now,
                    players: now.players.map((p, i) =>
                      i === seat ? { ...p, back, weakness } : p,
                    ),
                  },
            ),
        },
      });
    }
    return () => {
      if (debug) {
        Reflect.deleteProperty(window, "wurfLocal");
      }
    };
  }, [game]);

  return {
    game,
    pick,
    throwFor,
    resign,
    playAgain: () => nextMatch(true),
    changeFighters: () => nextMatch(false),
    reset,
    settle: setSettledId,
    settled: settledId === currentId,
    seats,
  };
}

/** Books a move into the statistics. */
function book(
  mode: LocalMode,
  before: DuelGame,
  after: DuelGame,
  seat: number,
  move: DuelMove,
  startedAt: { current: number },
): void {
  const now = Date.now();
  const counted = mode === "computer";
  if (before.phase === "pick" && after.phase === "throw") {
    startedAt.current = now;
    if (counted) {
      recordGameStarted(GAME_ID, now);
    }
  }
  if (
    counted &&
    move.kind === "throw" &&
    seat === HUMAN &&
    after.lastThrow !== null
  ) {
    const record = after.lastThrow;
    const human = before.players[HUMAN].character;
    const used =
      record.input.special && human !== null
        ? characterById(human).special
        : null;
    updateDuelStats((stats) =>
      withThrow(stats, record.hit !== null, record.hit === "head", used),
    );
  }
  if (before.phase !== "over" && after.phase === "over") {
    const human = after.players[HUMAN];
    const won = after.winner === HUMAN;
    recordPlayTime(GAME_ID, now - startedAt.current, now);
    if (counted) {
      recordGameFinished(GAME_ID, {
        won,
        durationMs: now - startedAt.current,
        finishedAt: now,
      });
      if (human.character !== null) {
        const character = human.character;
        updateDuelStats((stats) =>
          withMatch(
            stats,
            character,
            won,
            after.players[COMPUTER].roundWins === 0,
          ),
        );
      }
    }
  }
}
