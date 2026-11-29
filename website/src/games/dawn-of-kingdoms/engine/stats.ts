/**
 * The numbers a player's units and buildings really have: the central
 * config with the civilisation's bonuses and every researched technology
 * applied.
 *
 * @module
 * @remarks
 * Worked out once per player and change (see `Player.modVersion`) and
 * then read by every system, so a technology takes effect everywhere at
 * once and costs nothing per step.
 */
import { BUILDINGS, type BuildingInfo } from "./config/buildings";
import { CIVS } from "./config/civs";
import {
  TECHS,
  type BuildingSelector,
  type Effect,
  type UnitSelector,
} from "./config/techs";
import { UNITS, type UnitInfo } from "./config/units";
import { CARRY, FARM_FOOD, MARKET_FEE, RESOURCES } from "./config/world";
import type {
  BuildingKind,
  Cost,
  Game,
  Player,
  ResourceKind,
  UnitKind,
} from "./types";

/** The numbers of one player, all effects applied. */
export type Mods = {
  readonly version: number;
  readonly units: Readonly<Record<UnitKind, UnitInfo>>;
  readonly buildings: Readonly<Record<BuildingKind, BuildingInfo>>;
  readonly gather: Readonly<Record<ResourceKind, number>>;
  readonly carry: number;
  readonly farmFood: number;
  readonly buildSpeed: Readonly<Record<BuildingKind, number>>;
  readonly popCap: number;
  readonly researchSpeed: number;
  readonly trainSpeed: Readonly<Record<UnitKind, number>>;
  readonly unitCost: Readonly<Record<UnitKind, number>>;
  readonly buildingCost: Readonly<Record<BuildingKind, number>>;
  readonly marketFee: number;
  readonly trade: number;
  readonly relicGold: number;
  readonly tracking: boolean;
  /** Kind a unit kind has become through upgrades. */
  readonly upgraded: Readonly<Partial<Record<UnitKind, UnitKind>>>;
};

/** The mods of each player, by game. */
const MODS = new WeakMap<Player, Mods>();

/**
 * The numbers of a player.
 *
 * @param player - the player
 * @returns its mods, worked out again if technologies changed
 */
export function modsOf(player: Player): Mods {
  let mods = MODS.get(player);
  if (mods === undefined || mods.version !== player.modVersion) {
    mods = computeMods(player);
    MODS.set(player, mods);
  }
  return mods;
}

/**
 * The numbers of a unit for its owner (gaia uses the plain table).
 *
 * @param game - the game
 * @param owner - the owning player, -1 for gaia
 * @param kind - the unit kind
 * @returns the numbers
 */
export function unitStats(game: Game, owner: number, kind: UnitKind): UnitInfo {
  const player = game.players[owner];
  return player === undefined ? UNITS[kind] : modsOf(player).units[kind];
}

/**
 * The numbers of a building for its owner.
 *
 * @param game - the game
 * @param owner - the owning player
 * @param kind - the building kind
 * @returns the numbers
 */
export function buildingStats(
  game: Game,
  owner: number,
  kind: BuildingKind,
): BuildingInfo {
  const player = game.players[owner];
  return player === undefined
    ? BUILDINGS[kind]
    : modsOf(player).buildings[kind];
}

/**
 * What a unit costs a player.
 *
 * @param player - the player
 * @param kind - the unit kind
 * @returns the price
 */
export function unitCost(player: Player, kind: UnitKind): Cost {
  const mods = modsOf(player);
  return scaleCost(UNITS[kind].cost, mods.unitCost[kind]);
}

/**
 * What a building costs a player.
 *
 * @param player - the player
 * @param kind - the building kind
 * @returns the price
 */
export function buildingCost(player: Player, kind: BuildingKind): Cost {
  const mods = modsOf(player);
  return scaleCost(BUILDINGS[kind].cost, mods.buildingCost[kind]);
}

/**
 * A price times a factor, rounded.
 *
 * @param cost - the price
 * @param factor - the factor
 * @returns the new price
 */
export function scaleCost(cost: Cost, factor: number): Cost {
  const result: Cost = {};
  for (const res of RESOURCES) {
    const amount = cost[res];
    if (amount !== undefined) {
      result[res] = Math.round(amount * factor);
    }
  }
  return result;
}

/**
 * Whether a unit kind matches a selector.
 *
 * @param kind - the unit kind
 * @param selector - kinds or tags
 * @returns true when it matches
 */
export function unitMatches(kind: UnitKind, selector: UnitSelector): boolean {
  const info = UNITS[kind];
  const byKind = selector.kinds?.includes(kind) ?? false;
  const byTag = selector.tags?.some((tag) => info.tags.includes(tag)) ?? false;
  return byKind || byTag;
}

/**
 * Whether a building kind matches a selector (an empty one matches all).
 *
 * @param kind - the building kind
 * @param selector - kinds, forts or nothing for all
 * @returns true when it matches
 */
export function buildingMatches(
  kind: BuildingKind,
  selector: BuildingSelector,
): boolean {
  let result: boolean;
  if (selector.kinds !== undefined) {
    result = selector.kinds.includes(kind);
  } else if (selector.forts === true) {
    result = BUILDINGS[kind].fort;
  } else {
    result = true;
  }
  return result;
}

/**
 * The effects that apply to a player: civilisation first, then techs.
 *
 * @param player - the player
 * @returns the effects in order
 */
export function effectsOf(player: Player): Effect[] {
  const effects: Effect[] = [...CIVS[player.civ].effects];
  for (const id of player.techs) {
    const tech = TECHS[id];
    if (tech !== undefined) {
      effects.push(...tech.effects);
    }
  }
  return effects;
}

/**
 * Works out a player's numbers from scratch.
 *
 * @param player - the player
 * @returns the mods
 */
function computeMods(player: Player): Mods {
  const units = Object.fromEntries(
    Object.entries(UNITS).map(([kind, info]) => [kind, { ...info }]),
  ) as Record<UnitKind, { -readonly [K in keyof UnitInfo]: UnitInfo[K] }>;
  const buildings = Object.fromEntries(
    Object.entries(BUILDINGS).map(([kind, info]) => [kind, { ...info }]),
  ) as Record<
    BuildingKind,
    { -readonly [K in keyof BuildingInfo]: BuildingInfo[K] }
  >;
  const gather: Record<ResourceKind, number> = {
    food: 1,
    wood: 1,
    gold: 1,
    stone: 1,
  };
  const buildSpeed = perKind(BUILDINGS, 1);
  const trainSpeed = perKind(UNITS, 1);
  const unitCostMul = perKind(UNITS, 1);
  const buildingCostMul = perKind(BUILDINGS, 1);
  const upgraded: Partial<Record<UnitKind, UnitKind>> = {};
  let carry = CARRY;
  let farmFood = FARM_FOOD;
  let popCap = 0;
  let researchSpeed = 1;
  let marketFee = MARKET_FEE;
  let trade = 1;
  let relicGold = 1;
  let tracking = false;
  for (const effect of effectsOf(player)) {
    switch (effect.type) {
      case "unit":
        for (const kind of Object.keys(units) as UnitKind[]) {
          if (unitMatches(kind, effect.units)) {
            const stats = units[kind];
            stats[effect.stat] =
              stats[effect.stat] * (effect.mul ?? 1) + (effect.add ?? 0);
          }
        }
        break;
      case "building":
        for (const kind of Object.keys(buildings) as BuildingKind[]) {
          if (buildingMatches(kind, effect.buildings)) {
            const stats = buildings[kind];
            stats[effect.stat] =
              stats[effect.stat] * (effect.mul ?? 1) + (effect.add ?? 0);
          }
        }
        break;
      case "gather":
        gather[effect.res] *= effect.mul;
        break;
      case "carry":
        carry += effect.add;
        break;
      case "farmFood":
        farmFood += effect.add;
        break;
      case "buildSpeed":
        for (const kind of Object.keys(buildSpeed) as BuildingKind[]) {
          if (buildingMatches(kind, effect.buildings)) {
            buildSpeed[kind] *= effect.mul;
          }
        }
        break;
      case "popCap":
        popCap += effect.add;
        break;
      case "researchSpeed":
        researchSpeed *= effect.mul;
        break;
      case "trainSpeed":
        for (const kind of Object.keys(trainSpeed) as UnitKind[]) {
          if (unitMatches(kind, effect.units)) {
            trainSpeed[kind] *= effect.mul;
          }
        }
        break;
      case "unitCost":
        for (const kind of Object.keys(unitCostMul) as UnitKind[]) {
          if (unitMatches(kind, effect.units)) {
            unitCostMul[kind] *= effect.mul;
          }
        }
        break;
      case "buildingCost":
        for (const kind of Object.keys(buildingCostMul) as BuildingKind[]) {
          if (buildingMatches(kind, effect.buildings)) {
            buildingCostMul[kind] *= effect.mul;
          }
        }
        break;
      case "marketFee":
        marketFee = Math.min(marketFee, effect.fee);
        break;
      case "trade":
        trade *= effect.mul;
        break;
      case "relicGold":
        relicGold *= effect.mul;
        break;
      case "tracking":
        tracking = true;
        break;
      case "upgrade":
        upgraded[effect.from] = effect.to;
        for (const [from, to] of Object.entries(upgraded)) {
          if (to === effect.from) {
            upgraded[from as UnitKind] = effect.to;
          }
        }
        break;
    }
  }
  for (const stats of Object.values(buildings)) {
    stats.hp = Math.round(stats.hp);
  }
  return {
    version: player.modVersion,
    units,
    buildings,
    gather,
    carry,
    farmFood,
    buildSpeed,
    popCap,
    researchSpeed,
    trainSpeed,
    unitCost: unitCostMul,
    buildingCost: buildingCostMul,
    marketFee,
    trade,
    relicGold,
    tracking,
    upgraded,
  };
}

/**
 * A record of one value for every key of a table.
 *
 * @param table - the table whose keys to use
 * @param value - the value
 * @returns the record
 */
function perKind<K extends string>(
  table: Readonly<Record<K, unknown>>,
  value: number,
): Record<K, number> {
  return Object.fromEntries(
    Object.keys(table).map((key) => [key, value]),
  ) as Record<K, number>;
}
