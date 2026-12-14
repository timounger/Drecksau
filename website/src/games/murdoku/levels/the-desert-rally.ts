/**
 * Die Wüstenrallye: a checkpoint, a wadi, the winding track, the north and
 * south dunes, some vegetation and an oasis in the Wahiba Sands of Oman -
 * and a murdered rally marshal.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/33. Die Wüstenrallye.png`
 * and a second photo of the same page, `Unvollständig/33. Die Wüstenrallye (2).png`, solution sheet
 * `Lösungen 1-80/Lösungen 33-34.png` in the book folder - the solver proves the solution is
 * the only one). Obaid is the victim; whoever was alone with him killed him.
 *
 * The first photo shows the map and the empty grid, the second one the
 * suspects and the two rules. Only Donovan's card is cut off at its right
 * edge: "Von den vie... Fahrern lag er a... dem letzten Pl..." is completed to
 * "Von den vier Fahrern lag er auf dem letzten Platz." - the solution steps
 * say "D was the last driver among the four".
 *
 * The map is ten by ten. The track winds once round the map, from the finish
 * line in the second column back to it. Seven off-road vehicles stand on it,
 * each two fields: the front seat lies in the direction of the race, the
 * other field is the back seat; both can be stood on, as can the camels. The
 * tables and the palms cannot - the empty grid greys them out. The race order
 * of the rule ("und so weiter") follows the track backwards from the finish
 * line: lilac, white, blue, yellow, green, orange, pink - the solution calls
 * the white one second and the pink one last ({@link RACE_ORDER}).
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  beside,
  column,
  inArea,
  not,
  on,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Suspect } from "../engine/types";

/** The off-road vehicles in race order, first place first: front and back seat. */
const RACE_ORDER: readonly (readonly [Cell, Cell])[] = [
  [
    { row: 4, col: 0 },
    { row: 5, col: 0 },
  ],
  [
    { row: 7, col: 3 },
    { row: 7, col: 4 },
  ],
  [
    { row: 9, col: 5 },
    { row: 9, col: 6 },
  ],
  [
    { row: 8, col: 9 },
    { row: 7, col: 9 },
  ],
  [
    { row: 3, col: 9 },
    { row: 3, col: 8 },
  ],
  [
    { row: 1, col: 8 },
    { row: 1, col: 7 },
  ],
  [
    { row: 1, col: 3 },
    { row: 1, col: 2 },
  ],
];

/** The four drivers, by suspect id. */
const DRIVERS: readonly string[] = ["A", "B", "C", "D"];

/** The place in the race of the vehicle on a field, from 0, or -1 outside one. */
function placeOf(cell: Cell | undefined): number {
  return cell === undefined
    ? -1
    : RACE_ORDER.findIndex((seats) =>
        seats.some((seat) => seat.row === cell.row && seat.col === cell.col),
      );
}

/** Whether the suspect's vehicle was ahead of Chedly's. */
function aheadOfChedly(c: Context): boolean {
  const own = placeOf(c.cell);
  const chedly = placeOf(c.cellOf("C"));
  return own >= 0 && chedly >= 0 && own < chedly;
}

/** Whether the suspect's vehicle was behind those of the other three drivers. */
function lastOfTheDrivers(c: Context): boolean {
  const own = placeOf(c.cell);
  return DRIVERS.filter((id) => id !== c.self).every((id) => {
    const other = placeOf(c.cellOf(id));
    return other >= 0 && own > other;
  });
}

/** Whether the suspect stood north of Ibrahim. */
function northOfIbrahim(c: Context): boolean {
  const ibrahim = c.cellOf("I");
  return ibrahim !== undefined && c.cell.row < ibrahim.row;
}

/** Whether a driver sat in the front of an off-road vehicle; anybody else anywhere. */
function driverInFront(suspect: Suspect, c: Context): boolean {
  return (
    !(suspect.traits ?? []).includes("driver") || c.is(c.cell, "jeepFront")
  );
}

/** The case. */
export const THE_DESERT_RALLY: Level = {
  id: "the-desert-rally",
  name: "Die Wüstenrallye",
  series: { book: "worldTravel", number: 33 },
  story: "Ich habe das Gefühl, wir drehen uns hier im Kreis.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "K",
      name: "Checkpoint",
      at: "am Checkpoint",
      ground: "sand",
      tint: "#e8c46a",
      label: { row: 1, col: 0 },
    },
    {
      key: "W",
      name: "Wadi",
      at: "im Wadi",
      ground: "path",
      tint: "#b98a5e",
      label: { row: 0, col: 5 },
    },
    {
      key: "S",
      name: "Strecke",
      at: "auf der Strecke",
      ground: "path",
      tint: "#d6ae7f",
      label: { row: 9, col: 8 },
    },
    {
      key: "N",
      name: "Norddünen",
      at: "in den Norddünen",
      ground: "sand",
      tint: "#ecdc9c",
      label: { row: 5, col: 4 },
    },
    {
      key: "V",
      name: "Vegetation",
      at: "in der Vegetation",
      ground: "grass",
      tint: "#a8c66c",
      label: { row: 7, col: 6 },
    },
    {
      key: "O",
      name: "Oase",
      at: "in der Oase",
      ground: "water",
      label: { row: 8, col: 7 },
    },
    {
      key: "U",
      name: "Süddünen",
      at: "in den Süddünen",
      ground: "sand",
      tint: "#e6d08c",
      label: { row: 9, col: 3 },
    },
  ],
  areaMap: [
    "KKKKWWWWWW",
    "KKSSSSSSSW",
    "KSSNNNNNSW",
    "KSNNNNNNSS",
    "SSNNNNNVVS",
    "SNNNNNNVVS",
    "SSNNVVVVOS",
    "USSSSVVOOS",
    "UUUUSSOOOS",
    "UUUUUSSSSS",
  ],
  thingMap: [
    "..t.......",
    "..bf...bf.",
    "t..k......",
    "........bf",
    "f....k.p..",
    "b.........",
    "..........",
    "...fbp...b",
    "..k......f",
    ".k...fb...",
  ],
  things: {
    b: "jeepBack",
    f: "jeepFront",
    k: "camel",
    p: "palm",
    t: "table",
  },
  extraThings: {
    jeepFront: {
      name: "Geländewagen (Vordersitz)",
      emoji: "\u{1F699}",
      standable: true,
      kinds: ["car"],
    },
    jeepBack: {
      name: "Geländewagen (Rücksitz)",
      emoji: "\u{1F699}",
      standable: true,
      kinds: ["car"],
    },
    camel: { name: "Kamel", emoji: "\u{1F42A}", standable: true },
  },
  pieces: [
    { at: { row: 1, col: 2 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 1, col: 7 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 3, col: 8 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 4, col: 0 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 7, col: 3 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 7, col: 9 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 9, col: 5 }, rows: 1, cols: 2, thing: "car" },
  ],
  suspects: [
    {
      id: "A",
      name: "Ali",
      pronoun: "er",
      clue: {
        text: "Fahrer. Er lag vor Chedly.",
        ...about(["C"], aheadOfChedly),
      },
      traits: ["driver"],
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Brielle",
      pronoun: "sie",
      clue: {
        text: "Fahrerin. Sie war nördlich von Ibrahim.",
        ...about(["I"], northOfIbrahim),
      },
      traits: ["driver"],
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chedly",
      pronoun: "er",
      clue: { text: "Fahrer. Er war in der vierten Spalte.", ...column(4) },
      traits: ["driver"],
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "D",
      name: "Donovan",
      pronoun: "er",
      clue: {
        text: "Fahrer. Von den vier Fahrern lag er auf dem letzten Platz.",
        ...about(["A", "B", "C"], lastOfTheDrivers),
      },
      traits: ["driver"],
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Esra",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Tisch.", ...beside("table") },
      colour: "#6b21a8",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Finnegan",
      pronoun: "er",
      clue: { text: "Er war neben einem Baum.", ...beside("tree") },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Ghanem",
      pronoun: "er",
      clue: {
        text: "Er war auf der Strecke. Er war nicht in einem Geländewagen.",
        ...all(inArea("S"), not(on("car"))),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Hicham",
      pronoun: "er",
      clue: { text: "Er war neben einem Kamel.", ...beside("camel") },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "I",
      name: "Ibrahim",
      pronoun: "er",
      clue: { text: "Er war auf einem Kamel.", ...on("camel") },
      colour: "#57534e",
      face: "\u{1F473}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Obaid",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Jede*r Fahrer*in saß vorn in einem Geländewagen.",
      unary: driverInFront,
    },
    {
      text: "Der lilafarbene Geländewagen (in der ersten Spalte des Rasters am nächsten zur Ziellinie) lag vor dem weißen und so weiter.",
    },
  ],
  hints: [
    {
      text: "Chedly ist in der vierten Spalte und sitzt laut der allgemeinen Regel vorn in einem Geländewagen: entweder in R8 C4 (der Geländewagen auf Platz zwei) oder in R2 C4 (der Geländewagen auf dem letzten Platz). Da Donovan von den vier Fahrern auf dem letzten Platz lag, kann Chedly nicht in R2 C4 sein - das isoliert Chedly in R8 C4.",
      place: { C: { row: 7, col: 3 } },
    },
    {
      text: "Das isoliert Ali im einzigen Geländewagen vor Chedly, in R5 C1. Das isoliert Esra auf dem letzten Feld neben einem Tisch, dann Ibrahim auf dem letzten freien Kamel.",
      place: {
        A: { row: 4, col: 0 },
        E: { row: 0, col: 1 },
        I: { row: 8, col: 2 },
      },
    },
    {
      text: "Brielle, eine Fahrerin, war nördlich von Ibrahim. Sie ist entweder in R2 C9 oder in R4 C10. Donovan ist von den vier Fahrern der letzte, muss also hinter Brielle liegen. Das isoliert Donovan in R2 C9 und Brielle in R4 C10.",
      place: { D: { row: 1, col: 8 }, B: { row: 3, col: 9 } },
    },
    {
      text: "Das isoliert Ghanem auf dem letzten Feld der Strecke, das nicht in einem Geländewagen liegt.",
      place: { G: { row: 9, col: 7 } },
    },
    {
      text: "Das isoliert Finnegan auf dem letzten Feld neben einem Baum, dann Hicham auf dem letzten Feld neben einem Kamel, dann Obaid - allein mit Hicham in den Norddünen. Hicham ist der Mörder!",
      place: {
        F: { row: 6, col: 5 },
        H: { row: 2, col: 4 },
        V: { row: 5, col: 6 },
      },
    },
  ],
  solution: {
    A: { row: 4, col: 0 },
    B: { row: 3, col: 9 },
    C: { row: 7, col: 3 },
    D: { row: 1, col: 8 },
    E: { row: 0, col: 1 },
    F: { row: 6, col: 5 },
    G: { row: 9, col: 7 },
    H: { row: 2, col: 4 },
    I: { row: 8, col: 2 },
    V: { row: 5, col: 6 },
  },
};
