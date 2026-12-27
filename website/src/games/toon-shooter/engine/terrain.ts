/**
 * The rolling ground of a mission: how high it is anywhere, and how far a
 * point lies from the trodden path.
 *
 * @module
 * @remarks
 * A sum of a few long waves, turned by the level's seed, with the ground
 * rising into wooded slopes along both long edges and behind start and exit,
 * so the strip one plays in looks like a valley rather than a table with an
 * edge. Only the view and the heights of things use it - the engine itself
 * plays flat.
 */
import type { LevelDefinition, Vec } from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- wave lengths, phases
   and the height of the rim, chosen by eye */

/** How far outside the strip the slopes reach their full height. */
export const RIM_WIDTH = 14;

/** How high the slopes beyond the strip rise. */
const RIM_HEIGHT = 7;

/** Around the path the ground is calmer, so walking it does not bob. */
const PATH_CALM = 0.45;

/**
 * The ground's height at a point.
 *
 * @param level - the mission
 * @param x - east-west
 * @param z - along the mission
 * @returns the height above zero
 */
export function heightAt(level: LevelDefinition, x: number, z: number): number {
  const s = level.seed;
  const waves =
    Math.sin(x * 0.09 + s) * 0.6 +
    Math.cos(z * 0.055 + s * 1.7) * 0.8 +
    Math.sin((x + z) * 0.14 + s * 0.3) * 0.35 +
    Math.cos((x - z) * 0.21 + s * 2.1) * 0.2;
  const outX = Math.max(0, Math.abs(x) - level.halfWidth);
  const outZ = Math.max(0, -z, z - level.length);
  const rim = smooth(Math.min(1, Math.max(outX, outZ) / RIM_WIDTH));
  return waves * level.hills + rim * RIM_HEIGHT;
}

/**
 * How far a point lies from the mission's path.
 *
 * @param path - the path's corners
 * @param x - east-west
 * @param z - along the mission
 * @returns the distance to the nearest stretch
 */
export function distanceToPath(
  path: readonly Vec[],
  x: number,
  z: number,
): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const len = abx * abx + abz * abz;
    const t =
      len === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / len));
    const dx = a.x + abx * t - x;
    const dz = a.z + abz * t - z;
    best = Math.min(best, Math.sqrt(dx * dx + dz * dz));
  }
  return best;
}

/**
 * How calm the ground is at a point: less roll on the path.
 *
 * @param level - the mission
 * @param x - east-west
 * @param z - along the mission
 * @returns the ground's height with the path calmed
 */
export function groundAt(level: LevelDefinition, x: number, z: number): number {
  const near = distanceToPath(level.path, x, z);
  const calm = near < 4 ? PATH_CALM + (1 - PATH_CALM) * (near / 4) : 1;
  return heightAt(level, x, z) * calm;
}

/** Eases 0 to 1 smoothly. */
function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
