/**
 * How big each prop of the kit is on the ground, and what it stops.
 *
 * @module
 * @remarks
 * Measured once from the kit's models (their bounding boxes, in the model's
 * own units) and written down here, so the engine knows the footprints without
 * loading a single model. A tree stops you at its trunk, not at its crown; a
 * fence stops feet but lets bullets through its gaps; a pallet stops nothing.
 */
import type { Collider, PropKind, PropPlacement } from "./types";

/** One prop's footprint. */
export type PropShape = {
  /** Box, circle, or nothing at all to bump into. */
  readonly shape: "box" | "circle" | "none";
  /** Half width (or radius) in the model's own units. */
  readonly hx: number;
  /** Half depth. */
  readonly hz: number;
  /** Where the footprint's middle lies off the model's origin. */
  readonly cx: number;
  readonly cz: number;
  /** Whether bullets stop at it. */
  readonly blocksShots: boolean;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- measured footprints
   of the kit's models */
/** Every prop's footprint. */
export const PROP_SHAPES: Readonly<Record<PropKind, PropShape>> = {
  Tree_1: circle(0.45, true),
  Tree_2: circle(0.45, true),
  Tree_3: circle(0.45, true),
  Tree_4: circle(0.45, true),
  Crate: box(0.39, 0.39, 0, 0, true),
  Barrier_Single: box(0.95, 0.33, 0, 0, true),
  Barrier_Large: box(1.9, 0.34, 0, 0, true),
  SackTrench: box(1.68, 0.47, 0.05, -0.1, true),
  SackTrench_Small: box(1.24, 0.46, 0, -0.05, true),
  Container_Small: box(1.1, 1.05, 0, 0, true),
  Container_Long: box(2.18, 1.05, 0, 0, true),
  Fence: box(0.47, 0.12, -0.47, 0, false),
  Fence_Long: box(0.67, 0.12, -0.67, 0, false),
  Debris_BrokenCar: box(1.32, 2.75, 0, 0.2, true),
  Debris_Tires: box(0.88, 0.57, 0.3, 0, true),
  Pallet: none(),
  TrafficCone: circle(0.3, false),
  StreetLight: circle(0.22, false),
  Tank: box(1.19, 1.25, 0, 0.11, true),
  WaterTank_Platform: box(0.81, 1.18, 0, 0.3, true),
  CardboardBoxes_1: box(0.49, 0.36, 0, 0, false),
  Sign: circle(0.25, false),
  GasTank: circle(0.5, true),
  Structure_1: box(3.99, 2.26, -0.65, 0.45, true),
  TrashContainer: box(1.22, 0.65, 0, 0, true),
};
/* eslint-enable @typescript-eslint/no-magic-numbers */

/**
 * The collider a placed prop stands for.
 *
 * @param prop - the placement
 * @returns its collider, or null for something one walks over
 */
export function colliderOf(prop: PropPlacement): Collider | null {
  const shape = PROP_SHAPES[prop.kind];
  let result: Collider | null = null;
  if (shape.shape !== "none") {
    const cos = Math.cos(prop.turn);
    const sin = Math.sin(prop.turn);
    // The footprint's offset turns with the model (three.js turns +x towards -z).
    const ox = (shape.cx * cos + shape.cz * sin) * prop.scale;
    const oz = (-shape.cx * sin + shape.cz * cos) * prop.scale;
    result = {
      shape: shape.shape,
      x: prop.x + ox,
      z: prop.z + oz,
      hx: shape.hx * prop.scale,
      hz: shape.hz * prop.scale,
      cos,
      sin,
      blocksShots: shape.blocksShots,
      active: true,
    };
  }
  return result;
}

/** A round footprint. */
function circle(radius: number, blocksShots: boolean): PropShape {
  return { shape: "circle", hx: radius, hz: radius, cx: 0, cz: 0, blocksShots };
}

/** A boxy footprint. */
function box(
  hx: number,
  hz: number,
  cx: number,
  cz: number,
  blocksShots: boolean,
): PropShape {
  return { shape: "box", hx, hz, cx, cz, blocksShots };
}

/** Nothing to bump into. */
function none(): PropShape {
  return { shape: "none", hx: 0, hz: 0, cx: 0, cz: 0, blocksShots: false };
}
