/**
 * The field the duel is fought on: two fortresses with a free gap between
 * them, where the fighters stand and where they can be hit.
 *
 * @module
 * @remarks
 * Metres, seen from the side, with the valley floor at height 0 and up being
 * positive. The left fortress belongs to seat 0, the right one to seat 1.
 * Each has a flat top - the platform - whose front edge faces the gap and
 * whose back edge is where a fighter falls off. Nothing at all stands in the
 * gap: every throw has a free path, and everything that is not a platform is
 * scenery far behind the plane the throws fly in.
 */
import type { CharacterDef } from "./types";

/** Width of the free gap between the two front edges. */
export const GAP = 12;

/** How deep each platform is, from its front edge to its back edge. */
export const PLATFORM_DEPTH = 3.6;

/** Height of both platforms above the valley floor. */
export const PLATFORM_HEIGHT = 6;

/** Where a fighter stands at the start of a round, from the front edge. */
export const START_BACK = 0.6;

/** The closest a fighter may come to the front edge. */
export const MIN_BACK = 0.2;

/** How far beyond the field a throw may fly before it counts as gone. */
export const OUT_X = 26;

/** How far below the valley floor a throw counts as gone. */
export const OUT_Y = -2;

/** The strongest wind, in steps either way. */
export const WIND_MAX_STEPS = 5;

/** Air speed of one wind step, m/s. */
export const WIND_SPEED_PER_STEP = 0.9;

/** How many light moods the scenery has. */
export const SCENERY_STYLES = 3;

/* Body proportions of a fighter of size 1, in metres; the 3D models are
   built to the same. */

/** Height of the bottom of the body hit area above the feet. */
export const BODY_BOTTOM = 0.18;

/** Height of the top of the body hit area above the feet. */
export const BODY_TOP = 1.22;

/** Radius of the body hit area, before the fighter's bulk. */
export const BODY_RADIUS = 0.25;

/** Height of the centre of the head above the feet. */
export const HEAD_HEIGHT = 1.5;

/** Radius of the head. */
export const HEAD_RADIUS = 0.21;

/** Where the throw leaves the hand: ahead of the fighter and how high. */
export const HAND_AHEAD = 0.32;
export const HAND_HEIGHT = 1.42;

/** A target's hit areas, in world metres. */
export type Hitbox = {
  /** Centre of the body, sideways. */
  readonly x: number;
  /** Bottom and top of the body's core line, and its radius. */
  readonly bodyLow: number;
  readonly bodyHigh: number;
  readonly bodyRadius: number;
  /** Centre and radius of the head. */
  readonly headY: number;
  readonly headRadius: number;
};

/**
 * Which way a seat throws.
 *
 * @param seat - the thrower's side
 * @returns +1 for the left seat (throwing right), -1 for the right one
 */
export function facing(seat: number): number {
  return seat === 0 ? 1 : -1;
}

/**
 * Where a fighter stands in the world.
 *
 * @param seat - their side
 * @param back - how far back from their front edge
 * @returns the world x of their feet
 */
export function worldX(seat: number, back: number): number {
  return -facing(seat) * (GAP / 2 + back);
}

/**
 * The world x of a seat's front edge.
 *
 * @param seat - the side
 * @returns where the platform meets the gap
 */
export function frontEdgeX(seat: number): number {
  return worldX(seat, 0);
}

/**
 * The world x of a seat's back edge - the one a fighter falls off.
 *
 * @param seat - the side
 * @returns where the platform ends behind the fighter
 */
export function backEdgeX(seat: number): number {
  return worldX(seat, PLATFORM_DEPTH);
}

/**
 * Where a fighter can be hit.
 *
 * @param character - who they are, for their size and bulk
 * @param x - world x of their feet
 * @param feet - height of their feet
 * @returns the head and body areas
 */
export function hitboxOf(
  character: CharacterDef,
  x: number,
  feet: number,
): Hitbox {
  const s = character.size;
  return {
    x,
    bodyLow: feet + BODY_BOTTOM * s + BODY_RADIUS * character.bulk,
    bodyHigh: feet + BODY_TOP * s - BODY_RADIUS * character.bulk,
    bodyRadius: BODY_RADIUS * character.bulk,
    headY: feet + HEAD_HEIGHT * s,
    headRadius: HEAD_RADIUS * s,
  };
}

/**
 * Where a thrown thing leaves the hand.
 *
 * @param seat - the thrower's side
 * @param back - where they stand
 * @param character - who throws, for their height
 * @returns world x and y of the hand
 */
export function handOf(
  seat: number,
  back: number,
  character: CharacterDef,
): { readonly x: number; readonly y: number } {
  return {
    x: worldX(seat, back) + facing(seat) * HAND_AHEAD,
    y: PLATFORM_HEIGHT + HAND_HEIGHT * character.size,
  };
}
