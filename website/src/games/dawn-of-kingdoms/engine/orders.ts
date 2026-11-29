/**
 * Every unit's order, one step at a time: moving, patrolling, the work
 * orders, monks, boarding and landing, and what idle units do on their
 * own - fighting back, guarding, healing, wandering animals.
 *
 * @module
 * @remarks
 * Units only change what they do for a reason: their task is done, its
 * target is gone, or an enemy came into sight of a unit whose stance lets
 * it fight. Player orders are never overridden by idle behaviour.
 */
import { UNITS } from "./config/units";
import { SHRINE_HEAL, SHRINE_RANGE, TICK } from "./config/world";
import { forUnitsNear } from "./cache";
import { acquire, canAttack, flee, SCAN_STEPS, stepAttack } from "./combat";
import {
  beginBuildStep,
  endBuildStep,
  stepBuild,
  stepRepair,
} from "./construction";
import { faceTo, stepFarm, stepGather, stepTrade } from "./economy";
import {
  buildingById,
  emit,
  GAIA,
  isAlly,
  isEnemy,
  unitById,
} from "./entities";
import { halt, separate, travel } from "./movement";
import { nearestFree } from "./pathfinding";
import { nextRandom } from "./random";
import { unitStats } from "./stats";
import type { Game, Order, Relic, Unit } from "./types";

/** How close a mover counts as arrived, tiles. */
const ARRIVE = 0.3;

/** How close a unit steps up to board a carrier. */
const BOARD_REACH = 2.4;

/** How close a carrier comes to the shore point before unloading. */
const UNLOAD_REACH = 2.6;

/** Riders are set down at most this far from the landing point. */
const LAND_SPREAD = 4;

/** How close a monk steps to a relic or monastery. */
const RELIC_REACH = 1.2;

/** Seconds between two wandering steps of an animal, on average. */
const WANDER_SECONDS = 9;

/** How far an animal wanders. */
const WANDER = 3;

/** How close a unit must come to frighten a deer. */
const SCARE = 2.5;

/** Monks look this far for the wounded. */
const MONK_LOOK = 6;

/**
 * Runs every unit's order for one step.
 *
 * @param game - the game
 */
export function stepUnits(game: Game): void {
  beginBuildStep();
  const second = game.tick % (1 / TICK) === 0;
  for (const unit of game.units) {
    if (unit.hp > 0) {
      unit.px = unit.x;
      unit.py = unit.y;
      if (unit.aboard >= 0) {
        ride(game, unit);
      } else {
        unit.act = "idle";
        unit.cooldown -= TICK;
        unit.calm += TICK;
        stepOrder(game, unit);
        recover(game, unit, second);
      }
    }
  }
  endBuildStep(game);
  separate(game);
}

/**
 * Runs one unit's order.
 *
 * @param game - the game
 * @param unit - the unit
 */
function stepOrder(game: Game, unit: Unit): void {
  const order = unit.order;
  switch (order.type) {
    case "idle":
      stepIdle(game, unit);
      break;
    case "move":
      stepMove(game, unit, order);
      break;
    case "attack":
      stepAttack(game, unit, order);
      break;
    case "gather":
      stepGather(game, unit, order);
      break;
    case "farm":
      stepFarm(game, unit, order);
      break;
    case "build":
      stepBuild(game, unit, order);
      break;
    case "repair":
      stepRepair(game, unit, order);
      break;
    case "patrol":
      stepPatrol(game, unit, order);
      break;
    case "board":
      stepBoard(game, unit, order);
      break;
    case "unload":
      stepUnload(game, unit, order);
      break;
    case "heal":
      stepHeal(game, unit, order);
      break;
    case "relic":
      stepRelic(game, unit, order);
      break;
    case "trade":
      stepTrade(game, unit, order);
      break;
  }
}

/**
 * A plain or attacking move.
 *
 * @param game - the game
 * @param unit - the unit
 * @param order - its order
 */
function stepMove(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "move" }>,
): void {
  if (order.attack && scanTime(game, unit)) {
    const found = acquire(
      game,
      unit,
      unitStats(game, unit.owner, unit.kind).sight,
    );
    if (found !== null) {
      unit.resume = order;
      unit.order = { type: "attack", target: found };
    }
  }
  if (
    unit.order === order &&
    travel(game, unit, order.x, order.y, ARRIVE) !== "moving"
  ) {
    unit.order = { type: "idle" };
    unit.homeX = unit.x;
    unit.homeY = unit.y;
    unit.speedCap = 0;
    halt(unit);
  }
}

/**
 * Walking between two points and fighting what is met.
 *
 * @param game - the game
 * @param unit - the unit
 * @param order - its order
 */
function stepPatrol(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "patrol" }>,
): void {
  if (scanTime(game, unit)) {
    const found = acquire(
      game,
      unit,
      unitStats(game, unit.owner, unit.kind).sight,
    );
    if (found !== null) {
      unit.resume = order;
      unit.order = { type: "attack", target: found };
    }
  }
  if (unit.order === order) {
    const x = order.leg === 0 ? order.bx : order.ax;
    const y = order.leg === 0 ? order.by : order.ay;
    if (travel(game, unit, x, y, ARRIVE * 2) !== "moving") {
      order.leg = 1 - order.leg;
    }
  }
}

/**
 * Whether this unit looks around this step (spread over the steps).
 *
 * @param game - the game
 * @param unit - the unit
 * @returns true on its turn
 */
function scanTime(game: Game, unit: Unit): boolean {
  return (game.tick + unit.id) % SCAN_STEPS === 0;
}

/**
 * What an idle unit does on its own.
 *
 * @param game - the game
 * @param unit - the unit
 */
function stepIdle(game: Game, unit: Unit): void {
  const stats = unitStats(game, unit.owner, unit.kind);
  if (scanTime(game, unit)) {
    if (unit.owner === GAIA) {
      animal(game, unit);
    } else if (stats.heal > 0) {
      const patient = wounded(game, unit, MONK_LOOK);
      if (patient !== null) {
        unit.order = { type: "heal", target: patient };
      }
    } else if (
      canAttack(stats) &&
      unit.stance !== "passive" &&
      !unit.routing &&
      !stats.tags.includes("villager")
    ) {
      const radius =
        unit.stance === "hold"
          ? stats.range + stats.radius + 1 / 2
          : stats.sight;
      const found = acquire(game, unit, radius);
      if (found !== null) {
        unit.homeX = unit.x;
        unit.homeY = unit.y;
        unit.order = { type: "attack", target: found };
      }
    }
  }
}

/**
 * Animals: wolves hunt what comes close, deer graze and run.
 *
 * @param game - the game
 * @param unit - the animal
 */
function animal(game: Game, unit: Unit): void {
  if (unit.kind === "wolf") {
    const found = acquire(
      game,
      unit,
      unitStats(game, unit.owner, unit.kind).sight,
    );
    if (found !== null) {
      unit.order = { type: "attack", target: found };
    }
  } else {
    let scare = null as Unit | null;
    forUnitsNear(game, unit.x, unit.y, SCARE, (other) => {
      if (other.owner !== GAIA && UNITS[other.kind].pass !== "water") {
        scare = other;
      }
    });
    const near: Unit | null = scare;
    if (near !== null) {
      flee(game, unit, near.x, near.y);
    }
  }
  if (
    unit.order.type === "idle" &&
    nextRandom(game) < (TICK * SCAN_STEPS) / WANDER_SECONDS
  ) {
    const n = game.map.n;
    const x = Math.max(
      1,
      Math.min(n - 2, unit.homeX + (nextRandom(game) - 1 / 2) * WANDER * 2),
    );
    const y = Math.max(
      1,
      Math.min(n - 2, unit.homeY + (nextRandom(game) - 1 / 2) * WANDER * 2),
    );
    unit.order = { type: "move", x, y, attack: false };
  }
}

/**
 * The most wounded friendly unit near a healer.
 *
 * @param game - the game
 * @param unit - the healer
 * @param radius - how far it looks
 * @returns the unit id, or null
 */
function wounded(game: Game, unit: Unit, radius: number): number | null {
  let best: number | null = null;
  let worst = 1;
  forUnitsNear(game, unit.x, unit.y, radius, (other) => {
    if (
      other !== unit &&
      isAlly(game, unit.owner, other.owner) &&
      !UNITS[other.kind].tags.includes("siege") &&
      !UNITS[other.kind].tags.includes("ship")
    ) {
      const share = other.hp / unitStats(game, other.owner, other.kind).hp;
      if (share < worst) {
        worst = share;
        best = other.id;
      }
    }
  });
  return best;
}

/**
 * A monk heals a unit.
 *
 * @param game - the game
 * @param unit - the monk
 * @param order - its order
 */
function stepHeal(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "heal" }>,
): void {
  const patient = unitById(game, order.target);
  const stats = unitStats(game, unit.owner, unit.kind);
  if (
    patient === undefined ||
    !isAlly(game, unit.owner, patient.owner) ||
    patient.aboard >= 0
  ) {
    unit.order = { type: "idle" };
    halt(unit);
  } else {
    const max = unitStats(game, patient.owner, patient.kind).hp;
    if (patient.hp >= max) {
      unit.order = { type: "idle" };
      halt(unit);
    } else if (
      travel(game, unit, patient.x, patient.y, stats.range) === "arrived"
    ) {
      faceTo(unit, patient.x, patient.y);
      unit.act = "work";
      patient.hp = Math.min(max, patient.hp + stats.heal * TICK);
    }
  }
}

/**
 * A monk fetches a relic and carries it to a monastery.
 *
 * @param game - the game
 * @param unit - the monk
 * @param order - its order
 */
function stepRelic(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "relic" }>,
): void {
  const relic = game.relics.find((item) => item.id === order.relic);
  if (
    relic === undefined ||
    relic.keeper >= 0 ||
    (relic.carrier >= 0 && relic.carrier !== unit.id)
  ) {
    unit.order = { type: "idle" };
    halt(unit);
  } else if (relic.carrier !== unit.id) {
    if (travel(game, unit, relic.x, relic.y, RELIC_REACH) === "arrived") {
      relic.carrier = unit.id;
      unit.relic = relic.id;
      emit(game, { type: "relic", owner: unit.owner });
    }
  } else {
    carryRelic(game, unit, relic);
  }
}

/**
 * Takes a carried relic to the nearest own monastery.
 *
 * @param game - the game
 * @param unit - the monk
 * @param relic - the relic
 */
function carryRelic(game: Game, unit: Unit, relic: Relic): void {
  let best = null as ReturnType<typeof buildingById> | null;
  let bestD = Infinity;
  for (const building of game.buildings) {
    if (
      building.owner === unit.owner &&
      building.kind === "monastery" &&
      building.complete
    ) {
      const d = Math.hypot(
        building.x + building.w / 2 - unit.x,
        building.y + building.h / 2 - unit.y,
      );
      if (d < bestD) {
        bestD = d;
        best = building;
      }
    }
  }
  relic.x = unit.x;
  relic.y = unit.y;
  if (best !== null && best !== undefined) {
    const reach = best.w / 2 + RELIC_REACH;
    if (
      travel(game, unit, best.x + best.w / 2, best.y + best.h / 2, reach) !==
      "moving"
    ) {
      relic.carrier = -1;
      relic.keeper = best.id;
      best.relics.push(relic.id);
      unit.relic = -1;
      unit.order = { type: "idle" };
      halt(unit);
      emit(game, { type: "relic", owner: unit.owner });
    }
  }
}

/**
 * A unit walks to a ship or siege tower and climbs in.
 *
 * @param game - the game
 * @param unit - the unit
 * @param order - its order
 */
function stepBoard(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "board" }>,
): void {
  const carrier = unitById(game, order.carrier);
  const room =
    carrier === undefined
      ? 0
      : UNITS[carrier.kind].capacity - carrier.cargo.length;
  if (carrier === undefined || carrier.owner !== unit.owner || room <= 0) {
    unit.order = { type: "idle" };
    halt(unit);
  } else if (
    Math.hypot(carrier.x - unit.x, carrier.y - unit.y) <=
    BOARD_REACH + UNITS[carrier.kind].radius
  ) {
    carrier.cargo.push(unit.id);
    unit.aboard = carrier.id;
    unit.order = { type: "idle" };
    halt(unit);
  } else if (
    travel(game, unit, carrier.x, carrier.y, BOARD_REACH) === "failed"
  ) {
    unit.order = { type: "idle" };
  }
}

/**
 * A carrier goes to a point and sets its riders down there.
 *
 * @param game - the game
 * @param unit - the carrier
 * @param order - its order
 */
function stepUnload(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "unload" }>,
): void {
  const near = Math.hypot(order.x - unit.x, order.y - unit.y) <= UNLOAD_REACH;
  const state = near
    ? "arrived"
    : travel(game, unit, order.x, order.y, UNLOAD_REACH);
  if (state !== "moving") {
    unloadAll(game, unit, order.x, order.y);
    unit.order = { type: "idle" };
    halt(unit);
  }
}

/**
 * Sets every rider down on free land near a point.
 *
 * @param game - the game
 * @param carrier - the carrier
 * @param x - landing point x
 * @param y - landing point y
 */
export function unloadAll(
  game: Game,
  carrier: Unit,
  x: number,
  y: number,
): void {
  const n = game.map.n;
  const taken = new Set<number>();
  const left: number[] = [];
  for (const id of carrier.cargo) {
    const rider = unitById(game, id);
    if (rider !== undefined) {
      const tile = nearestFree(game, x, y, "land", rider.owner, taken);
      const tx = (tile % n) + 1 / 2;
      const ty = Math.floor(tile / n) + 1 / 2;
      if (
        tile >= 0 &&
        Math.hypot(tx - carrier.x, ty - carrier.y) <= LAND_SPREAD + UNLOAD_REACH
      ) {
        taken.add(tile);
        rider.aboard = -1;
        rider.x = tx;
        rider.y = ty;
        rider.px = tx;
        rider.py = ty;
        rider.homeX = tx;
        rider.homeY = ty;
        halt(rider);
      } else {
        left.push(id);
      }
    }
  }
  carrier.cargo = left;
}

/**
 * A rider moves with its carrier.
 *
 * @param game - the game
 * @param unit - the rider
 */
function ride(game: Game, unit: Unit): void {
  const carrier = unitById(game, unit.aboard);
  if (carrier === undefined) {
    unit.hp = 0;
  } else {
    unit.x = carrier.x;
    unit.y = carrier.y;
    unit.act = "idle";
  }
}

/**
 * Regeneration and the healing of shrines.
 *
 * @param game - the game
 * @param unit - the unit
 * @param second - true once per second
 */
function recover(game: Game, unit: Unit, second: boolean): void {
  const stats = unitStats(game, unit.owner, unit.kind);
  const calmFor = 3;
  if (stats.regen > 0 && unit.calm > calmFor && unit.hp < stats.hp) {
    unit.hp = Math.min(stats.hp, unit.hp + stats.regen * TICK);
  }
  if (second && unit.hp < stats.hp && unit.owner >= 0) {
    for (const building of game.buildings) {
      if (
        building.kind === "shrine" &&
        building.complete &&
        building.owner === unit.owner
      ) {
        const d = Math.hypot(building.x + 1 - unit.x, building.y + 1 - unit.y);
        if (d <= SHRINE_RANGE) {
          unit.hp = Math.min(stats.hp, unit.hp + SHRINE_HEAL);
        }
      }
    }
  }
}

/**
 * Whether a unit belongs to a player and can take orders.
 *
 * @param game - the game
 * @param unit - the unit
 * @param player - the player
 * @returns true when it obeys
 */
export function obeys(game: Game, unit: Unit, player: number): boolean {
  return (
    unit.owner === player &&
    unit.hp > 0 &&
    unit.aboard < 0 &&
    !isEnemy(game, player, player)
  );
}
