/**
 * Bumping into things and shooting past them: circles against turned boxes and
 * circles, and rays against both.
 *
 * @module
 * @remarks
 * Everything here works on numbers handed in and on the point it is told to
 * move, so a step of the game allocates nothing while it checks a dozen actors
 * against a hundred props.
 */
import type { Collider, Vec } from "./types";

/** Below this a ray counts as running parallel to a box side. */
const PARALLEL = 1e-9;

/** A gap kept when pushing out, so a pushed circle does not touch again. */
const SKIN = 0.001;

/**
 * Pushes a circle out of everything it overlaps.
 *
 * @param colliders - what stands around
 * @param at - the circle's middle, moved in place
 * @param radius - its radius
 * @returns whether it was pushed at all
 */
export function pushOut(
  colliders: readonly Collider[],
  at: Vec,
  radius: number,
): boolean {
  let pushed = false;
  for (const c of colliders) {
    if (c.active && pushOutOf(c, at, radius)) {
      pushed = true;
    }
  }
  return pushed;
}

/**
 * How far a ray goes before it hits something.
 *
 * @param colliders - what stands around
 * @param ox - where it starts
 * @param oz - where it starts
 * @param dx - its direction, of length one
 * @param dz - its direction, of length one
 * @param max - how far it may go
 * @param shotsOnly - only count what stops bullets
 * @returns the distance to the first hit, or max
 */
export function castRay(
  colliders: readonly Collider[],
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  max: number,
  shotsOnly: boolean,
): number {
  let best = max;
  for (const c of colliders) {
    if (c.active && (!shotsOnly || c.blocksShots)) {
      const hit =
        c.shape === "circle"
          ? rayCircle(ox, oz, dx, dz, c.x, c.z, c.hx)
          : rayBox(c, ox, oz, dx, dz);
      if (hit < best) {
        best = hit;
      }
    }
  }
  return best;
}

/**
 * Whether nothing that stops bullets stands between two points.
 *
 * @param colliders - what stands around
 * @param ax - one point
 * @param az - one point
 * @param bx - the other
 * @param bz - the other
 * @returns true for a free line
 */
export function clearLine(
  colliders: readonly Collider[],
  ax: number,
  az: number,
  bx: number,
  bz: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const length = Math.sqrt(dx * dx + dz * dz);
  return (
    length === 0 ||
    castRay(colliders, ax, az, dx / length, dz / length, length, true) >= length
  );
}

/**
 * Where a ray meets a circle.
 *
 * @param ox - the ray's start
 * @param oz - the ray's start
 * @param dx - its direction, of length one
 * @param dz - its direction, of length one
 * @param cx - the circle's middle
 * @param cz - the circle's middle
 * @param r - its radius
 * @returns the distance along the ray, or infinity for a miss
 */
export function rayCircle(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  cx: number,
  cz: number,
  r: number,
): number {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = fx * dx + fz * dz;
  const c = fx * fx + fz * fz - r * r;
  const disc = b * b - c;
  let result = Number.POSITIVE_INFINITY;
  if (c <= 0) {
    // Starting inside counts as a hit right away.
    result = 0;
  } else if (disc >= 0 && b < 0) {
    result = -b - Math.sqrt(disc);
  }
  return result;
}

/** Where a ray meets a turned box, or infinity. */
function rayBox(
  c: Collider,
  ox: number,
  oz: number,
  dx: number,
  dz: number,
): number {
  // Into the box's own frame.
  const px = ox - c.x;
  const pz = oz - c.z;
  const lx = px * c.cos - pz * c.sin;
  const lz = px * c.sin + pz * c.cos;
  const ldx = dx * c.cos - dz * c.sin;
  const ldz = dx * c.sin + dz * c.cos;
  let near = 0;
  let far = Number.POSITIVE_INFINITY;
  let miss = false;
  for (let axis = 0; axis < 2 && !miss; axis++) {
    const p = axis === 0 ? lx : lz;
    const d = axis === 0 ? ldx : ldz;
    const h = axis === 0 ? c.hx : c.hz;
    if (Math.abs(d) < PARALLEL) {
      miss = p < -h || p > h;
    } else {
      const t1 = (-h - p) / d;
      const t2 = (h - p) / d;
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
      miss = near > far;
    }
  }
  return miss ? Number.POSITIVE_INFINITY : near;
}

/** Pushes a circle out of one collider; true if it overlapped. */
function pushOutOf(c: Collider, at: Vec, radius: number): boolean {
  let pushed = false;
  if (c.shape === "circle") {
    const dx = at.x - c.x;
    const dz = at.z - c.z;
    const reach = radius + c.hx;
    const d2 = dx * dx + dz * dz;
    if (d2 < reach * reach) {
      const d = Math.sqrt(d2) || 1;
      const nx = d2 === 0 ? 1 : dx / d;
      const nz = d2 === 0 ? 0 : dz / d;
      at.x = c.x + nx * (reach + SKIN);
      at.z = c.z + nz * (reach + SKIN);
      pushed = true;
    }
  } else {
    pushed = pushOutOfBox(c, at, radius);
  }
  return pushed;
}

/** Pushes a circle out of a turned box; true if it overlapped. */
function pushOutOfBox(c: Collider, at: Vec, radius: number): boolean {
  const px = at.x - c.x;
  const pz = at.z - c.z;
  const lx = px * c.cos - pz * c.sin;
  const lz = px * c.sin + pz * c.cos;
  const qx = Math.max(-c.hx, Math.min(c.hx, lx));
  const qz = Math.max(-c.hz, Math.min(c.hz, lz));
  let ox = lx - qx;
  let oz = lz - qz;
  const d2 = ox * ox + oz * oz;
  let pushed = false;
  let nx = lx;
  let nz = lz;
  if (d2 === 0) {
    // The middle is inside: out along the shallower side.
    const outX = c.hx - Math.abs(lx);
    const outZ = c.hz - Math.abs(lz);
    if (outX < outZ) {
      nx = Math.sign(lx || 1) * (c.hx + radius + SKIN);
    } else {
      nz = Math.sign(lz || 1) * (c.hz + radius + SKIN);
    }
    pushed = true;
  } else if (d2 < radius * radius) {
    const d = Math.sqrt(d2);
    ox /= d;
    oz /= d;
    nx = qx + ox * (radius + SKIN);
    nz = qz + oz * (radius + SKIN);
    pushed = true;
  }
  if (pushed) {
    // Back into the world.
    at.x = c.x + nx * c.cos + nz * c.sin;
    at.z = c.z - nx * c.sin + nz * c.cos;
  }
  return pushed;
}
