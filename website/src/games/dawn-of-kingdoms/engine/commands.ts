/**
 * Commands: the only way players - human, computer or remote - change a
 * game. Each is checked against the rules and either carried out or
 * refused with a reason.
 *
 * @module
 * @remarks
 * A command is plain data with the id of the player giving it, so the
 * same list of commands at the same steps replays the same game - the
 * base of lockstep multiplayer (see `lockstep.ts`).
 */
import { UNITS } from "./config/units";
import { BUILDINGS } from "./config/buildings";
import { MAX_PLAYERS } from "./config/world";
import { placementRefusal, buildRefusal, wallLine } from "./construction";
import { gatherOrder, reseed, tradeAtMarket } from "./economy";
import {
  addBuilding,
  buildingById,
  emit,
  isAlly,
  isEnemy,
  nodeById,
  pay,
  refund,
  removeBuilding,
  unitById,
} from "./entities";
import { createAi } from "./ai";
import { proposeOrSet, answerOffer } from "./diplomacy";
import { halt } from "./movement";
import { nearestFree } from "./pathfinding";
import { ageUp, cancel, research, train } from "./production";
import { defeat } from "./victory";
import { buildingCost, unitStats } from "./stats";
import { canAttack, targetOf } from "./combat";
import { formationSlots } from "./formations";
import type {
  Command,
  Game,
  Order,
  Refusal,
  ResourceKind,
  Unit,
} from "./types";

/** Owner of a target that is gone. */
const NOBODY = -2;

/**
 * Carries out a command, or refuses it.
 *
 * @param game - the game
 * @param command - the command
 * @returns why it was refused, or null when done
 */
export function applyCommand(game: Game, command: Command): Refusal | null {
  const player = game.players[command.player];
  let refusal: Refusal | null = null;
  if (player === undefined || player.defeated || game.over !== null) {
    refusal = "notOwner";
  } else {
    refusal = dispatch(game, command);
  }
  if (refusal !== null && player !== undefined) {
    emit(game, { type: "refused", owner: command.player, reason: refusal });
  }
  return refusal;
}

/**
 * Hands a command to its handler.
 *
 * @param game - the game
 * @param command - the command
 * @returns why it was refused, or null
 */
function dispatch(game: Game, command: Command): Refusal | null {
  let refusal: Refusal | null = null;
  switch (command.type) {
    case "move":
      refusal = move(game, command);
      break;
    case "attack":
      refusal = attack(game, command.player, command.units, command.target);
      break;
    case "gather":
      refusal = gather(game, command.player, command.units, command.node);
      break;
    case "place":
      refusal = place(game, command);
      break;
    case "wall":
      refusal = wall(game, command);
      break;
    case "work":
      refusal = work(game, command.player, command.units, command.building);
      break;
    case "train":
      refusal = withBuilding(game, command.player, command.building, (b) =>
        train(game, b, command.unit),
      );
      break;
    case "research":
      refusal = withBuilding(game, command.player, command.building, (b) =>
        research(game, b, command.tech),
      );
      break;
    case "ageUp":
      refusal = withBuilding(game, command.player, command.building, (b) =>
        ageUp(game, b),
      );
      break;
    case "cancel":
      refusal = withBuilding(game, command.player, command.building, (b) =>
        cancel(game, b, command.index),
      );
      break;
    case "rally":
      for (const id of command.buildings) {
        const building = buildingById(game, id);
        if (building !== undefined && building.owner === command.player) {
          building.rally = {
            x: command.x,
            y: command.y,
            target: command.target,
          };
        }
      }
      break;
    case "stop":
      for (const unit of own(game, command.player, command.units)) {
        unit.order = { type: "idle" };
        unit.resume = null;
        unit.speedCap = 0;
        unit.homeX = unit.x;
        unit.homeY = unit.y;
        halt(unit);
      }
      break;
    case "stance":
      for (const unit of own(game, command.player, command.units)) {
        unit.stance = command.stance;
        unit.homeX = unit.x;
        unit.homeY = unit.y;
      }
      break;
    case "patrol":
      refusal = patrol(game, command);
      break;
    case "retreat":
      refusal = retreat(game, command.player, command.units);
      break;
    case "delete":
      refusal = remove(game, command.player, command.ids);
      break;
    case "board":
      refusal = board(game, command.player, command.units, command.carrier);
      break;
    case "unload": {
      const carrier = unitById(game, command.carrier);
      if (
        carrier === undefined ||
        carrier.owner !== command.player ||
        carrier.cargo.length === 0
      ) {
        refusal = "noUnits";
      } else {
        carrier.order = { type: "unload", x: command.x, y: command.y };
      }
      break;
    }
    case "market":
      refusal = tradeAtMarket(
        game,
        game.players[command.player],
        command.action,
        command.res,
      );
      break;
    case "trade":
      refusal = trade(game, command.player, command.units, command.harbour);
      break;
    case "heal": {
      const target = unitById(game, command.target);
      if (target === undefined || !isAlly(game, command.player, target.owner)) {
        refusal = "noTarget";
      } else {
        for (const unit of own(game, command.player, command.units)) {
          if (unitStats(game, unit.owner, unit.kind).heal > 0) {
            unit.order = { type: "heal", target: target.id };
          }
        }
      }
      break;
    }
    case "pickRelic": {
      const monks = own(game, command.player, command.units).filter((u) =>
        UNITS[u.kind].tags.includes("monk"),
      );
      const relic = game.relics.find((item) => item.id === command.relic);
      if (relic === undefined || relic.keeper >= 0 || monks.length === 0) {
        refusal = "noTarget";
      } else {
        monks[0].order = { type: "relic", relic: relic.id };
      }
      break;
    }
    case "reseed": {
      const farm = buildingById(game, command.farm);
      if (
        farm === undefined ||
        farm.owner !== command.player ||
        farm.kind !== "farm"
      ) {
        refusal = "notOwner";
      } else {
        farm.autoReseed = command.auto;
        if (farm.food <= 0 && command.auto) {
          refusal = reseed(game, farm, game.players[command.player]);
        }
      }
      break;
    }
    case "gate": {
      const gate = buildingById(game, command.gate);
      if (
        gate === undefined ||
        gate.owner !== command.player ||
        gate.kind !== "gate"
      ) {
        refusal = "notOwner";
      } else {
        gate.locked = command.locked;
        game.navVersion += 1;
      }
      break;
    }
    case "diplomacy":
      refusal =
        command.action === "accept" || command.action === "decline"
          ? answerOffer(
              game,
              command.player,
              command.offer,
              command.action === "accept",
            )
          : proposeOrSet(game, command.player, command.other, command.action);
      break;
    case "tribute":
      refusal = tribute(
        game,
        command.player,
        command.other,
        command.res,
        command.amount,
      );
      break;
    case "surrender":
      defeat(game, game.players[command.player]);
      break;
    case "rejoin":
      // The player is back online and takes the seat from the computer.
      game.players[command.player].ai = null;
      emit(game, { type: "back", owner: command.player });
      break;
    case "leave": {
      // A player who left the online game: the computer takes the seat.
      const player = game.players[command.player];
      player.ai = player.ai ?? createAi("balanced", "normal", game.time + 1);
      emit(game, { type: "left", owner: command.player });
      break;
    }
  }
  return refusal;
}

/**
 * The living, own units among a list of ids.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - unit ids
 * @returns the units that obey
 */
export function own(
  game: Game,
  player: number,
  ids: readonly number[],
): Unit[] {
  const units: Unit[] = [];
  for (const id of ids) {
    const unit = unitById(game, id);
    if (unit !== undefined && unit.owner === player && unit.aboard < 0) {
      units.push(unit);
    }
  }
  return units;
}

/**
 * Runs a handler on an own, existing building.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param id - the building id
 * @param run - the handler
 * @returns its refusal, or why the building did not qualify
 */
function withBuilding(
  game: Game,
  player: number,
  id: number,
  run: (
    building: NonNullable<ReturnType<typeof buildingById>>,
  ) => Refusal | null,
): Refusal | null {
  const building = buildingById(game, id);
  return building === undefined || building.owner !== player
    ? "notOwner"
    : run(building);
}

/**
 * Moves units, in formation when there are several.
 *
 * @param game - the game
 * @param command - the move command
 * @returns why it was refused, or null
 */
function move(
  game: Game,
  command: Extract<Command, { type: "move" }>,
): Refusal | null {
  const units = own(game, command.player, command.units);
  let refusal: Refusal | null = null;
  if (units.length === 0) {
    refusal = "noUnits";
  } else {
    const slots = formationSlots(
      game,
      units,
      command.x,
      command.y,
      command.formation ?? "block",
    );
    const military = units.filter(
      (u) => !UNITS[u.kind].tags.includes("villager"),
    );
    const together = command.formation !== null && military.length > 1;
    const slowest = Math.min(
      ...units.map((u) => unitStats(game, u.owner, u.kind).speed),
    );
    units.forEach((unit, index) => {
      const slot = slots[index];
      const order: Order = {
        type: "move",
        x: slot.x,
        y: slot.y,
        attack: command.attack,
      };
      unit.order = order;
      unit.resume = null;
      unit.speedCap = together ? slowest : 0;
      unit.goalX = -1;
      unit.goalY = -1;
      unit.needsPath = true;
      unit.path = [];
    });
  }
  return refusal;
}

/**
 * Orders an attack on a unit or building.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the attackers
 * @param target - what to attack
 * @returns why it was refused, or null
 */
function attack(
  game: Game,
  player: number,
  ids: readonly number[],
  target: number,
): Refusal | null {
  const units = own(game, player, ids);
  const found = targetOf(game, target);
  let refusal: Refusal | null = null;
  const owner =
    found === null
      ? NOBODY
      : "unit" in found
        ? found.unit.owner
        : found.building.owner;
  if (found === null || !isEnemy(game, player, owner)) {
    refusal = "noTarget";
  } else {
    let any = false;
    for (const unit of units) {
      const stats = unitStats(game, unit.owner, unit.kind);
      if (canAttack(stats) && !(stats.buildingsOnly && "unit" in found)) {
        unit.order = { type: "attack", target };
        unit.resume = null;
        unit.speedCap = 0;
        any = true;
      }
    }
    refusal = any ? null : "noUnits";
  }
  return refusal;
}

/**
 * Sends villagers or fishing boats to a resource.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the gatherers
 * @param nodeId - the node
 * @returns why it was refused, or null
 */
function gather(
  game: Game,
  player: number,
  ids: readonly number[],
  nodeId: number,
): Refusal | null {
  const node = nodeById(game, nodeId);
  let refusal: Refusal | null = null;
  if (node === undefined) {
    refusal = "noTarget";
  } else {
    let any = false;
    for (const unit of own(game, player, ids)) {
      const villager = UNITS[unit.kind].tags.includes("villager");
      const boat = unit.kind === "fishingBoat";
      if (
        (villager && node.kind !== "fish") ||
        (boat && node.kind === "fish")
      ) {
        unit.order = gatherOrder(node);
        unit.resume = null;
        any = true;
      }
    }
    refusal = any ? null : "noUnits";
  }
  return refusal;
}

/**
 * Places a construction site and sends villagers to build it.
 *
 * @param game - the game
 * @param command - the place command
 * @returns why it was refused, or null
 */
function place(
  game: Game,
  command: Extract<Command, { type: "place" }>,
): Refusal | null {
  const player = game.players[command.player];
  let refusal = buildRefusal(game, command.player, command.kind);
  if (refusal === null) {
    refusal = placementRefusal(
      game,
      command.player,
      command.kind,
      command.x,
      command.y,
    );
  }
  if (refusal === null) {
    pay(player, buildingCost(player, command.kind));
    const site = addBuilding(
      game,
      command.kind,
      command.player,
      command.x,
      command.y,
      false,
    );
    assignBuilders(game, command.player, command.units, site.id);
  }
  return refusal;
}

/**
 * Places a line of wall segments (gates stay where they are).
 *
 * @param game - the game
 * @param command - the wall command
 * @returns why it was refused, or null
 */
function wall(
  game: Game,
  command: Extract<Command, { type: "wall" }>,
): Refusal | null {
  const player = game.players[command.player];
  let refusal = buildRefusal(game, command.player, "wall");
  const tiles = wallLine(command.x0, command.y0, command.x1, command.y1);
  let first = -1;
  let placed = 0;
  for (const tile of tiles) {
    if (
      refusal === null &&
      placementRefusal(game, command.player, "wall", tile.x, tile.y) === null
    ) {
      const lack = buildRefusal(game, command.player, "wall");
      if (lack === null) {
        pay(player, buildingCost(player, "wall"));
        const site = addBuilding(
          game,
          "wall",
          command.player,
          tile.x,
          tile.y,
          false,
        );
        placed += 1;
        first = first < 0 ? site.id : first;
      } else if (placed > 0) {
        refusal = null;
      } else {
        refusal = lack;
      }
    }
  }
  if (refusal === null && placed === 0) {
    refusal = "blocked";
  }
  if (first >= 0) {
    assignBuilders(game, command.player, command.units, first);
  }
  return refusal;
}

/**
 * Sends villagers to build a site.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the villagers
 * @param site - the site id
 */
function assignBuilders(
  game: Game,
  player: number,
  ids: readonly number[],
  site: number,
): void {
  for (const unit of own(game, player, ids)) {
    if (UNITS[unit.kind].tags.includes("villager")) {
      unit.order = { type: "build", site };
      unit.resume = null;
    }
  }
}

/**
 * Sends villagers to work at a building: build, repair, farm or relics.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the units
 * @param id - the building
 * @returns why it was refused, or null
 */
function work(
  game: Game,
  player: number,
  ids: readonly number[],
  id: number,
): Refusal | null {
  const building = buildingById(game, id);
  let refusal: Refusal | null = null;
  if (building === undefined || !isAlly(game, player, building.owner)) {
    refusal = "noTarget";
  } else {
    let any = false;
    let farmer = false;
    for (const unit of own(game, player, ids)) {
      if (UNITS[unit.kind].tags.includes("villager")) {
        let order: Order;
        if (!building.complete) {
          order = { type: "build", site: building.id };
        } else if (
          building.kind === "farm" &&
          building.owner === player &&
          !farmer
        ) {
          order = { type: "farm", farm: building.id, phase: "go" };
          farmer = true;
        } else {
          order = { type: "repair", site: building.id };
        }
        unit.order = order;
        unit.resume = null;
        any = true;
      }
    }
    refusal = any ? null : "noUnits";
  }
  return refusal;
}

/**
 * Sends units back and forth between where they stand and a point.
 *
 * @param game - the game
 * @param command - the patrol command
 * @returns why it was refused, or null
 */
function patrol(
  game: Game,
  command: Extract<Command, { type: "patrol" }>,
): Refusal | null {
  const units = own(game, command.player, command.units).filter((u) =>
    canAttack(unitStats(game, u.owner, u.kind)),
  );
  for (const unit of units) {
    unit.order = {
      type: "patrol",
      ax: unit.x,
      ay: unit.y,
      bx: command.x,
      by: command.y,
      leg: 0,
    };
    unit.resume = null;
  }
  return units.length === 0 ? "noUnits" : null;
}

/**
 * Pulls units back to the nearest own town centre, fighting nothing.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the units
 * @returns why it was refused, or null
 */
function retreat(
  game: Game,
  player: number,
  ids: readonly number[],
): Refusal | null {
  const units = own(game, player, ids);
  const homes = game.buildings.filter(
    (b) => b.owner === player && b.kind === "townCenter",
  );
  let refusal: Refusal | null = null;
  if (units.length === 0 || homes.length === 0) {
    refusal = units.length === 0 ? "noUnits" : "building";
  } else {
    for (const unit of units) {
      const home = homes.reduce((best, b) =>
        Math.hypot(b.x - unit.x, b.y - unit.y) <
        Math.hypot(best.x - unit.x, best.y - unit.y)
          ? b
          : best,
      );
      const n = game.map.n;
      const tile = nearestFree(
        game,
        home.x + home.w / 2,
        home.y + home.h + 1,
        "land",
        player,
      );
      const x = tile >= 0 ? (tile % n) + 1 / 2 : home.x;
      const y = tile >= 0 ? Math.floor(tile / n) + 1 / 2 : home.y + home.h;
      unit.order = { type: "move", x, y, attack: false };
      unit.resume = null;
      unit.stance = unit.stance === "aggressive" ? "defensive" : unit.stance;
    }
  }
  return refusal;
}

/**
 * Deletes own units and buildings; an unfinished site is refunded for the
 * part not yet built.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - units and buildings
 * @returns why it was refused, or null
 */
function remove(
  game: Game,
  player: number,
  ids: readonly number[],
): Refusal | null {
  let any = false;
  for (const id of ids) {
    const unit = unitById(game, id);
    const building = buildingById(game, id);
    if (unit !== undefined && unit.owner === player) {
      unit.hp = 0;
      emit(game, {
        type: "died",
        kind: unit.kind,
        owner: unit.owner,
        x: unit.x,
        y: unit.y,
        fx: unit.fx,
        fy: unit.fy,
      });
      any = true;
    } else if (building !== undefined && building.owner === player) {
      if (!building.complete) {
        refund(
          game.players[player],
          buildingCost(game.players[player], building.kind),
          1 - building.progress,
        );
      }
      for (const item of building.queue) {
        refund(game.players[player], item.paid, 1);
      }
      building.queue = [];
      removeBuilding(game, building, true);
      any = true;
    }
  }
  return any ? null : "noUnits";
}

/**
 * Sends land units onto a ship or into a siege tower.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the units
 * @param carrierId - the carrier
 * @returns why it was refused, or null
 */
function board(
  game: Game,
  player: number,
  ids: readonly number[],
  carrierId: number,
): Refusal | null {
  const carrier = unitById(game, carrierId);
  let refusal: Refusal | null = null;
  if (
    carrier === undefined ||
    carrier.owner !== player ||
    UNITS[carrier.kind].capacity === 0
  ) {
    refusal = "noTarget";
  } else {
    const tower = carrier.kind === "siegeTower";
    const riders = own(game, player, ids).filter((u) => {
      const info = UNITS[u.kind];
      return (
        info.pass !== "water" &&
        u.id !== carrierId &&
        (!tower ||
          info.tags.includes("infantry") ||
          info.tags.includes("archer")) &&
        info.capacity === 0 &&
        !info.tags.includes("siege")
      );
    });
    if (riders.length === 0) {
      refusal = "noUnits";
    } else if (carrier.cargo.length >= UNITS[carrier.kind].capacity) {
      refusal = "full";
    } else {
      for (const unit of riders) {
        unit.order = { type: "board", carrier: carrierId };
        unit.resume = null;
      }
      // A ship comes to the shore by the riders to pick them up.
      if (
        UNITS[carrier.kind].pass === "water" &&
        carrier.order.type === "idle"
      ) {
        const cx = riders.reduce((sum, u) => sum + u.x, 0) / riders.length;
        const cy = riders.reduce((sum, u) => sum + u.y, 0) / riders.length;
        const tile = nearestFree(game, cx, cy, "water", player);
        const n = game.map.n;
        if (tile >= 0) {
          carrier.order = {
            type: "move",
            x: (tile % n) + 1 / 2,
            y: Math.floor(tile / n) + 1 / 2,
            attack: false,
          };
        }
      }
    }
  }
  return refusal;
}

/**
 * Starts trade ships on a route from their nearest own harbour.
 *
 * @param game - the game
 * @param player - the commanding player
 * @param ids - the ships
 * @param harbourId - the far harbour (own or a partner's)
 * @returns why it was refused, or null
 */
function trade(
  game: Game,
  player: number,
  ids: readonly number[],
  harbourId: number,
): Refusal | null {
  const away = buildingById(game, harbourId);
  const ships = own(game, player, ids).filter((u) => u.kind === "tradeShip");
  let refusal: Refusal | null = null;
  if (
    away === undefined ||
    away.kind !== "harbour" ||
    !away.complete ||
    isEnemy(game, player, away.owner)
  ) {
    refusal = "noHarbour";
  } else if (ships.length === 0) {
    refusal = "noUnits";
  } else {
    for (const ship of ships) {
      let home = null as ReturnType<typeof buildingById> | null;
      let best = Infinity;
      for (const b of game.buildings) {
        if (
          b.owner === player &&
          b.kind === "harbour" &&
          b.complete &&
          b.id !== away.id
        ) {
          const d = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (d < best) {
            best = d;
            home = b;
          }
        }
      }
      if (home === null || home === undefined) {
        refusal = "noHarbour";
      } else {
        ship.order = {
          type: "trade",
          home: home.id,
          away: away.id,
          outbound: true,
        };
      }
    }
  }
  return refusal;
}

/**
 * Sends resources to another player.
 *
 * @param game - the game
 * @param player - the giver
 * @param other - the receiver
 * @param res - what
 * @param amount - how much
 * @returns why it was refused, or null
 */
function tribute(
  game: Game,
  player: number,
  other: number,
  res: ResourceKind,
  amount: number,
): Refusal | null {
  const giver = game.players[player];
  const taker = game.players[other];
  let refusal: Refusal | null = null;
  if (taker === undefined || taker.defeated || other === player) {
    refusal = "noTarget";
  } else if (giver.res[res] < amount || amount <= 0) {
    refusal = res;
  } else {
    giver.res[res] -= amount;
    taker.res[res] += amount;
  }
  return refusal;
}

/** Largest player count of any map, for checks of player ids. */
export const PLAYER_LIMIT = MAX_PLAYERS.large;

/** Building kinds with a production queue, for the screens. */
export const PRODUCERS = Object.values(BUILDINGS)
  .filter((info) => info.trains.length > 0)
  .map((info) => info.kind);
