/**
 * Der Wunschbrunnen: a village square on Christmas Eve, and the child who
 * saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 20 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/20. Der Wunschbrunnen.png`, a
 * small, blurry photo of the page without a solution sheet - the solver
 * proves the solution is the only one). Title, story, map, figures and
 * clues are the book's; the hints are written here.
 *
 * Read from the page: the hatched things - poinsettias, the bread oven,
 * rocking horses, street lamps, the wishing well and the two tables with
 * candles in the inn - are nobody's; the straw bales are not hatched.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  cornerOf,
  figure,
  inMapCorners,
  rowsNorthOf,
  santa,
  santaWithAKid,
} from "../engine/christmas";
import { all, beside, column, inArea, own, row } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether no street lamp stands in the suspect's area. */
function noLampInArea(c: Context): boolean {
  return !c
    .cellsOf(c.areaOf(c.cell) ?? "")
    .some((cell) => c.is(cell, "streetLamp"));
}

/** The case. */
export const CHRISTMAS_WISHING_WELL: Level = {
  id: "christmas-wishing-well",
  name: "Der Wunschbrunnen",
  series: { book: "christmas", number: 20 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Dorf. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "B",
      name: "Bäckerei",
      at: "in der Bäckerei",
      ground: "floor",
      tint: "#eab08f",
      label: { row: 2, col: 2 },
    },
    {
      key: "L",
      name: "Spielzeugladen",
      at: "im Spielzeugladen",
      ground: "floor",
      tint: "#d5e3c4",
      label: { row: 2, col: 5 },
    },
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 4, col: 4 },
    },
    {
      key: "T",
      name: "Stall",
      at: "im Stall",
      ground: "floor",
      tint: "#dcc08e",
      label: { row: 7, col: 2 },
    },
    {
      key: "G",
      name: "Gasthaus",
      at: "im Gasthaus",
      ground: "floor",
      tint: "#b88a64",
      label: { row: 7, col: 5 },
    },
  ],
  areaMap: [
    "BBSSLLLL",
    "BBSSLLLL",
    "BBBSSLLL",
    "BBBSSSGG",
    "TTSSSSGG",
    "TTTSSGGG",
    "TTTSSGGG",
    "TTTSSGGG",
  ],
  thingMap: [
    ".p..p..r",
    ".o.l....",
    "p..l...r",
    ".p.....t",
    "...w.ltp",
    "h.......",
    "..h.l...",
    "hh......",
  ],
  things: {
    h: "hay",
    l: "streetLamp",
    o: "breadOven",
    p: "poinsettia",
    r: "rockingHorse",
    t: "table",
    w: "well",
  },
  extraThings: {
    ...CHRISTMAS_THINGS,
    well: { name: "Wunschbrunnen", emoji: "\u{26F2}", standable: false },
  },
  suspects: [
    figure("A", { text: "Ich war im Gasthaus.", ...inArea("G") }),
    figure("F", {
      text: "Ich war in der untersten Zeile. In meinem Bereich war keine Straßenlampe.",
      ...all(row(8), own(noLampInArea)),
    }),
    figure("G", {
      text: "Ich war im Bereich mit den Strohballen.",
      ...inArea("T"),
    }),
    figure("O", {
      text: "Ich war neben dem Brotofen oder dem Wunschbrunnen.",
      ...own((c) => c.beside(c.cell, "breadOven") || c.beside(c.cell, "well")),
    }),
    figure("T", {
      text: "Ich war neben dem Wunschbrunnen und genau eine Zeile südlich von Óscar.",
      ...all(beside("well"), rowsNorthOf("O", -1)),
    }),
    figure("V", {
      text: "Ich war in einer Ecke des Gasthauses.",
      ...cornerOf("G"),
    }),
    figure("Z", { text: "Ich war in der fünften Spalte.", ...column(5) }),
    santa(),
  ],
  rules: [
    {
      text: "Genau eine Person war in einer Ecke des Plans.",
      check: inMapCorners(1),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Im Gasthaus waren Astro und Vega, Vega in einer Ecke: R4 C7, R6 C6, R8 C6 oder R8 C8. Gus war im Stall. Fritz war in der untersten Zeile in einem Bereich ohne Straßenlampe - im Stall oder im Gasthaus.",
    },
    {
      text: "Tom war neben dem Wunschbrunnen (R4 C4, R5 C3, R5 C5 oder R6 C4) und genau eine Zeile südlich von Óscar, der neben dem Brotofen oder dem Wunschbrunnen war. Zoe war in Spalte 5.",
    },
    {
      text: "Genau eine Person war in einer Ecke des Plans. Spielt man Gasthaus und Stall durch, bleibt nur: Fritz in R8 C8, Vega in R6 C6, Astro in R7 C7 und Gus in R5 C1.",
      place: {
        F: { row: 7, col: 7 },
        V: { row: 5, col: 5 },
        A: { row: 6, col: 6 },
        G: { row: 4, col: 0 },
      },
    },
    {
      text: "Die Zeilen 5 und 6 sind besetzt: Tom war in R4 C4 neben dem Wunschbrunnen, Óscar eine Zeile nördlich neben dem Brotofen in R3 C2. Zoe war in Spalte 5 - frei ist dort nur noch R2 C5.",
      place: {
        T: { row: 3, col: 3 },
        O: { row: 2, col: 1 },
        Z: { row: 1, col: 4 },
      },
    },
    {
      text: "Frei bleibt R1 C3 auf der Straße - dort ist der Weihnachtsmann, allein mit Tom. Tom hat den Weihnachtsmann gesehen!",
      place: { W: { row: 0, col: 2 } },
    },
  ],
  solution: {
    W: { row: 0, col: 2 },
    Z: { row: 1, col: 4 },
    O: { row: 2, col: 1 },
    T: { row: 3, col: 3 },
    G: { row: 4, col: 0 },
    V: { row: 5, col: 5 },
    A: { row: 6, col: 6 },
    F: { row: 7, col: 7 },
  },
};
