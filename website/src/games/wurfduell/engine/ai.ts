/**
 * The computer opponent: it decides whether its special is worth it, works
 * out a throw that would hit, then misses it by as much as its difficulty
 * says.
 *
 * @module
 * @remarks
 * It searches the real flight, wind and the opponent's armed defence
 * included, over a grid of angles and strengths, and keeps the throw in the
 * middle of the widest run of hits - the one that still hits when its hand
 * shakes a little - preferring the runs that push hardest. Then the hand
 * shakes: each difficulty adds its own scatter to the angle, the strength and
 * its reading of the wind, and the easy one now and then simply throws badly.
 * Every draw comes from the match seed, so the same match always plays out the
 * same way.
 */
import { PLATFORM_DEPTH } from "./arena";
import { characterById, specialOf } from "./characters";
import { snapshotOf, specialReady, throwSetup } from "./game";
import { ANGLE_MAX, ANGLE_MIN, traceThrow } from "./physics";
import { randomAt } from "./random";
import type { DuelGame, SpecialDef, ThrowInput } from "./types";

/** How good the computer is. */
export type Difficulty = "leicht" | "mittel" | "schwer";

/** Every difficulty, easiest first. */
export const DIFFICULTIES: readonly Difficulty[] = [
  "leicht",
  "mittel",
  "schwer",
];

/** How much a difficulty scatters its throws. */
type Shake = {
  /** Spread of the angle, in degrees. */
  readonly angle: number;
  /** Spread of the strength, as a share of the full range. */
  readonly power: number;
  /** How wrong it may read the wind, in steps. */
  readonly wind: number;
  /** How keen it is on its special when it is not needed, 0 to 1. */
  readonly keen: number;
  /** How often a throw goes badly wrong, 0 to 1. */
  readonly blunder: number;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- tuning values */
/** The scatter of each difficulty. */
const SHAKES: Readonly<Record<Difficulty, Shake>> = {
  leicht: { angle: 7.5, power: 0.09, wind: 2.8, keen: 0.25, blunder: 0.25 },
  mittel: { angle: 4.6, power: 0.06, wind: 1.8, keen: 0.45, blunder: 0.08 },
  schwer: { angle: 2.4, power: 0.035, wind: 0.9, keen: 0.7, blunder: 0.02 },
};

/** The angles tried, in degrees. */
const ANGLES: readonly number[] = [
  0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70,
];

/** How finely the strength is tried. */
const POWER_STEPS = 40;

/** How much a hard push is worth against a wide run of hits. */
const KNOCK_WEIGHT = 1.6;

/** Own weakness from which the computer strengthens itself. */
const HEAL_FROM = 40;

/** How far back (as a share of the platform) makes a defence worth it. */
const DANGER_SHARE = 0.45;

/** How weak the opponent must be for the big throw. */
const FINISH_WEAKNESS = 35;

/** How far a blunder throws the angle and the strength off. */
const BLUNDER_ANGLE = 14;
const BLUNDER_POWER = 0.22;

/** How many random numbers one throw needs. */
const ROLLS = 6;

/** Draw counters, so each choice has its own random number. */
const DRAW_BASE = 5000;
const DRAW_STRIDE = 8;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/**
 * The computer's throw for the seat on turn.
 *
 * @param game - a match in its throwing phase
 * @param difficulty - how well it aims
 * @returns the throw it makes, with or without its special
 */
export function aiThrow(game: DuelGame, difficulty: Difficulty): ThrowInput {
  const seat = game.turn;
  const shake = SHAKES[difficulty];
  const draw = (n: number) =>
    randomAt(
      game.seed,
      DRAW_BASE + (game.lastThrow?.id ?? 0) * DRAW_STRIDE + n,
    );
  const [windRoll, angleRoll, powerRoll, keenRoll, blunderRoll, sideRoll] =
    Array.from({ length: ROLLS }, (_, i) => draw(i));
  const special = wantsSpecial(game, seat, shake, keenRoll);
  const guessedWind = game.wind + spread(windRoll, shake.wind);
  const best = bestAim(game, seat, special, Math.round(guessedWind));
  let angle = best.angle + spread(angleRoll, shake.angle);
  let power = best.power + spread(powerRoll, shake.power);
  if (blunderRoll < shake.blunder) {
    const side = sideRoll < 1 / 2 ? -1 : 1;
    angle += side * BLUNDER_ANGLE;
    power -= side * BLUNDER_POWER;
  }
  return {
    angle: clamp(angle, ANGLE_MIN, ANGLE_MAX),
    power: clamp(power, 0, 1),
    special,
  };
}

/** Whether the computer uses its special this turn. */
function wantsSpecial(
  game: DuelGame,
  seat: number,
  shake: Shake,
  keenRoll: number,
): boolean {
  let want = false;
  if (specialReady(game, seat)) {
    const own = game.players[seat];
    const other = game.players[1 - seat];
    const def: SpecialDef = specialOf(characterById(own.character ?? "koch"));
    const inDanger = own.back >= PLATFORM_DEPTH * DANGER_SHARE;
    if (def.heal !== undefined) {
      want = own.weakness >= HEAL_FROM;
    } else if (def.guard !== undefined || def.roar === true) {
      want = inDanger || own.weakness >= HEAL_FROM || keenRoll < shake.keen;
    } else {
      want = other.weakness >= FINISH_WEAKNESS || keenRoll < shake.keen;
    }
  }
  return want;
}

/**
 * The surest hard hit there is, under the wind it believes in.
 *
 * @returns the angle and strength in the middle of the best run of hits, or
 *   a sensible lob towards the target when nothing hits
 */
function bestAim(
  game: DuelGame,
  seat: number,
  special: boolean,
  wind: number,
): { angle: number; power: number } {
  const before = snapshotOf(game);
  let best = { angle: 40, power: 0.55, score: -1 };
  for (const angle of ANGLES) {
    let runStart = -1;
    let runKnock = 0;
    for (let step = 0; step <= POWER_STEPS + 1; step++) {
      const power = step / POWER_STEPS;
      let knock = 0;
      let hits = false;
      if (step <= POWER_STEPS) {
        const trace = traceThrow(
          throwSetup(game, seat, { angle, power, special }, wind, before),
        );
        hits = trace.hit !== null;
        knock = Math.abs(trace.knock);
      }
      if (hits) {
        runStart = runStart < 0 ? step : runStart;
        runKnock = Math.max(runKnock, knock);
      } else if (runStart >= 0) {
        const width = step - runStart;
        const score = width + runKnock * KNOCK_WEIGHT;
        if (score > best.score) {
          best = {
            angle,
            power: (runStart + step - 1) / 2 / POWER_STEPS,
            score,
          };
        }
        runStart = -1;
        runKnock = 0;
      }
    }
  }
  return { angle: best.angle, power: best.power };
}

/** A value in [-size, size], from a draw in [0, 1). */
function spread(roll: number, size: number): number {
  return (roll * 2 - 1) * size;
}

/** Keeps a value inside bounds. */
function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
