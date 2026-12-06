/**
 * Einlass um Mitternacht: scratch marks inside Walter's flat door.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/58. Einlass um Mitternacht.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Karlo.
 */
import { all, beforeWindow, beside, inArea, not, on } from "../engine/clues";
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
export const LET_IN_AT_MIDNIGHT: Level = {
  id: "waudoku-let-in-at-midnight",
  name: "Einlass um Mitternacht",
  series: { book: "waudoku", number: 58 },
  story:
    "Walters Wohnungstür fällt von allein ins Schloss, wenn man sie nicht festhält. Am Morgen fand man innen an der Tür frische Kratzspuren, dicht nebeneinander und ziemlich tief ins Holz gezogen. Jemand war also drinnen gewesen und wollte unbedingt wieder hinaus. Unter dem Sessel fand Jana ein paar feine Haare, die nicht zu den Hunden passten. Wer hatte sich in Walters Wohnung einsperren lassen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: {
    piece: "I",
    deed: "hat sich in Walters Wohnung einsperren lassen",
  },
  areas: [
    room("W", "flat", { row: 0, col: 2 }),
    room("E", "reception", { row: 1, col: 9 }),
    room("K", "kitchen", { row: 3, col: 0 }),
    room("V", "conservatory", { row: 2, col: 7 }),
    room("G", "garden", { row: 5, col: 7 }),
    room("S", "playroom", { row: 7, col: 9 }),
    room("L", "hall", { row: 9, col: 6 }),
    room("C", "cuddleRoom", { row: 11, col: 6 }),
  ],
  areaMap: [
    "WWWWWWWEEEEE",
    "WWWWWWWEEEEE",
    "KKKKKVVVVVVV",
    "KKKKKVVVVVVV",
    "GGGGGGGGGGGG",
    "GGGGGGGGGGGG",
    "SSSSSSSSSSSS",
    "SSSSSSSSSSSS",
    "LLLLLLLLLLLL",
    "LLLLLLLLLLLL",
    "CCCCCCCCCCCC",
    "CCCCCCCCCCCC",
  ],
  thingMap: [
    "y.......kot.",
    ".ar..zoy....",
    "o...d.r.....",
    "..k.f..olwa.",
    "..wg.s......",
    "...gpl.....w",
    "..drf.b..b.s",
    "..k..y.f....",
    "b.pd.d.r.s..",
    "..s........k",
    "r.d...ob....",
    "ysk......y.d",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 5 }, side: "top" },
    { at: { row: 2, col: 11 }, side: "right" },
    { at: { row: 9, col: 11 }, side: "right" },
    { at: { row: 10, col: 0 }, side: "left" },
  ],
  suspects: [
    resident("J", {
      text: "Sie war neben dem Wäscheständer.",
      ...beside("clothesHorse"),
    }),
    resident("W", {
      text: "Er war auf dem Sofa. Er war im Spielzimmer.",
      ...all(on("sofa"), inArea("S")),
    }),
    resident("C", {
      text: "Sie war neben dem Sitzsack.",
      ...beside("beanbag"),
    }),
    resident("L", {
      text: "Sie war neben dem Futtersack. Sie war nicht im Spielzimmer.",
      ...all(beside("feedSack"), not(inArea("S"))),
    }),
    resident("B", {
      text: "Er war allein mit Jana in einem Raum.",
      ...aloneWith("J"),
    }),
    resident("P", {
      text: "Er war vor einem Fenster. Er war nicht im Kuschelzimmer.",
      ...all(beforeWindow(), not(inArea("C"))),
    }),
    resident("E", {
      text: "Er war neben dem Teppich. Er war im Wintergarten.",
      ...all(beside("rug"), inArea("V")),
    }),
    resident("T", {
      text: "Sie war auf dem Bodenkissen. Sie war neben dem Sitzsack.",
      ...all(on("floorCushion"), beside("beanbag")),
    }),
    resident("M", {
      text: "Er war neben dem Sofa. Er war östlich von Walter.",
      ...all(beside("sofa"), from("east", "W")),
    }),
    resident("F", {
      text: "Sie war neben dem Sitzsack. Sie war im Spielzimmer.",
      ...all(beside("beanbag"), inArea("S")),
    }),
    resident("K", {
      text: "Er war neben dem Ohrensessel.",
      ...beside("armchair"),
    }),
    indiz("Die Kratzspuren an der Tür", "sie", "\u{1F6AA}"),
  ],
  rules: [
    {
      text: "Richtungen lassen in großen Rastern zuerst viele Felder offen. Sobald eine Zeile oder Spalte feststeht, werden sie schnell exakter.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Walter war auf dem einzigen Sofa im Spielzimmer: R8 C6. Tundra war auf einem Bodenkissen neben einem Sitzsack - das ist nur R12 C3 im Kuschelzimmer. Lady Keks war neben einem Futtersack, aber nicht im Spielzimmer: R4 C4 in der Futterküche.",
      place: {
        W: { row: 7, col: 5 },
        T: { row: 11, col: 2 },
        L: { row: 3, col: 3 },
      },
    },
    {
      text: "Egon war im Wintergarten neben dem Teppich. R3 C6 liegt in Walters Spalte und R4 C7 in Lady Keks' Zeile: R3 C8. Pepe war vor einem Fenster, nicht im Kuschelzimmer. R1 C6 liegt in Walters Spalte, R3 C12 in Egons Zeile - es bleibt R10 C12 im Flur.",
      place: { E: { row: 2, col: 7 }, P: { row: 9, col: 11 } },
    },
    {
      text: "Frieda war im Spielzimmer neben dem Sitzsack: R8 C12 liegt in Walters Zeile, also R7 C11. Jana war neben einem Wäscheständer - frei ist davon nur noch R5 C2 im Garten.",
      place: { F: { row: 6, col: 10 }, J: { row: 4, col: 1 } },
    },
    {
      text: "Chica war neben einem Sitzsack. Frei sind die Zeilen 1, 2, 6, 9 und 11 und die Spalten 1, 5, 7, 9 und 10 - das passt nur zu R9 C9 im Flur. Moritz war neben einem Sofa östlich von Walter: R2 C9 liegt jetzt in Chicas Spalte, also R11 C10 im Kuschelzimmer.",
      place: { C: { row: 8, col: 8 }, M: { row: 10, col: 9 } },
    },
    {
      text: "Karlo war neben einem Ohrensessel. In den freien Zeilen 1, 2 und 6 und den Spalten 1, 5 und 7 bleibt nur R1 C7 in Walters Wohnung. Brösel war allein mit Jana, also im Garten in Zeile 6 - in R6 C5 steht der Pflanzkübel: R6 C1.",
      place: { K: { row: 0, col: 6 }, B: { row: 5, col: 0 } },
    },
    {
      text: "Das letzte freie Feld ist R2 C5 in Walters Wohnung - dort sind die Kratzspuren an der Tür. In Walters Wohnung war nur Karlo: Karlo hat sich in Walters Wohnung einsperren lassen!",
      place: { I: { row: 1, col: 4 } },
    },
  ],
  solution: {
    J: { row: 4, col: 1 },
    W: { row: 7, col: 5 },
    C: { row: 8, col: 8 },
    L: { row: 3, col: 3 },
    B: { row: 5, col: 0 },
    P: { row: 9, col: 11 },
    E: { row: 2, col: 7 },
    T: { row: 11, col: 2 },
    M: { row: 10, col: 9 },
    F: { row: 6, col: 10 },
    K: { row: 0, col: 6 },
    I: { row: 1, col: 4 },
  },
};
