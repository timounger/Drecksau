/**
 * Überschwemmung: the knocked-over water bowl in the conservatory.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/07. Überschwemmung.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Hektor.
 */
import { all, beside, inArea, on } from "../engine/clues";
import type { Level } from "../engine/types";
import {
  indiz,
  resident,
  room,
  WAUDOKU_CULPRIT,
  WAUDOKU_KEYS,
  WAUDOKU_THINGS,
} from "../engine/waudoku";

/** The case. */
export const FLOOD: Level = {
  id: "waudoku-flood",
  name: "Überschwemmung",
  series: { book: "waudoku", number: 7 },
  story:
    "Im Wintergarten steht immer eine große Schale mit frischem Wasser, denn an sonnigen Tagen wird es dort richtig warm. Heute stand sie nicht mehr. Sie lag umgedreht in einer Pfütze, die fast bis zur Tür reichte. Walter holte seufzend den Wischmopp und zählte dabei die nassen Pfotenabdrücke, aber es waren viel zu viele, um daraus schlau zu werden. Wer hatte die Überschwemmung ausgelöst?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Überschwemmung ausgelöst" },
  areas: [
    room("W", "flat", { row: 1, col: 0 }),
    room("K", "kitchen", { row: 5, col: 0 }),
    room("G", "garden", { row: 3, col: 4 }),
    room("V", "conservatory", { row: 4, col: 3 }),
  ],
  areaMap: ["WWGGGG", "WWGGGG", "KKGGGG", "KKGGGG", "KKVVVV", "KKVVVV"],
  thingMap: ["oypw..", "d..ws.", ".k....", "...g.l", ".f....", ".v.alb"],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 3, col: 0 }, side: "left" },
    { at: { row: 5, col: 2 }, side: "bottom" },
  ],
  suspects: [
    resident("B", { text: "Er war auf der Gartenbank.", ...on("gardenBench") }),
    resident("H", {
      text: "Er war neben dem Liegestuhl.",
      ...beside("deckchair"),
    }),
    resident("P", { text: "Er war neben der Kommode.", ...beside("dresser") }),
    resident("T", { text: "Sie war auf dem Ohrensessel.", ...on("armchair") }),
    resident("C", {
      text: "Sie war neben dem Liegestuhl. Sie war im Garten.",
      ...all(beside("deckchair"), inArea("G")),
    }),
    indiz("Die umgestoßene Wasserschale", "sie", "\u{1F963}"),
  ],
  rules: [
    {
      text: "Vor einem Fenster heißt auf dem Feld direkt am Fenster. Im Garten gibt es keine Fenster, dort gibt es nur Himmel.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Gartenbank und Ohrensessel gibt es nur einmal: Brösel war in R4 C4, Tundra in R1 C1.",
      place: { B: { row: 3, col: 3 }, T: { row: 0, col: 0 } },
    },
    {
      text: "Pepe war neben der Kommode in Walters Wohnung: R1 C1 oder R2 C2. R1 C1 hat Tundra, also R2 C2.",
      place: { P: { row: 1, col: 1 } },
    },
    {
      text: "Chica war im Garten neben dem Liegestuhl: R3 C6 oder R4 C5. Zeile 4 gehört Brösel, also R3 C6.",
      place: { C: { row: 2, col: 5 } },
    },
    {
      text: "Hektor war neben einem Liegestuhl. Im Garten ist keiner mehr frei; neben dem Liegestuhl im Wintergarten liegt R5 C5.",
      place: { H: { row: 4, col: 4 } },
    },
    {
      text: "Das letzte freie Feld ist R6 C3 im Wintergarten - dort liegt die umgestoßene Wasserschale. Im Wintergarten war nur Hektor: Hektor hat die Überschwemmung ausgelöst!",
      place: { I: { row: 5, col: 2 } },
    },
  ],
  solution: {
    B: { row: 3, col: 3 },
    H: { row: 4, col: 4 },
    P: { row: 1, col: 1 },
    T: { row: 0, col: 0 },
    C: { row: 2, col: 5 },
    I: { row: 5, col: 2 },
  },
};
