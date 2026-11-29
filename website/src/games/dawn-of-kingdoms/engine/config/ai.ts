/**
 * Central numbers of the computer players: what each personality aims
 * for and how difficulty changes reaction time and economic skill.
 *
 * @module
 * @remarks
 * Difficulty never hands out resources: an easy computer is slower to
 * think, keeps fewer villagers busy and attacks later, a hard one reacts
 * quickly and runs a lean economy - all under the same rules as the human.
 */
import type {
  BuildingKind,
  Difficulty,
  Personality,
  ResourceKind,
  UnitKind,
} from "../types";

/** What a personality aims for. */
export type PersonalityInfo = {
  /** Villagers wanted per age. */
  readonly villagers: readonly number[];
  /** Share of villagers per resource, by age. */
  readonly split: readonly Readonly<Record<ResourceKind, number>>[];
  /** Earliest attack, game seconds. */
  readonly firstAttack: number;
  /** Army size that sets out, by age. */
  readonly wave: readonly number[];
  /** Seconds between attacks. */
  readonly attackGap: number;
  /** Buildings in the order they are wanted, with how many. */
  readonly plan: readonly {
    readonly kind: BuildingKind;
    readonly count: number;
  }[];
  /** Military units wanted, by weight. */
  readonly army: Partial<Record<UnitKind, number>>;
  /** Share of spare resources spent on technology rather than units. */
  readonly research: number;
  /** Towers it likes near home. */
  readonly towers: number;
};

/** What a difficulty changes. */
export type DifficultyInfo = {
  /** Seconds between thinking steps. */
  readonly think: number;
  /** Factor on the villagers wanted. */
  readonly villagers: number;
  /** Idle villagers set to work per thinking step. */
  readonly assign: number;
  /** Factor on the attack wave size. */
  readonly wave: number;
  /** Factor on the time before the first attack. */
  readonly delay: number;
  /** Whether it researches technologies at all beyond the ages. */
  readonly research: boolean;
  /** Whether it counters what it sees. */
  readonly counters: boolean;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- central AI
   configuration: aims of the personalities and difficulty factors */

/** Split of villagers in a plain economy, by age. */
const SPLIT = [
  { food: 0.5, wood: 0.4, gold: 0.1, stone: 0 },
  { food: 0.45, wood: 0.35, gold: 0.15, stone: 0.05 },
  { food: 0.4, wood: 0.3, gold: 0.22, stone: 0.08 },
  { food: 0.38, wood: 0.27, gold: 0.25, stone: 0.1 },
];

/** The common start of every build plan. */
const OPENING = [
  { kind: "lumberCamp", count: 1 },
  { kind: "mill", count: 1 },
  { kind: "barracks", count: 1 },
  { kind: "storehouse", count: 1 },
] as const;

/** Every personality. */
export const PERSONALITIES: Readonly<Record<Personality, PersonalityInfo>> = {
  economic: {
    villagers: [18, 28, 42, 52],
    split: SPLIT,
    firstAttack: 900,
    wave: [6, 10, 16, 24],
    attackGap: 240,
    plan: [
      ...OPENING,
      { kind: "blacksmith", count: 1 },
      { kind: "market", count: 1 },
      { kind: "archeryRange", count: 1 },
      { kind: "stable", count: 1 },
      { kind: "university", count: 1 },
      { kind: "siegeWorkshop", count: 1 },
      { kind: "monastery", count: 1 },
      { kind: "castle", count: 1 },
    ],
    army: {
      knight: 3,
      crossbowman: 3,
      archer: 2,
      pikeman: 2,
      spearman: 1,
      swordsman: 1,
      catapult: 1,
      ram: 1,
      trebuchet: 1,
      heavyCavalry: 3,
      eliteArcher: 3,
    },
    research: 0.6,
    towers: 1,
  },
  aggressive: {
    villagers: [16, 25, 36, 46],
    split: [
      { food: 0.55, wood: 0.35, gold: 0.1, stone: 0 },
      { food: 0.5, wood: 0.33, gold: 0.17, stone: 0 },
      { food: 0.45, wood: 0.3, gold: 0.22, stone: 0.03 },
      { food: 0.42, wood: 0.28, gold: 0.25, stone: 0.05 },
    ],
    firstAttack: 360,
    wave: [5, 9, 14, 20],
    attackGap: 150,
    plan: [
      ...OPENING,
      { kind: "market", count: 1 },
      { kind: "barracks", count: 2 },
      { kind: "archeryRange", count: 1 },
      { kind: "stable", count: 2 },
      { kind: "blacksmith", count: 1 },
      { kind: "siegeWorkshop", count: 1 },
      { kind: "university", count: 1 },
    ],
    army: {
      militia: 3,
      swordsman: 3,
      scout: 2,
      archer: 2,
      lightCavalry: 2,
      knight: 3,
      ram: 2,
      heavyInfantry: 3,
      eliteCavalry: 2,
      catapult: 1,
    },
    research: 0.3,
    towers: 0,
  },
  defensive: {
    villagers: [18, 28, 40, 50],
    split: SPLIT,
    firstAttack: 1300,
    wave: [8, 12, 18, 26],
    attackGap: 300,
    plan: [
      ...OPENING,
      { kind: "market", count: 1 },
      { kind: "blacksmith", count: 1 },
      { kind: "archeryRange", count: 1 },
      { kind: "university", count: 1 },
      { kind: "stable", count: 1 },
      { kind: "castle", count: 1 },
      { kind: "monastery", count: 1 },
      { kind: "siegeWorkshop", count: 1 },
    ],
    army: {
      archer: 3,
      crossbowman: 4,
      spearman: 2,
      pikeman: 3,
      eliteArcher: 4,
      knight: 1,
      catapult: 1,
      ballista: 1,
      trebuchet: 1,
    },
    research: 0.55,
    towers: 4,
  },
  balanced: {
    villagers: [17, 28, 41, 52],
    split: SPLIT,
    firstAttack: 600,
    wave: [6, 10, 14, 20],
    attackGap: 200,
    plan: [
      ...OPENING,
      { kind: "archeryRange", count: 1 },
      { kind: "blacksmith", count: 1 },
      { kind: "stable", count: 1 },
      { kind: "market", count: 1 },
      { kind: "siegeWorkshop", count: 1 },
      { kind: "university", count: 1 },
      { kind: "monastery", count: 1 },
    ],
    army: {
      militia: 1,
      swordsman: 2,
      spearman: 2,
      archer: 2,
      crossbowman: 2,
      knight: 2,
      lightCavalry: 1,
      pikeman: 2,
      ram: 1,
      catapult: 1,
      heavyInfantry: 2,
      heavyCavalry: 2,
      eliteArcher: 2,
    },
    research: 0.4,
    towers: 2,
  },
};

/** Every difficulty. */
export const DIFFICULTIES: Readonly<Record<Difficulty, DifficultyInfo>> = {
  easy: {
    think: 4,
    villagers: 0.65,
    assign: 1,
    wave: 0.7,
    delay: 1.6,
    research: false,
    counters: false,
  },
  normal: {
    think: 2,
    villagers: 0.9,
    assign: 3,
    wave: 1,
    delay: 1,
    research: true,
    counters: true,
  },
  hard: {
    think: 1,
    villagers: 1.1,
    assign: 8,
    wave: 1.2,
    delay: 0.8,
    research: true,
    counters: true,
  },
};

/** Within this many tiles of its buildings an enemy counts as an attack. */
export const DEFEND_RADIUS = 14;

/** A wave retreats below this share of its strength. */
export const RETREAT_SHARE = 0.3;

/** Units kept at home on guard while a wave is out. */
export const HOME_GUARD = 3;

/* eslint-enable @typescript-eslint/no-magic-numbers */
