/**
 * The twelve fighters, what each of them throws and their one special.
 *
 * @module
 * @remarks
 * Every fighter throws one thing of their own every turn and has exactly one
 * special, which the special meter has to charge first. The numbers are what
 * makes them feel different: a heavy knight is hard to push but easy to hit,
 * a light acrobat is hard to hit but flies far; a flower pot shrugs the wind
 * off, a snowball drifts. None of them is better overall - every strength is
 * paid for somewhere.
 */
import type {
  CharacterDef,
  CharacterId,
  ItemDef,
  ItemId,
  SpecialDef,
  SpecialId,
} from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- the balance tables:
   masses in kilograms, sizes in metres, weakness points and factors around 1 */

/** Every throwable thing, by id. */
export const ITEMS: Readonly<Record<ItemId, ItemDef>> = {
  tomate: item(
    "tomate",
    "Tomate",
    0.38,
    0.11,
    0.016,
    12,
    "splat",
    "#e0362c",
    true,
    1.5,
  ),
  blumentopf: item(
    "blumentopf",
    "Blumentopf",
    0.42,
    0.13,
    0.015,
    13,
    "shatter",
    "#b8582e",
    false,
    1,
  ),
  kokosnuss: item(
    "kokosnuss",
    "Kokosnuss",
    0.4,
    0.11,
    0.015,
    13,
    "thud",
    "#7a5232",
    false,
    1.5,
  ),
  apfel: item(
    "apfel",
    "Apfel",
    0.36,
    0.1,
    0.017,
    12,
    "splat",
    "#d8262d",
    false,
    1.5,
  ),
  torte: item(
    "torte",
    "Sahnetorte",
    0.42,
    0.15,
    0.02,
    13,
    "splat",
    "#fff4f0",
    true,
    0.5,
  ),
  schneeball: item(
    "schneeball",
    "Schneeball",
    0.34,
    0.11,
    0.025,
    12,
    "puff",
    "#f3f8ff",
    true,
    1,
  ),
  schraube: item(
    "schraube",
    "Schraube",
    0.38,
    0.08,
    0.008,
    12,
    "clang",
    "#b8bec6",
    false,
    3,
  ),
  knochen: item(
    "knochen",
    "Knochen",
    0.4,
    0.12,
    0.014,
    13,
    "thud",
    "#f1ead8",
    false,
    2.5,
  ),
  wurfstern: item(
    "wurfstern",
    "Wurfstern",
    0.4,
    0.09,
    0.006,
    11,
    "clang",
    "#cbd5e1",
    false,
    6,
  ),
  zauberkugel: item(
    "zauberkugel",
    "Zauberkugel",
    0.42,
    0.12,
    0.012,
    13,
    "sparkle",
    "#a78bfa",
    false,
    0.6,
  ),
  faesschen: item(
    "faesschen",
    "Fässchen",
    0.44,
    0.14,
    0.012,
    13,
    "thud",
    "#9a6532",
    false,
    1,
  ),
  keule: item(
    "keule",
    "Jonglierkeule",
    0.42,
    0.12,
    0.015,
    12,
    "thud",
    "#f43f5e",
    false,
    3,
  ),
  kanonenkugel: item(
    "kanonenkugel",
    "Kanonenkugel",
    0.75,
    0.13,
    0.002,
    16,
    "thud",
    "#2b2d31",
    false,
    0,
  ),
  hochzeitstorte: item(
    "hochzeitstorte",
    "Hochzeitstorte",
    0.6,
    0.4,
    0.028,
    14,
    "splat",
    "#fffaf4",
    true,
    0.3,
  ),
  federbombe: item(
    "federbombe",
    "Federbombe",
    0.45,
    0.13,
    0.012,
    15,
    "blast",
    "#facc15",
    false,
    2,
  ),
};

/** Every special, by id. */
export const SPECIALS: Readonly<Record<SpecialId, SpecialDef>> = {
  staerkung: {
    id: "staerkung",
    name: "Stärkung",
    icon: "\u{1F372}",
    description:
      "Ein Teller Suppe: 35 % weniger Schwächung, dann wird geworfen.",
    charge: 3,
    heal: 35,
  },
  wurzeln: {
    id: "wurzeln",
    name: "Wurzeln",
    icon: "\u{1F33F}",
    description:
      "Ranken halten Gerda fest: Der nächste Wurf des Gegners schiebt sie nur gut ein Drittel so weit.",
    charge: 2,
    guard: "roots",
  },
  kanonenkugel: {
    id: "kanonenkugel",
    name: "Kanonenkugel",
    icon: "\u{1F4A3}",
    description:
      "Schwer, kaum Wind und Luftwiderstand: schiebt mehr als doppelt so weit.",
    charge: 3,
    item: "kanonenkugel",
    noWind: true,
  },
  kraftwurf: {
    id: "kraftwurf",
    name: "Kraftwurf",
    icon: "\u{1F4AA}",
    description:
      "Ein extra starker Wurf: 25 % schneller, 25 % mehr Rückstoß und Schwächung.",
    charge: 3,
    speedFactor: 1.25,
    knockFactor: 1.25,
    weakenFactor: 1.25,
  },
  hochzeitstorte: {
    id: "hochzeitstorte",
    name: "Hochzeitstorte",
    icon: "\u{1F382}",
    description:
      "Riesig und kaum zu verfehlen - aber weich und vom Wind gebremst.",
    charge: 3,
    item: "hochzeitstorte",
  },
  glatteis: {
    id: "glatteis",
    name: "Glatteis",
    icon: "\u{1F9CA}",
    description:
      "Vereist die Plattform des Gegners: Dieser und der nächste Treffer lassen ihn weit rutschen.",
    charge: 3,
    ice: 2,
  },
  federbombe: {
    id: "federbombe",
    name: "Federbombe",
    icon: "\u{1F4A5}",
    description:
      "Erfindung: platzt beim Aufprall und schiebt den Gegner auch bei knappem Fehlwurf (bis 1,7 m).",
    charge: 3,
    item: "federbombe",
  },
  bruellen: {
    id: "bruellen",
    name: "Brüllen",
    icon: "\u{1F996}",
    description:
      "Rrroaar! Der nächste Wurf des Gegners wackelt in Winkel und Kraft.",
    charge: 2,
    roar: true,
  },
  schattensprung: {
    id: "schattensprung",
    name: "Schattensprung",
    icon: "\u{1F977}",
    description:
      "Beim nächsten Wurf des Gegners springt Nori im Moment des Abwurfs 1,2 m nach vorn.",
    charge: 2,
    guard: "hop",
  },
  zauberschub: {
    id: "zauberschub",
    name: "Zauberschub",
    icon: "\u{1FA84}",
    description:
      "Die Kugel fliegt fast schwerelos und ohne Wind, mit 25 % mehr Wucht.",
    charge: 3,
    gravityFactor: 0.35,
    noWind: true,
    knockFactor: 1.25,
    weakenFactor: 1.2,
  },
  raserei: {
    id: "raserei",
    name: "Raserei",
    icon: "\u{1F621}",
    description:
      "Ein Treffer schiebt 50 % weiter - die Wut kostet Bruno selbst 8 % Schwächung.",
    charge: 3,
    knockFactor: 1.5,
    selfWeaken: 8,
  },
  salto: {
    id: "salto",
    name: "Salto",
    icon: "\u{1F938}",
    description:
      "Beim nächsten Wurf des Gegners springt Alma hoch in die Luft, sobald er nah kommt.",
    charge: 2,
    guard: "leap",
  },
};

/** Every fighter, in the order they are offered. */
export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: "koch",
    name: "Koch Kuno",
    motto: "Wer nicht hören will, muss schmecken.",
    quirk: "Allrounder ohne Schwäche.",
    item: "tomate",
    special: "staerkung",
    mass: 84,
    strength: 1,
    size: 1,
    bulk: 1.05,
    color: "#f4f4f5",
  },
  {
    id: "gaertnerin",
    name: "Gärtnerin Gerda",
    motto: "Was ich säe, das ernte ich - an deinem Kopf.",
    quirk: "Ihr schwerer Topf trotzt dem Wind.",
    item: "blumentopf",
    special: "wurzeln",
    mass: 80,
    strength: 0.98,
    size: 0.97,
    bulk: 1,
    color: "#4f9a3a",
  },
  {
    id: "pirat",
    name: "Pirat Pit",
    motto: "Klar zum Entern!",
    quirk: "Seemannsarme: wirft etwas weiter.",
    item: "kokosnuss",
    special: "kanonenkugel",
    mass: 82,
    strength: 1.02,
    size: 1,
    bulk: 1,
    color: "#b3262d",
  },
  {
    id: "ritter",
    name: "Ritter Rolf",
    motto: "Für Ehre und Apfelmus!",
    quirk: "In Rüstung: schwer zu verschieben, aber breit.",
    item: "apfel",
    special: "kraftwurf",
    mass: 92,
    strength: 1,
    size: 1.02,
    bulk: 1.12,
    color: "#8f99a6",
  },
  {
    id: "baeckerin",
    name: "Bäckerin Berta",
    motto: "Frisch aus dem Ofen - direkt ins Gesicht.",
    quirk: "Gut genährt: standfest, aber leicht zu treffen.",
    item: "torte",
    special: "hochzeitstorte",
    mass: 88,
    strength: 0.96,
    size: 1,
    bulk: 1.18,
    color: "#f2a7b8",
  },
  {
    id: "schneemann",
    name: "Schneemann Frosti",
    motto: "Mir ist nie kalt. Dir gleich schon.",
    quirk: "Schwer wie nasser Schnee - und groß.",
    item: "schneeball",
    special: "glatteis",
    mass: 90,
    strength: 0.95,
    size: 1.06,
    bulk: 1.2,
    color: "#dbeafe",
  },
  {
    id: "roboter",
    name: "Robo RX-8",
    motto: "Erfindung geladen. Zielerfassung läuft.",
    quirk: "Der Erfinder: schwere Blechkiste, präzise Schrauben.",
    item: "schraube",
    special: "federbombe",
    mass: 92,
    strength: 0.97,
    size: 1,
    bulk: 1.08,
    color: "#7c8794",
  },
  {
    id: "dino",
    name: "Dino Dora",
    motto: "Rrroaar! Fang!",
    quirk: "Kurze Ärmchen, dicke Haut: wirft kürzer, steht fest.",
    item: "knochen",
    special: "bruellen",
    mass: 90,
    strength: 0.93,
    size: 1.05,
    bulk: 1.15,
    color: "#5fb04a",
  },
  {
    id: "ninja",
    name: "Ninja Nori",
    motto: "Du siehst mich - und dann nicht mehr.",
    quirk: "Schmal und schnell, aber leicht wegzuschieben.",
    item: "wurfstern",
    special: "schattensprung",
    mass: 80,
    strength: 1.05,
    size: 0.95,
    bulk: 0.88,
    color: "#1f2937",
  },
  {
    id: "magier",
    name: "Magier Malwin",
    motto: "Abrakadabra - und ab die Post!",
    quirk: "Hoher Hut, leichter Umhang.",
    item: "zauberkugel",
    special: "zauberschub",
    mass: 80,
    strength: 1.02,
    size: 1.04,
    bulk: 0.95,
    color: "#6d28d9",
  },
  {
    id: "berserker",
    name: "Berserker Bruno",
    motto: "Erst werfen, dann fragen!",
    quirk: "Ein Schrank von einem Kerl: kräftig, schwer und breit.",
    item: "faesschen",
    special: "raserei",
    mass: 94,
    strength: 1.03,
    size: 1.08,
    bulk: 1.25,
    color: "#b45309",
  },
  {
    id: "akrobatin",
    name: "Akrobatin Alma",
    motto: "Hoppla - daneben!",
    quirk: "Federleicht: schwer zu treffen, fliegt aber weit.",
    item: "keule",
    special: "salto",
    mass: 80,
    strength: 1.05,
    size: 0.95,
    bulk: 0.86,
    color: "#ec4899",
  },
];
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** Every fighter id, for checking what comes off the wire. */
export const CHARACTER_IDS: readonly CharacterId[] = CHARACTERS.map(
  (character) => character.id,
);

/** Every special id. */
export const SPECIAL_IDS: readonly SpecialId[] = Object.keys(
  SPECIALS,
) as SpecialId[];

/** Every item id. */
export const ITEM_IDS: readonly ItemId[] = Object.keys(ITEMS) as ItemId[];

/**
 * Looks a fighter up.
 *
 * @param id - the fighter
 * @returns its definition
 */
export function characterById(id: CharacterId): CharacterDef {
  return CHARACTERS.find((entry) => entry.id === id) ?? CHARACTERS[0];
}

/**
 * A fighter's special.
 *
 * @param character - the fighter
 * @returns the definition of their special
 */
export function specialOf(character: CharacterDef): SpecialDef {
  return SPECIALS[character.special];
}

/**
 * What a throw sends flying.
 *
 * @param character - the fighter
 * @param special - whether the special goes with it
 * @returns the item thrown
 */
export function itemFor(character: CharacterDef, special: boolean): ItemDef {
  const override = special ? specialOf(character).item : undefined;
  return ITEMS[override ?? character.item];
}

/**
 * Builds one item entry - positional, so the table above stays one line each.
 *
 * @returns the item definition
 */
function item(
  id: ItemId,
  name: string,
  mass: number,
  radius: number,
  drag: number,
  weaken: number,
  look: ItemDef["look"],
  color: string,
  sticky: boolean,
  spin: number,
): ItemDef {
  return { id, name, mass, radius, drag, weaken, look, color, sticky, spin };
}
