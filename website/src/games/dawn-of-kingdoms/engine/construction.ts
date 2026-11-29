/**
 * Building: where a building may stand, construction sites that several
 * villagers work on together, repairs, and what builders do next.
 *
 * @module
 * @remarks
 * Each extra builder speeds a site up by less than the one before (see
 * `BUILDER_POWER`). A finished drop site sends its builders to the
 * resource it was put beside, a finished farm is worked by its builder,
 * and builders of anything else move on to the next unfinished site
 * nearby - otherwise they stand idle.
 */
import { cacheOf, FREE } from "./cache";
import { BUILDINGS } from "./config/buildings";
import {
  BUILDER_POWER,
  REPAIR_COST_SHARE,
  REPAIR_SPEED,
  RESOURCES,
  TERRAINS,
  TICK,
} from "./config/world";
import { approachTile, findNode, gatherOrder, NEXT_NODE } from "./economy";
import {
  buildingById,
  cannotPay,
  distanceToBuilding,
  emit,
  farmFoodOf,
  hasBuilding,
  isAlly,
} from "./entities";
import { halt, travel } from "./movement";
import { buildingCost, buildingStats, modsOf } from "./stats";
import type {
  Building,
  BuildingKind,
  Game,
  Order,
  Refusal,
  ResourceKind,
  Unit,
} from "./types";

/** How close a builder works, tiles from the building's edge. */
export const BUILD_REACH = 1.1;

/** How close to its walking point beside the site a builder stops. */
const STOP = 0.2;

/** Shorter than this is no direction at all. */
const EPSILON = 1e-4;

/** How far builders look for the next site, tiles. */
const NEXT_SITE = 12;

/** Builders at work this step, by site id. */
const working = new Map<number, number>();

/**
 * Why a building cannot stand at a place, or null when it can.
 *
 * @param game - the game
 * @param owner - the builder's player
 * @param kind - what building
 * @param x - top-left tile x
 * @param y - top-left tile y
 * @returns the reason, or null
 */
export function placementRefusal(
  game: Game,
  owner: number,
  kind: BuildingKind,
  x: number,
  y: number,
): Refusal | null {
  const n = game.map.n;
  const info = BUILDINGS[kind];
  const cache = cacheOf(game);
  let refusal: Refusal | null = null;
  let water = 0;
  let land = 0;
  for (let ty = y; ty < y + info.size && refusal === null; ty += 1) {
    for (let tx = x; tx < x + info.size && refusal === null; tx += 1) {
      if (tx < 0 || ty < 0 || tx >= n || ty >= n) {
        refusal = "blocked";
      } else {
        const tile = ty * n + tx;
        const terrain = TERRAINS[game.map.terrain[tile]];
        if (
          cache.blocked[tile] !== FREE ||
          cache.buildingAt[tile] !== 0 ||
          cache.nodeAt[tile] !== 0
        ) {
          refusal = "blocked";
        } else if (terrain.sail && !terrain.walk) {
          water += 1;
        } else if (terrain.build) {
          land += 1;
        } else {
          refusal = "terrain";
        }
      }
    }
  }
  if (refusal === null) {
    if (info.shore && (water === 0 || land === 0)) {
      refusal = "water";
    } else if (!info.shore && water > 0) {
      refusal = "terrain";
    }
  }
  const player = game.players[owner];
  if (
    refusal === null &&
    player !== undefined &&
    player.explored[y * n + x] === 0 &&
    !game.settings.revealed
  ) {
    refusal = "notAllowed";
  }
  return refusal;
}

/**
 * Why a player cannot build a kind at all right now, or null.
 *
 * @param game - the game
 * @param owner - the player
 * @param kind - the building kind
 * @returns the reason, or null
 */
export function buildRefusal(
  game: Game,
  owner: number,
  kind: BuildingKind,
): Refusal | null {
  const player = game.players[owner];
  const info = BUILDINGS[kind];
  let refusal: Refusal | null = null;
  if (player === undefined) {
    refusal = "notOwner";
  } else if (player.age < info.age) {
    refusal = "age";
  } else if (info.requires.some((need) => !hasBuilding(game, owner, need))) {
    refusal = "building";
  } else if (
    info.limit > 0 &&
    game.buildings.filter((b) => b.owner === owner && b.kind === kind).length >=
      info.limit
  ) {
    refusal = "full";
  } else {
    refusal = cannotPay(player, buildingCost(player, kind));
  }
  return refusal;
}

/**
 * Runs one step of a build order.
 *
 * @param game - the game
 * @param unit - the builder
 * @param order - its order
 */
export function stepBuild(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "build" }>,
): void {
  const site = buildingById(game, order.site);
  if (site === undefined || !isAlly(game, site.owner, unit.owner)) {
    unit.order = { type: "idle" };
    halt(unit);
  } else if (site.complete) {
    afterBuild(game, unit, site);
  } else if (distanceToBuilding(site, unit.x, unit.y) <= BUILD_REACH) {
    halt(unit);
    unit.act = "build";
    faceBuilding(unit, site);
    const crew = working.get(site.id) ?? 0;
    working.set(site.id, crew + 1);
    const stats = buildingStats(game, site.owner, site.kind);
    const speed = buildSpeedOf(game, site.owner, site.kind);
    const share = builderShare(Math.max(1, site.builders));
    const delta = (TICK / BUILDINGS[site.kind].time) * speed * share;
    const before = site.progress;
    site.progress = Math.min(1, site.progress + delta);
    site.hp = Math.min(stats.hp, site.hp + (site.progress - before) * stats.hp);
    if (site.progress >= 1) {
      complete(game, site);
    }
  } else {
    const point = approachTile(game, site, unit);
    if (
      travel(game, unit, point.x, point.y, STOP) !== "moving" &&
      distanceToBuilding(site, unit.x, unit.y) > BUILD_REACH
    ) {
      unit.order = { type: "idle" };
    }
  }
}

/**
 * Runs one step of a repair order.
 *
 * @param game - the game
 * @param unit - the repairer
 * @param order - its order
 */
export function stepRepair(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "repair" }>,
): void {
  const site = buildingById(game, order.site);
  const player = game.players[unit.owner];
  if (
    site === undefined ||
    player === undefined ||
    !isAlly(game, site.owner, unit.owner)
  ) {
    unit.order = { type: "idle" };
  } else if (!site.complete) {
    unit.order = { type: "build", site: site.id };
  } else {
    const stats = buildingStats(game, site.owner, site.kind);
    if (site.hp >= stats.hp) {
      unit.order = { type: "idle" };
      halt(unit);
    } else if (distanceToBuilding(site, unit.x, unit.y) <= BUILD_REACH) {
      halt(unit);
      unit.act = "repair";
      faceBuilding(unit, site);
      const crew = working.get(site.id) ?? 0;
      working.set(site.id, crew + 1);
      const share = builderShare(Math.max(1, site.builders));
      const gain = Math.min(
        stats.hp - site.hp,
        (stats.hp / BUILDINGS[site.kind].time) * REPAIR_SPEED * share * TICK,
      );
      const cost = buildingCost(player, site.kind);
      const part = (gain / stats.hp) * REPAIR_COST_SHARE;
      const bill: Partial<Record<ResourceKind, number>> = {};
      for (const [res, amount] of Object.entries(cost) as [
        ResourceKind,
        number,
      ][]) {
        bill[res] = amount * part;
      }
      if (cannotPay(player, bill) === null) {
        for (const [res, amount] of Object.entries(bill) as [
          ResourceKind,
          number,
        ][]) {
          player.res[res] = Math.max(0, player.res[res] - amount);
        }
        site.hp += gain;
      } else {
        emit(game, {
          type: "refused",
          owner: unit.owner,
          reason: cannotPay(player, bill) ?? "wood",
        });
        unit.order = { type: "idle" };
      }
    } else {
      const point = approachTile(game, site, unit);
      if (
        travel(game, unit, point.x, point.y, STOP) !== "moving" &&
        distanceToBuilding(site, unit.x, unit.y) > BUILD_REACH
      ) {
        unit.order = { type: "idle" };
      }
    }
  }
}

/**
 * Starts the builder count of a step.
 */
export function beginBuildStep(): void {
  working.clear();
}

/**
 * Ends the builder count of a step: each site learns how many worked on it.
 *
 * @param game - the game
 */
export function endBuildStep(game: Game): void {
  for (const building of game.buildings) {
    building.builders = working.get(building.id) ?? 0;
  }
}

/**
 * What one of n builders adds, as a share of a lone builder.
 *
 * @param count - builders on the site
 * @returns the share each one adds
 */
export function builderShare(count: number): number {
  const index = Math.min(count, BUILDER_POWER.length - 1);
  const extra = count - index;
  const total =
    BUILDER_POWER[index] +
    extra * (BUILDER_POWER[index] - BUILDER_POWER[index - 1]);
  return total / count;
}

/**
 * The build speed factor of a player for a kind.
 *
 * @param game - the game
 * @param owner - the player
 * @param kind - the building kind
 * @returns the factor
 */
function buildSpeedOf(game: Game, owner: number, kind: BuildingKind): number {
  const player = game.players[owner];
  return player === undefined ? 1 : modsOf(player).buildSpeed[kind];
}

/**
 * Finishes a site.
 *
 * @param game - the game
 * @param site - the site
 */
export function complete(game: Game, site: Building): void {
  site.complete = true;
  site.progress = 1;
  site.finishedAt = game.tick;
  site.hp = buildingStats(game, site.owner, site.kind).hp;
  if (site.kind === "gate") {
    game.navVersion += 1;
  }
  if (site.kind === "farm") {
    site.food = farmFoodOf(game, site.owner, site.x, site.y);
  }
  const player = game.players[site.owner];
  if (player !== undefined) {
    player.stats.built += 1;
  }
  emit(game, {
    type: "built",
    kind: site.kind,
    owner: site.owner,
    id: site.id,
  });
}

/**
 * What a builder does when its site is finished.
 *
 * @param game - the game
 * @param unit - the builder
 * @param site - the finished site
 */
function afterBuild(game: Game, unit: Unit, site: Building): void {
  const drop = BUILDINGS[site.kind].drop;
  let next: Order = { type: "idle" };
  const farmed = game.units.some(
    (other) =>
      other !== unit &&
      other.order.type === "farm" &&
      other.order.farm === site.id,
  );
  if (site.kind === "farm" && !farmed) {
    next = { type: "farm", farm: site.id, phase: "go" };
  } else if (drop.length > 0 && drop.length < RESOURCES.length) {
    const node = nearestOf(game, drop, unit.x, unit.y);
    if (node !== null) {
      next = node;
    }
  }
  if (next.type === "idle") {
    const other = game.buildings.find(
      (b) =>
        b.owner === unit.owner &&
        !b.complete &&
        distanceToBuilding(b, unit.x, unit.y) <= NEXT_SITE,
    );
    if (other !== undefined) {
      next = { type: "build", site: other.id };
    }
  }
  unit.order = next;
  halt(unit);
}

/**
 * A gather order for the nearest node of any of the resources.
 *
 * @param game - the game
 * @param res - the resources
 * @param x - around x
 * @param y - around y
 * @returns the order, or null
 */
function nearestOf(
  game: Game,
  res: readonly ResourceKind[],
  x: number,
  y: number,
): Order | null {
  let best: Order | null = null;
  let bestD = Infinity;
  for (const kind of res) {
    const node = findNode(game, kind, x, y, NEXT_NODE + 2, false);
    if (node !== undefined) {
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) {
        bestD = d;
        best = gatherOrder(node);
      }
    }
  }
  return best;
}

/**
 * Turns a builder to face the building.
 *
 * @param unit - the builder
 * @param site - the building
 */
function faceBuilding(unit: Unit, site: Building): void {
  const dx = site.x + site.w / 2 - unit.x;
  const dy = site.y + site.h / 2 - unit.y;
  const length = Math.hypot(dx, dy);
  if (length > EPSILON) {
    unit.fx = dx / length;
    unit.fy = dy / length;
  }
}

/**
 * The tiles of a wall line between two tiles (straight steps, no gaps).
 *
 * @param x0 - start x
 * @param y0 - start y
 * @param x1 - end x
 * @param y1 - end y
 * @returns the tiles in order
 */
export function wallLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): { x: number; y: number }[] {
  const tiles: { x: number; y: number }[] = [];
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = Math.sign(x1 - x0);
  const sy = Math.sign(y1 - y0);
  let error = dx - dy;
  const most = 64;
  tiles.push({ x, y });
  while ((x !== x1 || y !== y1) && tiles.length < most) {
    // Never step diagonally, so the wall has no gaps.
    if (error * 2 > -dy && x !== x1) {
      error -= dy;
      x += sx;
    } else {
      error += dx;
      y += sy;
    }
    tiles.push({ x, y });
  }
  return tiles;
}
