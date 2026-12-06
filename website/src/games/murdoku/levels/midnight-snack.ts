/**
 * Nächtlicher Snack: a trail of biscuit crumbs through the playroom.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/32. Nächtlicher Snack.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Walter.
 */
import { all, beforeWindow, beside, inArea, on } from "../engine/clues";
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
export const MIDNIGHT_SNACK: Level = {
  id: "waudoku-midnight-snack",
  name: "Nächtlicher Snack",
  series: { book: "waudoku", number: 32 },
  story:
    "Am Morgen zog sich eine Spur aus Krümeln quer durch das Spielzimmer. Sie begann an der Tür, machte einen Bogen um die Spielkiste und endete mitten im Raum, wo ein leeres Butterkeks-Papier lag. Für Hundekekse waren die Krümel zu fein, und außerdem roch es nach Vanille. Frieda schnüffelte die Spur zweimal ab und machte ein sehr nachdenkliches Gesicht. Wer hatte hier nachts genascht?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat nachts Butterkekse genascht" },
  areas: [
    room("K", "kitchen", { row: 2, col: 0 }),
    room("W", "flat", { row: 1, col: 4 }),
    room("S", "playroom", { row: 6, col: 6 }),
    room("C", "cuddleRoom", { row: 7, col: 0 }),
    room("V", "conservatory", { row: 5, col: 3 }),
  ],
  areaMap: [
    "KKKWWWSS",
    "KKKWWWSS",
    "KKKWWWSS",
    "CCCVVVSS",
    "CCCVVVSS",
    "CCCVVVSS",
    "CCCVVVSS",
    "CCCVVVSS",
  ],
  thingMap: [
    "f....a..",
    ".obz...f",
    "...y..s.",
    ".d...pb.",
    "kds.l...",
    ".......y",
    "..b.wr..",
    "....o.dr",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 2 }, side: "top" },
    { at: { row: 1, col: 0 }, side: "left" },
    { at: { row: 7, col: 4 }, side: "bottom" },
  ],
  suspects: [
    resident("C", {
      text: "Sie war neben dem Kühlschrank.",
      ...beside("fridge"),
    }),
    resident("F", {
      text: "Sie war vor einem Fenster. Sie war in der Futterküche.",
      ...all(beforeWindow(), inArea("K")),
    }),
    resident("S", {
      text: "Er war auf dem Bodenkissen.",
      ...on("floorCushion"),
    }),
    resident("J", {
      text: "Sie war allein mit Hektor in einem Raum.",
      ...aloneWith("H"),
    }),
    resident("P", {
      text: "Er war im Kuschelzimmer. Er war südlich von Hektor.",
      ...all(inArea("C"), from("south", "H")),
    }),
    resident("H", {
      text: "Er war neben dem Wäscheständer. Er war westlich von Chica.",
      ...all(beside("clothesHorse"), from("west", "C")),
    }),
    resident("W", { text: "Er war auf dem Sitzsack.", ...on("beanbag") }),
    indiz("Die Krümelspur", "sie", "\u{1F36A}"),
  ],
  rules: [
    {
      text: "Richtungshinweise brauchen einen festen Punkt. Setz zuerst die Figur, auf die sich der Hinweis bezieht, dann wird der Rest plötzlich einfach.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Sonny war auf dem einzigen Bodenkissen: R5 C1. Walter war auf einem Sitzsack - der in R5 C3 liegt in Sonnys Zeile, also R3 C7.",
      place: { S: { row: 4, col: 0 }, W: { row: 2, col: 6 } },
    },
    {
      text: "Frieda war in der Futterküche vor einem Fenster: R1 C3 oder R2 C1. Spalte 1 gehört Sonny, also R1 C3.",
      place: { F: { row: 0, col: 2 } },
    },
    {
      text: "Chica war neben dem Kühlschrank: R1 C4, R2 C5 oder R3 C4. Zeile 1 hat Frieda, Zeile 3 Walter: R2 C5.",
      place: { C: { row: 1, col: 4 } },
    },
    {
      text: "Hektor war neben dem Wäscheständer und westlich von Chica: R7 C4, denn R6 C5 und R8 C5 liegen in Chicas Spalte und R7 C6 östlich von ihr. Pepe war im Kuschelzimmer südlich von Hektor, also in Zeile 8 - in der freien Spalte 2: R8 C2.",
      place: { H: { row: 6, col: 3 }, P: { row: 7, col: 1 } },
    },
    {
      text: "Jana war allein mit Hektor, also im Wintergarten. Frei sind noch die Zeilen 4 und 6 und die Spalten 6 und 8; im Wintergarten liegt davon nur R6 C6 frei - in R4 C6 steht der Pflanzkübel.",
      place: { J: { row: 5, col: 5 } },
    },
    {
      text: "Das letzte freie Feld ist R4 C8 im Spielzimmer - dort endet die Krümelspur. Im Spielzimmer war nur Walter: Walter hat nachts Butterkekse genascht!",
      place: { I: { row: 3, col: 7 } },
    },
  ],
  solution: {
    C: { row: 1, col: 4 },
    F: { row: 0, col: 2 },
    S: { row: 4, col: 0 },
    J: { row: 5, col: 5 },
    P: { row: 7, col: 1 },
    H: { row: 6, col: 3 },
    W: { row: 2, col: 6 },
    I: { row: 3, col: 7 },
  },
};
