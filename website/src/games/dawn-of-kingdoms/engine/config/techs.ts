/**
 * Central table of technologies and the effects they and the
 * civilisations' bonuses have.
 *
 * @module
 * @remarks
 * Every technology has at least one {@link Effect}; `stats.ts` turns a
 * player's technologies and civilisation into the numbers every system
 * reads, so an effect works the moment it is researched - on units
 * already standing too.
 */
import type {
  AgeIndex,
  BuildingKind,
  Cost,
  ResourceKind,
  UnitKind,
  UnitTag,
} from "../types";

/** The unit numbers an effect can change. */
export type UnitStat =
  | "hp"
  | "attack"
  | "meleeArmor"
  | "pierceArmor"
  | "speed"
  | "range"
  | "sight"
  | "reload"
  | "regen"
  | "heal";

/** The building numbers an effect can change. */
export type BuildingStat =
  "hp" | "attack" | "range" | "sight" | "meleeArmor" | "pierceArmor" | "arrows";

/** Which units an effect is for: listed kinds or any with one of the tags. */
export type UnitSelector = {
  readonly kinds?: readonly UnitKind[];
  readonly tags?: readonly UnitTag[];
};

/** Which buildings an effect is for: listed kinds, forts, or all. */
export type BuildingSelector = {
  readonly kinds?: readonly BuildingKind[];
  readonly forts?: boolean;
};

/** One thing a technology or bonus does. */
export type Effect =
  | {
      readonly type: "unit";
      readonly units: UnitSelector;
      readonly stat: UnitStat;
      readonly add?: number;
      readonly mul?: number;
    }
  | {
      readonly type: "building";
      readonly buildings: BuildingSelector;
      readonly stat: BuildingStat;
      readonly add?: number;
      readonly mul?: number;
    }
  | {
      readonly type: "gather";
      readonly res: ResourceKind;
      readonly mul: number;
    }
  | { readonly type: "carry"; readonly add: number }
  | { readonly type: "farmFood"; readonly add: number }
  | {
      readonly type: "buildSpeed";
      readonly buildings: BuildingSelector;
      readonly mul: number;
    }
  | { readonly type: "popCap"; readonly add: number }
  | { readonly type: "researchSpeed"; readonly mul: number }
  | {
      readonly type: "trainSpeed";
      readonly units: UnitSelector;
      readonly mul: number;
    }
  | {
      readonly type: "unitCost";
      readonly units: UnitSelector;
      readonly mul: number;
    }
  | {
      readonly type: "buildingCost";
      readonly buildings: BuildingSelector;
      readonly mul: number;
    }
  | { readonly type: "marketFee"; readonly fee: number }
  | { readonly type: "trade"; readonly mul: number }
  | { readonly type: "relicGold"; readonly mul: number }
  | { readonly type: "tracking" }
  | {
      readonly type: "upgrade";
      readonly from: UnitKind;
      readonly to: UnitKind;
    };

/** One technology. */
export type TechInfo = {
  readonly id: string;
  readonly at: BuildingKind;
  readonly age: AgeIndex;
  readonly cost: Cost;
  /** Seconds to research. */
  readonly time: number;
  /** Technologies needed first. */
  readonly requires: readonly string[];
  /** Only this civilisation researches it. */
  readonly civ: string | null;
  readonly kind: "economy" | "military" | "civil";
  readonly effects: readonly Effect[];
};

/** Infantry, cavalry and both, as selectors. */
const INFANTRY: UnitSelector = { tags: ["infantry"] };
const CAVALRY: UnitSelector = { tags: ["cavalry"] };
const MELEE: UnitSelector = {
  kinds: [
    "militia",
    "swordsman",
    "heavyInfantry",
    "spearman",
    "pikeman",
    "scout",
    "lightCavalry",
    "eliteCavalry",
    "knight",
    "heavyCavalry",
    "stormAxe",
    "duneRider",
    "bannerKnight",
  ],
};
const ARCHERS: UnitSelector = { tags: ["archer"] };
const VILLAGERS: UnitSelector = { tags: ["villager"] };
const SIEGE: UnitSelector = { tags: ["siege"] };
const SHIPS: UnitSelector = { tags: ["ship"] };
const TOWERS: BuildingSelector = { kinds: ["tower", "castle", "townCenter"] };

/** A technology with the common defaults. */
type TechRow = Omit<TechInfo, "requires" | "civ"> &
  Partial<Pick<TechInfo, "requires" | "civ">>;

/** Every technology, before defaults. */
const ROWS: readonly TechRow[] = [
  // Town centre
  {
    id: "loom",
    at: "townCenter",
    age: 0,
    cost: { gold: 50 },
    time: 20,
    kind: "economy",
    effects: [
      { type: "unit", units: VILLAGERS, stat: "hp", add: 15 },
      { type: "unit", units: VILLAGERS, stat: "meleeArmor", add: 1 },
      { type: "unit", units: VILLAGERS, stat: "pierceArmor", add: 2 },
    ],
  },
  {
    id: "basket",
    at: "townCenter",
    age: 1,
    cost: { food: 150, wood: 50 },
    time: 35,
    kind: "economy",
    effects: [
      { type: "carry", add: 3 },
      { type: "unit", units: VILLAGERS, stat: "speed", mul: 1.1 },
    ],
  },
  {
    id: "handcart",
    at: "townCenter",
    age: 2,
    cost: { food: 300, wood: 200 },
    time: 50,
    requires: ["basket"],
    kind: "economy",
    effects: [
      { type: "carry", add: 5 },
      { type: "unit", units: VILLAGERS, stat: "speed", mul: 1.1 },
    ],
  },
  {
    id: "watch",
    at: "townCenter",
    age: 1,
    cost: { food: 75 },
    time: 25,
    kind: "civil",
    effects: [{ type: "building", buildings: {}, stat: "sight", add: 3 }],
  },
  {
    id: "manorRight",
    at: "townCenter",
    age: 2,
    cost: { food: 250, gold: 150 },
    time: 45,
    kind: "civil",
    effects: [{ type: "popCap", add: 15 }],
  },
  // Lumber camp
  {
    id: "doubleAxe",
    at: "lumberCamp",
    age: 0,
    cost: { food: 100, wood: 50 },
    time: 25,
    kind: "economy",
    effects: [{ type: "gather", res: "wood", mul: 1.2 }],
  },
  {
    id: "bowSaw",
    at: "lumberCamp",
    age: 1,
    cost: { food: 150, wood: 100 },
    time: 35,
    requires: ["doubleAxe"],
    kind: "economy",
    effects: [{ type: "gather", res: "wood", mul: 1.2 }],
  },
  {
    id: "twoManSaw",
    at: "lumberCamp",
    age: 2,
    cost: { food: 300, wood: 200 },
    time: 50,
    requires: ["bowSaw"],
    kind: "economy",
    effects: [{ type: "gather", res: "wood", mul: 1.15 }],
  },
  // Storehouse
  {
    id: "goldPanning",
    at: "storehouse",
    age: 0,
    cost: { food: 100, wood: 75 },
    time: 25,
    kind: "economy",
    effects: [{ type: "gather", res: "gold", mul: 1.15 }],
  },
  {
    id: "stoneCutting",
    at: "storehouse",
    age: 0,
    cost: { food: 100, wood: 75 },
    time: 25,
    kind: "economy",
    effects: [{ type: "gather", res: "stone", mul: 1.15 }],
  },
  {
    id: "goldShaft",
    at: "storehouse",
    age: 2,
    cost: { food: 200, wood: 150 },
    time: 45,
    requires: ["goldPanning"],
    kind: "economy",
    effects: [{ type: "gather", res: "gold", mul: 1.15 }],
  },
  {
    id: "quarry",
    at: "storehouse",
    age: 2,
    cost: { food: 200, wood: 150 },
    time: 45,
    requires: ["stoneCutting"],
    kind: "economy",
    effects: [{ type: "gather", res: "stone", mul: 1.15 }],
  },
  // Mill
  {
    id: "horseCollar",
    at: "mill",
    age: 0,
    cost: { food: 75, wood: 75 },
    time: 20,
    kind: "economy",
    effects: [{ type: "farmFood", add: 75 }],
  },
  {
    id: "heavyPlow",
    at: "mill",
    age: 1,
    cost: { food: 125, wood: 125 },
    time: 35,
    requires: ["horseCollar"],
    kind: "economy",
    effects: [
      { type: "farmFood", add: 125 },
      { type: "gather", res: "food", mul: 1.1 },
    ],
  },
  {
    id: "cropRotation",
    at: "mill",
    age: 2,
    cost: { food: 250, wood: 250 },
    time: 50,
    requires: ["heavyPlow"],
    kind: "economy",
    effects: [{ type: "farmFood", add: 175 }],
  },
  // Blacksmith
  {
    id: "forging1",
    at: "blacksmith",
    age: 1,
    cost: { food: 150 },
    time: 30,
    kind: "military",
    effects: [{ type: "unit", units: MELEE, stat: "attack", add: 1 }],
  },
  {
    id: "forging2",
    at: "blacksmith",
    age: 2,
    cost: { food: 220, gold: 120 },
    time: 45,
    requires: ["forging1"],
    kind: "military",
    effects: [{ type: "unit", units: MELEE, stat: "attack", add: 1 }],
  },
  {
    id: "forging3",
    at: "blacksmith",
    age: 3,
    cost: { food: 300, gold: 200 },
    time: 60,
    requires: ["forging2"],
    kind: "military",
    effects: [{ type: "unit", units: MELEE, stat: "attack", add: 2 }],
  },
  {
    id: "arrowheads1",
    at: "blacksmith",
    age: 1,
    cost: { food: 100, gold: 50 },
    time: 30,
    kind: "military",
    effects: [
      { type: "unit", units: ARCHERS, stat: "attack", add: 1 },
      { type: "building", buildings: TOWERS, stat: "attack", add: 1 },
    ],
  },
  {
    id: "arrowheads2",
    at: "blacksmith",
    age: 2,
    cost: { food: 200, gold: 100 },
    time: 45,
    requires: ["arrowheads1"],
    kind: "military",
    effects: [
      { type: "unit", units: ARCHERS, stat: "attack", add: 1 },
      { type: "unit", units: ARCHERS, stat: "range", add: 1 },
      { type: "building", buildings: TOWERS, stat: "range", add: 1 },
    ],
  },
  {
    id: "mail1",
    at: "blacksmith",
    age: 1,
    cost: { food: 100 },
    time: 30,
    kind: "military",
    effects: [
      { type: "unit", units: INFANTRY, stat: "meleeArmor", add: 1 },
      { type: "unit", units: INFANTRY, stat: "pierceArmor", add: 1 },
    ],
  },
  {
    id: "mail2",
    at: "blacksmith",
    age: 2,
    cost: { food: 200, gold: 100 },
    time: 45,
    requires: ["mail1"],
    kind: "military",
    effects: [
      { type: "unit", units: INFANTRY, stat: "meleeArmor", add: 1 },
      { type: "unit", units: INFANTRY, stat: "pierceArmor", add: 1 },
    ],
  },
  {
    id: "barding1",
    at: "blacksmith",
    age: 1,
    cost: { food: 150 },
    time: 30,
    kind: "military",
    effects: [
      { type: "unit", units: CAVALRY, stat: "meleeArmor", add: 1 },
      { type: "unit", units: CAVALRY, stat: "pierceArmor", add: 1 },
    ],
  },
  {
    id: "barding2",
    at: "blacksmith",
    age: 2,
    cost: { food: 250, gold: 150 },
    time: 45,
    requires: ["barding1"],
    kind: "military",
    effects: [
      { type: "unit", units: CAVALRY, stat: "meleeArmor", add: 1 },
      { type: "unit", units: CAVALRY, stat: "pierceArmor", add: 1 },
    ],
  },
  // Barracks
  {
    id: "upSwordsman",
    at: "barracks",
    age: 1,
    cost: { food: 100, gold: 40 },
    time: 30,
    kind: "military",
    effects: [{ type: "upgrade", from: "militia", to: "swordsman" }],
  },
  {
    id: "upHeavyInfantry",
    at: "barracks",
    age: 2,
    cost: { food: 200, gold: 100 },
    time: 45,
    requires: ["upSwordsman"],
    kind: "military",
    effects: [{ type: "upgrade", from: "swordsman", to: "heavyInfantry" }],
  },
  {
    id: "upPikeman",
    at: "barracks",
    age: 2,
    cost: { food: 160, gold: 90 },
    time: 40,
    kind: "military",
    effects: [{ type: "upgrade", from: "spearman", to: "pikeman" }],
  },
  {
    id: "forcedMarch",
    at: "barracks",
    age: 1,
    cost: { food: 100, gold: 50 },
    time: 30,
    kind: "military",
    effects: [{ type: "unit", units: INFANTRY, stat: "speed", mul: 1.12 }],
  },
  // Archery range
  {
    id: "upCrossbow",
    at: "archeryRange",
    age: 2,
    cost: { food: 125, gold: 75 },
    time: 35,
    kind: "military",
    effects: [{ type: "upgrade", from: "archer", to: "crossbowman" }],
  },
  {
    id: "upEliteArcher",
    at: "archeryRange",
    age: 3,
    cost: { food: 300, gold: 200 },
    time: 50,
    requires: ["upCrossbow"],
    kind: "military",
    effects: [{ type: "upgrade", from: "crossbowman", to: "eliteArcher" }],
  },
  {
    id: "thumbRing",
    at: "archeryRange",
    age: 2,
    cost: { food: 250, wood: 150 },
    time: 40,
    kind: "military",
    effects: [{ type: "unit", units: ARCHERS, stat: "reload", mul: 0.85 }],
  },
  // Stable
  {
    id: "upLightCavalry",
    at: "stable",
    age: 2,
    cost: { food: 150, gold: 50 },
    time: 35,
    kind: "military",
    effects: [{ type: "upgrade", from: "scout", to: "lightCavalry" }],
  },
  {
    id: "upEliteCavalry",
    at: "stable",
    age: 3,
    cost: { food: 300, gold: 150 },
    time: 50,
    requires: ["upLightCavalry"],
    kind: "military",
    effects: [{ type: "upgrade", from: "lightCavalry", to: "eliteCavalry" }],
  },
  {
    id: "upHeavyCavalry",
    at: "stable",
    age: 3,
    cost: { food: 300, gold: 300 },
    time: 55,
    kind: "military",
    effects: [{ type: "upgrade", from: "knight", to: "heavyCavalry" }],
  },
  {
    id: "horseshoes",
    at: "stable",
    age: 1,
    cost: { food: 100, gold: 50 },
    time: 30,
    kind: "military",
    effects: [{ type: "unit", units: CAVALRY, stat: "speed", mul: 1.1 }],
  },
  {
    id: "breeding",
    at: "stable",
    age: 2,
    cost: { food: 150, gold: 100 },
    time: 40,
    kind: "military",
    effects: [{ type: "unit", units: CAVALRY, stat: "hp", add: 20 }],
  },
  // University
  {
    id: "ballistics",
    at: "university",
    age: 2,
    cost: { wood: 300, gold: 175 },
    time: 50,
    kind: "military",
    effects: [{ type: "tracking" }],
  },
  {
    id: "masonry",
    at: "university",
    age: 2,
    cost: { wood: 175, stone: 150 },
    time: 45,
    kind: "civil",
    effects: [
      { type: "building", buildings: {}, stat: "hp", mul: 1.1 },
      { type: "building", buildings: {}, stat: "meleeArmor", add: 1 },
      { type: "building", buildings: {}, stat: "pierceArmor", add: 1 },
    ],
  },
  {
    id: "battlements",
    at: "university",
    age: 2,
    cost: { food: 200, wood: 100 },
    time: 40,
    kind: "military",
    effects: [
      { type: "building", buildings: TOWERS, stat: "range", add: 1 },
      { type: "building", buildings: TOWERS, stat: "attack", add: 1 },
    ],
  },
  {
    id: "keep",
    at: "university",
    age: 3,
    cost: { food: 400, wood: 250 },
    time: 60,
    requires: ["battlements"],
    kind: "military",
    effects: [
      {
        type: "building",
        buildings: { kinds: ["tower"] },
        stat: "hp",
        mul: 1.5,
      },
      {
        type: "building",
        buildings: { kinds: ["tower"] },
        stat: "attack",
        add: 2,
      },
      {
        type: "building",
        buildings: { kinds: ["tower"] },
        stat: "arrows",
        add: 1,
      },
    ],
  },
  {
    id: "siegeCraft",
    at: "university",
    age: 3,
    cost: { wood: 300, gold: 250 },
    time: 55,
    kind: "military",
    effects: [
      { type: "unit", units: SIEGE, stat: "attack", mul: 1.2 },
      { type: "unit", units: SIEGE, stat: "range", add: 1 },
    ],
  },
  {
    id: "masterBuilder",
    at: "university",
    age: 2,
    cost: { food: 150, wood: 150 },
    time: 40,
    kind: "civil",
    effects: [{ type: "buildSpeed", buildings: {}, mul: 1.25 }],
  },
  // Monastery
  {
    id: "herbalism",
    at: "monastery",
    age: 2,
    cost: { gold: 150 },
    time: 35,
    kind: "civil",
    effects: [
      { type: "unit", units: { tags: ["monk"] }, stat: "heal", mul: 1.5 },
    ],
  },
  {
    id: "pilgrims",
    at: "monastery",
    age: 2,
    cost: { gold: 200 },
    time: 40,
    kind: "civil",
    effects: [{ type: "relicGold", mul: 1.6 }],
  },
  {
    id: "devotion",
    at: "monastery",
    age: 3,
    cost: { gold: 250 },
    time: 45,
    kind: "civil",
    effects: [
      { type: "unit", units: { tags: ["monk"] }, stat: "hp", add: 15 },
      { type: "unit", units: { tags: ["monk"] }, stat: "speed", mul: 1.15 },
    ],
  },
  // Harbour
  {
    id: "nets",
    at: "harbour",
    age: 1,
    cost: { food: 100, wood: 100 },
    time: 30,
    kind: "economy",
    effects: [
      { type: "gather", res: "food", mul: 1.05 },
      {
        type: "unit",
        units: { kinds: ["fishingBoat"] },
        stat: "speed",
        mul: 1.15,
      },
    ],
  },
  {
    id: "keelBuilding",
    at: "harbour",
    age: 2,
    cost: { wood: 200, gold: 150 },
    time: 45,
    kind: "military",
    effects: [
      { type: "unit", units: SHIPS, stat: "hp", mul: 1.2 },
      { type: "unit", units: SHIPS, stat: "speed", mul: 1.1 },
    ],
  },
  // Market
  {
    id: "guilds",
    at: "market",
    age: 2,
    cost: { food: 200, gold: 100 },
    time: 40,
    kind: "economy",
    effects: [{ type: "marketFee", fee: 0.15 }],
  },
  {
    id: "caravanserai",
    at: "market",
    age: 2,
    cost: { food: 150, gold: 150 },
    time: 40,
    kind: "economy",
    effects: [{ type: "trade", mul: 1.3 }],
  },
  // Unique technologies, at the castle
  {
    id: "ironHide",
    at: "castle",
    age: 2,
    cost: { food: 300, gold: 250 },
    time: 50,
    civ: "north",
    kind: "military",
    effects: [
      { type: "unit", units: { kinds: ["stormAxe"] }, stat: "regen", mul: 2 },
      { type: "unit", units: { kinds: ["stormAxe"] }, stat: "hp", add: 15 },
    ],
  },
  {
    id: "compositeBow",
    at: "castle",
    age: 2,
    cost: { wood: 250, gold: 250 },
    time: 50,
    civ: "east",
    kind: "military",
    effects: [
      {
        type: "unit",
        units: { kinds: ["steppeRider"] },
        stat: "range",
        add: 1,
      },
      {
        type: "unit",
        units: { kinds: ["steppeRider"] },
        stat: "attack",
        add: 1,
      },
    ],
  },
  {
    id: "oasisWells",
    at: "castle",
    age: 2,
    cost: { food: 250, wood: 250 },
    time: 45,
    civ: "desert",
    kind: "economy",
    effects: [
      { type: "farmFood", add: 100 },
      { type: "unit", units: VILLAGERS, stat: "regen", add: 0.3 },
    ],
  },
  {
    id: "masonGuild",
    at: "castle",
    age: 2,
    cost: { food: 200, stone: 200 },
    time: 45,
    civ: "west",
    kind: "civil",
    effects: [
      { type: "building", buildings: { forts: true }, stat: "hp", mul: 1.25 },
      { type: "buildSpeed", buildings: { forts: true }, mul: 1.3 },
    ],
  },
];

/** Every technology by id. */
export const TECHS: Readonly<Record<string, TechInfo>> = Object.fromEntries(
  ROWS.map((row) => [
    row.id,
    { requires: [], civ: null, ...row } satisfies TechInfo,
  ]),
);

/** Technology ids in table order. */
export const TECH_IDS: readonly string[] = ROWS.map((row) => row.id);
