/**
 * Stiefel ohne Schnürsenkel: the missing bootlace from Walter's flat.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/02. Stiefel ohne Schnürsenkel.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Chica.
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
export const BOOT_WITHOUT_LACES: Level = {
  id: "waudoku-boot-without-laces",
  name: "Stiefel ohne Schnürsenkel",
  series: { book: "waudoku", number: 2 },
  story:
    "Als Walter vom Einkaufen zurückkam, wollte er schnell in seine Wanderstiefel schlüpfen, die in seiner Wohnung neben der Tür standen. Der linke Stiefel war in Ordnung. Beim rechten fehlte der Schnürsenkel, und zwar komplett, von oben bis unten sauber herausgezogen. Walter suchte die ganze Wohnung ab und fand keine Spur davon. Wer hatte sich da ein neues Spielzeug besorgt?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat den Schnürsenkel stibitzt" },
  areas: [
    room("S", "playroom", { row: 2, col: 0 }),
    room("L", "hall", { row: 3, col: 3 }),
    room("G", "garden", { row: 4, col: 4 }),
    room("W", "flat", { row: 4, col: 0 }),
  ],
  areaMap: ["SSSLGG", "SSSLGG", "SSSLGG", "WWWLGG", "WWWLGG", "WWWLGG"],
  thingMap: ["..f..l", "b.....", ".s.k..", "....g.", "..ys..", ".apdpw"],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 1 }, side: "top" },
    { at: { row: 5, col: 0 }, side: "left" },
  ],
  suspects: [
    resident("B", { text: "Er war im Flur.", ...inArea("L") }),
    resident("K", {
      text: "Er war neben dem Liegestuhl.",
      ...beside("deckchair"),
    }),
    resident("P", { text: "Er war auf dem Sitzsack.", ...on("beanbag") }),
    resident("C", { text: "Sie war auf dem Sofa.", ...on("sofa") }),
    resident("E", { text: "Er war auf der Gartenbank.", ...on("gardenBench") }),
    indiz("Der fehlende Schnürsenkel", "er", "\u{1F45F}"),
  ],
  rules: [
    {
      text: "Auf dunklen Möbeln ist in diesen Rätseln niemand. Chica versucht zwar jeden Tag, auf die Kommode zu kommen, schafft es aber nicht.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Sofa und Gartenbank gibt es nur einmal: Chica war auf dem Sofa in R5 C3, Egon auf der Gartenbank in R4 C5.",
      place: { C: { row: 4, col: 2 }, E: { row: 3, col: 4 } },
    },
    {
      text: "Karlo war neben dem Liegestuhl im Garten: R1 C5 oder R2 C6. Spalte 5 gehört Egon, also R2 C6.",
      place: { K: { row: 1, col: 5 } },
    },
    {
      text: "Pepe war auf einem Sitzsack. Der im Flur liegt in Chicas Zeile 5, also bleibt der im Spielzimmer: R3 C2.",
      place: { P: { row: 2, col: 1 } },
    },
    {
      text: "Brösel war im Flur, in Spalte 4. Frei sind noch die Zeilen 1 und 6, und in R6 C4 steht die Kommode: Brösel war in R1 C4.",
      place: { B: { row: 0, col: 3 } },
    },
    {
      text: "Das letzte freie Feld ist R6 C1 in Walters Wohnung - dort liegt der Schnürsenkel. In Walters Wohnung war nur Chica: Chica hat den Schnürsenkel stibitzt!",
      place: { I: { row: 5, col: 0 } },
    },
  ],
  solution: {
    B: { row: 0, col: 3 },
    K: { row: 1, col: 5 },
    P: { row: 2, col: 1 },
    C: { row: 4, col: 2 },
    E: { row: 3, col: 4 },
    I: { row: 5, col: 0 },
  },
};
