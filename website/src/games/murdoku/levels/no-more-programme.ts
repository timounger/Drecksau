/**
 * Kein Programm mehr: Walter's chewed TV guide.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/08. Kein Programm mehr.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Lady Keks.
 */
import { beforeWindow, beside, on } from "../engine/clues";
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
export const NO_MORE_PROGRAMME: Level = {
  id: "waudoku-no-more-programme",
  name: "Kein Programm mehr",
  series: { book: "waudoku", number: 8 },
  story:
    "Walter freut sich jede Woche auf die neue Fernsehzeitschrift. Er kreuzt mit Kugelschreiber an, was er sehen will, und legt sie danach ordentlich auf den Couchtisch in seiner Wohnung. Als er heute von seiner Skatrunde zurückkam, fehlte die halbe Woche. Von Montag bis Mittwoch war alles da, danach nur noch Fetzen und Bissspuren. Wer hatte Walter den Fernsehabend verdorben?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Fernsehzeitung abgekaut" },
  areas: [
    room("S", "playroom", { row: 2, col: 0 }),
    room("E", "reception", { row: 4, col: 1 }),
    room("L", "hall", { row: 5, col: 3 }),
    room("W", "flat", { row: 5, col: 4 }),
  ],
  areaMap: ["SSSLWW", "SSSLWW", "SSSLWW", "SSSLWW", "EEELWW", "EEELWW"],
  thingMap: [".f..o.", "s..sry", "..br.z", ".k.d..", "y.p...", ".t...."],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 4, col: 5 }, side: "right" },
    { at: { row: 5, col: 0 }, side: "bottom" },
  ],
  suspects: [
    resident("P", { text: "Er war auf dem Teppich.", ...on("rug") }),
    resident("L", { text: "Sie war vor einem Fenster.", ...beforeWindow() }),
    resident("H", {
      text: "Er war neben dem Bücherregal.",
      ...beside("bookshelf"),
    }),
    resident("K", {
      text: "Er war auf dem Bodenkissen.",
      ...on("floorCushion"),
    }),
    resident("J", {
      text: "Sie war neben dem Futtersack.",
      ...beside("feedSack"),
    }),
    indiz("Die abgekaute Fernsehzeitung", "sie", "\u{1F4F0}"),
  ],
  rules: [
    {
      text: "Hast du eine Figur gesetzt, streich ihre Zeile und Spalte. Das nenne ich Ordnung. Walter nennt es Kontrollwahn.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Karlo war auf dem einzigen Bodenkissen: R4 C2.",
      place: { K: { row: 3, col: 1 } },
    },
    {
      text: "Hektor war neben dem Bücherregal: R2 C3, R4 C3 oder R3 C2. Zeile 4 und Spalte 2 gehören Karlo, also R2 C3.",
      place: { H: { row: 1, col: 2 } },
    },
    {
      text: "Jana war neben dem Futtersack: R1 C1, R1 C3 oder R2 C2. Spalte 2 hat Karlo, Spalte 3 Hektor: R1 C1.",
      place: { J: { row: 0, col: 0 } },
    },
    {
      text: "Pepe war auf einem Teppich: R3 C4 im Flur oder R2 C5 - Zeile 2 gehört Hektor, also R3 C4. Lady Keks war vor einem Fenster: R5 C6 oder R6 C1, und Spalte 1 hat Jana: R5 C6.",
      place: { P: { row: 2, col: 3 }, L: { row: 4, col: 5 } },
    },
    {
      text: "Das letzte freie Feld ist R6 C5 in Walters Wohnung - dort liegt die abgekaute Fernsehzeitung. In Walters Wohnung war nur Lady Keks: Lady Keks hat die Fernsehzeitung abgekaut!",
      place: { I: { row: 5, col: 4 } },
    },
  ],
  solution: {
    P: { row: 2, col: 3 },
    L: { row: 4, col: 5 },
    H: { row: 1, col: 2 },
    K: { row: 3, col: 1 },
    J: { row: 0, col: 0 },
    I: { row: 5, col: 4 },
  },
};
