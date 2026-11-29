/**
 * Walking and sailing: following paths, finding new ones when the way is
 * blocked, keeping units from standing in each other and out of walls.
 *
 * @module
 * @remarks
 * Orders call {@link travel} every step with where they want to be; the
 * path is only searched again when that point moves on or the unit gets
 * stuck. {@link separate} then pushes crowded units apart - idle ones
 * give way to moving ones, so a column never jams on a single soldier.
 */
import { cacheOf, forUnitsNear } from "./cache";
import { UNITS } from "./config/units";
import { TERRAINS, TICK } from "./config/world";
import {
  clampTile,
  findPath,
  hasBudget,
  lineClear,
  nearestFree,
  passable,
} from "./pathfinding";
import { unitStats } from "./stats";
import type { Game, PassClass, Unit } from "./types";

/** How a trip goes. */
export type TravelState = "arrived" | "moving" | "failed";

/** Shorter than this is no direction at all. */
const EPSILON = 1e-4;

/** A goal this much away from the old one needs a new path. */
const REGOAL = 0.75;

/** Close to the goal and in sight of it, walk straight there. */
const DIRECT = 3;

/** Waypoints count as reached this close. */
const WAYPOINT = 0.12;

/** A step shorter than this share of the planned one counts as stuck. */
const STUCK_SHARE = 0.25;

/** Steps of being stuck before a new path is searched. */
const STUCK_STEPS = 12;

/** New paths a stuck unit tries before giving up. */
const MAX_REPATHS = 4;

/** Speed above which a walker runs rather than walks. */
const RUN_SPEED = 2.2;

/** How hard crowded units push apart, share of the overlap per step. */
const PUSH_MOVING = 0.15;
const PUSH_STILL = 0.45;

/** Tiles of look-ahead for smoothing at each waypoint. */
const LOOKAHEAD = 4;

/**
 * Moves a unit one step towards a point.
 *
 * @param game - the game
 * @param unit - the unit
 * @param gx - goal x
 * @param gy - goal y
 * @param reach - how close counts as there
 * @returns whether it is there, on its way, or cannot get there
 */
export function travel(
  game: Game,
  unit: Unit,
  gx: number,
  gy: number,
  reach: number,
): TravelState {
  let state: TravelState = "moving";
  const distance = Math.hypot(gx - unit.x, gy - unit.y);
  if (distance <= reach) {
    halt(unit);
    state = "arrived";
  } else {
    if (
      Math.hypot(gx - unit.goalX, gy - unit.goalY) > REGOAL ||
      (unit.path.length === 0 && !unit.needsPath && unit.pathAt === 0)
    ) {
      unit.goalX = gx;
      unit.goalY = gy;
      unit.needsPath = true;
      unit.repaths = 0;
    } else {
      unit.goalX = gx;
      unit.goalY = gy;
    }
    const stats = unitStats(game, unit.owner, unit.kind);
    if (unit.needsPath && hasBudget(game)) {
      unit.path = findPath(
        game,
        stats.pass,
        unit.owner,
        unit.x,
        unit.y,
        gx,
        gy,
      );
      unit.pathAt = 0;
      unit.needsPath = false;
      unit.stuck = 0;
    }
    if (!unit.needsPath) {
      state = stepAlong(game, unit, stats.speed, stats.pass, reach);
    }
  }
  return state;
}

/**
 * Stops a unit where it stands.
 *
 * @param unit - the unit
 */
export function halt(unit: Unit): void {
  unit.path = [];
  unit.pathAt = 0;
  unit.needsPath = false;
  unit.goalX = unit.x;
  unit.goalY = unit.y;
  unit.stuck = 0;
}

/**
 * Walks one step along the path.
 *
 * @param game - the game
 * @param unit - the unit
 * @param baseSpeed - its speed, tiles per second
 * @param pass - how it travels
 * @param reach - how close counts as there
 * @returns the state of the trip
 */
function stepAlong(
  game: Game,
  unit: Unit,
  baseSpeed: number,
  pass: PassClass,
  reach: number,
): TravelState {
  const n = game.map.n;
  let state: TravelState = "moving";
  const toGoal = Math.hypot(unit.goalX - unit.x, unit.goalY - unit.y);
  let tx: number;
  let ty: number;
  const direct =
    toGoal < DIRECT &&
    lineClear(game, pass, unit.owner, unit.x, unit.y, unit.goalX, unit.goalY);
  if (direct) {
    tx = unit.goalX;
    ty = unit.goalY;
  } else if (unit.pathAt < unit.path.length) {
    const tile = unit.path[unit.pathAt];
    tx = (tile % n) + 1 / 2;
    ty = Math.floor(tile / n) + 1 / 2;
  } else {
    tx = unit.x;
    ty = unit.y;
  }
  const dx = tx - unit.x;
  const dy = ty - unit.y;
  const length = Math.hypot(dx, dy);
  const here = clampTile(n, unit.x, unit.y);
  const ground =
    pass === "water"
      ? 1
      : Math.max(TERRAINS[game.map.terrain[here]].speed, 1 / 2);
  let speed = baseSpeed * ground;
  if (unit.speedCap > 0) {
    speed = Math.min(speed, unit.speedCap);
  }
  const step = speed * TICK;
  if (length <= WAYPOINT || (length === 0 && !direct)) {
    if (!direct && unit.pathAt < unit.path.length) {
      unit.pathAt += 1;
      smooth(game, unit, pass);
    } else if (!direct) {
      // Path used up but the goal is not reached. Close enough counts; a
      // long trip whose search was cut short asks for the next stretch;
      // one that keeps ending in the same place cannot be made.
      if (toGoal <= reach + 1) {
        state = "arrived";
        halt(unit);
      } else if (unit.repaths < MAX_REPATHS) {
        unit.repaths += 1;
        unit.needsPath = true;
      } else {
        state = "failed";
        halt(unit);
      }
    }
  } else {
    const move = Math.min(step, length);
    const nx = unit.x + (dx / length) * move;
    const ny = unit.y + (dy / length) * move;
    const nextTile = clampTile(n, nx, ny);
    if (
      nextTile === here ||
      passable(game, cacheOf(game), nextTile, pass, unit.owner)
    ) {
      unit.x = nx;
      unit.y = ny;
      unit.stuck =
        move < step * STUCK_SHARE && length > step ? unit.stuck + 1 : 0;
    } else {
      unit.stuck += 1;
    }
    unit.fx = dx / length;
    unit.fy = dy / length;
    unit.act = baseSpeed > RUN_SPEED ? "run" : "walk";
    if (
      length <= move + WAYPOINT &&
      !direct &&
      unit.pathAt < unit.path.length
    ) {
      unit.pathAt += 1;
      smooth(game, unit, pass);
    }
  }
  if (unit.stuck > STUCK_STEPS) {
    unit.stuck = 0;
    unit.repaths += 1;
    if (unit.repaths > MAX_REPATHS) {
      halt(unit);
      state = "failed";
    } else {
      unit.needsPath = true;
    }
  }
  return state;
}

/**
 * Skips waypoints that can be reached in a straight line.
 *
 * @param game - the game
 * @param unit - the unit
 * @param pass - how it travels
 */
function smooth(game: Game, unit: Unit, pass: PassClass): void {
  const n = game.map.n;
  let skipped = 0;
  while (
    skipped < LOOKAHEAD &&
    unit.pathAt + 1 < unit.path.length &&
    lineClear(
      game,
      pass,
      unit.owner,
      unit.x,
      unit.y,
      (unit.path[unit.pathAt + 1] % n) + 1 / 2,
      Math.floor(unit.path[unit.pathAt + 1] / n) + 1 / 2,
    )
  ) {
    unit.pathAt += 1;
    skipped += 1;
  }
}

/**
 * Pushes crowded units apart and lifts units out of blocked tiles.
 *
 * @param game - the game
 */
export function separate(game: Game): void {
  const n = game.map.n;
  const cache = cacheOf(game);
  for (const unit of game.units) {
    if (unit.hp > 0 && unit.aboard < 0) {
      const info = UNITS[unit.kind];
      const pass = info.pass;
      const moving = unit.path.length > 0 || unit.needsPath;
      forUnitsNear(game, unit.x, unit.y, info.radius * 2 + 1 / 2, (other) => {
        if (
          other !== unit &&
          (UNITS[other.kind].pass === "water") === (pass === "water")
        ) {
          const dx = unit.x - other.x;
          const dy = unit.y - other.y;
          const want = info.radius + UNITS[other.kind].radius;
          const d2 = dx * dx + dy * dy;
          if (d2 < want * want) {
            const d = Math.sqrt(d2);
            // Exactly on top of each other: part by id, the same every time.
            const ux = d > EPSILON ? dx / d : unit.id > other.id ? 1 : -1;
            const uy = d > EPSILON ? dy / d : 0;
            const push = (want - d) * (moving ? PUSH_MOVING : PUSH_STILL);
            const nx = unit.x + ux * push;
            const ny = unit.y + uy * push;
            if (
              nx > 0 &&
              ny > 0 &&
              nx < n &&
              ny < n &&
              passable(game, cache, clampTile(n, nx, ny), pass, unit.owner)
            ) {
              unit.x = nx;
              unit.y = ny;
            }
          }
        }
      });
      const tile = clampTile(n, unit.x, unit.y);
      if (
        !passable(
          game,
          cache,
          tile,
          pass === "large" ? "land" : pass,
          unit.owner,
        )
      ) {
        const free = nearestFree(
          game,
          unit.x,
          unit.y,
          pass === "large" ? "land" : pass,
          unit.owner,
        );
        if (free >= 0) {
          unit.x = (free % n) + 1 / 2;
          unit.y = Math.floor(free / n) + 1 / 2;
          unit.needsPath = unit.path.length > 0;
        }
      }
    }
  }
}
