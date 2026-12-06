/**
 * Nasser Fleck: a drool stain on the fresh pillow in the cuddle room.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/05. Nasser Fleck.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Moritz.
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
export const WET_PATCH: Level = {
  id: "waudoku-wet-patch",
  name: "Nasser Fleck",
  series: { book: "waudoku", number: 5 },
  story:
    "Jana hatte am Morgen im Kuschelzimmer frische Bezüge aufgezogen, weiß und frisch gebügelt. Am Nachmittag prangte mitten auf dem Kopfkissen ein riesiger Sabberfleck. Hier hatte offenbar jemand ein Päuschen gemacht, und das mit offener Schnauze. Wer hatte es sich auf dem Kissen gemütlich gemacht?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat auf das Kopfkissen gesabbert" },
  areas: [
    room("E", "reception", { row: 1, col: 0 }),
    room("K", "kitchen", { row: 3, col: 0 }),
    room("C", "cuddleRoom", { row: 2, col: 2 }),
    room("V", "conservatory", { row: 4, col: 4 }),
  ],
  areaMap: ["EECCVV", "EECCVV", "KKCCVV", "KKCCVV", "KKCCVV", "KKCCVV"],
  thingMap: ["r..d..", "tyk..l", "k...p.", "...b.o", ".fb...", ".r..w."],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 5 }, side: "right" },
    { at: { row: 5, col: 3 }, side: "bottom" },
  ],
  suspects: [
    resident("W", {
      text: "Er war neben dem Liegestuhl.",
      ...beside("deckchair"),
    }),
    resident("O", { text: "Er war neben dem Teppich.", ...beside("rug") }),
    resident("P", { text: "Er war auf dem Ohrensessel.", ...on("armchair") }),
    resident("T", {
      text: "Sie war neben dem Bodenkissen. Sie war in der Futterküche.",
      ...all(beside("floorCushion"), inArea("K")),
    }),
    resident("M", {
      text: "Er war neben dem Bücherregal.",
      ...beside("bookshelf"),
    }),
    indiz("Der Sabberfleck auf dem Kopfkissen", "er", "\u{1F4A7}"),
  ],
  rules: [
    {
      text: "Schräg ist nicht neben. Schräg ist schräg. Das habe ich auch Pepe erklärt, sogar zweimal.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Pepe war auf dem einzigen Ohrensessel: R4 C6. Walter war neben dem Liegestuhl: R1 C6, R3 C6 oder R2 C5 - Spalte 6 gehört Pepe, also R2 C5.",
      place: { P: { row: 3, col: 5 }, W: { row: 1, col: 4 } },
    },
    {
      text: "Tundra war in der Futterküche neben dem Bodenkissen: R4 C1 oder R3 C2. Zeile 4 gehört Pepe, also R3 C2.",
      place: { T: { row: 2, col: 1 } },
    },
    {
      text: "Otto war neben einem Teppich: R1 C2 am Empfang oder R6 C1 in der Futterküche. Spalte 2 gehört Tundra, also R6 C1.",
      place: { O: { row: 5, col: 0 } },
    },
    {
      text: "Moritz war neben einem Bücherregal im Kuschelzimmer. Frei sind noch die Zeilen 1 und 5 und die Spalten 3 und 4 - daneben liegt nur R5 C4.",
      place: { M: { row: 4, col: 3 } },
    },
    {
      text: "Das letzte freie Feld ist R1 C3 im Kuschelzimmer - dort ist der Sabberfleck. Im Kuschelzimmer war nur Moritz: Moritz hat auf das Kopfkissen gesabbert!",
      place: { I: { row: 0, col: 2 } },
    },
  ],
  solution: {
    W: { row: 1, col: 4 },
    O: { row: 5, col: 0 },
    P: { row: 3, col: 5 },
    T: { row: 2, col: 1 },
    M: { row: 4, col: 3 },
    I: { row: 0, col: 2 },
  },
};
