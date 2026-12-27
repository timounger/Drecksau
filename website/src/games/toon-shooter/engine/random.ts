/**
 * A small seeded random generator, so the same mission with the same input
 * plays out the same way.
 *
 * @module
 * @remarks
 * Split into "advance" and "read" so drawing a number allocates nothing: the
 * engine keeps the state in the game and rolls it in place.
 */

/* eslint-disable @typescript-eslint/no-magic-numbers -- the mulberry32 mixing
   constants: what makes the numbers spread evenly */

/**
 * Advances a mulberry32 state.
 *
 * @param seed - the generator's state
 * @returns the next state
 */
export function nextSeed(seed: number): number {
  return (seed + 0x6d2b79f5) | 0;
}

/**
 * Reads the number a state stands for.
 *
 * @param seed - a state just advanced by {@link nextSeed}
 * @returns a number in [0, 1)
 */
export function unitOf(seed: number): number {
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * A number that is always the same for two inputs, between 0 and 1.
 *
 * @param a - anything
 * @param b - anything else
 * @returns their hash
 */
export function hash2(a: number, b: number): number {
  const mixed = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return mixed - Math.floor(mixed);
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
