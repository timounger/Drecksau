/**
 * Igel ohne Füllung: the toy hedgehog, emptied in the playroom.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/06. Igel ohne Füllung.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Tundra.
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
export const HEDGEHOG_WITHOUT_STUFFING: Level = {
  id: "waudoku-hedgehog-without-stuffing",
  name: "Igel ohne Füllung",
  series: { book: "waudoku", number: 6 },
  story:
    "Der Stoffigel war das beliebteste Spielzeug im ganzen Haus und hatte schon viele wilde Spiele überstanden. Als Jana am Abend im Spielzimmer aufräumte, fand sie nur noch seine leere Hülle. Die Füllwatte lag in kleinen weißen Wölkchen über den ganzen Boden verteilt, als hätte es drinnen geschneit. Wer hatte das ganze Innenleben herausgerissen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat den Stoffigel entkernt" },
  areas: [
    room("W", "flat", { row: 2, col: 0 }),
    room("S", "playroom", { row: 1, col: 3 }),
    room("E", "reception", { row: 4, col: 0 }),
    room("V", "conservatory", { row: 4, col: 3 }),
  ],
  areaMap: ["WWSSSS", "WWSSSS", "WWSSSS", "EEVVVV", "EEVVVV", "EEVVVV"],
  thingMap: ["yb.f..", ".....b", ".d.ks.", "trl..a", "......", ".pw..p"],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 1, col: 0 }, side: "left" },
    { at: { row: 4, col: 5 }, side: "right" },
  ],
  suspects: [
    resident("F", {
      text: "Sie war neben dem Aquarium.",
      ...beside("aquarium"),
    }),
    resident("O", { text: "Er war im Wintergarten.", ...inArea("V") }),
    resident("W", { text: "Er war auf dem Sofa.", ...on("sofa") }),
    resident("T", {
      text: "Sie war neben dem Bücherregal.",
      ...beside("bookshelf"),
    }),
    resident("M", { text: "Er war neben dem Teppich.", ...beside("rug") }),
    indiz("Der entkernte Stoffigel", "er", "\u{1F994}"),
  ],
  rules: [
    {
      text: "Fang mit dem Hinweis an, der am wenigsten Felder erlaubt. Strategisches Denken liegt mir einfach im Blut.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Walter war auf dem einzigen Sofa: R1 C1. Moritz war neben dem Teppich am Empfang - neben ihm liegt nur R5 C2, links steht der Tresen.",
      place: { W: { row: 0, col: 0 }, M: { row: 4, col: 1 } },
    },
    {
      text: "Frieda war neben dem Aquarium: R5 C6 oder R4 C5. Zeile 5 gehört Moritz, also R4 C5.",
      place: { F: { row: 3, col: 4 } },
    },
    {
      text: "Tundra war neben einem Bücherregal. In Walters Wohnung bliebe nur R2 C2 - Spalte 2 gehört Moritz. Im Spielzimmer bleibt neben dem Regal nur R3 C6.",
      place: { T: { row: 2, col: 5 } },
    },
    {
      text: "Otto war im Wintergarten. Frei ist dort nur noch Zeile 6 mit den Spalten 3 und 4; in R6 C3 steht der Wäscheständer: Otto war in R6 C4.",
      place: { O: { row: 5, col: 3 } },
    },
    {
      text: "Das letzte freie Feld ist R2 C3 im Spielzimmer - dort liegt der Stoffigel. Im Spielzimmer war nur Tundra: Tundra hat den Stoffigel entkernt!",
      place: { I: { row: 1, col: 2 } },
    },
  ],
  solution: {
    F: { row: 3, col: 4 },
    O: { row: 5, col: 3 },
    W: { row: 0, col: 0 },
    T: { row: 2, col: 5 },
    M: { row: 4, col: 1 },
    I: { row: 1, col: 2 },
  },
};
