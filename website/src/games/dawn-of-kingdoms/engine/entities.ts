/**
 * Creating, finding and removing units, buildings and resource nodes, and
 * the small questions every system asks: who is an enemy, what can a
 * player afford, how much room is left.
 *
 * @module
 */
import { BUILDINGS } from "./config/buildings";
import { UNITS } from "./config/units";
import { POP_MAX, RESOURCES } from "./config/world";
import { cacheOf, markBuilding, markNode } from "./cache";
import { buildingStats, modsOf, unitStats } from "./stats";
import type {
  Building,
  BuildingKind,
  Cost,
  Game,
  GameEvent,
  NodeKind,
  Player,
  Refusal,
  ResourceKind,
  ResourceNode,
  Unit,
  UnitKind,
} from "./types";

/** Rounding slack when comparing resources. */
const EPSILON = 1e-6;

/** The id of gaia, owner of animals and free things. */
export const GAIA = -1;

/**
 * Adds a unit.
 *
 * @param game - the game
 * @param kind - what unit
 * @param owner - its player, or {@link GAIA}
 * @param x - position x, tiles
 * @param y - position y, tiles
 * @returns the unit
 */
export function addUnit(
  game: Game,
  kind: UnitKind,
  owner: number,
  x: number,
  y: number,
): Unit {
  const stats = unitStats(game, owner, kind);
  const unit: Unit = {
    id: game.nextId,
    kind,
    owner,
    x,
    y,
    px: x,
    py: y,
    fx: 0,
    fy: 1,
    hp: stats.hp,
    order: { type: "idle" },
    path: [],
    pathAt: 0,
    goalX: x,
    goalY: y,
    needsPath: false,
    stuck: 0,
    repaths: 0,
    carry: null,
    carried: 0,
    cooldown: 0,
    stance:
      UNITS[kind].tags.includes("villager") || owner === GAIA
        ? "passive"
        : "aggressive",
    speedCap: 0,
    homeX: x,
    homeY: y,
    act: "idle",
    cargo: [],
    aboard: -1,
    relic: -1,
    calm: 0,
    resume: null,
    morale: 1,
    routing: false,
    born: game.tick,
  };
  if (kind === "villager" || UNITS[kind].tags.includes("villager")) {
    unit.stance = "defensive";
  }
  game.nextId += 1;
  game.units.push(unit);
  cacheOf(game).units.set(unit.id, unit);
  return unit;
}

/**
 * Adds a building or construction site and blocks its tiles.
 *
 * @param game - the game
 * @param kind - what building
 * @param owner - its player
 * @param x - top-left tile x
 * @param y - top-left tile y
 * @param complete - true for a finished building
 * @returns the building
 */
export function addBuilding(
  game: Game,
  kind: BuildingKind,
  owner: number,
  x: number,
  y: number,
  complete: boolean,
): Building {
  const info = BUILDINGS[kind];
  const stats = buildingStats(game, owner, kind);
  const building: Building = {
    id: game.nextId,
    kind,
    owner,
    x,
    y,
    w: info.size,
    h: info.size,
    hp: complete ? stats.hp : 1,
    progress: complete ? 1 : 0,
    complete,
    queue: [],
    rally: null,
    food: kind === "farm" ? farmFoodOf(game, owner, x, y) : 0,
    cooldown: 0,
    relics: [],
    builders: 0,
    autoReseed: true,
    finishedAt: complete ? game.tick : -1,
    locked: false,
  };
  game.nextId += 1;
  game.buildings.push(building);
  const cache = cacheOf(game);
  cache.buildings.set(building.id, building);
  markBuilding(cache, game.map.n, building, true);
  game.navVersion += 1;
  return building;
}

/**
 * Food a new farm holds for its owner and ground.
 *
 * @param game - the game
 * @param owner - the farmer's player
 * @param x - top-left tile x
 * @param y - top-left tile y
 * @returns the food
 */
export function farmFoodOf(
  game: Game,
  owner: number,
  x: number,
  y: number,
): number {
  const player = game.players[owner];
  const base = player === undefined ? 0 : modsOf(player).farmFood;
  return Math.round(base * fertileFactor(game, x, y));
}

/**
 * Factor of a farm's ground: more on fertile tiles.
 *
 * @param game - the game
 * @param x - top-left tile x
 * @param y - top-left tile y
 * @returns the factor
 */
function fertileFactor(game: Game, x: number, y: number): number {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- the farm is 3 by
     3 tiles; the fertile index and bonus come from the terrain table */
  const n = game.map.n;
  let fertile = 0;
  for (let dy = 0; dy < 3; dy += 1) {
    for (let dx = 0; dx < 3; dx += 1) {
      const tile = (y + dy) * n + x + dx;
      if (game.map.terrain[tile] === 1) {
        fertile += 1;
      }
    }
  }
  return 1 + (fertile / 9) * 0.3;
  /* eslint-enable @typescript-eslint/no-magic-numbers */
}

/**
 * Adds a resource node.
 *
 * @param game - the game
 * @param kind - what resource
 * @param x - tile x (or a point for carcasses)
 * @param y - tile y
 * @param amount - how much it holds
 * @param variant - look variant
 * @returns the node
 */
export function addNode(
  game: Game,
  kind: NodeKind,
  x: number,
  y: number,
  amount: number,
  variant: number,
): ResourceNode {
  const node: ResourceNode = { id: game.nextId, kind, x, y, amount, variant };
  game.nextId += 1;
  game.nodes.push(node);
  const cache = cacheOf(game);
  cache.nodes.set(node.id, node);
  markNode(cache, game.map.n, node, true);
  return node;
}

/**
 * Removes a used-up node, leaving a stump for trees.
 *
 * @param game - the game
 * @param node - the node
 */
export function removeNode(game: Game, node: ResourceNode): void {
  const cache = cacheOf(game);
  markNode(cache, game.map.n, node, false);
  cache.nodes.delete(node.id);
  const index = game.nodes.indexOf(node);
  if (index >= 0) {
    game.nodes.splice(index, 1);
  }
  if (node.kind === "tree") {
    game.map.stumps[node.y * game.map.n + node.x] = 1;
  }
  if (node.kind !== "carcass" && node.kind !== "fish") {
    game.navVersion += 1;
  }
}

/**
 * Removes a building, freeing its tiles.
 *
 * @param game - the game
 * @param building - the building
 * @param destroyed - true when it fell in battle (an event and rubble)
 */
export function removeBuilding(
  game: Game,
  building: Building,
  destroyed: boolean,
): void {
  const cache = cacheOf(game);
  markBuilding(cache, game.map.n, building, false);
  // A node under a removed building (never placed) - nothing to restore.
  cache.buildings.delete(building.id);
  const index = game.buildings.indexOf(building);
  if (index >= 0) {
    game.buildings.splice(index, 1);
  }
  building.hp = 0;
  for (const relicId of building.relics) {
    const relic = game.relics.find((item) => item.id === relicId);
    if (relic !== undefined) {
      relic.keeper = -1;
      relic.x = building.x + building.w / 2;
      relic.y = building.y + building.h + 1 / 2;
    }
  }
  game.navVersion += 1;
  if (destroyed) {
    emit(game, {
      type: "destroyed",
      kind: building.kind,
      owner: building.owner,
      x: building.x + building.w / 2,
      y: building.y + building.h / 2,
      w: building.w,
    });
  }
}

/**
 * Takes dead units out of the game (done once at the end of a step, so
 * indices stay valid while the step runs).
 *
 * @param game - the game
 */
export function sweepDead(game: Game): void {
  const cache = cacheOf(game);
  if (game.units.some((unit) => unit.hp <= 0)) {
    for (const unit of game.units) {
      if (unit.hp <= 0) {
        cache.units.delete(unit.id);
        for (const id of unit.cargo) {
          const rider = cache.units.get(id);
          if (rider !== undefined) {
            rider.hp = 0;
            cache.units.delete(id);
          }
        }
      }
    }
    game.units = game.units.filter((unit) => unit.hp > 0);
    cache.hashTick = -1;
  }
}

/**
 * Finds a unit by id.
 *
 * @param game - the game
 * @param id - the id
 * @returns the living unit, or undefined
 */
export function unitById(game: Game, id: number): Unit | undefined {
  const unit = cacheOf(game).units.get(id);
  return unit !== undefined && unit.hp > 0 ? unit : undefined;
}

/**
 * Finds a building by id.
 *
 * @param game - the game
 * @param id - the id
 * @returns the building, or undefined
 */
export function buildingById(game: Game, id: number): Building | undefined {
  return cacheOf(game).buildings.get(id);
}

/**
 * Finds a node by id.
 *
 * @param game - the game
 * @param id - the id
 * @returns the node, or undefined
 */
export function nodeById(game: Game, id: number): ResourceNode | undefined {
  return cacheOf(game).nodes.get(id);
}

/**
 * Whether two players are at war (gaia is at war with everybody).
 *
 * @param game - the game
 * @param a - one player
 * @param b - another
 * @returns true for enemies
 */
export function isEnemy(game: Game, a: number, b: number): boolean {
  let result: boolean;
  if (a === b) {
    result = false;
  } else if (a === GAIA || b === GAIA) {
    result = true;
  } else {
    result = game.players[a]?.relations[b] === "war";
  }
  return result;
}

/**
 * Whether two players are allies (or the same).
 *
 * @param game - the game
 * @param a - one player
 * @param b - another
 * @returns true for friends
 */
export function isAlly(game: Game, a: number, b: number): boolean {
  return (
    a === b || (a >= 0 && b >= 0 && game.players[a]?.relations[b] === "ally")
  );
}

/**
 * Why a player cannot pay a price, or null when it can.
 *
 * @param player - the player
 * @param cost - the price
 * @returns the missing resource, or null
 */
export function cannotPay(player: Player, cost: Cost): Refusal | null {
  let missing: ResourceKind | null = null;
  for (const res of RESOURCES) {
    if (missing === null && (cost[res] ?? 0) > player.res[res] + EPSILON) {
      missing = res;
    }
  }
  return missing;
}

/**
 * Takes a price from a player's stock (never below zero).
 *
 * @param player - the player
 * @param cost - the price, which the caller checked
 */
export function pay(player: Player, cost: Cost): void {
  for (const res of RESOURCES) {
    player.res[res] = Math.max(0, player.res[res] - (cost[res] ?? 0));
  }
}

/**
 * Gives resources back.
 *
 * @param player - the player
 * @param cost - what to return
 * @param share - the share of it, 0 to 1
 */
export function refund(player: Player, cost: Cost, share: number): void {
  for (const res of RESOURCES) {
    player.res[res] += Math.floor((cost[res] ?? 0) * share);
  }
}

/**
 * Counts housing and population of every player.
 *
 * @param game - the game
 */
export function countPopulation(game: Game): void {
  for (const player of game.players) {
    player.popCap = modsOf(player).popCap;
    player.popUsed = 0;
  }
  for (const building of game.buildings) {
    const player = game.players[building.owner];
    if (player !== undefined && building.complete) {
      player.popCap += BUILDINGS[building.kind].pop;
    }
  }
  for (const unit of game.units) {
    const player = game.players[unit.owner];
    if (player !== undefined && unit.hp > 0) {
      player.popUsed += UNITS[unit.kind].pop;
    }
  }
  for (const player of game.players) {
    player.popCap = Math.min(POP_MAX, player.popCap);
  }
}

/**
 * Population of units waiting in every queue of a player.
 *
 * @param game - the game
 * @param owner - the player
 * @returns the population they will need
 */
export function queuedPop(game: Game, owner: number): number {
  let sum = 0;
  for (const building of game.buildings) {
    if (building.owner === owner) {
      for (const item of building.queue) {
        if (item.type === "unit") {
          sum += UNITS[item.what as UnitKind].pop;
        }
      }
    }
  }
  return sum;
}

/**
 * Records an event for the screen.
 *
 * @param game - the game
 * @param event - what happened
 */
export function emit(game: Game, event: GameEvent): void {
  game.events.push(event);
}

/**
 * Distance from a point to the nearest point of a building.
 *
 * @param building - the building
 * @param x - point x
 * @param y - point y
 * @returns the distance, 0 inside
 */
export function distanceToBuilding(
  building: Building,
  x: number,
  y: number,
): number {
  const cx = Math.max(building.x, Math.min(building.x + building.w, x));
  const cy = Math.max(building.y, Math.min(building.y + building.h, y));
  return Math.hypot(x - cx, y - cy);
}

/**
 * Whether a player owns a finished building of a kind.
 *
 * @param game - the game
 * @param owner - the player
 * @param kind - the building kind
 * @returns true when it does
 */
export function hasBuilding(
  game: Game,
  owner: number,
  kind: BuildingKind,
): boolean {
  return game.buildings.some(
    (building) =>
      building.owner === owner && building.kind === kind && building.complete,
  );
}

/**
 * The kind a player trains when asked for a kind it has upgraded.
 *
 * @param player - the player
 * @param kind - the kind asked for
 * @returns the kind actually made
 */
export function currentKind(player: Player, kind: UnitKind): UnitKind {
  return modsOf(player).upgraded[kind] ?? kind;
}
