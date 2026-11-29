/**
 * Central numbers of the world: the fixed step, terrain properties,
 * resources and gathering, the ages, map sizes and the start of a game.
 *
 * @module
 */
import type {
  AgeIndex,
  Amounts,
  BuildingKind,
  Cost,
  MapSize,
  NodeKind,
  ResourceKind,
  ResourceLevel,
  TerrainKind,
} from "../types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- central game
   configuration: every balance number of the world lives in this table */

/** Seconds per simulation step. */
export const TICK = 0.1;

/** Steps per second. */
export const TICKS_PER_SECOND = 10;

/** Save format version. */
export const SAVE_VERSION = 1;

/** The resources in their display order. */
export const RESOURCES: readonly ResourceKind[] = [
  "food",
  "wood",
  "gold",
  "stone",
];

/** Properties of one ground type. */
export type TerrainInfo = {
  readonly kind: TerrainKind;
  /** Land units can walk here. */
  readonly walk: boolean;
  /** Ships can sail here. */
  readonly sail: boolean;
  /** Buildings can stand here. */
  readonly build: boolean;
  /** Speed factor for walkers, 1 is normal. */
  readonly speed: number;
  /** Path cost factor for the search. */
  readonly cost: number;
  /** Raised ground: ranged units here hit harder. */
  readonly high: boolean;
  /** Farms here yield more food. */
  readonly fertile: boolean;
  /** Ground colour for the map and minimap. */
  readonly color: number;
};

/** The ground types, indexed by the terrain byte. */
export const TERRAINS: readonly TerrainInfo[] = [
  {
    kind: "grass",
    walk: true,
    sail: false,
    build: true,
    speed: 1,
    cost: 1,
    high: false,
    fertile: false,
    color: 0x6f9a45,
  },
  {
    kind: "fertile",
    walk: true,
    sail: false,
    build: true,
    speed: 1,
    cost: 1,
    high: false,
    fertile: true,
    color: 0x87a64a,
  },
  {
    kind: "forest",
    walk: true,
    sail: false,
    build: true,
    speed: 0.9,
    cost: 1.2,
    high: false,
    fertile: false,
    color: 0x4b6f30,
  },
  {
    kind: "hills",
    walk: true,
    sail: false,
    build: true,
    speed: 0.8,
    cost: 1.4,
    high: true,
    fertile: false,
    color: 0x8d8a55,
  },
  {
    kind: "mountain",
    walk: false,
    sail: false,
    build: false,
    speed: 0,
    cost: 99,
    high: true,
    fertile: false,
    color: 0x7c766e,
  },
  {
    kind: "sand",
    walk: true,
    sail: false,
    build: true,
    speed: 0.9,
    cost: 1.1,
    high: false,
    fertile: false,
    color: 0xd8c084,
  },
  {
    kind: "coast",
    walk: true,
    sail: false,
    build: true,
    speed: 1,
    cost: 1,
    high: false,
    fertile: false,
    color: 0xe2d4a0,
  },
  {
    kind: "snow",
    walk: true,
    sail: false,
    build: true,
    speed: 0.8,
    cost: 1.3,
    high: false,
    fertile: false,
    color: 0xe8eef0,
  },
  {
    kind: "swamp",
    walk: true,
    sail: false,
    build: false,
    speed: 0.6,
    cost: 2,
    high: false,
    fertile: false,
    color: 0x55674a,
  },
  {
    kind: "shallows",
    walk: true,
    sail: true,
    build: false,
    speed: 0.6,
    cost: 2,
    high: false,
    fertile: false,
    color: 0x6fa7b5,
  },
  {
    kind: "water",
    walk: false,
    sail: true,
    build: false,
    speed: 0,
    cost: 99,
    high: false,
    fertile: false,
    color: 0x3c7aa0,
  },
  {
    kind: "deep",
    walk: false,
    sail: true,
    build: false,
    speed: 0,
    cost: 99,
    high: false,
    fertile: false,
    color: 0x295c84,
  },
];

/** Terrain index by kind. */
export const TERRAIN_INDEX: Readonly<Record<TerrainKind, number>> = {
  grass: 0,
  fertile: 1,
  forest: 2,
  hills: 3,
  mountain: 4,
  sand: 5,
  coast: 6,
  snow: 7,
  swamp: 8,
  shallows: 9,
  water: 10,
  deep: 11,
};

/** Edge length of the map in tiles, by size. */
export const MAP_TILES: Readonly<Record<MapSize, number>> = {
  small: 96,
  medium: 128,
  large: 160,
};

/** Largest number of players per map size. */
export const MAX_PLAYERS: Readonly<Record<MapSize, number>> = {
  small: 4,
  medium: 6,
  large: 8,
};

/** Factor on the amount of resources on the map. */
export const RESOURCE_FACTOR: Readonly<Record<ResourceLevel, number>> = {
  low: 0.6,
  normal: 1,
  high: 1.6,
};

/** What a resource node holds when it appears. */
export const NODE_AMOUNT: Readonly<Record<NodeKind, number>> = {
  tree: 100,
  gold: 400,
  stone: 350,
  berries: 125,
  fish: 225,
  carcass: 140,
  ruin: 200,
};

/** Which resource a node gives. */
export const NODE_RESOURCE: Readonly<Record<NodeKind, ResourceKind>> = {
  tree: "wood",
  gold: "gold",
  stone: "stone",
  berries: "food",
  fish: "food",
  carcass: "food",
  ruin: "stone",
};

/** Whether a node blocks its tile for walkers. */
export const NODE_BLOCKS: Readonly<Record<NodeKind, boolean>> = {
  tree: true,
  gold: true,
  stone: true,
  berries: true,
  fish: false,
  carcass: false,
  ruin: true,
};

/** Base gathering rate per second by node kind (farms below). */
export const GATHER_RATE: Readonly<Record<NodeKind, number>> = {
  tree: 0.72,
  gold: 0.56,
  stone: 0.52,
  berries: 0.55,
  fish: 0.62,
  carcass: 0.8,
  ruin: 0.56,
};

/** Base rate of a farmer, food per second. */
export const FARM_RATE = 0.5;

/** How much a villager carries before walking back. */
export const CARRY = 10;

/** How much a fishing boat carries. */
export const BOAT_CARRY = 20;

/** Food on a new farm. */
export const FARM_FOOD = 250;

/** Factor on farm food on fertile ground. */
export const FERTILE_FACTOR = 1.3;

/** Wood to sow a used-up farm again. */
export const RESEED_COST: Cost = { wood: 60 };

/**
 * Total build speed of n builders, as a factor of one builder.
 * Each extra builder helps less than the one before.
 */
export const BUILDER_POWER: readonly number[] = [
  0, 1, 1.7, 2.3, 2.8, 3.2, 3.55, 3.85, 4.1, 4.3, 4.45,
];

/** Share of the build cost a full repair from almost nothing costs. */
export const REPAIR_COST_SHARE = 0.4;

/** Repair is this much faster than building. */
export const REPAIR_SPEED = 2;

/** One age. */
export type AgeInfo = {
  readonly index: AgeIndex;
  /** What advancing to this age costs. */
  readonly cost: Cost;
  /** Seconds the town centre researches it. */
  readonly time: number;
  /** Buildings of the previous age the player needs, how many of them. */
  readonly needs: number;
  /** Which buildings count for {@link AgeInfo.needs}. */
  readonly counts: readonly BuildingKind[];
};

/** The four ages. */
export const AGES: readonly AgeInfo[] = [
  { index: 0, cost: {}, time: 0, needs: 0, counts: [] },
  {
    index: 1,
    cost: { food: 400 },
    time: 45,
    needs: 2,
    counts: [
      "barracks",
      "lumberCamp",
      "storehouse",
      "mill",
      "harbour",
      "outpost",
    ],
  },
  {
    index: 2,
    cost: { food: 700, gold: 200 },
    time: 65,
    needs: 2,
    counts: [
      "market",
      "blacksmith",
      "archeryRange",
      "stable",
      "shrine",
      "tower",
    ],
  },
  {
    index: 3,
    cost: { food: 1000, gold: 750 },
    time: 85,
    needs: 2,
    counts: ["castle", "monastery", "university", "siegeWorkshop"],
  },
];

/** What every player starts with. */
export const START_RES: Amounts = {
  food: 300,
  wood: 250,
  gold: 100,
  stone: 200,
};

/** Villagers at the start. */
export const START_VILLAGERS = 4;

/** Hard population limit. */
export const POP_MAX = 200;

/** Market: what one trade moves, the fee, and how prices move. */
export const MARKET_LOT = 100;
export const MARKET_START_PRICE = 100;
export const MARKET_STEP = 4;
export const MARKET_MIN = 25;
export const MARKET_MAX = 300;
export const MARKET_FEE = 0.3;
/** Prices drift back to the start by this many gold per minute. */
export const MARKET_DRIFT = 6;

/** Gold a trade ship earns per tile between the harbours. */
export const TRADE_GOLD_PER_TILE = 0.9;

/** Bonus factor on trade with a partner under a trade agreement. */
export const AGREEMENT_BONUS = 1.25;

/** Gold per second a relic in a monastery gives. */
export const RELIC_GOLD = 0.5;

/** Hit points per second a shrine heals own units near it. */
export const SHRINE_HEAL = 1;
export const SHRINE_RANGE = 5;

/** Victory hold times offered in the setup, seconds. */
export const HOLD_CHOICES: readonly number[] = [120, 300, 600];

/** Radius around a control point in which units capture it. */
export const POINT_RADIUS = 3;

/** Seconds a point takes to capture. */
export const POINT_CAPTURE = 8;

/* eslint-enable @typescript-eslint/no-magic-numbers */
