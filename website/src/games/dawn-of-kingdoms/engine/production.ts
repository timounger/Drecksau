/**
 * Production queues: training units, researching technologies and
 * advancing the ages, with refunds on cancel and new units leaving by a
 * free tile towards the rally point.
 *
 * @module
 * @remarks
 * A price is paid when an item joins the queue and returned in full when
 * it is cancelled. Units are only queued while there is room for them;
 * should the room be lost meanwhile (a house burnt down), the finished
 * unit waits in the building and the queue says why.
 */
import { BUILDINGS, QUEUE_MAX } from "./config/buildings";
import { CIVS } from "./config/civs";
import { TECHS } from "./config/techs";
import { UNITS } from "./config/units";
import { AGES, POP_MAX, TICK } from "./config/world";
import { findNode, gatherOrder } from "./economy";
import {
  addUnit,
  buildingById,
  cannotPay,
  currentKind,
  emit,
  nodeById,
  pay,
  queuedPop,
  refund,
} from "./entities";
import { nearestFree } from "./pathfinding";
import { modsOf, unitCost, unitStats } from "./stats";
import type {
  AgeIndex,
  Building,
  Game,
  Player,
  QueueItem,
  Refusal,
  Unit,
  UnitKind,
} from "./types";

/** How far a new fishing boat looks for fish from the rally point. */
const FISH_LOOK = 6;

/**
 * Why a building cannot train a unit kind, or null.
 *
 * @param game - the game
 * @param building - the building
 * @param kind - the unit kind
 * @returns the reason, or null
 */
export function trainRefusal(
  game: Game,
  building: Building,
  kind: UnitKind,
): Refusal | null {
  const player = game.players[building.owner];
  const info = UNITS[kind];
  let refusal: Refusal | null = null;
  if (player === undefined) {
    refusal = "notOwner";
  } else if (!building.complete) {
    refusal = "busy";
  } else if (
    !BUILDINGS[building.kind].trains.includes(kind) &&
    !(building.kind === "castle" && kind === CIVS[player.civ].unique)
  ) {
    refusal = "notAllowed";
  } else if (info.civ !== null && info.civ !== player.civ) {
    refusal = "unique";
  } else if (player.age < info.age) {
    refusal = "age";
  } else if (currentKind(player, kind) !== kind) {
    refusal = "researched";
  } else if (building.queue.length >= QUEUE_MAX) {
    refusal = "queueFull";
  } else if (
    player.popUsed + queuedPop(game, player.id) + info.pop >
    player.popCap
  ) {
    refusal = player.popCap >= POP_MAX ? "popMax" : "pop";
  } else {
    refusal = cannotPay(player, unitCost(player, kind));
  }
  return refusal;
}

/**
 * Puts a unit in a building's queue.
 *
 * @param game - the game
 * @param building - the building
 * @param kind - the unit kind
 * @returns why not, or null when queued
 */
export function train(
  game: Game,
  building: Building,
  kind: UnitKind,
): Refusal | null {
  const refusal = trainRefusal(game, building, kind);
  const player = game.players[building.owner];
  if (refusal === null && player !== undefined) {
    const cost = unitCost(player, kind);
    pay(player, cost);
    const time = UNITS[kind].time / modsOf(player).trainSpeed[kind];
    building.queue.push({
      type: "unit",
      what: kind,
      done: 0,
      total: time,
      paid: cost,
      blocked: null,
    });
  }
  return refusal;
}

/**
 * Why a building cannot research a technology, or null.
 *
 * @param game - the game
 * @param building - the building
 * @param id - the technology
 * @returns the reason, or null
 */
export function researchRefusal(
  game: Game,
  building: Building,
  id: string,
): Refusal | null {
  const player = game.players[building.owner];
  const tech = TECHS[id];
  let refusal: Refusal | null = null;
  if (player === undefined || tech === undefined) {
    refusal = "notAllowed";
  } else if (tech.at !== building.kind) {
    refusal = "notAllowed";
  } else if (!building.complete) {
    refusal = "busy";
  } else if (tech.civ !== null && tech.civ !== player.civ) {
    refusal = "unique";
  } else if (player.techs.includes(id) || isQueued(game, player.id, id)) {
    refusal = "researched";
  } else if (player.age < tech.age) {
    refusal = "age";
  } else if (tech.requires.some((need) => !player.techs.includes(need))) {
    refusal = "notAllowed";
  } else if (building.queue.length >= QUEUE_MAX) {
    refusal = "queueFull";
  } else {
    refusal = cannotPay(player, tech.cost);
  }
  return refusal;
}

/**
 * Whether a technology waits in any queue of a player.
 *
 * @param game - the game
 * @param owner - the player
 * @param id - the technology
 * @returns true when queued
 */
export function isQueued(game: Game, owner: number, id: string): boolean {
  return game.buildings.some(
    (b) =>
      b.owner === owner &&
      b.queue.some((item) => item.type === "tech" && item.what === id),
  );
}

/**
 * Puts a technology in a building's queue.
 *
 * @param game - the game
 * @param building - the building
 * @param id - the technology
 * @returns why not, or null when queued
 */
export function research(
  game: Game,
  building: Building,
  id: string,
): Refusal | null {
  const refusal = researchRefusal(game, building, id);
  const player = game.players[building.owner];
  if (refusal === null && player !== undefined) {
    const tech = TECHS[id];
    pay(player, tech.cost);
    building.queue.push({
      type: "tech",
      what: id,
      done: 0,
      total: tech.time / modsOf(player).researchSpeed,
      paid: tech.cost,
      blocked: null,
    });
  }
  return refusal;
}

/**
 * Why a player cannot advance to the next age at a building, or null.
 *
 * @param game - the game
 * @param building - a town centre
 * @returns the reason, or null
 */
export function ageRefusal(game: Game, building: Building): Refusal | null {
  const player = game.players[building.owner];
  let refusal: Refusal | null = null;
  if (player === undefined || building.kind !== "townCenter") {
    refusal = "notAllowed";
  } else if (!building.complete) {
    refusal = "busy";
  } else if (player.age >= AGES.length - 1) {
    refusal = "researched";
  } else if (
    game.buildings.some(
      (b) =>
        b.owner === player.id && b.queue.some((item) => item.type === "age"),
    )
  ) {
    refusal = "ageBusy";
  } else if (building.queue.length >= QUEUE_MAX) {
    refusal = "queueFull";
  } else {
    const next = AGES[player.age + 1];
    const kinds = new Set(
      game.buildings
        .filter(
          (b) =>
            b.owner === player.id && b.complete && next.counts.includes(b.kind),
        )
        .map((b) => b.kind),
    );
    refusal =
      kinds.size < next.needs ? "building" : cannotPay(player, next.cost);
  }
  return refusal;
}

/**
 * Starts advancing to the next age.
 *
 * @param game - the game
 * @param building - a town centre
 * @returns why not, or null when started
 */
export function ageUp(game: Game, building: Building): Refusal | null {
  const refusal = ageRefusal(game, building);
  const player = game.players[building.owner];
  if (refusal === null && player !== undefined) {
    const next = AGES[player.age + 1];
    pay(player, next.cost);
    building.queue.push({
      type: "age",
      what: String(next.index),
      done: 0,
      total: next.time / modsOf(player).researchSpeed,
      paid: next.cost,
      blocked: null,
    });
  }
  return refusal;
}

/**
 * Takes an item out of a queue, refunding it in full.
 *
 * @param game - the game
 * @param building - the building
 * @param index - the item's place in the queue
 * @returns why not, or null when cancelled
 */
export function cancel(
  game: Game,
  building: Building,
  index: number,
): Refusal | null {
  const player = game.players[building.owner];
  const item = building.queue[index];
  let refusal: Refusal | null = null;
  if (player === undefined || item === undefined) {
    refusal = "notAllowed";
  } else {
    building.queue.splice(index, 1);
    refund(player, item.paid, 1);
  }
  return refusal;
}

/**
 * Runs every queue for one step.
 *
 * @param game - the game
 */
export function stepProduction(game: Game): void {
  for (const building of game.buildings) {
    const item = building.queue[0];
    const player = game.players[building.owner];
    if (item !== undefined && player !== undefined && building.complete) {
      item.done = Math.min(item.total, item.done + TICK);
      if (item.done >= item.total) {
        finish(game, building, player, item);
      }
    }
  }
}

/**
 * Finishes the head of a queue.
 *
 * @param game - the game
 * @param building - the building
 * @param player - its owner
 * @param item - the finished item
 */
function finish(
  game: Game,
  building: Building,
  player: Player,
  item: QueueItem,
): void {
  switch (item.type) {
    case "unit": {
      const kind = currentKind(player, item.what as UnitKind);
      if (player.popUsed + UNITS[kind].pop > player.popCap) {
        item.blocked = "pop";
      } else {
        const unit = spawn(game, building, kind);
        item.blocked = unit === null ? "blocked" : null;
        if (unit !== null) {
          building.queue.shift();
          player.popUsed += UNITS[kind].pop;
          player.stats.trained += 1;
          emit(game, { type: "trained", kind, owner: player.id, id: unit.id });
        }
      }
      break;
    }
    case "tech":
      building.queue.shift();
      applyTech(game, player, item.what);
      emit(game, { type: "researched", tech: item.what, owner: player.id });
      break;
    case "age":
      building.queue.shift();
      player.age = Number(item.what) as AgeIndex;
      player.modVersion += 1;
      emit(game, { type: "age", age: player.age, owner: player.id });
      break;
  }
}

/**
 * Gives a player a technology and lets its upgrades turn standing units.
 *
 * @param game - the game
 * @param player - the player
 * @param id - the technology
 */
export function applyTech(game: Game, player: Player, id: string): void {
  if (!player.techs.includes(id)) {
    player.techs.push(id);
    player.modVersion += 1;
    player.stats.researched += 1;
    for (const effect of TECHS[id]?.effects ?? []) {
      if (effect.type === "upgrade") {
        for (const unit of game.units) {
          if (unit.owner === player.id && unit.kind === effect.from) {
            const before = UNITS[effect.from].hp;
            unit.kind = effect.to;
            const after = unitStats(game, player.id, effect.to).hp;
            unit.hp = Math.max(1, Math.round((unit.hp / before) * after));
          }
        }
      }
    }
  }
}

/**
 * Lets a new unit out of a building at a free tile and sends it to the
 * rally point.
 *
 * @param game - the game
 * @param building - the building
 * @param kind - the unit kind
 * @returns the unit, or null when no tile around is free
 */
export function spawn(
  game: Game,
  building: Building,
  kind: UnitKind,
): Unit | null {
  const n = game.map.n;
  const pass = UNITS[kind].pass === "large" ? "land" : UNITS[kind].pass;
  const rally = building.rally;
  const towardX = rally?.x ?? building.x + building.w / 2;
  const towardY = rally?.y ?? building.y + building.h + 1;
  // Search from the edge nearest the rally point.
  const cx = building.x + building.w / 2;
  const cy = building.y + building.h / 2;
  const dx = towardX - cx;
  const dy = towardY - cy;
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.max(building.w, building.h) / 2 + 1;
  const tile = nearestFree(
    game,
    cx + (dx / length) * reach,
    cy + (dy / length) * reach,
    pass,
    building.owner,
  );
  let unit: Unit | null = null;
  if (tile >= 0) {
    unit = addUnit(
      game,
      kind,
      building.owner,
      (tile % n) + 1 / 2,
      Math.floor(tile / n) + 1 / 2,
    );
    if (rally !== null) {
      const node = rally.target > 0 ? nodeById(game, rally.target) : undefined;
      const target =
        rally.target > 0 ? buildingById(game, rally.target) : undefined;
      if (UNITS[kind].tags.includes("villager") && node !== undefined) {
        unit.order = gatherOrder(node);
      } else if (
        UNITS[kind].tags.includes("villager") &&
        target?.kind === "farm" &&
        target.owner === building.owner
      ) {
        unit.order = { type: "farm", farm: target.id, phase: "go" };
      } else if (
        UNITS[kind].tags.includes("villager") &&
        target !== undefined &&
        !target.complete
      ) {
        unit.order = { type: "build", site: target.id };
      } else if (kind === "fishingBoat") {
        const fish = findNode(game, "food", rally.x, rally.y, FISH_LOOK, true);
        unit.order =
          fish !== undefined
            ? gatherOrder(fish)
            : { type: "move", x: rally.x, y: rally.y, attack: false };
      } else {
        unit.order = { type: "move", x: rally.x, y: rally.y, attack: false };
      }
    }
  }
  return unit;
}
