/**
 * Der Kamin: a small house on Christmas Eve, and the child who saw the
 * Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 1 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/1. Der Kamin.png`, a photo of the
 * page without a solution sheet - the solver proves the solution is the
 * only one). Title, story, map, figures and clues are the book's; the hints
 * are written here. The Weihnachtsmann stands on the field that stays free,
 * R3 C2 in the living room, alone with Ana: Ana saw him.
 *
 * Read from the page: "Hier darf man sein" lists Sessel, Stuhl and Bett;
 * every other thing (the fireplace over two fields, the oven, the table,
 * the grandfather clock, the toy chest) is nobody's. The bed covers two
 * fields and is one piece. The toy chest is the same as the one named
 * "Spielzeugtruhe" in case 11 and is called so here too.
 */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  houseKid,
  inAreaCorner,
  santa,
} from "../engine/christmas";
import { all, inArea, on, own, row } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const CHRISTMAS_FIREPLACE: Level = {
  id: "christmas-fireplace",
  name: "Der Kamin",
  series: { book: "christmas", number: 1 },
  story:
    "Heute Nacht verteilt der Weihnachtsmann Geschenke im Haus. Das Kind, das ihn sieht, bekommt sein Geschenk. Wer sieht den Weihnachtsmann?",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 2, col: 0 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#ecd0cf",
      label: { row: 0, col: 4 },
    },
    {
      key: "S",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#b9c3a5",
      label: { row: 3, col: 1 },
    },
    {
      key: "F",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#b98a6e",
      label: { row: 4, col: 3 },
    },
  ],
  areaMap: ["WWWKK", "WWWKK", "WWWFF", "SSSFF", "SSSFF"],
  thingMap: ["kk.o.", "..sct", "....u", "b....", "b.z.."],
  things: {
    b: "quiltBed",
    c: "chair",
    k: "fireplace",
    o: "brickOven",
    s: "armchair",
    t: "table",
    u: "grandfatherClock",
    z: "toyChest",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [
    { at: { row: 0, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 0 }, rows: 2, cols: 1 },
  ],
  suspects: [
    houseKid("A", { text: "Ich war in der obersten Zeile.", ...row(1) }),
    houseKid("B", { text: "Ich saß auf dem Stuhl.", ...on("chair") }),
    houseKid("C", { text: "Ich war im Bett.", ...on("quiltBed") }),
    houseKid("D", {
      text: "Ich war in einer Ecke des Flurs.",
      ...all(
        inArea("F"),
        own((c) => inAreaCorner(c, c.cell)),
      ),
    }),
    santa("Ich bin auf dem Feld, das frei bleibt."),
  ],
  hints: [
    {
      text: "Bruno saß auf dem Stuhl - den gibt es nur einmal: R2 C4 in der Küche.",
      place: { B: { row: 1, col: 3 } },
    },
    {
      text: "Dani war in einer Ecke des Flurs: R3 C4, R3 C5, R5 C4 oder R5 C5. In R3 C5 steht die Standuhr, Spalte 4 gehört Bruno: Dani war in R5 C5.",
      place: { D: { row: 4, col: 4 } },
    },
    {
      text: "Clara war im Bett (R4 C1 oder R5 C1). Zeile 5 gehört Dani: Clara war in R4 C1.",
      place: { C: { row: 3, col: 0 } },
    },
    {
      text: "Ana war in der obersten Zeile. Der Kamin belegt C1 und C2, Spalte 4 und 5 sind vergeben: Ana war in R1 C3.",
      place: { A: { row: 0, col: 2 } },
    },
    {
      text: "Frei bleibt nur R3 C2 im Wohnzimmer - dort ist der Weihnachtsmann. Im Wohnzimmer ist auch Ana: Ana hat den Weihnachtsmann gesehen!",
      place: { W: { row: 2, col: 1 } },
    },
  ],
  solution: {
    A: { row: 0, col: 2 },
    B: { row: 1, col: 3 },
    W: { row: 2, col: 1 },
    C: { row: 3, col: 0 },
    D: { row: 4, col: 4 },
  },
};
