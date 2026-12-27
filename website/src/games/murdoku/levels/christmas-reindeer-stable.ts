/**
 * Im Rentierstall: the Weihnachtsmann's yard with the reindeer stable on
 * Christmas Eve, and the child who saw him.
 *
 * @module
 * @remarks
 * After case 29 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/29. Im Rentierstall.png`, a small
 * photo of the page without a solution sheet - the solver proves the
 * solution is the only one). Title, story, map, figures and clues are the
 * book's; the hints are written here.
 *
 * Read from the page: the sleigh (three fields), the two benches (two
 * fields each) and the straw bales are not hatched - somebody can be on
 * them; the snow firs, the wrapping table (a plain table here), the
 * poinsettias and the cauldron in the kitchen are hatched. The snowy path
 * down the middle has no sign of its own and is read as part of the Hof,
 * which it joins at the bottom.
 */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  besideCount,
  cornerOf,
  directionOf,
  figure,
  inMapCorners,
  rowsNorthOf,
  santa,
  santaWithAKid,
  together,
} from "../engine/christmas";
import { all, beside, column, inArea, on, own } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const CHRISTMAS_REINDEER_STABLE: Level = {
  id: "christmas-reindeer-stable",
  name: "Im Rentierstall",
  series: { book: "christmas", number: 29 },
  story:
    "Heute Nacht packt der Weihnachtsmann in der Werkstatt Geschenke. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "R",
      name: "Rentierstall",
      at: "im Rentierstall",
      ground: "floor",
      tint: "#e3c88f",
      label: { row: 4, col: 0 },
    },
    {
      key: "H",
      name: "Hof",
      at: "im Hof",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 7, col: 4 },
    },
    {
      key: "S",
      name: "Schlittenhalle",
      at: "in der Schlittenhalle",
      ground: "floor",
      tint: "#dcc0a0",
      label: { row: 3, col: 5 },
    },
    {
      key: "E",
      name: "Einpackraum",
      at: "im Einpackraum",
      ground: "floor",
      tint: "#d98c95",
      label: { row: 5, col: 5 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#d5e3c4",
      label: { row: 7, col: 2 },
    },
  ],
  areaMap: [
    "RRRHHSSS",
    "RRHHHSSS",
    "RRRHHSSS",
    "RRHHHSSS",
    "RRRHHEEE",
    "RRHHHEEE",
    "KKKKHHHH",
    "KKKKHHHH",
  ],
  thingMap: [
    "...b...g",
    "h..bf..g",
    "....f..g",
    "h.......",
    "..h.ftt.",
    "h.f.....",
    ".....bb.",
    "pk.p...f",
  ],
  things: {
    b: "woodBench",
    f: "snowFir",
    g: "sleigh",
    h: "hay",
    k: "cauldron",
    p: "poinsettia",
    t: "table",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [
    { at: { row: 0, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 0, col: 7 }, rows: 3, cols: 1 },
    { at: { row: 4, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 5 }, rows: 1, cols: 2 },
  ],
  suspects: [
    figure("A", {
      text: "Ich war im Schlitten des Weihnachtsmanns und genau eine Zeile nördlich von Óscar.",
      ...all(on("sleigh"), rowsNorthOf("O", 1)),
    }),
    figure("F", {
      text: "Ich war neben einem Weihnachtsstern.",
      ...beside("poinsettia"),
    }),
    figure("G", { text: "Ich war im Einpackraum.", ...inArea("E") }),
    figure("I", {
      text: "Ich war südlich von Fritz.",
      ...directionOf("F", "south"),
    }),
    figure("J", {
      text: "Ich war mit Leo zusammen und in einer ungeraden Zeile.",
      ...all(
        together("L"),
        own((c) => c.cell.row % 2 === 0),
      ),
    }),
    figure("L", {
      text: "Ich war in einer Ecke des Rentierstalls.",
      ...cornerOf("R"),
    }),
    figure("O", {
      text: "Ich war in der zweiten Spalte und weder in der obersten noch in der untersten Zeile.",
      ...all(
        column(2),
        own((c) => c.cell.row !== 0 && c.cell.row !== c.rows - 1),
      ),
    }),
    santa(),
  ],
  rules: [
    {
      text: "Niemand war in einer Ecke des Plans.",
      check: inMapCorners(0),
    },
    {
      text: "Genau zwei Personen waren neben einer Schneetanne.",
      check: besideCount("snowFir", 2),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Astro war im Schlitten (Spalte 8, Zeilen 1 bis 3), aber niemand war in einer Ecke des Plans - also R2 C8 oder R3 C8. Óscar war genau eine Zeile südlich in Spalte 2: R3 C2 oder R4 C2.",
    },
    {
      text: "Fritz war neben einem Weihnachtsstern - die stehen nur in der Küche: R7 C1, R7 C4 oder R8 C3. Iris war südlich von Fritz, also war Fritz in Zeile 7 und Iris in Zeile 8.",
    },
    {
      text: "Leo war in einer Ecke des Rentierstalls, Jojo mit ihm im Rentierstall in einer ungeraden Zeile. Gus war im Einpackraum. Spielt man die Zeilen durch, bleiben Leo in R1 C3, Astro in R2 C8, Óscar in R3 C2 und Jojo in R5 C1.",
      place: {
        L: { row: 0, col: 2 },
        A: { row: 1, col: 7 },
        O: { row: 2, col: 1 },
        J: { row: 4, col: 0 },
      },
    },
    {
      text: "Gus war im Einpackraum in Zeile 6: R6 C6. Fritz war in R7 C4 neben dem Weihnachtsstern, Iris in Zeile 8 südlich von ihm: R8 C7 im Hof.",
      place: {
        G: { row: 5, col: 5 },
        F: { row: 6, col: 3 },
        I: { row: 7, col: 6 },
      },
    },
    {
      text: "Frei bleibt R4 C5 im Hof, zwischen zwei Schneetannen - dort ist der Weihnachtsmann, allein mit Iris. Genau zwei Personen sind neben einer Schneetanne: er und Iris. Iris hat den Weihnachtsmann gesehen!",
      place: { W: { row: 3, col: 4 } },
    },
  ],
  solution: {
    L: { row: 0, col: 2 },
    A: { row: 1, col: 7 },
    O: { row: 2, col: 1 },
    W: { row: 3, col: 4 },
    J: { row: 4, col: 0 },
    G: { row: 5, col: 5 },
    F: { row: 6, col: 3 },
    I: { row: 7, col: 6 },
  },
};
