/**
 * What each graphics level draws: resolution, shadows, glow, particles
 * and water.
 *
 * @module
 */

/** The graphics levels. */
export type Quality = "low" | "medium" | "high";

/** The drawing budget of one level. */
export type QualityProfile = {
  /** Highest device pixel ratio drawn. */
  readonly pixelRatio: number;
  /** Sun shadows, and their map size. */
  readonly shadows: boolean;
  readonly shadowSize: number;
  /** Glow around fire (post-processing). */
  readonly bloom: boolean;
  /** Share of particles spawned, 0 to 1. */
  readonly particles: number;
  /** Moving water. */
  readonly waves: boolean;
  /** Multisampled edges. */
  readonly antialias: boolean;
};

/** The profiles by level. */
export const QUALITY_PROFILES: Readonly<Record<Quality, QualityProfile>> = {
  low: {
    pixelRatio: 1,
    shadows: false,
    shadowSize: 1024,
    bloom: false,
    particles: 0.35,
    waves: false,
    antialias: false,
  },
  medium: {
    pixelRatio: 1.5,
    shadows: true,
    shadowSize: 2048,
    bloom: false,
    particles: 0.75,
    waves: true,
    antialias: true,
  },
  high: {
    pixelRatio: 2,
    shadows: true,
    shadowSize: 4096,
    bloom: true,
    particles: 1,
    waves: true,
    antialias: true,
  },
};
