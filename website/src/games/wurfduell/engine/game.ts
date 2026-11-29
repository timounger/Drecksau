/**
 * The rules of a match: choosing fighters, taking turns at throwing, the
 * special meter, the weakness, falling off and the rounds.
 *
 * @module
 * @remarks
 * One pure reducer, {@link applyMove}, used by the local screens and as the
 * online referee alike. It never reads a clock and never draws a random
 * number of its own - wind, scenery and every wobble come from the match
 * seed - so host and guest agree on everything without sending more than the
 * throw and whether the special went with it.
 *
 * **Strictly one throw per turn.** A turn is always the same: optionally
 * switch on the special, then throw. Offensive specials change this very
 * throw; a defence (the ninja's hop, the acrobat's leap, the gardener's
 * roots) is armed with it and goes off on the opponent's next throw; the
 * dino's roar makes that next throw wobble. Nothing ever skips a turn or
 * gives a second one.
 *
 * **A round ends with a fall.** Every hit adds weakness and pushes the target
 * back on their platform; the weaker they are, the further. Whoever's body
 * passes the edge of their platform falls and loses the round. The next
 * round starts at once with fresh fighters on the same fortresses; the throw
 * that ended the last one stays in `lastThrow` with everything a screen
 * needs to show the fall.
 */
import { MIN_BACK, SCENERY_STYLES, START_BACK, WIND_MAX_STEPS } from "./arena";
import { CHARACTER_IDS, characterById, itemFor, specialOf } from "./characters";
import {
  ANGLE_MAX,
  ANGLE_MIN,
  WOBBLE_ANGLE,
  WOBBLE_POWER,
  traceThrow,
  type ThrowSetup,
  type ThrowTrace,
} from "./physics";
import { intAt, nextSeed, randomAt } from "./random";
import type {
  CharacterId,
  DuelGame,
  DuelMove,
  DuelPlayer,
  FighterSnapshot,
  ThrowInput,
  ThrowRecord,
} from "./types";

/** Always two: this is a duel. */
export const PLAYER_COUNT = 2;

/** The match lengths there are, in rounds. */
/* eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the match lengths themselves */
export const BEST_OF_CHOICES: readonly number[] = [1, 3, 5];

/** The match length used when nothing else was chosen. */
export const DEFAULT_BEST_OF = 3;

/** The most weakness a fighter can have. */
export const MAX_WEAKNESS = 100;

/** Which draws of the seed decide what. */
const DRAW_SCENERY = 2;
const DRAW_WIND = 100;
const DRAW_WOBBLE = 3000;

/** The throw made for a player who ran out of time: a feeble lob. */
export const WEAK_THROW: ThrowInput = {
  angle: 45,
  power: 0.3,
  special: false,
};

/** Settings of a new match. */
export type MatchRules = {
  /** Rounds: best of 1, 3 or 5. */
  readonly bestOf: number;
  /** Whether the wind blows. */
  readonly windOn: boolean;
};

/** The rules used when nothing else was chosen. */
export const DEFAULT_RULES: MatchRules = {
  bestOf: DEFAULT_BEST_OF,
  windOn: true,
};

/**
 * Sets up a new match, waiting for both to choose a fighter.
 *
 * @param names - the two players, left seat first
 * @param seed - where the match's wind and scenery come from
 * @param rules - rounds and wind
 * @param table - how many matches this table has played before
 * @param wins - each seat's match wins so far at this table
 * @returns the match in its choosing phase
 * @remarks
 * Who starts alternates with the table count, so a rematch is not won by the
 * same player always having the first throw.
 */
export function createGame(
  names: readonly string[],
  seed: number,
  rules: MatchRules = DEFAULT_RULES,
  table = 0,
  wins: readonly number[] = [0, 0],
): DuelGame {
  const bestOf = BEST_OF_CHOICES.includes(rules.bestOf)
    ? rules.bestOf
    : DEFAULT_BEST_OF;
  return {
    seed,
    table,
    phase: "pick",
    bestOf,
    windOn: rules.windOn,
    round: 1,
    turnNumber: 0,
    players: [0, 1].map((seat) => freshPlayer(names[seat] ?? "", wins[seat])),
    turn: table % PLAYER_COUNT,
    wind: windFor(seed, 0, rules.windOn),
    scenery: intAt(seed, DRAW_SCENERY, SCENERY_STYLES),
    lastThrow: null,
    winner: null,
    endReason: null,
  };
}

/**
 * Applies one player's move, as the referee.
 *
 * @param game - the match
 * @param seat - who is moving
 * @param move - what they want to do
 * @returns the match after it, or null if the move is not allowed now
 */
export function applyMove(
  game: DuelGame,
  seat: number,
  move: DuelMove,
): DuelGame | null {
  let next: DuelGame | null = null;
  if (seat === 0 || seat === 1) {
    switch (move.kind) {
      case "pick":
        next = pick(game, seat, move.character);
        break;
      case "throw":
        next = throwAt(
          game,
          seat,
          { angle: move.angle, power: move.power, special: move.special },
          move.auto === true,
        );
        break;
      case "resign":
        next = resign(game, seat);
        break;
      case "rematch":
        next = rematch(game, seat);
        break;
    }
  }
  return next;
}

/**
 * The seat that has to act now, or null when nobody has to.
 *
 * @param game - the match
 * @returns the seat
 * @remarks
 * While choosing, both may choose at once; this names the first who has not,
 * so a clock has someone to wait for.
 */
export function seatOnTurn(game: DuelGame): number | null {
  let seat: number | null = null;
  if (game.phase === "pick") {
    const waiting = game.players.findIndex(
      (player) => player.character === null,
    );
    seat = waiting >= 0 ? waiting : null;
  } else if (game.phase === "throw") {
    seat = game.turn;
  }
  return seat;
}

/**
 * What one turn is, for a clock.
 *
 * @param game - the match
 * @returns a key that changes whenever a new turn begins
 */
export function turnKey(game: DuelGame): string {
  const picked = game.players.filter((p) => p.character !== null).length;
  return `${game.table}-${game.phase}-${picked}-${game.lastThrow?.id ?? 0}`;
}

/**
 * The wind of one throw of a match.
 *
 * @param seed - the match seed
 * @param throwNumber - how many throws were made before it
 * @param on - whether there is wind at all
 * @returns the wind in steps, from -max to +max
 */
export function windFor(seed: number, throwNumber: number, on = true): number {
  return on
    ? intAt(seed, DRAW_WIND + throwNumber, WIND_MAX_STEPS * 2 + 1) -
        WIND_MAX_STEPS
    : 0;
}

/**
 * Whether a seat's special is charged.
 *
 * @param game - the match
 * @param seat - the seat
 * @returns true when the meter is full
 */
export function specialReady(game: DuelGame, seat: number): boolean {
  const player = game.players[seat];
  return (
    player.character !== null &&
    player.meter >= specialOf(characterById(player.character)).charge
  );
}

/**
 * Rounds a seat needs to win the match.
 *
 * @param game - the match
 * @returns the majority of its rounds
 */
export function roundsToWin(game: DuelGame): number {
  return Math.floor(game.bestOf / 2) + 1;
}

/**
 * A fighter chosen at random, for a computer opponent or a player who
 * dithered too long.
 *
 * @param seed - where the choice comes from
 * @param salt - so the two seats do not draw the same
 * @param avoid - a fighter not to draw, if possible
 * @returns a fighter
 */
export function randomCharacter(
  seed: number,
  salt: number,
  avoid: CharacterId | null = null,
): CharacterId {
  const choices = CHARACTER_IDS.filter((id) => id !== avoid);
  return choices[intAt(seed, salt, choices.length)];
}

/**
 * How both fighters stand now, as a throw would start from it.
 *
 * @param game - the match
 * @returns a snapshot per seat
 */
export function snapshotOf(game: DuelGame): FighterSnapshot[] {
  return game.players.map((player) => ({
    back: player.back,
    weakness: player.weakness,
    guard: player.guard,
    iced: player.iced,
  }));
}

/**
 * Everything a throw from a seat flies with - the same for the referee, the
 * replay on screen, the aiming help and the computer.
 *
 * @param game - the match (for the fighters)
 * @param seat - who throws
 * @param input - the throw, as it leaves the hand
 * @param wind - the wind it meets
 * @param before - how both stand, left seat first
 * @returns the throw's setup
 */
export function throwSetup(
  game: DuelGame,
  seat: number,
  input: ThrowInput,
  wind: number,
  before: readonly FighterSnapshot[],
): ThrowSetup {
  const thrower = characterById(game.players[seat].character ?? "koch");
  const target = characterById(game.players[1 - seat].character ?? "koch");
  const special = input.special ? specialOf(thrower) : null;
  const victim = before[1 - seat];
  return {
    seat,
    thrower,
    target,
    input,
    item: itemFor(thrower, input.special),
    special,
    wind,
    throwerBack: before[seat].back,
    targetBack: victim.back,
    targetWeakness: victim.weakness,
    targetGuard: victim.guard,
    targetIced: victim.iced > 0 || (special?.ice ?? 0) > 0,
  };
}

/**
 * Flies a recorded throw again, exactly as the referee did.
 *
 * @param game - the match the throw belongs to
 * @param record - the throw
 * @returns its whole course
 */
export function traceOf(game: DuelGame, record: ThrowRecord): ThrowTrace {
  return traceThrow(
    throwSetup(game, record.by, record.input, record.wind, record.before),
  );
}

/** A player before the match, without a fighter yet. */
function freshPlayer(name: string, wins = 0): DuelPlayer {
  return {
    name,
    character: null,
    back: START_BACK,
    weakness: 0,
    meter: 0,
    guard: null,
    iced: 0,
    shaky: false,
    roundWins: 0,
    throws: 0,
    hits: 0,
    wins,
    rematch: false,
  };
}

/** A player at the start of a new round: back at the front, fresh. */
function freshRound(player: DuelPlayer): DuelPlayer {
  return {
    ...player,
    back: START_BACK,
    weakness: 0,
    meter: 0,
    guard: null,
    iced: 0,
    shaky: false,
  };
}

/** A seat chooses its fighter. */
function pick(
  game: DuelGame,
  seat: number,
  character: CharacterId,
): DuelGame | null {
  let next: DuelGame | null = null;
  const player = game.players[seat];
  if (
    game.phase === "pick" &&
    player.character === null &&
    CHARACTER_IDS.includes(character)
  ) {
    const players = replace(game.players, seat, { ...player, character });
    const ready = players.every((p) => p.character !== null);
    next = { ...game, players, phase: ready ? "throw" : "pick" };
  }
  return next;
}

/** A seat throws, perhaps with its special. */
function throwAt(
  game: DuelGame,
  seat: number,
  asked: ThrowInput,
  auto: boolean,
): DuelGame | null {
  let next: DuelGame | null = null;
  if (
    game.phase === "throw" &&
    game.turn === seat &&
    isThrowInput(asked) &&
    (!asked.special || specialReady(game, seat)) &&
    game.players.every((p) => p.character !== null)
  ) {
    next = resolveThrow(game, seat, asked, auto);
  }
  return next;
}

/** Works a legal throw out to the end. */
function resolveThrow(
  game: DuelGame,
  seat: number,
  asked: ThrowInput,
  auto: boolean,
): DuelGame {
  const id = (game.lastThrow?.id ?? 0) + 1;
  let thrower = game.players[seat];
  let other = game.players[1 - seat];
  const special = asked.special
    ? specialOf(characterById(thrower.character ?? "koch"))
    : null;

  // A strengthening soup works before the throw leaves the hand.
  if (special?.heal !== undefined) {
    thrower = {
      ...thrower,
      weakness: Math.max(0, thrower.weakness - special.heal),
    };
  }
  const before = snapshotOf({
    ...game,
    players: replace(replace(game.players, seat, thrower), 1 - seat, other),
  });
  const input = steadied(game.seed, id, asked, thrower.shaky);
  const setup = throwSetup(game, seat, input, game.wind, before);
  const trace = traceThrow(setup);
  const hit = trace.hit !== null;

  const charge = specialOf(characterById(thrower.character ?? "koch")).charge;
  thrower = {
    ...thrower,
    meter: special === null ? Math.min(charge, thrower.meter + 1) : 0,
    weakness: Math.min(
      MAX_WEAKNESS,
      thrower.weakness + (special?.selfWeaken ?? 0),
    ),
    guard: special?.guard ?? null,
    shaky: false,
    throws: thrower.throws + 1,
    hits: thrower.hits + (hit ? 1 : 0),
  };
  const otherCharge = specialOf(
    characterById(other.character ?? "koch"),
  ).charge;
  const iced = setup.targetIced
    ? Math.max(other.iced, special?.ice ?? 0) - (hit ? 1 : 0)
    : 0;
  other = {
    ...other,
    back: Math.max(MIN_BACK, trace.finalBack),
    weakness: Math.min(MAX_WEAKNESS, other.weakness + trace.weaken),
    meter: hit ? Math.min(otherCharge, other.meter + 1) : other.meter,
    // A defence goes off on exactly one throw, hit or miss.
    guard: null,
    iced: Math.max(0, iced),
    shaky: other.shaky || special?.roar === true,
  };

  let players = replace(replace(game.players, seat, thrower), 1 - seat, other);
  let next: DuelGame = {
    ...game,
    players,
    turn: 1 - seat,
    turnNumber: game.turnNumber + 1,
    wind: windFor(game.seed, id, game.windOn),
  };
  let matchOver = false;
  if (trace.fell) {
    const roundWinner = seat;
    players = replace(players, roundWinner, {
      ...players[roundWinner],
      roundWins: players[roundWinner].roundWins + 1,
    });
    matchOver = players[roundWinner].roundWins >= roundsToWin(game);
    if (matchOver) {
      players = replace(players, roundWinner, {
        ...players[roundWinner],
        wins: players[roundWinner].wins + 1,
      });
      next = {
        ...next,
        players,
        phase: "over",
        winner: roundWinner,
        endReason: "fall",
      };
    } else {
      // The next round: fresh fighters, the other one starts.
      const round = game.round + 1;
      next = {
        ...next,
        players: players.map(freshRound),
        round,
        turnNumber: 0,
        turn: (game.table + round - 1) % PLAYER_COUNT,
      };
    }
  }

  const record: ThrowRecord = {
    id,
    by: seat,
    round: game.round,
    turnNumber: game.turnNumber + 1,
    input,
    wind: game.wind,
    before,
    hit: trace.hit,
    weaken: trace.weaken,
    knock: trace.knock,
    fell: trace.fell,
    dodge: trace.dodge,
    matchOver,
    auto,
  };
  return { ...next, lastThrow: record };
}

/**
 * The throw as it really leaves the hand.
 *
 * @remarks
 * A roared-at fighter throws with a wobble drawn from the seed.
 */
function steadied(
  seed: number,
  id: number,
  asked: ThrowInput,
  shaky: boolean,
): ThrowInput {
  let { angle, power } = asked;
  if (shaky) {
    angle += (randomAt(seed, DRAW_WOBBLE + id * 2) * 2 - 1) * WOBBLE_ANGLE;
    power += (randomAt(seed, DRAW_WOBBLE + id * 2 + 1) * 2 - 1) * WOBBLE_POWER;
  }
  return {
    angle: Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, angle)),
    power: Math.min(1, Math.max(0, power)),
    special: asked.special,
  };
}

/** A seat gives up; the other wins. */
function resign(game: DuelGame, seat: number): DuelGame | null {
  let next: DuelGame | null = null;
  if (game.phase !== "over") {
    const winner = 1 - seat;
    const champion = game.players[winner];
    next = {
      ...game,
      phase: "over",
      players: replace(game.players, winner, {
        ...champion,
        wins: champion.wins + 1,
      }),
      winner,
      endReason: "resign",
    };
  }
  return next;
}

/** A seat asks for another match; once both have, it begins. */
function rematch(game: DuelGame, seat: number): DuelGame | null {
  let next: DuelGame | null = null;
  if (game.phase === "over" && !game.players[seat].rematch) {
    const players = replace(game.players, seat, {
      ...game.players[seat],
      rematch: true,
    });
    next = players.every((p) => p.rematch)
      ? createGame(
          players.map((p) => p.name),
          nextSeed(game.seed),
          { bestOf: game.bestOf, windOn: game.windOn },
          game.table + 1,
          players.map((p) => p.wins),
        )
      : { ...game, players };
  }
  return next;
}

/** Whether a throw's numbers are inside what is allowed. */
function isThrowInput(input: ThrowInput): boolean {
  return (
    Number.isFinite(input.angle) &&
    Number.isFinite(input.power) &&
    input.angle >= ANGLE_MIN &&
    input.angle <= ANGLE_MAX &&
    input.power >= 0 &&
    input.power <= 1 &&
    typeof input.special === "boolean"
  );
}

/** A copy of the list with one entry swapped. */
function replace(
  players: readonly DuelPlayer[],
  seat: number,
  player: DuelPlayer,
): DuelPlayer[] {
  return players.map((entry, index) => (index === seat ? player : entry));
}
