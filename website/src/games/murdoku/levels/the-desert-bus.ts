/**
 * Der Wüstenbus: a bus crossing the desert, with its back area, main area,
 * driver's area and front area - and a murdered passenger.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 4-6.png`
 * (bottom case, English edition "Desert Bus"). The puzzle page itself is not
 * in the folder - the solver proves the solution below is the only one.
 *
 * Read from the book (the solved map on the solution sheet):
 * - The map, eight rows by five columns, and its four areas.
 * - The chairs (all can be sat on), the two mud puddles, the carpet strips
 *   (two fields in the back area, column 3 of the main area, a block of two
 *   by two in the front area) and the windows on the outline of the bus.
 * - The solution, the culprit and the name Deborah.
 *
 * Reconstructed from the solution steps:
 * - Bianca: "According to B's clue, everyone except her was sitting in a
 *   chair" and "This isolates B on the last carpet square" - she was the only
 *   one not sitting, and she stood on a carpet.
 * - Arthur: "the chair in the Driver's Area" - he was in the driver's area.
 * - Colin: "the last chair beside a mud puddle" - beside a mud puddle.
 * - Deborah: "the last chair in front of a window" - in front of a window.
 *
 * Invented: the names Arthur, Bianca, Colin and Vincent (placeholders with the
 * book's initials and the pronouns the steps use, where they use any), the
 * German title and the story line. That Bianca stood on a carpet is put into
 * her own clue; in the book it may be worded differently.
 */
import {
  beforeWindow,
  beside,
  counting,
  inArea,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether everybody but the suspect sat on a chair. */
function onlyOneStanding(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "seat") === (id !== c.self);
  });
}

/** The case. */
export const THE_DESERT_BUS: Level = {
  id: "the-desert-bus",
  name: "Der Wüstenbus",
  series: { book: "worldTravel", number: 6 },
  story:
    "Hunderte Kilometer nur Sand - und nicht jeder Fahrgast kommt am Ziel an.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "B",
      name: "Hinterer Bereich",
      at: "im hinteren Bereich",
      ground: "floor",
      tint: "#e8e2c4",
      label: { row: 1, col: 3 },
    },
    {
      key: "M",
      name: "Hauptbereich",
      at: "im Hauptbereich",
      ground: "floor",
      tint: "#e6dccb",
      label: { row: 5, col: 3 },
    },
    {
      key: "D",
      name: "Fahrerbereich",
      at: "im Fahrerbereich",
      ground: "floor",
      tint: "#ece8e0",
      label: { row: 7, col: 0 },
    },
    {
      key: "F",
      name: "Vorderer Bereich",
      at: "im vorderen Bereich",
      ground: "floor",
      tint: "#f0ead8",
      label: { row: 7, col: 3 },
    },
  ],
  areaMap: [
    "BBBBB",
    "BBBBB",
    "MMMMM",
    "MMMMM",
    "MMMMM",
    "MMMMM",
    "DDFFF",
    "DDFFF",
  ],
  groundMap: [
    ".....",
    ".cc..",
    "..c..",
    "..c..",
    "..c..",
    "..c..",
    "..cc.",
    "..cc.",
  ],
  grounds: { ".": "floor", c: "carpet" },
  thingMap: [
    "ccccc",
    "c...c",
    ".c..c",
    "cc.mc",
    ".m...",
    ".c.cc",
    ".c..c",
    ".....",
  ],
  things: { c: "chair", m: "mud" },
  carpets: [
    [
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
    [
      { row: 2, col: 2 },
      { row: 3, col: 2 },
      { row: 4, col: 2 },
      { row: 5, col: 2 },
    ],
    [
      { row: 6, col: 2 },
      { row: 6, col: 3 },
      { row: 7, col: 2 },
      { row: 7, col: 3 },
    ],
  ],
  windows: [
    { at: { row: 0, col: 1 }, side: "top" },
    { at: { row: 0, col: 2 }, side: "top" },
    { at: { row: 3, col: 0 }, side: "left" },
    { at: { row: 4, col: 0 }, side: "left" },
    { at: { row: 1, col: 4 }, side: "right" },
    { at: { row: 3, col: 4 }, side: "right" },
    { at: { row: 4, col: 4 }, side: "right" },
    { at: { row: 7, col: 4 }, side: "right" },
    { at: { row: 7, col: 1 }, side: "bottom" },
  ],
  suspects: [
    {
      id: "A",
      name: "Arthur",
      pronoun: "er",
      clue: { text: "Er war im Fahrerbereich.", ...inArea("D") },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bianca",
      pronoun: "sie",
      clue: {
        text: "Alle außer ihr saßen auf einem Stuhl. Sie stand auf einem Teppich.",
        unary: (c) => !c.is(c.cell, "seat") && c.groundAt(c.cell) === "carpet",
        ...counting(onlyOneStanding),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Colin",
      pronoun: "er",
      clue: { text: "Er war neben einer Schlammpfütze.", ...beside("mud") },
      colour: "#0e7490",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Deborah",
      pronoun: "sie",
      clue: { text: "Sie war vor einem Fenster.", ...beforeWindow() },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "V",
      name: "Vincent",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FB}",
    },
  ],
  hints: [
    {
      text: "Laut Biancas Hinweis saßen alle außer ihr auf einem Stuhl. Das isoliert Arthur auf dem Stuhl im Fahrerbereich. Sperre seine Reihe und Spalte.",
      place: { A: { row: 6, col: 1 } },
    },
    {
      text: "Colin sitzt ebenfalls auf einem Stuhl und muss auf dem letzten Stuhl neben einer Schlammpfütze sein: R4 C5.",
      place: { C: { row: 3, col: 4 } },
    },
    {
      text: "Deborah sitzt ebenfalls auf einem Stuhl und muss auf dem letzten Stuhl vor einem Fenster sein: R1 C3.",
      place: { D: { row: 0, col: 2 } },
    },
    {
      text: "Das isoliert Bianca auf dem letzten Teppichfeld: R8 C4.",
      place: { B: { row: 7, col: 3 } },
    },
    {
      text: "Laut Biancas Hinweis sitzt auch Vincent auf einem Stuhl - auf dem letzten freien, in R2 C1, allein im hinteren Bereich mit Deborah. Deborah ist die Mörderin!",
      place: { V: { row: 1, col: 0 } },
    },
  ],
  solution: {
    A: { row: 6, col: 1 },
    B: { row: 7, col: 3 },
    C: { row: 3, col: 4 },
    D: { row: 0, col: 2 },
    V: { row: 1, col: 0 },
  },
};
