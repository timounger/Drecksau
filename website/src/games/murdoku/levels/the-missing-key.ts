/**
 * Der verschwundene Schlüssel: Walter's front door key in the big water bowl.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/09. Der verschwundene Schlüssel.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Sonny.
 */
import { beside, inArea, on } from "../engine/clues";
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
export const THE_MISSING_KEY: Level = {
  id: "waudoku-the-missing-key",
  name: "Der verschwundene Schlüssel",
  series: { book: "waudoku", number: 9 },
  story:
    "Den ganzen Vormittag suchte Walter seinen Haustürschlüssel. Er drehte jede Jackentasche um und schaute sogar im Kühlschrank nach, weil ihm das schon einmal passiert war. Gefunden hat ihn schließlich Jana, und zwar am Empfang auf dem Boden des großen Wassernapfs. Der Schlüssel war blitzsauber und ein bisschen angesabbert. Wer hatte ihn dort so sorgfältig abgelegt?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat den Schlüssel im Wassernapf versteckt" },
  areas: [
    room("W", "flat", { row: 0, col: 0 }),
    room("E", "reception", { row: 0, col: 4 }),
    room("K", "kitchen", { row: 4, col: 1 }),
    room("V", "conservatory", { row: 4, col: 4 }),
  ],
  areaMap: ["WWWEEE", "WWWEEE", "WWWVVV", "KKKVVV", "KKKVVV", "KKKVVV"],
  thingMap: ["..yd..", "...ot.", ".sz.w.", "......", "...a..", "frv.lb"],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 1, col: 0 }, side: "left" },
    { at: { row: 2, col: 5 }, side: "right" },
  ],
  suspects: [
    resident("C", {
      text: "Sie war neben dem Futtersack.",
      ...beside("feedSack"),
    }),
    resident("P", { text: "Er war auf dem Sitzsack.", ...on("beanbag") }),
    resident("W", { text: "Er war auf dem Liegestuhl.", ...on("deckchair") }),
    resident("S", { text: "Er war neben der Kommode.", ...beside("dresser") }),
    resident("T", { text: "Sie war in der Futterküche.", ...inArea("K") }),
    indiz("Der Schlüssel im Wassernapf", "er", "\u{1F511}"),
  ],
  rules: [
    {
      text: "Bleistift, bitte. Walter hat einmal ein Rätsel mit Kuli gelöst und danach eine Stunde lang versucht, seine Fehler wegzuradieren.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Sitzsack und Liegestuhl gibt es nur einmal: Pepe war in R3 C2, Walter in R6 C5.",
      place: { P: { row: 2, col: 1 }, W: { row: 5, col: 4 } },
    },
    {
      text: "Chica war neben dem Futtersack: R5 C1 oder R6 C2. Zeile 6 gehört Walter, also R5 C1.",
      place: { C: { row: 4, col: 0 } },
    },
    {
      text: "Sonny war neben der Kommode am Empfang: R1 C5 oder R2 C4. Spalte 5 gehört Walter, also R2 C4.",
      place: { S: { row: 1, col: 3 } },
    },
    {
      text: "Tundra war in der Futterküche. Frei ist dort nur noch Zeile 4, und von den freien Spalten 3 und 6 gehört nur Spalte 3 zur Küche: R4 C3.",
      place: { T: { row: 3, col: 2 } },
    },
    {
      text: "Das letzte freie Feld ist R1 C6 am Empfang - dort liegt der Schlüssel im Wassernapf. Am Empfang war nur Sonny: Sonny hat den Schlüssel im Wassernapf versteckt!",
      place: { I: { row: 0, col: 5 } },
    },
  ],
  solution: {
    C: { row: 4, col: 0 },
    P: { row: 2, col: 1 },
    W: { row: 5, col: 4 },
    S: { row: 1, col: 3 },
    T: { row: 3, col: 2 },
    I: { row: 0, col: 5 },
  },
};
