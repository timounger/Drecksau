/**
 * Checking a match or a move that came off the wire.
 *
 * @module
 * @remarks
 * The online layer reads everything as untrusted JSON. These guards are the
 * one place that decides whether it is really a Wurfduell match or move; the
 * referee then decides whether the move is allowed.
 */
import { BEST_OF_CHOICES } from "./game";
import { CHARACTER_IDS } from "./characters";
import type {
  CharacterId,
  DuelGame,
  DuelMove,
  DuelPlayer,
  FighterSnapshot,
  ThrowRecord,
} from "./types";

/** The phases a match may claim to be in. */
const PHASES: readonly string[] = ["pick", "throw", "over"];

/** The kinds of move a client may send. */
const MOVE_KINDS: readonly string[] = ["pick", "throw", "resign", "rematch"];

/** The defences there are. */
const GUARDS: readonly string[] = ["hop", "leap", "roots"];

/** The ways a throw can hit. */
const HITS: readonly string[] = ["head", "body", "blast"];

/** The ways a match can end. */
const END_REASONS: readonly string[] = ["fall", "resign"];

/**
 * Whether a value is a match.
 *
 * @param value - whatever was read
 * @returns true when every field has the expected shape
 */
export function isDuelGame(value: unknown): value is DuelGame {
  const game = value as DuelGame;
  return (
    isObject(value) &&
    Number.isFinite(game.seed) &&
    Number.isInteger(game.table) &&
    PHASES.includes(game.phase) &&
    BEST_OF_CHOICES.includes(game.bestOf) &&
    typeof game.windOn === "boolean" &&
    Number.isInteger(game.round) &&
    game.round >= 1 &&
    Number.isInteger(game.turnNumber) &&
    Array.isArray(game.players) &&
    game.players.length === 2 &&
    game.players.every(isPlayer) &&
    isSeat(game.turn) &&
    Number.isInteger(game.wind) &&
    Number.isInteger(game.scenery) &&
    (game.lastThrow === null || isThrowRecord(game.lastThrow)) &&
    (game.winner === null || isSeat(game.winner)) &&
    (game.endReason === null || END_REASONS.includes(game.endReason))
  );
}

/**
 * Whether a value is a move.
 *
 * @param value - whatever was read
 * @returns true when it is a move this game knows
 */
export function isDuelMove(value: unknown): value is DuelMove {
  const move = value as {
    kind?: unknown;
    character?: unknown;
    angle?: unknown;
    power?: unknown;
    special?: unknown;
  };
  let valid = isObject(value) && MOVE_KINDS.includes(move.kind as string);
  if (valid && move.kind === "pick") {
    valid = CHARACTER_IDS.includes(move.character as CharacterId);
  } else if (valid && move.kind === "throw") {
    valid =
      Number.isFinite(move.angle) &&
      Number.isFinite(move.power) &&
      typeof move.special === "boolean";
  }
  return valid;
}

/** Whether a value is one player. */
function isPlayer(value: unknown): value is DuelPlayer {
  const player = value as DuelPlayer;
  return (
    isObject(value) &&
    typeof player.name === "string" &&
    (player.character === null || CHARACTER_IDS.includes(player.character)) &&
    Number.isFinite(player.back) &&
    Number.isFinite(player.weakness) &&
    Number.isInteger(player.meter) &&
    isGuardOrNull(player.guard) &&
    Number.isInteger(player.iced) &&
    typeof player.shaky === "boolean" &&
    Number.isInteger(player.roundWins) &&
    Number.isInteger(player.throws) &&
    Number.isInteger(player.hits) &&
    Number.isInteger(player.wins) &&
    typeof player.rematch === "boolean"
  );
}

/** Whether a value is the record of a throw. */
function isThrowRecord(value: unknown): value is ThrowRecord {
  const record = value as ThrowRecord;
  return (
    isObject(value) &&
    Number.isInteger(record.id) &&
    isSeat(record.by) &&
    Number.isInteger(record.round) &&
    Number.isInteger(record.turnNumber) &&
    isObject(record.input) &&
    Number.isFinite(record.input.angle) &&
    Number.isFinite(record.input.power) &&
    typeof record.input.special === "boolean" &&
    Number.isInteger(record.wind) &&
    Array.isArray(record.before) &&
    record.before.length === 2 &&
    record.before.every(isSnapshot) &&
    (record.hit === null || HITS.includes(record.hit)) &&
    Number.isFinite(record.weaken) &&
    Number.isFinite(record.knock) &&
    typeof record.fell === "boolean" &&
    isGuardOrNull(record.dodge) &&
    typeof record.matchOver === "boolean" &&
    typeof record.auto === "boolean"
  );
}

/** Whether a value is how a fighter stood before a throw. */
function isSnapshot(value: unknown): value is FighterSnapshot {
  const snapshot = value as FighterSnapshot;
  return (
    isObject(value) &&
    Number.isFinite(snapshot.back) &&
    Number.isFinite(snapshot.weakness) &&
    isGuardOrNull(snapshot.guard) &&
    Number.isInteger(snapshot.iced)
  );
}

/** Whether a value names a defence, or is null for none. */
function isGuardOrNull(value: unknown): boolean {
  return value === null || GUARDS.includes(value as string);
}

/** Whether a value is one of the two seats. */
function isSeat(value: unknown): boolean {
  return value === 0 || value === 1;
}

/** Whether a value is a plain object. */
function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}
