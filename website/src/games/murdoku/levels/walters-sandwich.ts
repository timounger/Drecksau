/**
 * Walters Pausenbrot: Walter's sandwich, gone from the dog kitchen.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/04. Walters Pausenbrot.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Otto.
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
export const WALTERS_SANDWICH: Level = {
  id: "waudoku-walters-sandwich",
  name: "Walters Pausenbrot",
  series: { book: "waudoku", number: 4 },
  story:
    "Walter hatte sich sein Lieblingsbrot geschmiert, Leberwurst mit Gurke, und es in der Futterküche auf die Arbeitsfläche gelegt. Dann ging er kurz hinaus zum Briefkasten. Als er zurückkam, lag dort nur noch das Butterbrotpapier, blank geleckt und ohne einen einzigen Krümel. Wer hatte Walters kleine Zwischenmahlzeit gestohlen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat Walters Pausenbrot gestohlen" },
  areas: [
    room("E", "reception", { row: 2, col: 0 }),
    room("V", "conservatory", { row: 1, col: 4 }),
    room("L", "hall", { row: 3, col: 3 }),
    room("K", "kitchen", { row: 5, col: 4 }),
  ],
  areaMap: ["EEVVVV", "EEVVVV", "EEVVVV", "LLLLLL", "KKKKKK", "KKKKKK"],
  thingMap: ["yr..l.", ".t.p..", "..w.b.", "dks...", "k...ro", "..f..."],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 0 }, side: "top" },
    { at: { row: 0, col: 5 }, side: "right" },
  ],
  suspects: [
    resident("J", { text: "Sie war auf dem Sitzsack.", ...on("beanbag") }),
    resident("O", {
      text: "Er war neben dem Futtersack.",
      ...beside("feedSack"),
    }),
    resident("K", {
      text: "Er war neben dem Tresen. Er war auf dem Teppich.",
      ...all(beside("counter"), on("rug")),
    }),
    resident("S", { text: "Er war im Wintergarten.", ...inArea("V") }),
    resident("T", {
      text: "Sie war neben dem Pflanzkübel.",
      ...beside("planter"),
    }),
    indiz("Das leere Butterbrotpapier", "er", "\u{1F96A}"),
  ],
  rules: [
    {
      text: "„Neben“ heißt direkt darüber, darunter, links oder rechts und zwar im selben Raum. Ich sage das nur einmal, merk's dir gut.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Jana war auf dem einzigen Sitzsack: R4 C3. Karlo war auf einem Teppich neben dem Tresen - nur der Teppich am Empfang liegt daneben: R1 C2.",
      place: { J: { row: 3, col: 2 }, K: { row: 0, col: 1 } },
    },
    {
      text: "Otto war neben dem Futtersack: R6 C2, R6 C4 oder R5 C3. Spalte 2 gehört Karlo, Spalte 3 Jana, also R6 C4.",
      place: { O: { row: 5, col: 3 } },
    },
    {
      text: "Tundra war neben dem Pflanzkübel im Wintergarten. Zeile 1 gehört Karlo, Spalte 3 Jana und Spalte 4 Otto: Es bleibt R2 C5.",
      place: { T: { row: 1, col: 4 } },
    },
    {
      text: "Sonny war im Wintergarten. Frei ist dort nur noch Zeile 3, und in den freien Spalten 1 und 6 gehört nur R3 C6 zum Wintergarten.",
      place: { S: { row: 2, col: 5 } },
    },
    {
      text: "Das letzte freie Feld ist R5 C1, das Bodenkissen in der Futterküche - dort liegt das Butterbrotpapier. In der Futterküche war nur Otto: Otto hat Walters Pausenbrot gestohlen!",
      place: { I: { row: 4, col: 0 } },
    },
  ],
  solution: {
    J: { row: 3, col: 2 },
    O: { row: 5, col: 3 },
    K: { row: 0, col: 1 },
    S: { row: 2, col: 5 },
    T: { row: 1, col: 4 },
    I: { row: 4, col: 0 },
  },
};
