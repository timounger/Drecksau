/**
 * Hausordnung, Seite eins: the chewed house rules of the dog boarding house.
 *
 * @module
 * @remarks
 * After the case of Waudoku by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/01. Hausordnung, Seite eins.jpeg`, no
 * solution sheet - the solver proves the solution is the only one). The Indiz
 * lies on the last free field; whoever was alone with it in its room did it.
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
export const HOUSE_RULES_PAGE_ONE: Level = {
  id: "waudoku-house-rules-page-one",
  name: "Hausordnung, Seite eins",
  series: { book: "waudoku", number: 1 },
  story:
    "Walter hatte die neue Hausordnung eigentlich laminieren lassen wollen, aber so weit kam es nicht. Als er vom Bäcker zurückkam, lag das erste Blatt am Empfang, feucht, zerknittert und an einer Ecke kräftig angekaut. Ausgerechnet die Regel „Im Haus wird nichts zerbissen“ fehlte vollständig. Wer hatte die Hausordnung schon am ersten Tag so gründlich gelesen?",
  culprit: WAUDOKU_CULPRIT,
  evidence: { piece: "I", deed: "hat die Hausordnung zerkaut" },
  areas: [
    room("V", "conservatory", { row: 3, col: 0 }),
    room("L", "hall", { row: 4, col: 3 }),
    room("W", "flat", { row: 5, col: 4 }),
    room("E", "reception", { row: 5, col: 0 }),
  ],
  areaMap: ["VVVLWW", "VVVLWW", "VVVLWW", "VVVLWW", "EEELWW", "EEELWW"],
  thingMap: ["k.wd.a", "......", ".blr.z", "....s.", "..o..y", ".ytp.."],
  things: WAUDOKU_KEYS,
  extraThings: WAUDOKU_THINGS,
  windows: [
    { at: { row: 4, col: 0 }, side: "left" },
    { at: { row: 4, col: 5 }, side: "right" },
  ],
  suspects: [
    resident("B", {
      text: "Er war auf dem Bodenkissen.",
      ...on("floorCushion"),
    }),
    resident("J", {
      text: "Sie war neben dem Aquarium.",
      ...beside("aquarium"),
    }),
    resident("O", { text: "Er war im Flur.", ...inArea("L") }),
    resident("P", { text: "Er war auf dem Ohrensessel.", ...on("armchair") }),
    resident("T", {
      text: "Sie war neben dem Kühlschrank.",
      ...beside("fridge"),
    }),
    indiz("Die zerkaute Hausordnung", "sie", "\u{1F4C4}"),
  ],
  rules: [
    {
      text: "In jeder Zeile und jeder Spalte steht genau eine Figur. Oder das Indiz. Das ist wie beim Schafehüten, jeder hat seinen eigenen Platz und keiner darf drängeln.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Bodenkissen und Ohrensessel gibt es nur einmal: Brösel war auf dem Bodenkissen in R1 C1, Pepe auf dem Ohrensessel in R5 C3.",
      place: { B: { row: 0, col: 0 }, P: { row: 4, col: 2 } },
    },
    {
      text: "Jana war neben dem Aquarium in Walters Wohnung. Neben ihm liegen R1 C5 und R2 C6 - Zeile 1 gehört schon Brösel, also R2 C6.",
      place: { J: { row: 1, col: 5 } },
    },
    {
      text: "Tundra war neben dem Kühlschrank. Spalte 6 gehört Jana, also bleibt R3 C5.",
      place: { T: { row: 2, col: 4 } },
    },
    {
      text: "Otto war im Flur, in Spalte 4. Frei sind dort nur noch die Zeilen 4 und 6, und in R6 C4 steht der Pflanzkübel: Otto war in R4 C4.",
      place: { O: { row: 3, col: 3 } },
    },
    {
      text: "Das letzte freie Feld ist R6 C2, das Sofa am Empfang - dort liegt die zerkaute Hausordnung. Am Empfang war nur Pepe: Pepe hat die Hausordnung zerkaut!",
      place: { I: { row: 5, col: 1 } },
    },
  ],
  solution: {
    B: { row: 0, col: 0 },
    J: { row: 1, col: 5 },
    O: { row: 3, col: 3 },
    P: { row: 4, col: 2 },
    T: { row: 2, col: 4 },
    I: { row: 5, col: 1 },
  },
};
