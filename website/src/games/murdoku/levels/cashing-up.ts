/**
 * Kassensturz: biscuit crumbs in the till at the reception.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/49. Kassensturz.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Karlo.
 */
import { all, beside, inArea, not, on } from "../engine/clues";
import type { Level } from "../engine/types";
import {
  aloneWith,
  from,
  indiz,
  resident,
  room,
  WAUDOKU_CULPRIT,
  WAUDOKU_KEYS,
  WAUDOKU_THINGS,
} from "../engine/waudoku";

/** The case. */
export const CASHING_UP: Level = {
  id: "waudoku-cashing-up",
  name: "Kassensturz",
  series: { book: "waudoku", number: 49 },
  story:
    "Walter zählt jeden Abend die Kasse am Empfang, bevor er sie abschließt. Heute klemmte die Schublade. Als er sie endlich aufbekam, lagen zwischen den Münzen lauter Kekskrümel, und der Zwanzig-Euro-Schein hatte einen feuchten Rand. Das Geld war vollständig, die Kekse aus dem Glas daneben waren es nicht mehr. Wer hatte die Kasse als Vorratsschrank benutzt?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Kasse als Vorratsschrank benutzt" },
  areas: [
    room("G", "garden", { row: 7, col: 0 }),
    room("V", "conservatory", { row: 4, col: 2 }),
    room("W", "flat", { row: 7, col: 2 }),
    room("L", "hall", { row: 8, col: 5 }),
    room("E", "reception", { row: 2, col: 7 }),
    room("C", "cuddleRoom", { row: 7, col: 7 }),
  ],
  areaMap: [
    "GGVVVLEEE",
    "GGVVVLEEE",
    "GGVVVLEEE",
    "GGVVVLCCC",
    "GGVVVLCCC",
    "GGWWWLCCC",
    "GGWWWLCCC",
    "GGWWWLCCC",
    "GGWWWLCCC",
  ],
  thingMap: [
    "..w.....k",
    ".s...pt..",
    "...kl.r..",
    "p..b.d...",
    "....o....",
    ".w..z...y",
    ".g....dod",
    "....ar...",
    "plys...bk",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 6 }, side: "top" },
    { at: { row: 3, col: 8 }, side: "right" },
    { at: { row: 8, col: 2 }, side: "bottom" },
  ],
  suspects: [
    resident("C", {
      text: "Sie war auf dem Sitzsack. Sie war neben dem Sofa.",
      ...all(on("beanbag"), beside("sofa")),
    }),
    resident("H", {
      text: "Er war neben der Gartenbank.",
      ...beside("gardenBench"),
    }),
    resident("M", {
      text: "Er war auf dem Ohrensessel. Er war nicht im Kuschelzimmer.",
      ...all(on("armchair"), not(inArea("C"))),
    }),
    resident("O", { text: "Er war westlich von Karlo.", ...from("west", "K") }),
    resident("L", {
      text: "Sie war neben dem Sitzsack.",
      ...beside("beanbag"),
    }),
    resident("K", { text: "Er war neben dem Teppich.", ...beside("rug") }),
    resident("J", {
      text: "Sie war auf dem Teppich. Sie war im Flur.",
      ...all(on("rug"), inArea("L")),
    }),
    resident("T", {
      text: "Sie war allein mit Chica in einem Raum.",
      ...aloneWith("C"),
    }),
    indiz("Die Kekskrümel in der Kasse", "sie", "\u{1F4B6}"),
  ],
  rules: [
    {
      text: "Besteht ein Hinweis aus zwei Sätzen, müssen beide stimmen. Ein halb richtiges Feld ist ein falsches Feld.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Chica war auf einem Sitzsack neben dem Sofa: R9 C4 in Walters Wohnung. Moritz war auf einem Ohrensessel außerhalb des Kuschelzimmers: R5 C5 im Wintergarten. Jana war auf dem Teppich im Flur: R8 C6.",
      place: {
        C: { row: 8, col: 3 },
        M: { row: 4, col: 4 },
        J: { row: 7, col: 5 },
      },
    },
    {
      text: "Hektor war neben der Gartenbank: R8 C2 oder R7 C1. Zeile 8 gehört Jana, also R7 C1.",
      place: { H: { row: 6, col: 0 } },
    },
    {
      text: "Tundra war allein mit Chica in Walters Wohnung. Dort ist nur noch Zeile 6 frei, und von den Spalten bleibt nur Spalte 3: R6 C3.",
      place: { T: { row: 5, col: 2 } },
    },
    {
      text: "Karlo war neben einem Teppich. Frei sind noch die Zeilen 1 bis 4 und die Spalten 2, 7, 8 und 9. Neben dem Teppich am Empfang liegt R3 C8, neben dem im Flur ist nichts mehr frei: Karlo war in R3 C8.",
      place: { K: { row: 2, col: 7 } },
    },
    {
      text: "Lady Keks war neben einem Sitzsack: Übrig ist nur R1 C2 neben dem Sitzsack im Garten. Otto war westlich von Karlo, also in Spalte 7, und in Zeile 4, denn in R2 C7 steht der Tresen: R4 C7.",
      place: { L: { row: 0, col: 1 }, O: { row: 3, col: 6 } },
    },
    {
      text: "Das letzte freie Feld ist R2 C9 am Empfang - dort sind die Kekskrümel in der Kasse. Am Empfang war nur Karlo: Karlo hat die Kasse als Vorratsschrank benutzt!",
      place: { I: { row: 1, col: 8 } },
    },
  ],
  solution: {
    C: { row: 8, col: 3 },
    H: { row: 6, col: 0 },
    M: { row: 4, col: 4 },
    O: { row: 3, col: 6 },
    L: { row: 0, col: 1 },
    K: { row: 2, col: 7 },
    J: { row: 7, col: 5 },
    T: { row: 5, col: 2 },
    I: { row: 1, col: 8 },
  },
};
