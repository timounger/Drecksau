/**
 * The four civilisations: their bonuses, weaknesses, unique unit and
 * unique technology, and the look accents of their towns.
 *
 * @module
 * @remarks
 * Bonuses and weaknesses are {@link Effect}s, the same as technologies, so
 * one code path applies both. No civilisation is better at everything:
 * each pays for its strength somewhere else.
 */
import type { CivId, UnitKind } from "../types";
import type { Effect } from "./techs";

/** One civilisation. */
export type CivInfo = {
  readonly id: CivId;
  readonly unique: UnitKind;
  readonly uniqueTech: string;
  readonly effects: readonly Effect[];
  /** Look of the town: roof colour, wall colour, trim colour, roof style. */
  readonly look: {
    readonly roof: number;
    readonly wall: number;
    readonly trim: number;
    readonly style: "steep" | "tiered" | "flat" | "slate";
  };
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- central civilisation
   configuration: bonus factors and colour accents */

/** Every civilisation. */
export const CIVS: Readonly<Record<CivId, CivInfo>> = {
  north: {
    id: "north",
    unique: "stormAxe",
    uniqueTech: "ironHide",
    effects: [
      { type: "gather", res: "wood", mul: 1.15 },
      { type: "unit", units: { tags: ["infantry"] }, stat: "hp", mul: 1.1 },
      { type: "unit", units: { tags: ["ship"] }, stat: "speed", mul: 1.15 },
      { type: "unitCost", units: { tags: ["archer"] }, mul: 1.15 },
      { type: "gather", res: "gold", mul: 0.92 },
    ],
    look: { roof: 0x4a3626, wall: 0x9a7a52, trim: 0x2e4a6b, style: "steep" },
  },
  east: {
    id: "east",
    unique: "steppeRider",
    uniqueTech: "compositeBow",
    effects: [
      { type: "researchSpeed", mul: 1.25 },
      {
        type: "building",
        buildings: { kinds: ["townCenter"] },
        stat: "sight",
        add: 3,
      },
      { type: "unit", units: { tags: ["cavalry"] }, stat: "speed", mul: 1.05 },
      { type: "unit", units: { tags: ["infantry"] }, stat: "hp", mul: 0.9 },
      { type: "buildingCost", buildings: { forts: true }, mul: 1.15 },
    ],
    look: { roof: 0x8e2f2a, wall: 0xd9c9a3, trim: 0xc9a24a, style: "tiered" },
  },
  desert: {
    id: "desert",
    unique: "duneRider",
    uniqueTech: "oasisWells",
    effects: [
      { type: "gather", res: "gold", mul: 1.15 },
      { type: "marketFee", fee: 0.2 },
      { type: "trade", mul: 1.2 },
      {
        type: "buildingCost",
        buildings: { kinds: ["house", "lumberCamp", "storehouse", "mill"] },
        mul: 0.85,
      },
      { type: "building", buildings: { forts: true }, stat: "hp", mul: 0.85 },
    ],
    look: { roof: 0xd8c08a, wall: 0xe3cfa0, trim: 0x2f7f7a, style: "flat" },
  },
  west: {
    id: "west",
    unique: "bannerKnight",
    uniqueTech: "masonGuild",
    effects: [
      { type: "building", buildings: {}, stat: "hp", mul: 1.15 },
      {
        type: "buildingCost",
        buildings: { kinds: ["castle", "tower"] },
        mul: 0.85,
      },
      { type: "unit", units: { tags: ["cavalry"] }, stat: "hp", mul: 1.1 },
      { type: "trainSpeed", units: { tags: ["villager"] }, mul: 0.9 },
      { type: "gather", res: "food", mul: 0.95 },
    ],
    look: { roof: 0x4f5866, wall: 0xb7b2a6, trim: 0x8a2733, style: "slate" },
  },
};

/** The civilisations in menu order. */
export const CIV_IDS: readonly CivId[] = ["north", "east", "desert", "west"];

/** Player colours, by colour index. */
export const PLAYER_COLORS: readonly number[] = [
  0x2f6fd0, 0xc8352e, 0xe0b22a, 0x2f9a46, 0x8e44ad, 0xe67e22, 0x1abc9c,
  0xd0d0d0,
];

/** CSS versions of the player colours. */
export const PLAYER_CSS: readonly string[] = PLAYER_COLORS.map(
  (color) => `#${color.toString(16).padStart(6, "0")}`,
);

/** Colour of gaia (animals, free relics). */
export const GAIA_COLOR = 0x9a8c74;

/* eslint-enable @typescript-eslint/no-magic-numbers */
