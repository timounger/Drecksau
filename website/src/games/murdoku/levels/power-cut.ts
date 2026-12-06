/**
 * Stromausfall: the chewed torch in the cuddle room.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/36. Stromausfall.jpeg`, no solution sheet -
 * the solver proves the solution is the only one). The Indiz lies on the last
 * free field; whoever was alone with it in its room did it - Pepe.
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
export const POWER_CUT: Level = {
  id: "waudoku-power-cut",
  name: "Stromausfall",
  series: { book: "waudoku", number: 36 },
  story:
    "Kurz nach Mitternacht fiel im ganzen Haus der Strom aus. Walter tastete sich zur Taschenlampe, die immer griffbereit im Kuschelzimmer liegt, aber sie war nicht mehr zu gebrauchen. Das Glas war gesprungen, der Griff voller Zahnspuren, und die Batterien lagen quer über den Boden verteilt. Walter musste mit einer Kerze in den Keller zum Sicherungskasten. Wer hatte die Taschenlampe vorher so gründlich untersucht?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Taschenlampe zerkaut" },
  areas: [
    room("C", "cuddleRoom", { row: 1, col: 3 }),
    room("K", "kitchen", { row: 3, col: 2 }),
    room("L", "hall", { row: 4, col: 3 }),
    room("S", "playroom", { row: 5, col: 2 }),
    room("E", "reception", { row: 7, col: 6 }),
  ],
  areaMap: [
    "CCCCCCCC",
    "CCCCCCCC",
    "KKKKKKKK",
    "KKKKKKKK",
    "LLLLLLLL",
    "SSSSSSEE",
    "SSSSSSEE",
    "SSSSSSEE",
  ],
  thingMap: [
    "ds.y.b..",
    "k.o.....",
    "or......",
    "kv...of.",
    ".pd...r.",
    ".f.....t",
    ".b..sfar",
    ".d..y...",
  ],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 0, col: 4 }, side: "top" },
    { at: { row: 2, col: 7 }, side: "right" },
    { at: { row: 7, col: 7 }, side: "right" },
  ],
  suspects: [
    resident("T", {
      text: "Sie war im Flur. Sie war neben der Kommode.",
      ...all(inArea("L"), beside("dresser")),
    }),
    resident("E", {
      text: "Er war allein mit Sonny in einem Raum.",
      ...aloneWith("S"),
    }),
    resident("P", {
      text: "Er war neben dem Bücherregal.",
      ...beside("bookshelf"),
    }),
    resident("B", {
      text: "Er war neben dem Bücherregal. Er war im Spielzimmer.",
      ...all(beside("bookshelf"), inArea("S")),
    }),
    resident("C", {
      text: "Sie war neben dem Sitzsack. Sie war im Spielzimmer.",
      ...all(beside("beanbag"), inArea("S")),
    }),
    resident("L", {
      text: "Sie war neben dem Aquarium. Sie war südlich von Brösel.",
      ...all(beside("aquarium"), from("south", "B")),
    }),
    resident("S", {
      text: "Er war neben dem Bodenkissen. Er war auf dem Ohrensessel.",
      ...all(beside("floorCushion"), on("armchair")),
    }),
    indiz("Die zerkaute Taschenlampe", "sie", "\u{1F526}"),
  ],
  rules: [
    {
      text: "Streiten sich zwei Figuren um dieselben zwei Felder, prüf, ob eine von beiden woanders hinmuss. Streit schlichten ist meine Spezialität.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Tundra war im Flur neben der Kommode: R5 C4, denn links von ihr steht der Pflanzkübel. Sonny war auf einem Ohrensessel neben einem Bodenkissen - das ist nur R3 C1 in der Futterküche.",
      place: { T: { row: 4, col: 3 }, S: { row: 2, col: 0 } },
    },
    {
      text: "Brösel war im Spielzimmer neben dem Bücherregal: R7 C1 oder R7 C3 - Spalte 1 gehört Sonny, also R7 C3.",
      place: { B: { row: 6, col: 2 } },
    },
    {
      text: "Lady Keks war neben dem Aquarium und südlich von Brösel, also in Zeile 8: R8 C7.",
      place: { L: { row: 7, col: 6 } },
    },
    {
      text: "Chica war im Spielzimmer neben dem Sitzsack. Zeile 7 und 8 sind vergeben, Spalte 4 gehört Tundra: R6 C5.",
      place: { C: { row: 5, col: 4 } },
    },
    {
      text: "Pepe war neben einem Bücherregal. Im Spielzimmer ist nichts mehr frei, also neben dem Regal im Kuschelzimmer: In den freien Zeilen und Spalten bleibt R2 C6. Egon war allein mit Sonny in der Futterküche - in Zeile 4, in der freien Spalte 8: R4 C8.",
      place: { P: { row: 1, col: 5 }, E: { row: 3, col: 7 } },
    },
    {
      text: "Das letzte freie Feld ist R1 C2, der Sitzsack im Kuschelzimmer - dort liegt die zerkaute Taschenlampe. Im Kuschelzimmer war nur Pepe: Pepe hat die Taschenlampe zerkaut!",
      place: { I: { row: 0, col: 1 } },
    },
  ],
  solution: {
    T: { row: 4, col: 3 },
    E: { row: 3, col: 7 },
    P: { row: 1, col: 5 },
    B: { row: 6, col: 2 },
    C: { row: 5, col: 4 },
    L: { row: 7, col: 6 },
    S: { row: 2, col: 0 },
    I: { row: 0, col: 1 },
  },
};
