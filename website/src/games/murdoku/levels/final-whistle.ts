/**
 * Abpfiff: the burst football in the garden.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/10. Abpfiff.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Hektor.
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
export const FINAL_WHISTLE: Level = {
  id: "waudoku-final-whistle",
  name: "Abpfiff",
  series: { book: "waudoku", number: 10 },
  story:
    "Jana hatte einen nagelneuen Fußball mitgebracht, damit sich die Hunde im Garten richtig austoben können. Das Spiel dauerte genau einen Nachmittag. Danach lag der Ball schlapp im Gras, das Leder aufgerissen und die Luft entwichen. Walter meinte, so sehe ein Ball aus, der das Endspiel verloren habe. Wer hatte hier ohne Schiedsrichter gespielt?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat den Fußball zerfetzt" },
  areas: [
    room("G", "garden", { row: 1, col: 2 }),
    room("L", "hall", { row: 2, col: 1 }),
    room("E", "reception", { row: 5, col: 0 }),
    room("S", "playroom", { row: 5, col: 2 }),
  ],
  areaMap: ["GGGGGG", "GGGGGG", "LLLLLL", "EESSSS", "EESSSS", "EESSSS"],
  thingMap: [".wlp..", "...g..", "..dkr.", "oyr...", ".ts...", "....bf"],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 4, col: 0 }, side: "left" },
    { at: { row: 4, col: 5 }, side: "right" },
  ],
  suspects: [
    resident("H", { text: "Er war auf der Gartenbank.", ...on("gardenBench") }),
    resident("K", { text: "Er war neben dem Teppich.", ...beside("rug") }),
    resident("M", { text: "Er war am Empfang.", ...inArea("E") }),
    resident("L", {
      text: "Sie war neben dem Ohrensessel.",
      ...beside("armchair"),
    }),
    resident("T", { text: "Sie war auf dem Sitzsack.", ...on("beanbag") }),
    indiz("Der zerfetzte Fußball", "er", "\u{26BD}"),
  ],
  rules: [
    {
      text: "Lässt ein Hinweis nur noch ein Feld übrig, gehört die Figur dorthin. Nicht zögern. Zögern ist was für Welpen. Du bist kein Welpe.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Gartenbank und Sitzsack gibt es nur einmal: Hektor war in R2 C4, Tundra in R5 C3.",
      place: { H: { row: 1, col: 3 }, T: { row: 4, col: 2 } },
    },
    {
      text: "Lady Keks war neben dem Ohrensessel: R5 C1 oder R4 C2. Zeile 5 gehört Tundra, also R4 C2, auf dem Sofa.",
      place: { L: { row: 3, col: 1 } },
    },
    {
      text: "Moritz war am Empfang. Frei ist dort nur noch Zeile 6, und Spalte 2 gehört Lady Keks: R6 C1.",
      place: { M: { row: 5, col: 0 } },
    },
    {
      text: "Karlo war neben einem Teppich. Frei sind noch die Zeilen 1 und 3 und die Spalten 5 und 6 - neben einem Teppich liegt davon nur R3 C6 im Flur.",
      place: { K: { row: 2, col: 5 } },
    },
    {
      text: "Das letzte freie Feld ist R1 C5 im Garten - dort liegt der zerfetzte Fußball. Im Garten war nur Hektor: Hektor hat den Fußball zerfetzt!",
      place: { I: { row: 0, col: 4 } },
    },
  ],
  solution: {
    H: { row: 1, col: 3 },
    K: { row: 2, col: 5 },
    M: { row: 5, col: 0 },
    L: { row: 3, col: 1 },
    T: { row: 4, col: 2 },
    I: { row: 0, col: 4 },
  },
};
