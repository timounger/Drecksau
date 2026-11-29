/**
 * Lookups derived from a game that are not saved: entities by id, what
 * stands on each tile, and the spatial hash of units.
 *
 * @module
 * @remarks
 * Kept in a WeakMap beside the game so the game itself stays plain data.
 * Changes go through the functions in `entities.ts`, which keep these in
 * step; after loading a save they are simply rebuilt.
 */
import { BUILDINGS } from "./config/buildings";
import { NODE_BLOCKS, TERRAINS } from "./config/world";
import type { Building, Game, ResourceNode, Unit } from "./types";

/** Tile state: free, blocked, or a gate. */
export const FREE = 0;
export const BLOCKED = 1;
export const GATE = 2;

/** Edge of a spatial hash cell, tiles. */
export const CELL = 4;

/** The derived lookups of one game. */
export type Cache = {
  readonly units: Map<number, Unit>;
  readonly buildings: Map<number, Building>;
  readonly nodes: Map<number, ResourceNode>;
  /** What blocks each tile: {@link FREE}, {@link BLOCKED} or {@link GATE}. */
  readonly blocked: Uint8Array;
  /** Owner of the gate on a tile. */
  readonly gateOwner: Int16Array;
  /** Building id per tile, 0 for none. */
  readonly buildingAt: Int32Array;
  /** Node id per tile, 0 for none. */
  readonly nodeAt: Int32Array;
  /** Spatial hash: cells per side. */
  readonly cells: number;
  /** Start of each cell's run in {@link Cache.cellUnits}. */
  readonly cellStart: Int32Array;
  /** Unit indices sorted by cell. */
  cellUnits: Int32Array;
  /** Units counted into the hash. */
  hashCount: number;
  /** Step the hash was built at, -1 never. */
  hashTick: number;
  /** Connected land and water areas by tile, made on first use. */
  regions: { readonly land: Int32Array; readonly water: Int32Array } | null;
};

/** Scratch buffers of the spatial hash. */
let scratchCell = new Int32Array(0);
let scratchFill = new Int32Array(0);

/** The cache of each game. */
const CACHES = new WeakMap<Game, Cache>();

/**
 * The lookups of a game, built when missing.
 *
 * @param game - the game
 * @returns its cache
 */
export function cacheOf(game: Game): Cache {
  let cache = CACHES.get(game);
  if (cache === undefined) {
    cache = buildCache(game);
    CACHES.set(game, cache);
  }
  return cache;
}

/**
 * Forgets the lookups, so they are rebuilt from the game.
 *
 * @param game - the game
 */
export function dropCache(game: Game): void {
  CACHES.delete(game);
}

/**
 * Marks a building's tiles in the grids.
 *
 * @param cache - the lookups
 * @param n - map edge
 * @param building - the building
 * @param on - true to place, false to clear
 */
export function markBuilding(
  cache: Cache,
  n: number,
  building: Building,
  on: boolean,
): void {
  const info = BUILDINGS[building.kind];
  for (let y = building.y; y < building.y + building.h; y += 1) {
    for (let x = building.x; x < building.x + building.w; x += 1) {
      const tile = y * n + x;
      cache.buildingAt[tile] = on ? building.id : 0;
      let state = FREE;
      if (on && building.kind === "gate") {
        state = GATE;
      } else if (on && !info.walkable) {
        state = BLOCKED;
      }
      cache.blocked[tile] = state;
      cache.gateOwner[tile] = on ? building.owner : -1;
    }
  }
}

/**
 * Marks a node's tile in the grids.
 *
 * @param cache - the lookups
 * @param n - map edge
 * @param node - the node
 * @param on - true to place, false to clear
 */
export function markNode(
  cache: Cache,
  n: number,
  node: ResourceNode,
  on: boolean,
): void {
  const tile = Math.floor(node.y) * n + Math.floor(node.x);
  if (node.kind !== "carcass") {
    cache.nodeAt[tile] = on ? node.id : 0;
  }
  if (NODE_BLOCKS[node.kind] && cache.buildingAt[tile] === 0) {
    cache.blocked[tile] = on ? BLOCKED : FREE;
  }
}

/**
 * Builds the lookups of a game from scratch.
 *
 * @param game - the game
 * @returns the new cache
 */
function buildCache(game: Game): Cache {
  const n = game.map.n;
  const cells = Math.ceil(n / CELL);
  const cache: Cache = {
    units: new Map(game.units.map((unit) => [unit.id, unit])),
    buildings: new Map(game.buildings.map((b) => [b.id, b])),
    nodes: new Map(game.nodes.map((node) => [node.id, node])),
    blocked: new Uint8Array(n * n),
    gateOwner: new Int16Array(n * n).fill(-1),
    buildingAt: new Int32Array(n * n),
    nodeAt: new Int32Array(n * n),
    cells,
    cellStart: new Int32Array(cells * cells + 1),
    cellUnits: new Int32Array(0),
    hashCount: -1,
    hashTick: -1,
    regions: null,
  };
  for (const node of game.nodes) {
    markNode(cache, n, node, true);
  }
  for (const building of game.buildings) {
    markBuilding(cache, n, building, true);
  }
  return cache;
}

/**
 * The connected area of a tile, over land or over water (terrain only).
 *
 * @param game - the game
 * @param tile - the tile
 * @param water - true for the water areas
 * @returns the area label, -1 where the tile is neither
 */
export function regionOf(game: Game, tile: number, water: boolean): number {
  const cache = cacheOf(game);
  if (cache.regions === null) {
    cache.regions = {
      land: label(game, (t) => TERRAINS[game.map.terrain[t]].walk),
      water: label(game, (t) => TERRAINS[game.map.terrain[t]].sail),
    };
  }
  const labels = water ? cache.regions.water : cache.regions.land;
  return labels[tile] ?? -1;
}

/**
 * Labels the connected areas of the tiles that pass a test.
 *
 * @param game - the game
 * @param inside - whether a tile belongs to the kind of area
 * @returns a label per tile, -1 outside
 */
function label(game: Game, inside: (tile: number) => boolean): Int32Array {
  const n = game.map.n;
  const labels = new Int32Array(n * n).fill(-1);
  let next = 0;
  for (let first = 0; first < n * n; first += 1) {
    if (labels[first] < 0 && inside(first)) {
      const stack = [first];
      labels[first] = next;
      while (stack.length > 0) {
        const tile = stack.pop() ?? 0;
        const x = tile % n;
        for (const other of [
          x > 0 ? tile - 1 : -1,
          x < n - 1 ? tile + 1 : -1,
          tile - n,
          tile + n,
        ]) {
          if (
            other >= 0 &&
            other < n * n &&
            labels[other] < 0 &&
            inside(other)
          ) {
            labels[other] = next;
            stack.push(other);
          }
        }
      }
      next += 1;
    }
  }
  return labels;
}

/**
 * Rebuilds the spatial hash of units for this step (counting sort).
 *
 * @param game - the game
 */
export function refreshHash(game: Game): void {
  const cache = cacheOf(game);
  if (cache.hashTick !== game.tick || cache.hashCount !== game.units.length) {
    const { cells, cellStart } = cache;
    const count = game.units.length;
    // Scratch buffers grow with the units and are reused every step.
    if (scratchCell.length < count) {
      scratchCell = new Int32Array(count * 2);
    }
    if (scratchFill.length < cells * cells) {
      scratchFill = new Int32Array(cells * cells);
    }
    const cellOf = scratchCell;
    cellStart.fill(0);
    for (let i = 0; i < count; i += 1) {
      const unit = game.units[i];
      const cx = clampCell(Math.floor(unit.x / CELL), cells);
      const cy = clampCell(Math.floor(unit.y / CELL), cells);
      const cell = cy * cells + cx;
      cellOf[i] = cell;
      cellStart[cell + 1] += 1;
    }
    for (let c = 0; c < cells * cells; c += 1) {
      cellStart[c + 1] += cellStart[c];
    }
    const fill = scratchFill;
    fill.set(cellStart.subarray(0, cells * cells));
    const sorted =
      cache.cellUnits.length >= count && cache.cellUnits.length <= count * 2
        ? cache.cellUnits
        : new Int32Array(count * 2 + 1);
    for (let i = 0; i < count; i += 1) {
      sorted[fill[cellOf[i]]] = i;
      fill[cellOf[i]] += 1;
    }
    cache.cellUnits = sorted;
    cache.hashCount = count;
    cache.hashTick = game.tick;
  }
}

/**
 * Calls back for every unit within a radius of a point.
 *
 * @param game - the game
 * @param x - centre x
 * @param y - centre y
 * @param radius - search radius, tiles
 * @param visit - called with each unit near enough
 */
export function forUnitsNear(
  game: Game,
  x: number,
  y: number,
  radius: number,
  visit: (unit: Unit) => void,
): void {
  refreshHash(game);
  const cache = cacheOf(game);
  const { cells, cellStart, cellUnits } = cache;
  const x0 = clampCell(Math.floor((x - radius) / CELL), cells);
  const x1 = clampCell(Math.floor((x + radius) / CELL), cells);
  const y0 = clampCell(Math.floor((y - radius) / CELL), cells);
  const y1 = clampCell(Math.floor((y + radius) / CELL), cells);
  const r2 = radius * radius;
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) {
      const cell = cy * cells + cx;
      for (let k = cellStart[cell]; k < cellStart[cell + 1]; k += 1) {
        const unit = game.units[cellUnits[k]];
        if (unit !== undefined && unit.hp > 0 && unit.aboard < 0) {
          const dx = unit.x - x;
          const dy = unit.y - y;
          if (dx * dx + dy * dy <= r2) {
            visit(unit);
          }
        }
      }
    }
  }
}

/**
 * Keeps a cell index inside the grid.
 *
 * @param value - the index
 * @param cells - cells per side
 * @returns the clamped index
 */
function clampCell(value: number, cells: number): number {
  return Math.max(0, Math.min(cells - 1, value));
}
