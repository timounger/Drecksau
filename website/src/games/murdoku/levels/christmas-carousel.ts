/**
 * Karussell im Schnee: a fair, an ice rink and a Christmas market on
 * Christmas Eve, and the child who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 25 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/25. Karussell im Schnee.png`,
 * renamed from "Karusell"; a small photo of the page without a solution
 * sheet - the solver proves the solution is the only one). Title, story,
 * map, figures and clues are the book's; the hints are written here.
 *
 * Read from the page: the street lamps, the carousel (two by two fields),
 * the cocoa stand (two fields), the snow piles, the snowmen and the two
 * tables in the inn are hatched - nobody stands there. Carousel and cocoa
 * stand are one piece each.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  cornerOf,
  directionOf,
  figure,
  rowsNorthOf,
  santa,
  santaWithAKid,
  teamInRow,
  together,
} from "../engine/christmas";
import { all, beside, column, own } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether no table stands in the suspect's area. */
function noTableInArea(c: Context): boolean {
  return !c.cellsOf(c.areaOf(c.cell) ?? "").some((cell) => c.is(cell, "table"));
}

/** The case. */
export const CHRISTMAS_CAROUSEL: Level = {
  id: "christmas-carousel",
  name: "Karussell im Schnee",
  series: { book: "christmas", number: 25 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Dorf. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "J",
      name: "Jahrmarkt",
      at: "auf dem Jahrmarkt",
      ground: "stone",
      tint: "#d4d4d8",
      label: { row: 5, col: 3 },
    },
    {
      key: "E",
      name: "Eisbahn",
      at: "auf der Eisbahn",
      ground: "floor",
      tint: "#cfe3f3",
      label: { row: 4, col: 6 },
    },
    {
      key: "M",
      name: "Weihnachtsmarkt",
      at: "auf dem Weihnachtsmarkt",
      ground: "snow",
      tint: "#f1f5f9",
      label: { row: 7, col: 1 },
    },
    {
      key: "G",
      name: "Gasthaus",
      at: "im Gasthaus",
      ground: "floor",
      tint: "#b88a64",
      label: { row: 7, col: 4 },
    },
  ],
  areaMap: [
    "JJJJJEEE",
    "JJJJJEEE",
    "JJJJEEEE",
    "JJJJEEEE",
    "MMJJJEEE",
    "MMMJJJEE",
    "MMMMGGGG",
    "MMMMGGGG",
  ],
  thingMap: [
    "l.l..ss.",
    ".kk..n.n",
    ".kk...ss",
    ".......s",
    "....l...",
    "........",
    ".cc.t.t.",
    "l.......",
  ],
  things: {
    c: "cocoaStand",
    k: "carousel",
    l: "streetLamp",
    n: "snowman",
    s: "snowPile",
    t: "table",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [
    { at: { row: 1, col: 1 }, rows: 2, cols: 2 },
    { at: { row: 6, col: 1 }, rows: 1, cols: 2 },
  ],
  suspects: [
    figure("D", {
      text: "Ich war in der letzten Spalte und mit Jojo zusammen.",
      ...all(column(8), together("J")),
    }),
    figure("G", {
      text: "Ich war neben dem Kakaostand.",
      ...beside("cocoaStand"),
    }),
    figure("H", {
      text: "Ich war in einer geraden Spalte. In meinem Bereich war kein Tisch.",
      ...own((c) => c.cell.col % 2 === 1 && noTableInArea(c)),
    }),
    figure("I", {
      text: "Ich war in einer Ecke des Weihnachtsmarkts.",
      ...cornerOf("M"),
    }),
    figure("J", {
      text: "Ich war genau eine Zeile nördlich von Óscar.",
      ...rowsNorthOf("O", 1),
    }),
    figure("M", {
      text: "Ich war neben einem Schneehaufen oder einem Schneemann.",
      ...own(
        (c) => c.beside(c.cell, "snowPile") || c.beside(c.cell, "snowman"),
      ),
    }),
    figure("O", {
      text: "Ich war in der dritten Spalte und nördlich von Duna.",
      ...all(column(3), directionOf("D", "north")),
    }),
    santa(),
  ],
  rules: [
    {
      text: "In der untersten Zeile war jemand vom Weihnachtsteam.",
      check: teamInRow(8),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Duna war in der letzten Spalte und mit Jojo zusammen; Óscar war in Spalte 3 nördlich von Duna, Jojo genau eine Zeile nördlich von Óscar. Duna steht also weit unten, Jojo weiter oben im selben Bereich - das geht nur auf der Eisbahn.",
    },
    {
      text: "In der untersten Zeile war jemand vom Weihnachtsteam. Duna und Jojo sind auf der Eisbahn, also war es Gus - neben dem Kakaostand in R8 C2 oder R8 C3.",
    },
    {
      text: "Iris war in einer Ecke des Weihnachtsmarkts, Hugo in einer geraden Spalte in einem Bereich ohne Tisch. Probiert man die Ecken durch, bleiben Gus in R8 C2, Iris in R5 C1 und Hugo in R7 C4.",
      place: {
        G: { row: 7, col: 1 },
        I: { row: 4, col: 0 },
        H: { row: 6, col: 3 },
      },
    },
    {
      text: "Óscar war in Spalte 3: frei sind dort R4 C3 und R6 C3. Duna muss südlich von ihm in Spalte 8 auf der Eisbahn stehen - Óscar war in R4 C3, Duna in R6 C8 und Jojo eine Zeile über Óscar in R3 C6 auf der Eisbahn.",
      place: {
        O: { row: 3, col: 2 },
        D: { row: 5, col: 7 },
        J: { row: 2, col: 5 },
      },
    },
    {
      text: "Mia war neben einem Schneehaufen oder Schneemann: Frei ist nur noch R2 C7. Übrig bleibt R1 C5 auf dem Jahrmarkt - dort ist der Weihnachtsmann, allein mit Óscar. Óscar hat den Weihnachtsmann gesehen!",
      place: { M: { row: 1, col: 6 }, W: { row: 0, col: 4 } },
    },
  ],
  solution: {
    W: { row: 0, col: 4 },
    M: { row: 1, col: 6 },
    J: { row: 2, col: 5 },
    O: { row: 3, col: 2 },
    I: { row: 4, col: 0 },
    D: { row: 5, col: 7 },
    H: { row: 6, col: 3 },
    G: { row: 7, col: 1 },
  },
};
