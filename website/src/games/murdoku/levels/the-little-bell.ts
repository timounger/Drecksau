/**
 * Das Glöckchen: the collar with the bell from the garden shed.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/64. Das Glöckchen.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Sonny.
 */
import {
  all,
  alone,
  beforeWindow,
  beside,
  inArea,
  not,
  on,
} from "../engine/clues";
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
export const THE_LITTLE_BELL: Level = {
  id: "waudoku-the-little-bell",
  name: "Das Glöckchen",
  series: { book: "waudoku", number: 64 },
  story:
    "Walter hatte genug davon, dass ständig Sachen verschwinden. Weil so viele Pfotenspuren zur Gartenhütte führten, hängte er ein Halsband mit einem Glöckchen an die Tür, um zu hören, wer dort hineinschlüpft. Am Morgen lag das Halsband im Gras, und unter der Hütte gähnte ein frisch gegrabener Gang. Walter holte eine Taschenlampe und leuchtete hinein. Wer steckte hinter all den verschwundenen Sachen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "steckt hinter all den verschwundenen Sachen" },
  areas: [
    room("W", "flat", { row: 1, col: 0 }),
    room("C", "cuddleRoom", { row: 3, col: 3 }),
    room("S", "playroom", { row: 6, col: 8 }),
    room("K", "kitchen", { row: 6, col: 0 }),
    room("L", "hall", { row: 7, col: 6 }),
    room("V", "conservatory", { row: 9, col: 4 }),
    room("E", "reception", { row: 8, col: 8 }),
    room("G", "garden", { row: 11, col: 5 }),
  ],
  areaMap: [
    "WWWCCCSSSSSS",
    "WWWCCCSSSSSS",
    "WWWCCCSSSSSS",
    "KKKCCCSSSSSS",
    "KKKCCCSSSSSS",
    "KKKCCCSSSSSS",
    "KKKCCCSSSSSS",
    "LLLLLLLLLLLL",
    "VVVVVVVVEEEE",
    "VVVVVVVVEEEE",
    "GGGGGGGGGGGG",
    "GGGGGGGGGGGG",
  ],
  thingMap: [
    ".z.......sb.",
    "...yo...y...",
    ".ya.b.b.....",
    "f....k.f..d.",
    "....d.f..k.r",
    "d.z.br......",
    "..o..sr.....",
    ".d...k..s..p",
    "..o..wp...k.",
    "l.a...b..ty.",
    "g..pw......g",
    ".......s.lw.",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 2 }, side: "top" },
    { at: { row: 0, col: 7 }, side: "top" },
    { at: { row: 3, col: 11 }, side: "right" },
    { at: { row: 8, col: 11 }, side: "right" },
  ],
  suspects: [
    resident("W", {
      text: "Er war auf dem Ohrensessel. Er war nicht im Wintergarten.",
      ...all(on("armchair"), not(inArea("V"))),
    }),
    resident("T", {
      text: "Sie war im Flur. Sie war westlich von Brösel.",
      ...all(inArea("L"), from("west", "B")),
    }),
    resident("L", {
      text: "Sie war auf dem Ohrensessel. Sie war neben dem Sofa.",
      ...all(on("armchair"), beside("sofa")),
    }),
    resident("S", {
      text: "Er war neben dem Wäscheständer.",
      ...beside("clothesHorse"),
    }),
    resident("C", {
      text: "Sie war neben dem Bücherregal.",
      ...beside("bookshelf"),
    }),
    resident("B", { text: "Er war vor einem Fenster.", ...beforeWindow() }),
    resident("E", {
      text: "Er war auf dem Bodenkissen.",
      ...on("floorCushion"),
    }),
    resident("J", {
      text: "Sie war in Walters Wohnung. Sie war neben dem Sofa.",
      ...all(inArea("W"), beside("sofa")),
    }),
    resident("M", {
      text: "Er war auf dem Teppich. Er war nicht im Spielzimmer.",
      ...all(on("rug"), not(inArea("S"))),
    }),
    resident("K", { text: "Er war allein in einem Raum.", ...alone() }),
    resident("O", {
      text: "Er war neben dem Tresen. Er war auf dem Sofa.",
      ...all(beside("counter"), on("sofa")),
    }),
    indiz("Das Halsband mit dem Glöckchen", "er", "\u{1F514}"),
  ],
  rules: [
    {
      text: "Das war der letzte Fall. Wenn du ihn gelöst hast, weißt du jetzt auch, wo Walters Socken hinkommen. Ich wusste es natürlich schon längst.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Lady Keks war auf einem Ohrensessel neben einem Sofa - das ist nur R2 C5 im Kuschelzimmer. Walter war auf einem Ohrensessel außerhalb des Wintergartens: R7 C3 in der Futterküche. Otto war auf dem Sofa neben dem Tresen: R10 C11.",
      place: {
        L: { row: 1, col: 4 },
        W: { row: 6, col: 2 },
        O: { row: 9, col: 10 },
      },
    },
    {
      text: "Jana war in Walters Wohnung neben dem Sofa: R2 C2 liegt in Lady Keks' Zeile, also R3 C1. Moritz war auf einem Teppich außerhalb des Spielzimmers: R6 C6 im Kuschelzimmer.",
      place: { J: { row: 2, col: 0 }, M: { row: 5, col: 5 } },
    },
    {
      text: "Egon war auf einem Bodenkissen. R4 C6 und R8 C6 liegen in Moritz' Spalte, R9 C11 in Ottos - es bleibt R5 C10 im Spielzimmer.",
      place: { E: { row: 4, col: 9 } },
    },
    {
      text: "Sonny war neben einem Wäscheständer. Frei sind die Zeilen 1, 4, 8, 9, 11 und 12 und die Spalten 2, 4, 7, 8, 9 und 12 - das passt nur zu R12 C12 im Garten. Brösel war vor einem Fenster: R1 C3 liegt in Walters Spalte, R4 C12 und R9 C12 in Sonnys - es bleibt R1 C8.",
      place: { S: { row: 11, col: 11 }, B: { row: 0, col: 7 } },
    },
    {
      text: "Chica war neben einem Bücherregal - in den freien Zeilen und Spalten ist das nur R4 C7 im Spielzimmer. Tundra war im Flur westlich von Brösel: In R8 C2 steht die Kommode, und Spalte 7 gehört Chica, also R8 C4.",
      place: { C: { row: 3, col: 6 }, T: { row: 7, col: 3 } },
    },
    {
      text: "Karlo war allein in einem Raum. Frei sind noch R9 C2, R9 C9, R11 C2 und R11 C9 - allein ist er nur im leeren Wintergarten: R9 C2. Das letzte freie Feld ist R11 C9 im Garten - dort liegt das Halsband mit dem Glöckchen. Im Garten war nur Sonny: Sonny steckt hinter all den verschwundenen Sachen!",
      place: { K: { row: 8, col: 1 }, I: { row: 10, col: 8 } },
    },
  ],
  solution: {
    W: { row: 6, col: 2 },
    T: { row: 7, col: 3 },
    L: { row: 1, col: 4 },
    S: { row: 11, col: 11 },
    C: { row: 3, col: 6 },
    B: { row: 0, col: 7 },
    E: { row: 4, col: 9 },
    J: { row: 2, col: 0 },
    M: { row: 5, col: 5 },
    K: { row: 8, col: 1 },
    O: { row: 9, col: 10 },
    I: { row: 10, col: 8 },
  },
};
