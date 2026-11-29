/**
 * Seeded random numbers: all chance in a game comes from its own state,
 * so the same seed and the same commands give the same game.
 *
 * @module
 */

/** Multiplier of the mulberry32 step. */
const STEP = 0x6d2b79f5;

/** Shifts and the mixing constant of mulberry32. */
const SHIFT_A = 15;
const SHIFT_B = 7;
const SHIFT_C = 14;
const MIX = 61;

/** 2 to the 32nd, to turn the integer into a fraction. */
const UINT_RANGE = 4294967296;

/** Primes that spread hash coordinates. */
const HASH_X = 0x27d4eb2d;
const HASH_Y = 0x165667b1;
const HASH_S = 0x9e3779b9;

/** Something that carries a random state. */
export type Seeded = { rng: number };

/**
 * Draws the next number of a seeded sequence.
 *
 * @param holder - the object whose `rng` is the state; it is advanced
 * @returns a number from 0 (inclusive) to 1 (exclusive)
 */
export function nextRandom(holder: Seeded): number {
  holder.rng = (holder.rng + STEP) | 0;
  let value = holder.rng;
  value = Math.imul(value ^ (value >>> SHIFT_A), value | 1);
  value ^= value + Math.imul(value ^ (value >>> SHIFT_B), value | MIX);
  return ((value ^ (value >>> SHIFT_C)) >>> 0) / UINT_RANGE;
}

/**
 * A whole number between two bounds.
 *
 * @param holder - the random state
 * @param low - smallest value
 * @param high - largest value, inclusive
 * @returns the number
 */
export function randomInt(holder: Seeded, low: number, high: number): number {
  return low + Math.floor(nextRandom(holder) * (high - low + 1));
}

/**
 * A number between two bounds.
 *
 * @param holder - the random state
 * @param low - lower bound
 * @param high - upper bound
 * @returns the number
 */
export function randomRange(holder: Seeded, low: number, high: number): number {
  return low + nextRandom(holder) * (high - low);
}

/**
 * Picks one element.
 *
 * @param holder - the random state
 * @param items - a non-empty list
 * @returns one of them
 */
export function pick<T>(holder: Seeded, items: readonly T[]): T {
  return items[Math.floor(nextRandom(holder) * items.length)];
}

/**
 * A repeatable hash of a grid point, 0 to 1.
 *
 * @param x - column
 * @param y - row
 * @param seed - the map seed
 * @returns the hash
 */
export function hash2(x: number, y: number, seed: number): number {
  let value =
    Math.imul(x, HASH_X) ^ Math.imul(y, HASH_Y) ^ Math.imul(seed, HASH_S);
  value = Math.imul(value ^ (value >>> SHIFT_A), value | 1);
  value ^= value + Math.imul(value ^ (value >>> SHIFT_B), value | MIX);
  return ((value ^ (value >>> SHIFT_C)) >>> 0) / UINT_RANGE;
}

/**
 * Smooth value noise, 0 to 1.
 *
 * @param x - position across, in noise cells
 * @param y - position down, in noise cells
 * @param seed - the map seed
 * @returns the noise value
 */
export function valueNoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(x - x0);
  const ty = smooth(y - y0);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

/**
 * Noise of several octaves, 0 to 1.
 *
 * @param x - position across, in cells of the first octave
 * @param y - position down
 * @param seed - the map seed
 * @param octaves - how many octaves
 * @returns the noise value
 */
export function fractalNoise(
  x: number,
  y: number,
  seed: number,
  octaves: number,
): number {
  let sum = 0;
  let weight = 1;
  let total = 0;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += valueNoise(x * scale, y * scale, seed + octave) * weight;
    total += weight;
    weight /= 2;
    scale *= 2;
  }
  return sum / total;
}

/**
 * The smoothstep curve on 0 to 1.
 *
 * @param t - the input
 * @returns the eased value
 */
function smooth(t: number): number {
  return t * t * (2 * -t + 2 + 1);
}
