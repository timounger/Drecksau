/**
 * Central numbers of every building: size, hit points, cost, build time,
 * the age it needs, housing, drop sites, sight, arrows and what it trains.
 *
 * @module
 */
import type {
  AgeIndex,
  BuildingKind,
  Cost,
  ResourceKind,
  UnitKind,
} from "../types";

/** All numbers of one building kind. */
export type BuildingInfo = {
  readonly kind: BuildingKind;
  /** Footprint in tiles. */
  readonly size: number;
  readonly hp: number;
  readonly cost: Cost;
  /** Seconds for one builder. */
  readonly time: number;
  readonly age: AgeIndex;
  /** Buildings the player must own complete before this one. */
  readonly requires: readonly BuildingKind[];
  /** Population room it gives. */
  readonly pop: number;
  /** Resources villagers may bring here. */
  readonly drop: readonly ResourceKind[];
  readonly sight: number;
  /** Arrows per volley, 0 for none. */
  readonly arrows: number;
  readonly attack: number;
  readonly range: number;
  /** Seconds between volleys. */
  readonly reload: number;
  readonly meleeArmor: number;
  readonly pierceArmor: number;
  /** Units trained here. */
  readonly trains: readonly UnitKind[];
  /** Walkers may cross it (farms). */
  readonly walkable: boolean;
  /** Must touch water (harbour). */
  readonly shore: boolean;
  /** Most a player may own, 0 for any number. */
  readonly limit: number;
  /** Category for the build menu. */
  readonly group: "economy" | "military" | "culture";
  /** Counts as a fortification (walls, towers, castle) for bonuses. */
  readonly fort: boolean;
};

/** Defaults shared by most buildings. */
const BASE = {
  requires: [],
  pop: 0,
  drop: [],
  sight: 4,
  arrows: 0,
  attack: 0,
  range: 0,
  reload: 2,
  meleeArmor: 1,
  pierceArmor: 6,
  trains: [],
  walkable: false,
  shore: false,
  limit: 0,
  fort: false,
} as const;

/** Every building kind. */
export const BUILDINGS: Readonly<Record<BuildingKind, BuildingInfo>> = {
  townCenter: {
    ...BASE,
    kind: "townCenter",
    size: 4,
    hp: 2400,
    cost: { wood: 275, stone: 100 },
    time: 150,
    age: 1,
    pop: 10,
    drop: ["food", "wood", "gold", "stone"],
    sight: 10,
    arrows: 1,
    attack: 5,
    range: 7,
    reload: 2,
    meleeArmor: 3,
    pierceArmor: 6,
    trains: ["villager"],
    group: "economy",
  },
  house: {
    ...BASE,
    kind: "house",
    size: 2,
    hp: 550,
    cost: { wood: 30 },
    time: 22,
    age: 0,
    pop: 5,
    group: "economy",
  },
  lumberCamp: {
    ...BASE,
    kind: "lumberCamp",
    size: 2,
    hp: 600,
    cost: { wood: 100 },
    time: 30,
    age: 0,
    drop: ["wood"],
    group: "economy",
  },
  storehouse: {
    ...BASE,
    kind: "storehouse",
    size: 2,
    hp: 600,
    cost: { wood: 100 },
    time: 30,
    age: 0,
    drop: ["gold", "stone"],
    group: "economy",
  },
  mill: {
    ...BASE,
    kind: "mill",
    size: 2,
    hp: 600,
    cost: { wood: 100 },
    time: 30,
    age: 0,
    drop: ["food"],
    group: "economy",
  },
  farm: {
    ...BASE,
    kind: "farm",
    size: 3,
    hp: 400,
    cost: { wood: 60 },
    time: 14,
    age: 0,
    requires: ["mill"],
    walkable: true,
    pierceArmor: 0,
    group: "economy",
  },
  market: {
    ...BASE,
    kind: "market",
    size: 3,
    hp: 1500,
    cost: { wood: 175 },
    time: 50,
    age: 1,
    requires: ["mill"],
    group: "economy",
  },
  harbour: {
    ...BASE,
    kind: "harbour",
    size: 3,
    hp: 1800,
    cost: { wood: 150 },
    time: 35,
    age: 0,
    drop: ["food", "wood", "gold", "stone"],
    trains: [
      "fishingBoat",
      "tradeShip",
      "transportShip",
      "warGalley",
      "heavyWarship",
    ],
    shore: true,
    sight: 6,
    group: "economy",
  },
  blacksmith: {
    ...BASE,
    kind: "blacksmith",
    size: 3,
    hp: 1500,
    cost: { wood: 150 },
    time: 40,
    age: 1,
    group: "economy",
  },
  barracks: {
    ...BASE,
    kind: "barracks",
    size: 3,
    hp: 1500,
    cost: { wood: 175 },
    time: 40,
    age: 0,
    trains: [
      "militia",
      "swordsman",
      "heavyInfantry",
      "spearman",
      "pikeman",
      "stormAxe",
    ],
    group: "military",
  },
  archeryRange: {
    ...BASE,
    kind: "archeryRange",
    size: 3,
    hp: 1500,
    cost: { wood: 175 },
    time: 40,
    age: 1,
    requires: ["barracks"],
    trains: ["archer", "crossbowman", "eliteArcher"],
    group: "military",
  },
  stable: {
    ...BASE,
    kind: "stable",
    size: 3,
    hp: 1500,
    cost: { wood: 175 },
    time: 40,
    age: 1,
    requires: ["barracks"],
    trains: [
      "scout",
      "lightCavalry",
      "eliteCavalry",
      "knight",
      "heavyCavalry",
      "steppeRider",
      "duneRider",
      "bannerKnight",
    ],
    group: "military",
  },
  siegeWorkshop: {
    ...BASE,
    kind: "siegeWorkshop",
    size: 3,
    hp: 1500,
    cost: { wood: 200 },
    time: 45,
    age: 2,
    requires: ["blacksmith"],
    trains: ["ram", "catapult", "siegeTower", "ballista"],
    group: "military",
  },
  castle: {
    ...BASE,
    kind: "castle",
    size: 4,
    hp: 4800,
    cost: { stone: 650 },
    time: 180,
    age: 2,
    pop: 10,
    sight: 11,
    arrows: 3,
    attack: 7,
    range: 8,
    reload: 2,
    meleeArmor: 8,
    pierceArmor: 10,
    trains: ["trebuchet"],
    group: "military",
    fort: true,
  },
  tower: {
    ...BASE,
    kind: "tower",
    size: 1,
    hp: 1000,
    cost: { wood: 25, stone: 125 },
    time: 60,
    age: 1,
    sight: 9,
    arrows: 1,
    attack: 5,
    range: 7,
    reload: 2,
    meleeArmor: 1,
    pierceArmor: 7,
    group: "military",
    fort: true,
  },
  outpost: {
    ...BASE,
    kind: "outpost",
    size: 1,
    hp: 300,
    cost: { wood: 25, stone: 10 },
    time: 12,
    age: 0,
    sight: 11,
    group: "military",
  },
  wall: {
    ...BASE,
    kind: "wall",
    size: 1,
    hp: 900,
    cost: { stone: 5 },
    time: 6,
    age: 1,
    sight: 2,
    meleeArmor: 6,
    pierceArmor: 10,
    group: "military",
    fort: true,
  },
  gate: {
    ...BASE,
    kind: "gate",
    size: 1,
    hp: 1300,
    cost: { stone: 30 },
    time: 18,
    age: 1,
    sight: 3,
    meleeArmor: 6,
    pierceArmor: 10,
    group: "military",
    fort: true,
  },
  monastery: {
    ...BASE,
    kind: "monastery",
    size: 3,
    hp: 2000,
    cost: { wood: 175 },
    time: 45,
    age: 2,
    trains: ["monk"],
    group: "culture",
  },
  shrine: {
    ...BASE,
    kind: "shrine",
    size: 2,
    hp: 800,
    cost: { wood: 50, stone: 100 },
    time: 30,
    age: 1,
    sight: 5,
    group: "culture",
  },
  monument: {
    ...BASE,
    kind: "monument",
    size: 5,
    hp: 5000,
    cost: { wood: 1000, gold: 1000, stone: 1000 },
    time: 300,
    age: 3,
    sight: 8,
    meleeArmor: 6,
    pierceArmor: 10,
    limit: 1,
    group: "culture",
  },
  university: {
    ...BASE,
    kind: "university",
    size: 3,
    hp: 2000,
    cost: { wood: 200 },
    time: 50,
    age: 2,
    requires: ["blacksmith"],
    group: "culture",
  },
};

/** Every building kind in the build menu order. */
export const BUILDING_KINDS = Object.keys(BUILDINGS) as BuildingKind[];

/** Most items in one production queue. */
export const QUEUE_MAX = 5;

/** Free tiles kept between a building and a new one (none for walls). */
export const BUILD_GAP = 0;
