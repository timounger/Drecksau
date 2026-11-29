/**
 * Random maps: terrain by map type, fair start positions and the resources,
 * animals, ruins, relics and strategic points on them.
 *
 * @module
 * @remarks
 * Every start gets the same resources at the same places relative to its
 * own direction from the middle, so no start is better than another.
 * After the terrain is made, every start is checked to reach every other
 * over land; where a lake or mountain chain cuts one off, a ford or pass
 * is cut through.
 */
import {
  NODE_AMOUNT,
  RESOURCE_FACTOR,
  TERRAIN_INDEX,
  TERRAINS,
} from "./config/world";
import { fractalNoise, nextRandom, randomInt, type Seeded } from "./random";
import type { MapType, NodeKind, ResourceLevel, TerrainKind } from "./types";

/** A node the generator wants placed. */
export type PlannedNode = {
  readonly kind: NodeKind;
  readonly x: number;
  readonly y: number;
  readonly amount: number;
};

/** A spot for an animal, relic or point. */
export type Spot = { readonly x: number; readonly y: number };

/** What the generator hands to the game. */
export type GeneratedMap = {
  readonly n: number;
  readonly terrain: Uint8Array;
  /** Town centre top-left tiles, one per player. */
  readonly starts: Spot[];
  readonly nodes: PlannedNode[];
  readonly deer: Spot[];
  readonly wolves: Spot[];
  readonly relics: Spot[];
  readonly points: Spot[];
};

/** Options of one map. */
export type MapOptions = {
  readonly seed: number;
  readonly n: number;
  readonly type: MapType;
  readonly players: number;
  readonly resources: ResourceLevel;
  readonly relics: number;
  readonly points: number;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- map generation:
   noise scales, thresholds, distances and cluster sizes of the layout */

/** Thresholds of the map types. */
const TYPE_RULES: Readonly<
  Record<
    MapType,
    {
      readonly base: TerrainKind;
      readonly water: number;
      readonly hills: number;
      readonly mountain: number;
      readonly forest: number;
      readonly river: boolean;
      readonly sea: boolean;
      readonly snowFrom: number;
      readonly desert: boolean;
    }
  >
> = {
  continent: {
    base: "grass",
    water: 0.27,
    hills: 0.66,
    mountain: 0.8,
    forest: 0.62,
    river: true,
    sea: false,
    snowFrom: 2,
    desert: false,
  },
  coast: {
    base: "grass",
    water: 0.24,
    hills: 0.7,
    mountain: 0.83,
    forest: 0.6,
    river: false,
    sea: true,
    snowFrom: 2,
    desert: false,
  },
  highland: {
    base: "grass",
    water: 0.22,
    hills: 0.56,
    mountain: 0.72,
    forest: 0.63,
    river: true,
    sea: false,
    snowFrom: 0.8,
    desert: false,
  },
  desert: {
    base: "sand",
    water: 0.2,
    hills: 0.68,
    mountain: 0.82,
    forest: 0.72,
    river: false,
    sea: false,
    snowFrom: 2,
    desert: true,
  },
  north: {
    base: "snow",
    water: 0.27,
    hills: 0.66,
    mountain: 0.8,
    forest: 0.55,
    river: true,
    sea: true,
    snowFrom: 0,
    desert: false,
  },
};

/** Tiles around a start kept clear of water, mountains and trees. */
const START_CLEAR = 8;

/** Share of the map edge the starts lie from the middle. */
const START_RADIUS = 0.36;

/**
 * Makes a map.
 *
 * @param options - seed, size, type, players and resource level
 * @returns terrain, starts and everything to place on it
 */
export function generateMap(options: MapOptions): GeneratedMap {
  const { n, seed, type } = options;
  const rng: Seeded = { rng: seed ^ 0x51ed };
  const rules = TYPE_RULES[type];
  const terrain = new Uint8Array(n * n).fill(TERRAIN_INDEX[rules.base]);
  const forestMask = new Uint8Array(n * n);
  const seaSide = randomInt(rng, 0, 3);
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const tile = y * n + x;
      const e = fractalNoise(x / 22, y / 22, seed, 4);
      const m = fractalNoise(x / 17 + 50, y / 17 + 50, seed + 7, 3);
      const f = fractalNoise(x / 9 + 100, y / 9 + 100, seed + 13, 3);
      let kind: TerrainKind = rules.base;
      let sea = false;
      if (rules.sea) {
        const edge = [x, y, n - 1 - x, n - 1 - y][seaSide] / n;
        sea =
          edge + (fractalNoise(x / 12, y / 12, seed + 3, 2) - 0.5) * 0.12 <
          0.13;
      }
      if (sea) {
        kind = edgeDepth(x, y, n, seaSide) < 0.07 ? "deep" : "water";
      } else if (e < rules.water) {
        kind = e < rules.water - 0.06 ? "deep" : "water";
      } else if (e > rules.mountain) {
        kind = "mountain";
      } else if (e > rules.hills) {
        kind = e > rules.snowFrom ? "snow" : "hills";
      } else if (rules.desert && m > 0.66) {
        kind = "grass";
      } else if (m > 0.68 && e < rules.water + 0.07 && !rules.desert) {
        kind = "swamp";
      } else if (m > 0.6 && !rules.desert && rules.base !== "snow") {
        kind = "fertile";
      }
      terrain[tile] = TERRAIN_INDEX[kind];
      if (
        f > rules.forest &&
        TERRAINS[terrain[tile]].walk &&
        kind !== "swamp"
      ) {
        forestMask[tile] = 1;
      }
    }
  }
  if (rules.river) {
    carveRiver(terrain, n, rng);
  }
  shoreline(terrain, n);
  const starts = placeStarts(n, options.players, rng);
  for (const start of starts) {
    clearAround(
      terrain,
      forestMask,
      n,
      start.x + 2,
      start.y + 2,
      START_CLEAR,
      rules.base,
    );
  }
  connect(terrain, n, starts);
  shoreline(terrain, n);
  const used = new Uint8Array(n * n);
  for (const start of starts) {
    for (let y = start.y - 1; y < start.y + 5; y += 1) {
      for (let x = start.x - 1; x < start.x + 5; x += 1) {
        used[y * n + x] = 1;
      }
    }
  }
  const factor = RESOURCE_FACTOR[options.resources];
  const nodes: PlannedNode[] = [];
  const deer: Spot[] = [];
  const placer = new Placer(terrain, used, n, nodes, rng);
  for (const start of starts) {
    startResources(placer, start, n, factor, deer);
  }
  // Neutral forests from the noise, away from the starts.
  for (let tile = 0; tile < n * n; tile += 1) {
    if (forestMask[tile] === 1 && used[tile] === 0) {
      const x = tile % n;
      const y = Math.floor(tile / n);
      if (farFromStarts(starts, x, y, START_CLEAR + 3)) {
        placer.put("tree", x, y, NODE_AMOUNT.tree);
        terrain[tile] =
          terrain[tile] === TERRAIN_INDEX.grass ||
          terrain[tile] === TERRAIN_INDEX.fertile
            ? TERRAIN_INDEX.forest
            : terrain[tile];
      }
    }
  }
  const neutral = (count: number, kind: NodeKind, size: number) => {
    for (let k = 0; k < count; k += 1) {
      const spot = freeSpot(placer, starts, n, rng, 18);
      if (spot !== null) {
        placer.cluster(
          kind,
          spot.x,
          spot.y,
          size,
          Math.round(NODE_AMOUNT[kind] * factor),
        );
      }
    }
  };
  const extra = Math.max(2, Math.round((n / 32) * factor));
  neutral(extra + options.players, "gold", 5);
  neutral(extra + 1, "stone", 4);
  neutral(Math.max(2, Math.round(n / 48)), "ruin", 3);
  neutral(options.players + 1, "berries", 5);
  for (let k = 0; k < options.players * 3; k += 1) {
    const spot = freeSpot(placer, starts, n, rng, 14);
    if (spot !== null) {
      deer.push(
        spot,
        { x: spot.x + 1, y: spot.y },
        { x: spot.x, y: spot.y + 1 },
      );
    }
  }
  // Fish where the water is open.
  let fish = 0;
  const fishWanted = Math.round((n / 4) * factor);
  for (let tries = 0; tries < n * n && fish < fishWanted; tries += 1) {
    const x = randomInt(rng, 2, n - 3);
    const y = randomInt(rng, 2, n - 3);
    const tile = y * n + x;
    if (terrain[tile] === TERRAIN_INDEX.water && used[tile] === 0) {
      nodes.push({
        kind: "fish",
        x,
        y,
        amount: Math.round(NODE_AMOUNT.fish * factor),
      });
      used[tile] = 1;
      fish += 1;
    }
  }
  const wolves: Spot[] = [];
  for (let k = 0; k < options.players + 1; k += 1) {
    const spot = freeSpot(placer, starts, n, rng, 22);
    if (spot !== null) {
      wolves.push(spot, { x: spot.x + 1, y: spot.y + 1 });
    }
  }
  const relics: Spot[] = [];
  for (let k = 0; k < options.relics; k += 1) {
    const spot = freeSpot(placer, starts, n, rng, 20);
    if (spot !== null) {
      relics.push(spot);
      used[spot.y * n + spot.x] = 1;
    }
  }
  const points = placePoints(placer, starts, n, rng, options.points);
  return { n, terrain, starts, nodes, deer, wolves, relics, points };
}

/**
 * How deep into the sea a tile lies, as a share of the map.
 *
 * @param x - column
 * @param y - row
 * @param n - map edge
 * @param side - which side the sea is on
 * @returns the share
 */
function edgeDepth(x: number, y: number, n: number, side: number): number {
  return [x, y, n - 1 - x, n - 1 - y][side] / n;
}

/**
 * Cuts a winding river across the map, with fords every few tiles.
 *
 * @param terrain - the terrain to change
 * @param n - map edge
 * @param rng - the random state
 */
function carveRiver(terrain: Uint8Array, n: number, rng: Seeded): void {
  const vertical = nextRandom(rng) < 0.5;
  let along = 0;
  let across = n * (0.4 + nextRandom(rng) * 0.2);
  let drift = 0;
  let sinceFord = 0;
  while (along < n) {
    drift += (nextRandom(rng) - 0.5) * 0.5;
    drift = Math.max(-0.8, Math.min(0.8, drift));
    across = Math.max(4, Math.min(n - 5, across + drift));
    sinceFord += 1;
    const ford = sinceFord > 16 && nextRandom(rng) < 0.2;
    if (ford) {
      sinceFord = -4;
    }
    const kind = sinceFord <= 0 ? TERRAIN_INDEX.shallows : TERRAIN_INDEX.water;
    for (let w = -1; w <= 1; w += 1) {
      const a = Math.floor(along);
      const b = Math.floor(across) + w;
      const tile = vertical ? a * n + b : b * n + a;
      if (tile >= 0 && tile < n * n) {
        terrain[tile] = kind;
      }
    }
    along += 1;
  }
}

/**
 * Lays sand along every shore.
 *
 * @param terrain - the terrain to change
 * @param n - map edge
 */
function shoreline(terrain: Uint8Array, n: number): void {
  const copy = terrain.slice();
  for (let y = 1; y < n - 1; y += 1) {
    for (let x = 1; x < n - 1; x += 1) {
      const tile = y * n + x;
      const info = TERRAINS[copy[tile]];
      if (info.walk && info.build && copy[tile] !== TERRAIN_INDEX.snow) {
        const wet =
          isWater(copy[tile - 1]) ||
          isWater(copy[tile + 1]) ||
          isWater(copy[tile - n]) ||
          isWater(copy[tile + n]);
        if (wet) {
          terrain[tile] = TERRAIN_INDEX.coast;
        }
      }
    }
  }
}

/**
 * Whether a terrain byte is open water.
 *
 * @param value - terrain index
 * @returns true for water and deep water
 */
function isWater(value: number): boolean {
  return value === TERRAIN_INDEX.water || value === TERRAIN_INDEX.deep;
}

/**
 * Start positions on a ring around the middle, evenly spaced.
 *
 * @param n - map edge
 * @param players - how many
 * @param rng - the random state
 * @returns town centre top-left tiles
 */
function placeStarts(n: number, players: number, rng: Seeded): Spot[] {
  const offset = nextRandom(rng) * Math.PI * 2;
  const starts: Spot[] = [];
  for (let k = 0; k < players; k += 1) {
    const angle = offset + (k / players) * Math.PI * 2;
    const cx = n / 2 + Math.cos(angle) * n * START_RADIUS;
    const cy = n / 2 + Math.sin(angle) * n * START_RADIUS;
    starts.push({ x: Math.round(cx) - 2, y: Math.round(cy) - 2 });
  }
  return starts;
}

/**
 * Makes the ground around a start walkable and free of forest.
 *
 * @param terrain - the terrain
 * @param forest - forest mask
 * @param n - map edge
 * @param cx - centre x
 * @param cy - centre y
 * @param radius - radius
 * @param base - ground to lay
 */
function clearAround(
  terrain: Uint8Array,
  forest: Uint8Array,
  n: number,
  cx: number,
  cy: number,
  radius: number,
  base: TerrainKind,
): void {
  for (let y = cy - radius - 2; y <= cy + radius + 2; y += 1) {
    for (let x = cx - radius - 2; x <= cx + radius + 2; x += 1) {
      if (x >= 0 && y >= 0 && x < n && y < n) {
        const tile = y * n + x;
        const d = Math.hypot(x - cx, y - cy);
        if (d <= radius + 2 && !TERRAINS[terrain[tile]].build) {
          terrain[tile] = TERRAIN_INDEX[base === "snow" ? "snow" : base];
        }
        if (d <= radius) {
          forest[tile] = 0;
          if (
            terrain[tile] === TERRAIN_INDEX.hills ||
            terrain[tile] === TERRAIN_INDEX.swamp
          ) {
            terrain[tile] = TERRAIN_INDEX[base];
          }
        }
      }
    }
  }
}

/**
 * Makes sure every start reaches the first over land, cutting fords and
 * passes where needed.
 *
 * @param terrain - the terrain
 * @param n - map edge
 * @param starts - the starts
 */
function connect(
  terrain: Uint8Array,
  n: number,
  starts: readonly Spot[],
): void {
  for (let k = 1; k < starts.length; k += 1) {
    const reached = flood(terrain, n, starts[0].x + 2, starts[0].y + 2);
    const target = (starts[k].y + 2) * n + starts[k].x + 2;
    if (reached[target] === 0) {
      // Walk from the cut-off start to the first one, opening the way.
      let x = starts[k].x + 2;
      let y = starts[k].y + 2;
      const gx = starts[0].x + 2;
      const gy = starts[0].y + 2;
      while (x !== gx || y !== gy) {
        x += Math.sign(gx - x);
        y += Math.sign(gy - y);
        for (const [ox, oy] of [
          [0, 0],
          [1, 0],
          [0, 1],
        ]) {
          const tile = (y + oy) * n + x + ox;
          if (tile < n * n && !TERRAINS[terrain[tile]].walk) {
            terrain[tile] = isWater(terrain[tile])
              ? TERRAIN_INDEX.shallows
              : TERRAIN_INDEX.hills;
          }
        }
      }
    }
  }
}

/**
 * Tiles reachable over land from a point.
 *
 * @param terrain - the terrain
 * @param n - map edge
 * @param x - start x
 * @param y - start y
 * @returns 1 per reached tile
 */
function flood(
  terrain: Uint8Array,
  n: number,
  x: number,
  y: number,
): Uint8Array {
  const reached = new Uint8Array(n * n);
  const stack = [y * n + x];
  reached[y * n + x] = 1;
  while (stack.length > 0) {
    const tile = stack.pop() ?? 0;
    const tx = tile % n;
    const neighbours = [
      tx > 0 ? tile - 1 : -1,
      tx < n - 1 ? tile + 1 : -1,
      tile - n,
      tile + n,
    ];
    for (const next of neighbours) {
      if (
        next >= 0 &&
        next < n * n &&
        reached[next] === 0 &&
        TERRAINS[terrain[next]].walk
      ) {
        reached[next] = 1;
        stack.push(next);
      }
    }
  }
  return reached;
}

/** Places nodes on free land tiles. */
class Placer {
  /**
   * @param terrain - the terrain
   * @param used - tiles taken, 1 each
   * @param n - map edge
   * @param nodes - where planned nodes go
   * @param rng - the random state
   */
  constructor(
    readonly terrain: Uint8Array,
    readonly used: Uint8Array,
    readonly n: number,
    readonly nodes: PlannedNode[],
    readonly rng: Seeded,
  ) {}

  /**
   * Whether a tile can take a node.
   *
   * @param x - column
   * @param y - row
   * @returns true when free land
   */
  free(x: number, y: number): boolean {
    const { n } = this;
    return (
      x > 1 &&
      y > 1 &&
      x < n - 2 &&
      y < n - 2 &&
      this.used[y * n + x] === 0 &&
      TERRAINS[this.terrain[y * n + x]].walk &&
      this.terrain[y * n + x] !== TERRAIN_INDEX.shallows
    );
  }

  /**
   * Places one node when the tile is free.
   *
   * @param kind - what node
   * @param x - column
   * @param y - row
   * @param amount - how much it holds
   * @returns true when placed
   */
  put(kind: NodeKind, x: number, y: number, amount: number): boolean {
    const ok = this.free(x, y);
    if (ok) {
      this.nodes.push({ kind, x, y, amount });
      this.used[y * this.n + x] = 1;
    }
    return ok;
  }

  /**
   * Grows a cluster of nodes from a point.
   *
   * @param kind - what node
   * @param x - first column
   * @param y - first row
   * @param size - how many nodes
   * @param amount - each node's amount
   * @returns how many were placed
   */
  cluster(
    kind: NodeKind,
    x: number,
    y: number,
    size: number,
    amount: number,
  ): number {
    const open: Spot[] = [{ x, y }];
    let placed = 0;
    let guard = 0;
    while (placed < size && open.length > 0 && guard < size * 20) {
      guard += 1;
      const index = Math.floor(nextRandom(this.rng) * open.length);
      const spot = open.splice(index, 1)[0];
      if (this.put(kind, spot.x, spot.y, amount)) {
        placed += 1;
        open.push(
          { x: spot.x + 1, y: spot.y },
          { x: spot.x - 1, y: spot.y },
          { x: spot.x, y: spot.y + 1 },
          { x: spot.x, y: spot.y - 1 },
        );
      }
    }
    return placed;
  }
}

/**
 * The same resources at every start, laid out by its own direction.
 *
 * @param placer - places the nodes
 * @param start - town centre top-left tile
 * @param n - map edge
 * @param factor - resource amount factor
 * @param deer - where deer go
 */
function startResources(
  placer: Placer,
  start: Spot,
  n: number,
  factor: number,
  deer: Spot[],
): void {
  const cx = start.x + 2;
  const cy = start.y + 2;
  const length = Math.hypot(cx - n / 2, cy - n / 2) || 1;
  // Outward from the middle and the direction across it.
  const ux = (cx - n / 2) / length;
  const uy = (cy - n / 2) / length;
  const vx = -uy;
  const vy = ux;
  const at = (out: number, side: number) => ({
    x: Math.round(cx + ux * out + vx * side),
    y: Math.round(cy + uy * out + vy * side),
  });
  const amount = (kind: NodeKind) => Math.round(NODE_AMOUNT[kind] * factor);
  const layout: readonly [NodeKind, number, number, number][] = [
    ["berries", -1, 6, 6],
    ["gold", 6, -5, 6],
    ["stone", -6, -6, 5],
    ["gold", 2, 15, 5],
    ["stone", 12, 10, 4],
    ["tree", 9, 3, 26],
    ["tree", 1, -10, 22],
    ["tree", -10, 4, 18],
    ["berries", 13, -6, 5],
  ];
  for (const [kind, out, side, size] of layout) {
    const spot = at(out, side);
    placer.cluster(kind, spot.x, spot.y, size, amount(kind));
  }
  for (const [out, side] of [
    [-7, 0],
    [-8, 1],
    [7, 7],
    [8, 7],
  ]) {
    deer.push(at(out, side));
  }
}

/**
 * Whether a point lies away from every start.
 *
 * @param starts - the starts
 * @param x - column
 * @param y - row
 * @param distance - least distance
 * @returns true when far enough
 */
function farFromStarts(
  starts: readonly Spot[],
  x: number,
  y: number,
  distance: number,
): boolean {
  return starts.every(
    (start) => Math.hypot(start.x + 2 - x, start.y + 2 - y) >= distance,
  );
}

/**
 * A free land tile away from the starts.
 *
 * @param placer - knows what is taken
 * @param starts - the starts
 * @param n - map edge
 * @param rng - the random state
 * @param distance - least distance from any start
 * @returns a spot, or null after many tries
 */
function freeSpot(
  placer: Placer,
  starts: readonly Spot[],
  n: number,
  rng: Seeded,
  distance: number,
): Spot | null {
  let found: Spot | null = null;
  for (let tries = 0; tries < 200 && found === null; tries += 1) {
    const x = randomInt(rng, 3, n - 4);
    const y = randomInt(rng, 3, n - 4);
    if (placer.free(x, y) && farFromStarts(starts, x, y, distance)) {
      found = { x, y };
    }
  }
  return found;
}

/**
 * Strategic points: one in the middle, the others between the starts.
 *
 * @param placer - knows what is taken
 * @param starts - the starts
 * @param n - map edge
 * @param rng - the random state
 * @param count - how many
 * @returns the points
 */
function placePoints(
  placer: Placer,
  starts: readonly Spot[],
  n: number,
  rng: Seeded,
  count: number,
): Spot[] {
  const points: Spot[] = [];
  const wanted: Spot[] = [{ x: Math.floor(n / 2), y: Math.floor(n / 2) }];
  for (let k = 0; k < starts.length; k += 1) {
    const a = starts[k];
    const b = starts[(k + 1) % starts.length];
    wanted.push({
      x: Math.round((a.x + b.x) / 2 + 2),
      y: Math.round((a.y + b.y) / 2 + 2),
    });
  }
  for (const spot of wanted.slice(0, count)) {
    let placed: Spot | null = null;
    for (let ring = 0; ring < 10 && placed === null; ring += 1) {
      for (let k = 0; k < 8 && placed === null; k += 1) {
        const x = spot.x + randomInt(rng, -ring, ring);
        const y = spot.y + randomInt(rng, -ring, ring);
        if (
          placer.free(x, y) &&
          placer.free(x + 1, y) &&
          placer.free(x, y + 1)
        ) {
          placed = { x, y };
        }
      }
    }
    if (placed !== null) {
      points.push(placed);
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const tile = (placed.y + dy) * n + placed.x + dx;
          if (tile >= 0 && tile < n * n) {
            placer.used[tile] = 1;
          }
        }
      }
    }
  }
  return points;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
