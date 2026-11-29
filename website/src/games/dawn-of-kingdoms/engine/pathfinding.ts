/**
 * A* on the tile grid: terrain costs, buildings, walls, own gates, water
 * for ships and room for large units, with a cache and a budget per step.
 *
 * @module
 * @remarks
 * The search reuses typed arrays and a binary heap and stamps visited
 * tiles instead of clearing them, so a long path costs no allocation.
 * A goal that cannot be reached gives the path to the closest tile the
 * search found. Paths are smoothed by line of sight, so units walk
 * straight across open ground rather than tile by tile.
 */
import { BLOCKED, cacheOf, FREE, GATE, type Cache } from "./cache";
import { TERRAINS } from "./config/world";
import { isAlly } from "./entities";
import type { Game, PassClass } from "./types";

/** Diagonal step cost. */
const DIAGONAL = Math.SQRT2;

/** Most tiles one search may open. */
export const SEARCH_LIMIT = 6000;

/** Tiles all searches of one step may open together. */
export const STEP_BUDGET = 20000;

/** Half the width a mover needs on a straight line, normal and large. */
const BODY = 0.3;
const LARGE_BODY = 0.5;

/** The four corners of a body as signs, x then y, without allocating. */
const CORNERS = [1, 1, -1, 1, 1, -1, -1, -1];

/** Paths kept in the cache. */
const CACHE_SIZE = 400;

/** Neighbour offsets: four straight, four diagonal. */
const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DY = [0, 0, 1, -1, 1, -1, 1, -1];

/** Straight neighbours are the first four. */
const STRAIGHT = 4;

/** Scratch arrays of the search, grown with the map. */
let size = 0;
let gScore = new Float32Array(0);
let parent = new Int32Array(0);
let seen = new Uint32Array(0);
let closed = new Uint32Array(0);
let heapTile = new Int32Array(0);
let heapCost = new Float32Array(0);
let stamp = 0;

/** A game's path cache and search budget. */
type PathState = {
  /** Cached paths by key, with what finding them cost. */
  readonly cache: Map<
    string,
    { readonly path: number[]; readonly cost: number }
  >;
  /** Nav version the cache was made for. */
  nav: number;
  /** Step the budget belongs to, and what is left of it. */
  tick: number;
  left: number;
};

/** The path state of each game. */
const STATES = new WeakMap<Game, PathState>();

/** Budget left in the search running now. */
let budgetLeft = STEP_BUDGET;

/**
 * Whether a tile can be crossed.
 *
 * @param game - the game
 * @param cache - its lookups
 * @param tile - tile index
 * @param pass - how the mover travels
 * @param owner - the mover's player, for gates
 * @returns true when passable
 */
export function passable(
  game: Game,
  cache: Cache,
  tile: number,
  pass: PassClass,
  owner: number,
): boolean {
  let result: boolean;
  const terrain = TERRAINS[game.map.terrain[tile]];
  if (pass === "water") {
    result = terrain.sail && cache.blocked[tile] === FREE;
  } else {
    result = terrain.walk && open(game, cache, tile, owner);
    if (result && pass === "large") {
      const n = game.map.n;
      const x = tile % n;
      const left = x === 0 || !walkOpen(game, cache, tile - 1, owner);
      const right = x === n - 1 || !walkOpen(game, cache, tile + 1, owner);
      const up = tile < n || !walkOpen(game, cache, tile - n, owner);
      const down =
        tile >= n * (n - 1) || !walkOpen(game, cache, tile + n, owner);
      result = !(left && right) && !(up && down);
    }
  }
  return result;
}

/**
 * Whether a tile is free of buildings and nodes for a walker of a player.
 *
 * @param game - the game
 * @param cache - its lookups
 * @param tile - tile index
 * @param owner - the walker's player
 * @returns true when open
 */
function open(game: Game, cache: Cache, tile: number, owner: number): boolean {
  const state = cache.blocked[tile];
  let result = state === FREE;
  if (state === GATE) {
    const gate = cache.buildings.get(cache.buildingAt[tile]);
    result =
      gate !== undefined &&
      gate.complete &&
      !gate.locked &&
      isAlly(game, gate.owner, owner);
  }
  return result;
}

/**
 * Whether a walker can stand on a tile.
 *
 * @param game - the game
 * @param cache - its lookups
 * @param tile - tile index
 * @param owner - the walker's player
 * @returns true when walkable
 */
function walkOpen(
  game: Game,
  cache: Cache,
  tile: number,
  owner: number,
): boolean {
  return (
    TERRAINS[game.map.terrain[tile]].walk && open(game, cache, tile, owner)
  );
}

/**
 * Finds a path between two points.
 *
 * @param game - the game
 * @param pass - how the mover travels
 * @param owner - the mover's player
 * @param sx - start x, tiles
 * @param sy - start y
 * @param gx - goal x
 * @param gy - goal y
 * @returns tiles to walk through, the last one the goal or the closest
 *   tile reached; empty when already there or nothing is reachable
 */
export function findPath(
  game: Game,
  pass: PassClass,
  owner: number,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
): number[] {
  const n = game.map.n;
  const start = Math.floor(sy) * n + Math.floor(sx);
  const goal = clampTile(n, gx, gy);
  const key = `${pass}|${owner}|${start}|${goal}`;
  const state = stateOf(game);
  // A cached path is charged what it cost to find, and only used when the
  // budget would have allowed finding it - so a machine with a warm cache
  // and one without spend the budget alike and stay in step.
  const cached = state.cache.get(key);
  let path: number[];
  if (cached !== undefined && state.left >= cached.cost) {
    state.left -= cached.cost;
    path = cached.path;
  } else {
    budgetLeft = state.left;
    const result = search(game, pass, owner, start, goal);
    const cost = state.left - budgetLeft;
    state.left = budgetLeft;
    path = result.path;
    if (result.whole) {
      if (state.cache.size >= CACHE_SIZE) {
        const oldest = state.cache.keys().next().value;
        if (oldest !== undefined) {
          state.cache.delete(oldest);
        }
      }
      state.cache.set(key, { path, cost });
    }
  }
  // Shared, not copied: paths are only ever read.
  return path;
}

/**
 * Whether the searches of this step still have budget.
 *
 * @param game - the game
 * @returns true while more searches may run
 */
export function hasBudget(game: Game): boolean {
  return stateOf(game).left > 0;
}

/**
 * A game's path state, its cache emptied when obstacles changed and its
 * budget renewed each step.
 *
 * @param game - the game
 * @returns the state
 */
function stateOf(game: Game): PathState {
  let state = STATES.get(game);
  if (state === undefined) {
    state = {
      cache: new Map(),
      nav: game.navVersion,
      tick: game.tick,
      left: STEP_BUDGET,
    };
    STATES.set(game, state);
  }
  if (state.nav !== game.navVersion) {
    state.cache.clear();
    state.nav = game.navVersion;
  }
  if (state.tick !== game.tick) {
    state.tick = game.tick;
    state.left = STEP_BUDGET;
  }
  return state;
}

/**
 * The tile index of a point, kept on the map.
 *
 * @param n - map edge
 * @param x - point x
 * @param y - point y
 * @returns the tile index
 */
export function clampTile(n: number, x: number, y: number): number {
  const tx = Math.max(0, Math.min(n - 1, Math.floor(x)));
  const ty = Math.max(0, Math.min(n - 1, Math.floor(y)));
  return ty * n + tx;
}

/**
 * The A* search itself.
 *
 * @param game - the game
 * @param pass - how the mover travels
 * @param owner - the mover's player
 * @param start - start tile
 * @param goal - goal tile
 * @returns the tiles from after the start to the goal or the closest tile,
 *   and whether the search ran to its end rather than out of budget
 */
function search(
  game: Game,
  pass: PassClass,
  owner: number,
  start: number,
  goal: number,
): { path: number[]; whole: boolean } {
  const n = game.map.n;
  const cache = cacheOf(game);
  prepare(n * n);
  stamp += 1;
  const gx = goal % n;
  const gy = Math.floor(goal / n);
  let heapSize = 0;
  const push = (tile: number, cost: number) => {
    let at = heapSize;
    heapSize += 1;
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (heapCost[up] <= cost) {
        break;
      }
      heapTile[at] = heapTile[up];
      heapCost[at] = heapCost[up];
      at = up;
    }
    heapTile[at] = tile;
    heapCost[at] = cost;
  };
  const popTop = () => {
    const top = heapTile[0];
    heapSize -= 1;
    const lastTile = heapTile[heapSize];
    const lastCost = heapCost[heapSize];
    let at = 0;
    let done = false;
    while (!done) {
      const left = at * 2 + 1;
      if (left >= heapSize) {
        done = true;
      } else {
        const right = left + 1;
        const child =
          right < heapSize && heapCost[right] < heapCost[left] ? right : left;
        if (heapCost[child] < lastCost) {
          heapTile[at] = heapTile[child];
          heapCost[at] = heapCost[child];
          at = child;
        } else {
          done = true;
        }
      }
    }
    heapTile[at] = lastTile;
    heapCost[at] = lastCost;
    return top;
  };
  const heuristic = (tile: number) => {
    const dx = Math.abs((tile % n) - gx);
    const dy = Math.abs(Math.floor(tile / n) - gy);
    return Math.max(dx, dy) + (DIAGONAL - 1) * Math.min(dx, dy);
  };
  seen[start] = stamp;
  gScore[start] = 0;
  parent[start] = -1;
  push(start, heuristic(start));
  let best = start;
  let bestH = heuristic(start);
  let opened = 0;
  let found = start === goal;
  while (heapSize > 0 && !found && opened < SEARCH_LIMIT && budgetLeft > 0) {
    const tile = popTop();
    if (closed[tile] !== stamp) {
      closed[tile] = stamp;
      opened += 1;
      budgetLeft -= 1;
      const h = heuristic(tile);
      if (h < bestH) {
        bestH = h;
        best = tile;
      }
      if (tile === goal) {
        found = true;
        best = tile;
      } else {
        const x = tile % n;
        const y = Math.floor(tile / n);
        for (let dir = 0; dir < DX.length; dir += 1) {
          const nx = x + DX[dir];
          const ny = y + DY[dir];
          if (nx >= 0 && ny >= 0 && nx < n && ny < n) {
            const next = ny * n + nx;
            const diagonal = dir >= STRAIGHT;
            const enterable =
              closed[next] !== stamp &&
              passable(game, cache, next, pass, owner) &&
              (!diagonal ||
                (passable(game, cache, y * n + nx, pass, owner) &&
                  passable(game, cache, ny * n + x, pass, owner)));
            if (enterable) {
              const step =
                (diagonal ? DIAGONAL : 1) * stepCost(game, next, pass);
              const cost = gScore[tile] + step;
              if (seen[next] !== stamp || cost < gScore[next]) {
                seen[next] = stamp;
                gScore[next] = cost;
                parent[next] = tile;
                push(next, cost + heuristic(next));
              }
            }
          }
        }
      }
    }
  }
  const path: number[] = [];
  let at = best;
  while (at !== start && at >= 0) {
    path.push(at);
    at = parent[at];
  }
  path.reverse();
  return { path, whole: found || budgetLeft > 0 };
}

/**
 * What stepping onto a tile costs.
 *
 * @param game - the game
 * @param tile - the tile
 * @param pass - how the mover travels
 * @returns the cost factor
 */
function stepCost(game: Game, tile: number, pass: PassClass): number {
  return pass === "water" ? 1 : TERRAINS[game.map.terrain[tile]].cost;
}

/**
 * Grows the scratch arrays to a map size.
 *
 * @param tiles - tiles of the map
 */
function prepare(tiles: number): void {
  if (size !== tiles) {
    size = tiles;
    gScore = new Float32Array(tiles);
    parent = new Int32Array(tiles);
    seen = new Uint32Array(tiles);
    closed = new Uint32Array(tiles);
    heapTile = new Int32Array(tiles * DX.length);
    heapCost = new Float32Array(tiles * DX.length);
    stamp = 0;
  }
}

/**
 * Whether a straight line between two points crosses only passable tiles.
 *
 * @param game - the game
 * @param pass - how the mover travels
 * @param owner - the mover's player
 * @param ax - from x
 * @param ay - from y
 * @param bx - to x
 * @param by - to y
 * @returns true when the line is clear
 */
export function lineClear(
  game: Game,
  pass: PassClass,
  owner: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): boolean {
  const n = game.map.n;
  const cache = cacheOf(game);
  const length = Math.hypot(bx - ax, by - ay);
  const quarter = 4;
  const steps = Math.ceil(length * quarter);
  let clear = true;
  const radius = pass === "large" ? LARGE_BODY : BODY;
  for (let i = 1; i <= steps && clear; i += 1) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    // The body of the mover, not only its middle, must fit through.
    for (let corner = 0; corner < CORNERS.length; corner += 2) {
      const tx = Math.floor(x + CORNERS[corner] * radius);
      const ty = Math.floor(y + CORNERS[corner + 1] * radius);
      if (tx < 0 || ty < 0 || tx >= n || ty >= n) {
        clear = false;
      } else if (!passable(game, cache, ty * n + tx, pass, owner)) {
        clear = false;
      }
    }
  }
  return clear;
}

/**
 * Whether a tile is free for a mover (exported for placement and spawning).
 *
 * @param game - the game
 * @param tile - tile index
 * @param pass - how the mover travels
 * @param owner - the mover's player
 * @returns true when passable
 */
export function tileFree(
  game: Game,
  tile: number,
  pass: PassClass,
  owner: number,
): boolean {
  return passable(game, cacheOf(game), tile, pass, owner);
}

/**
 * The nearest free tile to a point, searching outwards in rings.
 *
 * @param game - the game
 * @param x - point x
 * @param y - point y
 * @param pass - how the mover travels
 * @param owner - the mover's player
 * @param taken - tiles already handed out, to spread a group
 * @returns the tile index, or -1 when none lies within reach
 */
export function nearestFree(
  game: Game,
  x: number,
  y: number,
  pass: PassClass,
  owner: number,
  taken?: Set<number>,
): number {
  const n = game.map.n;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const reach = 12;
  let found = -1;
  for (let ring = 0; ring <= reach && found < 0; ring += 1) {
    let bestD = Infinity;
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (tx >= 0 && ty >= 0 && tx < n && ty < n) {
            const tile = ty * n + tx;
            const d = (tx + 1 / 2 - x) ** 2 + (ty + 1 / 2 - y) ** 2;
            if (
              d < bestD &&
              !(taken?.has(tile) ?? false) &&
              tileFree(game, tile, pass, owner)
            ) {
              bestD = d;
              found = tile;
            }
          }
        }
      }
    }
  }
  return found;
}

/** Keep the tile states exported for other systems. */
export { BLOCKED, FREE, GATE };
