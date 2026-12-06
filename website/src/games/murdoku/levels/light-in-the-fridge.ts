/**
 * Licht im Kühlschrank: the fridge left open overnight in the dog kitchen.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/30. Licht im Kühlschrank.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Otto.
 */
import { all, beside, inArea, on } from "../engine/clues";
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
export const LIGHT_IN_THE_FRIDGE: Level = {
  id: "waudoku-light-in-the-fridge",
  name: "Licht im Kühlschrank",
  series: { book: "waudoku", number: 30 },
  story:
    "Am Morgen brannte in der Futterküche Licht, obwohl alle Lampen aus waren. Es kam aus dem Kühlschrank, dessen Tür weit offen stand. Die Butter war noch da, der Käse auch, aber vom Aufschnitt fehlte die Hälfte, und die Verpackung lag sauber ausgeleckt daneben. Walter prüfte den Griff und fand ihn feucht und ein wenig angesabbert. Wer hatte nachts den Kühlschrank geöffnet?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat nachts den Kühlschrank geöffnet" },
  areas: [
    room("C", "cuddleRoom", { row: 2, col: 2 }),
    room("K", "kitchen", { row: 4, col: 1 }),
    room("E", "reception", { row: 3, col: 6 }),
    room("L", "hall", { row: 5, col: 3 }),
    room("W", "flat", { row: 7, col: 6 }),
  ],
  areaMap: [
    "CCCCCCCC",
    "CCCCCCCC",
    "CCCCCCCC",
    "KKKKKKEE",
    "KKKKKKEE",
    "LLLLLLLL",
    "WWWWWWWW",
    "WWWWWWWW",
  ],
  thingMap: [
    "....dk..",
    ".ob....b",
    ".s....yr",
    "or...ft.",
    ".....zry",
    ".ks.d...",
    ".a.z..o.",
    "y..s.p..",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 0 }, side: "top" },
    { at: { row: 0, col: 5 }, side: "top" },
    { at: { row: 7, col: 0 }, side: "bottom" },
  ],
  suspects: [
    resident("H", {
      text: "Er war auf dem Sofa. Er war im Kuschelzimmer.",
      ...all(on("sofa"), inArea("C")),
    }),
    resident("K", {
      text: "Er war im Flur. Er war östlich von Jana.",
      ...all(inArea("L"), from("east", "J")),
    }),
    resident("E", { text: "Er war neben dem Sofa.", ...beside("sofa") }),
    resident("O", { text: "Er war auf dem Ohrensessel.", ...on("armchair") }),
    resident("J", {
      text: "Sie war neben dem Bodenkissen. Sie war im Kuschelzimmer.",
      ...all(beside("floorCushion"), inArea("C")),
    }),
    resident("T", {
      text: "Sie war allein mit Egon in einem Raum.",
      ...aloneWith("E"),
    }),
    resident("C", {
      text: "Sie war neben dem Bücherregal. Sie war westlich von Jana.",
      ...all(beside("bookshelf"), from("west", "J")),
    }),
    indiz("Die offene Kühlschranktür", "sie", "\u{1F4A1}"),
  ],
  rules: [
    {
      text: "Östlich von jemandem heißt nur weiter rechts. Die Zeile spielt dabei keine Rolle. Das verwechselt sogar Hektor, und der war mal bei der Polizei.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Hektor war auf dem einzigen Sofa im Kuschelzimmer: R3 C7. Jana war im Kuschelzimmer neben dem Bodenkissen: R1 C7 oder R2 C6 - Spalte 7 gehört Hektor, also R2 C6.",
      place: { H: { row: 2, col: 6 }, J: { row: 1, col: 5 } },
    },
    {
      text: "Chica war neben einem Bücherregal westlich von Jana, also neben dem Regal in R2 C3. Zeile 2 und 3 sind vergeben, es bleibt R1 C3. Karlo war im Flur östlich von Jana: Spalte 7 hat Hektor, also R6 C8.",
      place: { C: { row: 0, col: 2 }, K: { row: 5, col: 7 } },
    },
    {
      text: "Otto war auf einem Ohrensessel. R2 C2 liegt in Janas Zeile, R7 C7 in Hektors Spalte - es bleibt R4 C1 in der Futterküche.",
      place: { O: { row: 3, col: 0 } },
    },
    {
      text: "Egon war neben einem Sofa. Frei sind noch die Zeilen 5, 7 und 8 und die Spalten 2, 4 und 5. Das passt nur zu R8 C2 neben dem Sofa in Walters Wohnung.",
      place: { E: { row: 7, col: 1 } },
    },
    {
      text: "Tundra war allein mit Egon in einem Raum, also in Walters Wohnung, und zwar in Zeile 7. In R7 C4 steht der Kühlschrank: Tundra war in R7 C5.",
      place: { T: { row: 6, col: 4 } },
    },
    {
      text: "Das letzte freie Feld ist R5 C4 in der Futterküche - dort ist die offene Kühlschranktür. In der Futterküche war nur Otto: Otto hat nachts den Kühlschrank geöffnet!",
      place: { I: { row: 4, col: 3 } },
    },
  ],
  solution: {
    H: { row: 2, col: 6 },
    K: { row: 5, col: 7 },
    E: { row: 7, col: 1 },
    O: { row: 3, col: 0 },
    J: { row: 1, col: 5 },
    T: { row: 6, col: 4 },
    C: { row: 0, col: 2 },
    I: { row: 4, col: 3 },
  },
};
