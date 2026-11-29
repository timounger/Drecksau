/**
 * How much the 3D view draws: two levels, picked by the device unless the
 * settings say otherwise.
 *
 * @module
 * @remarks
 * A phone gets the light level - no smoothing, a smaller shadow map, fewer
 * particles and less scenery - everything else the full one. The settings
 * page can force either.
 */

/** The choice on the settings page. */
export type QualityChoice = "auto" | "low" | "high";

/** What one level draws. */
export type Quality3d = {
  /** Which level this is. */
  readonly level: "low" | "high";
  /** The finest device pixel ratio drawn. */
  readonly pixelRatio: number;
  /** Whether the edges are smoothed. */
  readonly antialias: boolean;
  /** Side of the sun's shadow map, texels. */
  readonly shadowSize: number;
  /** Whether the shadow edges are soft. */
  readonly softShadows: boolean;
  /** The most particles alive at once. */
  readonly particles: number;
  /** Share of the background trees and rocks planted, 0 to 1. */
  readonly scenery: number;
};

/** The two levels. */
export const QUALITY_3D: Readonly<Record<Quality3d["level"], Quality3d>> = {
  low: {
    level: "low",
    pixelRatio: 1.5,
    antialias: false,
    shadowSize: 1024,
    softShadows: false,
    particles: 160,
    scenery: 0.5,
  },
  high: {
    level: "high",
    pixelRatio: 2,
    antialias: true,
    shadowSize: 2048,
    softShadows: true,
    particles: 420,
    scenery: 1,
  },
};

/** Narrower than this, a screen counts as a phone's. */
const PHONE_WIDE = 820;

/**
 * Which level this device gets.
 *
 * @param choice - what the settings say
 * @returns the forced level, or low on anything touched with a finger or this
 *   narrow and high everywhere else
 */
export function pickQuality(choice: QualityChoice): Quality3d {
  let level: Quality3d["level"] = choice === "low" ? "low" : "high";
  if (choice === "auto") {
    const finger =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    const narrow = window.innerWidth < PHONE_WIDE;
    level = finger || narrow ? "low" : "high";
  }
  return QUALITY_3D[level];
}
