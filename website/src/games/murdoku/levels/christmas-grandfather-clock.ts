/**
 * Die Standuhr: a big house on Christmas Eve, and the child who saw the
 * Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 42 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/42. Die Standuhr.png`, a small
 * photo of the page without a solution sheet - the solver proves the
 * solution is the only one). Title, story, map, figures and clues are the
 * book's; the hints are written here.
 *
 * Read from the page: the chairs and the two beds (two fields each) are not
 * hatched - somebody can be on them; the pictures ("Bild"), poinsettias,
 * tables, the grandfather clock, the doll's house, the fireplace, the desk
 * and the coat stand ("Kleiderständer") are hatched. The fireplace (R6
 * C1-C2) has no wall below it and is read as part of the living room - the
 * "Bereich mit dem Kamin". Fireplace, desk, dining table and beds are one
 * piece each.
 */
import {
  apart,
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  besideCount,
  cornerOf,
  figure,
  onlyOneBeside,
  rowsNorthOf,
  santa,
  santaWithAKid,
} from "../engine/christmas";
import { all, inArea, on, own } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const CHRISTMAS_GRANDFATHER_CLOCK: Level = {
  id: "christmas-grandfather-clock",
  name: "Die Standuhr",
  series: { book: "christmas", number: 42 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Haus. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#ecd0cf",
      label: { row: 1, col: 3 },
    },
    {
      key: "A",
      name: "Schlafzimmer 1",
      at: "im Schlafzimmer 1",
      ground: "floor",
      tint: "#b9c3a5",
      label: { row: 1, col: 6 },
    },
    {
      key: "Z",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#a8958a",
      label: { row: 4, col: 0 },
    },
    {
      key: "F",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#c99a8a",
      label: { row: 5, col: 3 },
    },
    {
      key: "P",
      name: "Spielzimmer",
      at: "im Spielzimmer",
      ground: "floor",
      tint: "#ead7c4",
      label: { row: 3, col: 6 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 7, col: 0 },
    },
    {
      key: "B",
      name: "Arbeitszimmer",
      at: "im Arbeitszimmer",
      ground: "floor",
      tint: "#a1887f",
      label: { row: 7, col: 7 },
    },
    {
      key: "E",
      name: "Eingangsbereich",
      at: "im Eingangsbereich",
      ground: "floor",
      tint: "#f1e7da",
      label: { row: 9, col: 1 },
    },
    {
      key: "C",
      name: "Schlafzimmer 2",
      at: "im Schlafzimmer 2",
      ground: "floor",
      tint: "#b9c3a5",
      label: { row: 9, col: 6 },
    },
  ],
  areaMap: [
    "KKKKKAAAAA",
    "KKKKKAAAAA",
    "ZZZZFFPPPP",
    "ZZZZFFPPPP",
    "ZZFFFFFFPP",
    "WWFFFFFFBB",
    "WWWWFFBBBB",
    "WWWWFFBBBB",
    "EEEEECCCCC",
    "EEEEECCCCC",
  ],
  thingMap: [
    "p......i.b",
    ".tc......b",
    "..c..u.i.d",
    ".ttt......",
    "..i....i.p",
    "kkp.....ss",
    "......i...",
    "...p.p....",
    "..i...p..b",
    "g...p....b",
  ],
  things: {
    b: "quiltBed",
    c: "chair",
    d: "dollhouse",
    g: "coatStand",
    i: "framedPicture",
    k: "fireplace",
    p: "poinsettia",
    s: "desk",
    t: "table",
    u: "grandfatherClock",
  },
  extraThings: {
    ...CHRISTMAS_THINGS,
    framedPicture: {
      name: "Bild",
      emoji: "\u{1F5BC}\u{FE0F}",
      standable: false,
    },
    coatStand: {
      name: "Kleiderständer",
      emoji: "\u{1F9E5}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 9 }, rows: 2, cols: 1 },
    { at: { row: 3, col: 1 }, rows: 1, cols: 3 },
    { at: { row: 5, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 9 }, rows: 2, cols: 1 },
  ],
  suspects: [
    figure("D", {
      text: "Ich war im Schlafzimmer 1 und in einer ungeraden Spalte.",
      ...all(
        inArea("A"),
        own((c) => c.cell.col % 2 === 0),
      ),
    }),
    figure("E", {
      text: "Ich war genau eine Zeile nördlich von Leo.",
      ...rowsNorthOf("L", 1),
    }),
    figure("F", { text: "Ich war im Bereich mit dem Kamin.", ...inArea("W") }),
    figure("G", {
      text: "Ich war neben dem Kleiderständer oder dem Puppenhaus.",
      ...own(
        (c) => c.beside(c.cell, "coatStand") || c.beside(c.cell, "dollhouse"),
      ),
    }),
    figure("H", {
      text: "Außer mir war niemand neben einem Weihnachtsstern.",
      ...onlyOneBeside("poinsettia"),
    }),
    figure("J", { text: "Ich war nicht mit Hugo zusammen.", ...apart("H") }),
    figure("L", { text: "Ich war in einem Bett.", ...on("quiltBed") }),
    figure("O", {
      text: "Ich war in einer Ecke des Spielzimmers und genau eine Zeile nördlich von Jojo.",
      ...all(cornerOf("P"), rowsNorthOf("J", 1)),
    }),
    figure("T", { text: "Ich war in einer Ecke der Küche.", ...cornerOf("K") }),
    santa(),
  ],
  rules: [
    {
      text: "Genau eine Person war neben einem Bild.",
      check: besideCount("framedPicture", 1),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Die Zeilen 1 und 2 gehören Küche und Schlafzimmer 1. Tom war in einer Ecke der Küche, Duna im Schlafzimmer 1 in einer ungeraden Spalte - die beiden teilen sich die Zeilen 1 und 2. Leo kann also nicht im Bett oben sein: Leo lag im Bett in Spalte 10 unten (R9 oder R10), Emma genau eine Zeile nördlich.",
    },
    {
      text: "Gus war neben dem Kleiderständer (R9 C1 oder R10 C2) oder dem Puppenhaus. Óscar war in einer Ecke des Spielzimmers, Jojo eine Zeile südlich von ihm und nicht mit Hugo zusammen. Hugo war der Einzige neben einem Weihnachtsstern, und genau eine Person war neben einem Bild.",
    },
    {
      text: "Spielt man die Ecken durch, bleiben Óscar in R3 C7 und Jojo in R4 C1 im Esszimmer. Leo lag in R9 C10, Emma war in R8 C8 im Arbeitszimmer, Gus in R10 C2 neben dem Kleiderständer.",
      place: {
        O: { row: 2, col: 6 },
        J: { row: 3, col: 0 },
        L: { row: 8, col: 9 },
        E: { row: 7, col: 7 },
        G: { row: 9, col: 1 },
      },
    },
    {
      text: "Duna war im Schlafzimmer 1 in R2 C9, Tom in der Küchenecke R1 C5. Fritz war im Bereich mit dem Kamin: R7 C3. Hugo stand neben dem Weihnachtsstern in R6 C4 im Flur.",
      place: {
        D: { row: 1, col: 8 },
        T: { row: 0, col: 4 },
        F: { row: 6, col: 2 },
        H: { row: 5, col: 3 },
      },
    },
    {
      text: "Frei bleibt R5 C6 im Flur - dort ist der Weihnachtsmann, allein mit Hugo. Hugo hat den Weihnachtsmann gesehen!",
      place: { W: { row: 4, col: 5 } },
    },
  ],
  solution: {
    T: { row: 0, col: 4 },
    D: { row: 1, col: 8 },
    O: { row: 2, col: 6 },
    J: { row: 3, col: 0 },
    W: { row: 4, col: 5 },
    H: { row: 5, col: 3 },
    F: { row: 6, col: 2 },
    E: { row: 7, col: 7 },
    L: { row: 8, col: 9 },
    G: { row: 9, col: 1 },
  },
};
