/**
 * Stecker gezogen: Jana's camera, gone from the reception.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/57. Stecker gezogen.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Sonny.
 */
import { all, alone, beside, inArea, not, on } from "../engine/clues";
import type { Level } from "../engine/types";
import {
  from,
  indiz,
  resident,
  room,
  WAUDOKU_CULPRIT,
  WAUDOKU_KEYS,
  WAUDOKU_THINGS,
} from "../engine/waudoku";

/** The case. */
export const PLUG_PULLED: Level = {
  id: "waudoku-plug-pulled",
  name: "Stecker gezogen",
  series: { book: "waudoku", number: 57 },
  story:
    "Jana hatte am Empfang eine kleine Kamera aufgestellt, um endlich herauszufinden, wohin all die verschwundenen Sachen wandern. Eine Stunde später war die Kamera selbst verschwunden. Nur der Stecker lag noch neben der Steckdose, und das Kabel führte ins Leere. Jana wusste nicht, ob sie lachen oder sich ärgern sollte. Wer hatte die Kamera mitgenommen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Kamera mitgenommen" },
  areas: [
    room("S", "playroom", { row: 6, col: 0 }),
    room("W", "flat", { row: 10, col: 0 }),
    room("K", "kitchen", { row: 11, col: 2 }),
    room("L", "hall", { row: 11, col: 4 }),
    room("V", "conservatory", { row: 4, col: 5 }),
    room("C", "cuddleRoom", { row: 9, col: 7 }),
    room("E", "reception", { row: 1, col: 9 }),
    room("G", "garden", { row: 11, col: 10 }),
  ],
  areaMap: [
    "SSSSLVVCCEEE",
    "SSSSLVVCCEEE",
    "SSSSLVVCCEEE",
    "SSSSLVVCCGGG",
    "SSSSLVVCCGGG",
    "SSSSLVVCCGGG",
    "SSSSLVVCCGGG",
    "WWKKLVVCCGGG",
    "WWKKLVVCCGGG",
    "WWKKLVVCCGGG",
    "WWKKLVVCCGGG",
    "WWKKLVVCCGGG",
  ],
  thingMap: [
    "vv..s...b.r.",
    "y....a.....o",
    "...r......t.",
    "s.....b.kw.w",
    "..bk.....s..",
    "......l....l",
    "..d.k.k.....",
    "y.o...p.....",
    ".p.f.r...g..",
    ".o.zd.o.....",
    "..d.ba.dd.pl",
    ".a....w.....",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 3 }, side: "top" },
    { at: { row: 5, col: 0 }, side: "left" },
    { at: { row: 11, col: 0 }, side: "bottom" },
    { at: { row: 11, col: 8 }, side: "bottom" },
  ],
  suspects: [
    resident("K", {
      text: "Er war neben dem Bücherregal. Er war im Kuschelzimmer.",
      ...all(beside("bookshelf"), inArea("C")),
    }),
    resident("S", {
      text: "Er war auf dem Teppich. Er war nicht im Wintergarten.",
      ...all(on("rug"), not(inArea("V"))),
    }),
    resident("B", { text: "Er war allein in einem Raum.", ...alone() }),
    resident("H", {
      text: "Er war auf dem Bodenkissen. Er war neben dem Liegestuhl.",
      ...all(on("floorCushion"), beside("deckchair")),
    }),
    resident("E", {
      text: "Er war auf dem Bodenkissen. Er war nicht im Kuschelzimmer.",
      ...all(on("floorCushion"), not(inArea("C"))),
    }),
    resident("O", {
      text: "Er war auf dem Ohrensessel. Er war in der Futterküche.",
      ...all(on("armchair"), inArea("K")),
    }),
    resident("F", {
      text: "Sie war im Flur. Sie war neben dem Bücherregal.",
      ...all(inArea("L"), beside("bookshelf")),
    }),
    resident("C", { text: "Sie war neben dem Teppich.", ...beside("rug") }),
    resident("P", {
      text: "Er war neben dem Sitzsack. Er war im Spielzimmer.",
      ...all(beside("beanbag"), inArea("S")),
    }),
    resident("J", {
      text: "Sie war auf dem Liegestuhl. Sie war neben dem Pflanzkübel.",
      ...all(on("deckchair"), beside("planter")),
    }),
    resident("T", {
      text: "Sie war im Kuschelzimmer. Sie war südlich von Egon.",
      ...all(inArea("C"), from("south", "E")),
    }),
    indiz("Der ausgesteckte Stecker", "er", "\u{1F50C}"),
  ],
  rules: [
    {
      text: "Du glaubst, es gibt zwei Lösungen? Gibt es nicht. Irgendwo steht ein Hinweis, den du noch nicht ernst genug genommen hast.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Otto war auf dem einzigen Ohrensessel der Futterküche: R8 C3. Hektor war auf einem Bodenkissen neben einem Liegestuhl - das ist nur R7 C7 im Wintergarten. Jana war auf einem Liegestuhl neben dem Pflanzkübel: R11 C12 im Garten.",
      place: {
        O: { row: 7, col: 2 },
        H: { row: 6, col: 6 },
        J: { row: 10, col: 11 },
      },
    },
    {
      text: "Frieda war im Flur neben dem Bücherregal. Darüber steht die Kommode, also R12 C5. Egon war auf einem Bodenkissen außerhalb des Kuschelzimmers: Die in R7 C5 und R7 C7 liegen in Hektors Zeile, es bleibt R5 C4 im Spielzimmer.",
      place: { F: { row: 11, col: 4 }, E: { row: 4, col: 3 } },
    },
    {
      text: "Sonny war auf einem Teppich, nicht im Wintergarten. Der im Spielzimmer liegt in Egons Spalte 4, also der am Empfang: R1 C11. Karlo war im Kuschelzimmer neben dem Bücherregal: R1 C8 liegt in Sonnys Zeile, also R2 C9.",
      place: { S: { row: 0, col: 10 }, K: { row: 1, col: 8 } },
    },
    {
      text: "Chica war neben einem Teppich. Frei sind noch die Zeilen 3, 4, 6, 9 und 10 und die Spalten 1, 2, 6, 8 und 10 - neben einem Teppich liegt davon nur R10 C6 im Wintergarten.",
      place: { C: { row: 9, col: 5 } },
    },
    {
      text: "Brösel war allein in einem Raum. In jedem Raum ist schon jemand, nur in Walters Wohnung nicht - dort bleibt R9 C1. Pepe war im Spielzimmer neben dem Sitzsack: R3 C1 liegt jetzt in Brösels Spalte, also R4 C2.",
      place: { B: { row: 8, col: 0 }, P: { row: 3, col: 1 } },
    },
    {
      text: "Tundra war im Kuschelzimmer südlich von Egon: R6 C8. Das letzte freie Feld ist R3 C10 am Empfang - dort liegt der ausgesteckte Stecker. Am Empfang war nur Sonny: Sonny hat die Kamera mitgenommen!",
      place: { T: { row: 5, col: 7 }, I: { row: 2, col: 9 } },
    },
  ],
  solution: {
    K: { row: 1, col: 8 },
    S: { row: 0, col: 10 },
    B: { row: 8, col: 0 },
    H: { row: 6, col: 6 },
    E: { row: 4, col: 3 },
    O: { row: 7, col: 2 },
    F: { row: 11, col: 4 },
    C: { row: 9, col: 5 },
    P: { row: 3, col: 1 },
    J: { row: 10, col: 11 },
    T: { row: 5, col: 7 },
    I: { row: 2, col: 9 },
  },
};
