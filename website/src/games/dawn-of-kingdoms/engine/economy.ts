/**
 * The economy: the gather loop of villagers and fishing boats, farms,
 * drop sites, the market, trade ships and the gold of relics.
 *
 * @module
 * @remarks
 * A villager walks to its node, gathers until it carries a full load,
 * takes it to the nearest drop site that accepts it, delivers and goes
 * back - for as long as there is something to gather. When its node runs
 * out it moves on to the nearest node of the same kind nearby; only when
 * there is none does it stop, and only then is it reported idle.
 */
import { cacheOf, regionOf } from "./cache";
import { BUILDINGS } from "./config/buildings";
import {
  AGREEMENT_BONUS,
  BOAT_CARRY,
  FARM_RATE,
  GATHER_RATE,
  MARKET_DRIFT,
  MARKET_LOT,
  MARKET_MAX,
  MARKET_MIN,
  MARKET_START_PRICE,
  MARKET_STEP,
  NODE_RESOURCE,
  RELIC_GOLD,
  RESEED_COST,
  TICK,
  TRADE_GOLD_PER_TILE,
} from "./config/world";
import {
  buildingById,
  cannotPay,
  distanceToBuilding,
  emit,
  farmFoodOf,
  nodeById,
  pay,
  removeNode,
} from "./entities";
import { halt, travel } from "./movement";
import { passable } from "./pathfinding";
import { UNITS } from "./config/units";
import { modsOf } from "./stats";
import type {
  Building,
  Game,
  NodeKind,
  Order,
  Player,
  Refusal,
  ResourceKind,
  ResourceNode,
  Unit,
} from "./types";

/** How close a gatherer stands to its node, tiles from the node's middle. */
export const GATHER_REACH = 1.45;

/** How close to a drop site a load is handed over, tiles from its edge. */
export const DROP_REACH = 0.9;

/** How far a gatherer looks for the next node of its kind, tiles. */
export const NEXT_NODE = 9;

/** Amounts and lengths below this count as nothing. */
const EPSILON = 1e-6;

/** How far a farmer stands inside its farm. */
const FARM_REACH = 0.9;

/** Gather order for a node. */
type GatherOrder = Extract<Order, { type: "gather" }>;

/** Farm order. */
type FarmOrder = Extract<Order, { type: "farm" }>;

/** Trade order. */
type TradeOrder = Extract<Order, { type: "trade" }>;

/**
 * A gather order for a node.
 *
 * @param node - the node
 * @returns the order
 */
export function gatherOrder(node: ResourceNode): GatherOrder {
  return {
    type: "gather",
    node: node.id,
    phase: "go",
    res: NODE_RESOURCE[node.kind],
    lastX: node.x,
    lastY: node.y,
  };
}

/**
 * Runs one step of a gather order.
 *
 * @param game - the game
 * @param unit - the gatherer
 * @param order - its order
 */
export function stepGather(game: Game, unit: Unit, order: GatherOrder): void {
  const player = game.players[unit.owner];
  const boat = unit.kind === "fishingBoat";
  let node = nodeById(game, order.node);
  if (unit.carry !== null && unit.carry !== order.res && unit.carried > 0) {
    order.phase = "return";
  }
  if (order.phase !== "return" && (node === undefined || node.amount <= 0)) {
    node = findNode(game, order.res, order.lastX, order.lastY, NEXT_NODE, boat);
    if (node === undefined) {
      if (unit.carried > 0) {
        order.phase = "return";
      } else {
        unit.order = { type: "idle" };
        halt(unit);
      }
    } else {
      order.node = node.id;
      order.phase = "go";
    }
  }
  if (player !== undefined && unit.order === order) {
    const mods = modsOf(player);
    const capacity = boat ? BOAT_CARRY : mods.carry;
    if (order.phase === "go" && node !== undefined) {
      if (
        travel(game, unit, node.x + 1 / 2, node.y + 1 / 2, GATHER_REACH) !==
        "moving"
      ) {
        order.phase =
          Math.hypot(node.x + 1 / 2 - unit.x, node.y + 1 / 2 - unit.y) <=
          GATHER_REACH + 1
            ? "work"
            : "go";
        if (order.phase === "go") {
          // Cannot reach this node: try another one next step.
          order.lastX = node.x;
          order.lastY = node.y;
          order.node = -1;
          unit.order = order;
        }
      }
    } else if (order.phase === "work" && node !== undefined) {
      faceTo(unit, node.x + 1 / 2, node.y + 1 / 2);
      unit.act = "gather";
      const rate = GATHER_RATE[node.kind] * mods.gather[order.res] * TICK;
      const take = Math.min(
        rate,
        node.amount,
        capacity - (unit.carry === order.res ? unit.carried : 0),
      );
      if (unit.carry !== order.res) {
        unit.carry = order.res;
        unit.carried = 0;
      }
      node.amount -= take;
      unit.carried += take;
      order.lastX = node.x;
      order.lastY = node.y;
      if (node.amount <= EPSILON) {
        if (node.kind === "tree") {
          emit(game, { type: "chop", x: node.x, y: node.y });
        }
        removeNode(game, node);
      }
      if (unit.carried >= capacity - EPSILON) {
        order.phase = "return";
      }
    } else if (order.phase === "return") {
      if (deliver(game, unit, player, unit.carry ?? order.res, boat)) {
        order.phase = "go";
      }
    }
  }
}

/**
 * Runs one step of a farm order.
 *
 * @param game - the game
 * @param unit - the farmer
 * @param order - its order
 */
export function stepFarm(game: Game, unit: Unit, order: FarmOrder): void {
  const farm = buildingById(game, order.farm);
  const player = game.players[unit.owner];
  if (farm === undefined || player === undefined || farm.owner !== unit.owner) {
    unit.order =
      unit.carried > 0
        ? {
            type: "gather",
            node: -1,
            phase: "return",
            res: "food",
            lastX: unit.x,
            lastY: unit.y,
          }
        : { type: "idle" };
  } else if (!farm.complete) {
    unit.order = { type: "build", site: farm.id };
  } else {
    const mods = modsOf(player);
    if (order.phase === "go") {
      if (
        travel(
          game,
          unit,
          farm.x + farm.w / 2,
          farm.y + farm.h / 2,
          FARM_REACH,
        ) !== "moving"
      ) {
        order.phase = "work";
      }
    } else if (order.phase === "work") {
      if (farm.food <= 0) {
        const refusal = reseed(game, farm, player);
        if (refusal !== null) {
          order.phase = unit.carried > 0 ? "return" : "work";
          unit.act = "idle";
        }
      } else {
        unit.act = "work";
        const take = Math.min(
          FARM_RATE * mods.gather.food * TICK,
          farm.food,
          mods.carry - (unit.carry === "food" ? unit.carried : 0),
        );
        if (unit.carry !== "food") {
          unit.carry = "food";
          unit.carried = 0;
        }
        farm.food -= take;
        unit.carried += take;
        if (unit.carried >= mods.carry - EPSILON) {
          order.phase = "return";
        }
      }
    } else if (deliver(game, unit, player, "food", false)) {
      order.phase = "go";
    }
  }
}

/**
 * Sows a used-up farm again, paying its wood.
 *
 * @param game - the game
 * @param farm - the farm
 * @param player - its owner
 * @returns why it could not, or null when sown
 */
export function reseed(
  game: Game,
  farm: Building,
  player: Player,
): Refusal | null {
  let refusal: Refusal | null = null;
  if (!farm.autoReseed) {
    refusal = "notAllowed";
  } else {
    refusal = cannotPay(player, RESEED_COST);
    if (refusal === null) {
      pay(player, RESEED_COST);
      farm.food = farmFoodOf(game, farm.owner, farm.x, farm.y);
    }
  }
  return refusal;
}

/**
 * Walks a load to the nearest drop site and hands it over.
 *
 * @param game - the game
 * @param unit - the carrier
 * @param player - its owner
 * @param res - what it carries
 * @param boat - true for a fishing boat (harbours only)
 * @returns true once delivered (or when there is nothing to deliver)
 */
function deliver(
  game: Game,
  unit: Unit,
  player: Player,
  res: ResourceKind,
  boat: boolean,
): boolean {
  let done = unit.carried <= 0;
  if (!done) {
    const drop = nearestDrop(game, unit.owner, res, unit.x, unit.y, boat);
    if (drop === undefined) {
      unit.act = "idle";
      halt(unit);
    } else {
      const point = approachTile(game, drop, unit);
      const reach = boat ? DROP_REACH + 1 : DROP_REACH;
      if (distanceToBuilding(drop, unit.x, unit.y) <= reach + 1 / 2) {
        player.res[res] += unit.carried;
        player.stats.gathered[res] += unit.carried;
        unit.carried = 0;
        unit.carry = null;
        done = true;
        halt(unit);
      } else if (travel(game, unit, point.x, point.y, reach / 2) === "failed") {
        // The way to this site is cut off; stand and wait for a new one.
        unit.act = "idle";
      }
    }
  }
  return done;
}

/**
 * The nearest finished drop site of a player for a resource.
 *
 * @param game - the game
 * @param owner - the player
 * @param res - the resource
 * @param x - from x
 * @param y - from y
 * @param boat - true to look for harbours only
 * @returns the site, or undefined
 */
export function nearestDrop(
  game: Game,
  owner: number,
  res: ResourceKind,
  x: number,
  y: number,
  boat: boolean,
): Building | undefined {
  let best: Building | undefined;
  let bestD = Infinity;
  for (const building of game.buildings) {
    if (building.owner === owner && building.complete) {
      const ok = boat
        ? building.kind === "harbour"
        : building.kind !== "harbour" &&
          BUILDINGS[building.kind].drop.includes(res);
      if (ok) {
        const d = distanceToBuilding(building, x, y);
        if (d < bestD) {
          bestD = d;
          best = building;
        }
      }
    }
  }
  return best;
}

/**
 * The point just outside a building nearest to someone.
 *
 * @param building - the building
 * @param x - from x
 * @param y - from y
 * @returns the point
 */
export function approachPoint(
  building: Building,
  x: number,
  y: number,
): { x: number; y: number } {
  const margin = 1 / 2;
  const cx = Math.max(
    building.x - margin,
    Math.min(building.x + building.w + margin, x),
  );
  const cy = Math.max(
    building.y - margin,
    Math.min(building.y + building.h + margin, y),
  );
  return { x: cx, y: cy };
}

/**
 * The free tile beside a building nearest to a unit, for walking up to it.
 *
 * @param game - the game
 * @param building - the building
 * @param unit - who walks there
 * @returns the middle of that tile, or the plain approach point when none
 *   beside it is free
 */
export function approachTile(
  game: Game,
  building: Building,
  unit: Unit,
): { x: number; y: number } {
  const n = game.map.n;
  const cache = cacheOf(game);
  const pass =
    UNITS[unit.kind].pass === "large" ? "land" : UNITS[unit.kind].pass;
  let best = approachPoint(building, unit.x, unit.y);
  let bestD = Infinity;
  for (let y = building.y - 1; y <= building.y + building.h; y += 1) {
    for (let x = building.x - 1; x <= building.x + building.w; x += 1) {
      const edge =
        x === building.x - 1 ||
        y === building.y - 1 ||
        x === building.x + building.w ||
        y === building.y + building.h;
      if (
        edge &&
        x >= 0 &&
        y >= 0 &&
        x < n &&
        y < n &&
        passable(game, cache, y * n + x, pass, unit.owner)
      ) {
        const d = (x + 1 / 2 - unit.x) ** 2 + (y + 1 / 2 - unit.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = { x: x + 1 / 2, y: y + 1 / 2 };
        }
      }
    }
  }
  return best;
}

/**
 * The nearest node of a resource, searched in rings over the tile grid.
 *
 * @param game - the game
 * @param res - the resource
 * @param x - around x
 * @param y - around y
 * @param radius - how far, tiles
 * @param boat - true for fish only, false for land nodes only
 * @returns the node, or undefined
 */
export function findNode(
  game: Game,
  res: ResourceKind,
  x: number,
  y: number,
  radius: number,
  boat: boolean,
): ResourceNode | undefined {
  const n = game.map.n;
  const cache = cacheOf(game);
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  // Only nodes in the same land or water area can be reached at all.
  const inside = cx >= 0 && cy >= 0 && cx < n && cy < n;
  const area = inside ? regionOf(game, cy * n + cx, boat) : -1;
  let best: ResourceNode | undefined;
  let bestD = Infinity;
  for (let ring = 0; ring <= radius && best === undefined; ring += 1) {
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (tx >= 0 && ty >= 0 && tx < n && ty < n) {
            const node = cache.nodes.get(cache.nodeAt[ty * n + tx]);
            if (
              node !== undefined &&
              fits(node.kind, res, boat) &&
              node.amount > 0 &&
              (area < 0 || regionOf(game, ty * n + tx, boat) === area)
            ) {
              const d = dx * dx + dy * dy;
              if (d < bestD) {
                bestD = d;
                best = node;
              }
            }
          }
        }
      }
    }
  }
  if (best === undefined && res === "food" && !boat) {
    // Carcasses are not on the tile grid.
    for (const node of game.nodes) {
      const d = Math.hypot(node.x - x, node.y - y);
      if (node.kind === "carcass" && d <= radius && d < bestD) {
        bestD = d;
        best = node;
      }
    }
  }
  return best;
}

/**
 * Whether a node kind gives a resource to a land or sea gatherer.
 *
 * @param kind - the node kind
 * @param res - the resource wanted
 * @param boat - true for a boat
 * @returns true when it fits
 */
function fits(kind: NodeKind, res: ResourceKind, boat: boolean): boolean {
  return NODE_RESOURCE[kind] === res && (kind === "fish") === boat;
}

/**
 * Turns a unit to face a point.
 *
 * @param unit - the unit
 * @param x - point x
 * @param y - point y
 */
export function faceTo(unit: Unit, x: number, y: number): void {
  const dx = x - unit.x;
  const dy = y - unit.y;
  const length = Math.hypot(dx, dy);
  if (length > EPSILON) {
    unit.fx = dx / length;
    unit.fy = dy / length;
  }
}

/**
 * Buys or sells one lot at the market.
 *
 * @param game - the game
 * @param player - the trader
 * @param action - buy or sell
 * @param res - the resource traded for gold
 * @returns why it failed, or null
 */
export function tradeAtMarket(
  game: Game,
  player: Player,
  action: "buy" | "sell",
  res: Exclude<ResourceKind, "gold">,
): Refusal | null {
  let refusal: Refusal | null = null;
  const hasMarket = game.buildings.some(
    (b) => b.owner === player.id && b.kind === "market" && b.complete,
  );
  const fee = modsOf(player).marketFee;
  const price = game.prices[res];
  if (!hasMarket) {
    refusal = "building";
  } else if (action === "buy") {
    const gold = Math.round(price * (1 + fee));
    if (player.res.gold < gold) {
      refusal = "gold";
    } else {
      player.res.gold -= gold;
      player.res[res] += MARKET_LOT;
      game.prices[res] = Math.min(MARKET_MAX, price + MARKET_STEP);
    }
  } else if (player.res[res] < MARKET_LOT) {
    refusal = res;
  } else {
    player.res[res] -= MARKET_LOT;
    player.res.gold += Math.round(price * (1 - fee));
    game.prices[res] = Math.max(MARKET_MIN, price - MARKET_STEP);
  }
  return refusal;
}

/**
 * What a market trade costs or brings right now.
 *
 * @param game - the game
 * @param player - the trader
 * @param action - buy or sell
 * @param res - the resource
 * @returns gold paid (buy) or received (sell) for one lot
 */
export function marketQuote(
  game: Game,
  player: Player,
  action: "buy" | "sell",
  res: Exclude<ResourceKind, "gold">,
): number {
  const fee = modsOf(player).marketFee;
  return Math.round(game.prices[res] * (action === "buy" ? 1 + fee : 1 - fee));
}

/**
 * Runs one step of a trade ship's route.
 *
 * @param game - the game
 * @param unit - the ship
 * @param order - its order
 */
export function stepTrade(game: Game, unit: Unit, order: TradeOrder): void {
  const home = buildingById(game, order.home);
  const away = buildingById(game, order.away);
  const player = game.players[unit.owner];
  if (
    home === undefined ||
    away === undefined ||
    player === undefined ||
    !home.complete ||
    !away.complete
  ) {
    unit.order = { type: "idle" };
    halt(unit);
  } else {
    const goal = order.outbound ? away : home;
    const point = approachTile(game, goal, unit);
    const state = travel(game, unit, point.x, point.y, DROP_REACH / 2);
    const there = distanceToBuilding(goal, unit.x, unit.y) < DROP_REACH + 1;
    if (state === "failed" && !there) {
      unit.order = { type: "idle" };
    } else if (there) {
      if (!order.outbound) {
        const distance = Math.hypot(home.x - away.x, home.y - away.y);
        const partner =
          away.owner !== home.owner && player.agreements.includes(away.owner);
        const gold =
          distance *
          tradeGoldPerTile() *
          modsOf(player).trade *
          (partner ? AGREEMENT_BONUS : 1);
        player.res.gold += gold;
        player.stats.gathered.gold += gold;
      }
      order.outbound = !order.outbound;
      halt(unit);
    }
  }
}

/**
 * Gold per tile of a trade route (kept in one place for the help text).
 *
 * @returns the gold
 */
export function tradeGoldPerTile(): number {
  return TRADE_GOLD_PER_TILE;
}

/**
 * The slow things of the economy, once per second: relic gold and prices
 * drifting back.
 *
 * @param game - the game
 */
export function stepEconomySecond(game: Game): void {
  for (const building of game.buildings) {
    const player = game.players[building.owner];
    if (
      player !== undefined &&
      building.kind === "monastery" &&
      building.relics.length > 0
    ) {
      const gold =
        building.relics.length * RELIC_GOLD * modsOf(player).relicGold;
      player.res.gold += gold;
      player.stats.gathered.gold += gold;
    }
  }
  const minute = 60;
  for (const res of ["food", "wood", "stone"] as const) {
    const price = game.prices[res];
    const drift = MARKET_DRIFT / minute;
    game.prices[res] =
      price > MARKET_START_PRICE
        ? Math.max(MARKET_START_PRICE, price - drift)
        : Math.min(MARKET_START_PRICE, price + drift);
  }
}
