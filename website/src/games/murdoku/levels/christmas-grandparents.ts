/**
 * Oma und Opa kommen: a house and its street on Christmas Eve, and the child
 * who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 4 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/4. Oma und Opa kommen.png`, a
 * small photo of the page without a solution sheet - the solver proves the
 * solution is the only one). Title, story, map, figures and clues are the
 * book's; the hints are written here.
 *
 * Read from the page: the rocking chairs and the car are not hatched -
 * somebody can sit in them; the poinsettias, the coat stand (a coat and
 * scarf on a stand, R1 C6) and the snow firs are hatched. The car covers
 * two fields and is one piece. Emma's card has the cream frame of the
 * children.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  apart,
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  besideCount,
  cornerOf,
  figure,
  santa,
  santaWithAKid,
} from "../engine/christmas";
import { all, column, inArea, on, own } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const CHRISTMAS_GRANDPARENTS: Level = {
  id: "christmas-grandparents",
  name: "Oma und Opa kommen",
  series: { book: "christmas", number: 4 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Haus. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 1, col: 1 },
    },
    {
      key: "E",
      name: "Eingangsbereich",
      at: "im Eingangsbereich",
      ground: "floor",
      tint: "#f1e7da",
      label: { row: 4, col: 4 },
    },
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "stone",
      tint: "#d4d4d8",
      label: { row: 5, col: 0 },
    },
  ],
  areaMap: ["WWWWEE", "WWWWEE", "WWWEEE", "SSWEEE", "SSSSEE", "SSSSSS"],
  thingMap: [".rpr.g", ".....p", "......", ".f.p..", "......", "..fcc."],
  things: {
    c: "car",
    f: "snowFir",
    g: "coatStand",
    p: "poinsettia",
    r: "rockingChair",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [{ at: { row: 5, col: 3 }, rows: 1, cols: 2 }],
  suspects: [
    figure("D", {
      text: "Ich war in einer Ecke des Wohnzimmers.",
      ...cornerOf("W"),
    }),
    figure("E", {
      text: "Ich war im Eingangsbereich und in einer geraden Zeile.",
      ...all(
        inArea("E"),
        own((c) => c.cell.row % 2 === 1),
      ),
    }),
    figure("F", {
      text: "Ich war in der dritten Spalte. Ich war nicht mit Tom zusammen.",
      ...all(column(3), apart("T")),
    }),
    figure("H", {
      text: "Ich saß in einem Schaukelstuhl.",
      ...on("rockingChair"),
    }),
    figure("T", { text: "Ich war im Auto.", ...on("car") }),
    santa(),
  ],
  rules: [
    {
      text: "Genau eine Person war neben einem Weihnachtsstern.",
      check: besideCount("poinsettia", 1),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Hugo saß in einem Schaukelstuhl - R1 C2 oder R1 C4, beide neben dem Weihnachtsstern in R1 C3. Genau eine Person war neben einem Weihnachtsstern: Das ist Hugo, sonst niemand.",
    },
    {
      text: "Emma war im Eingangsbereich in einer geraden Zeile: R2 C5, R4 C5 oder R4 C6. Die ersten beiden liegen neben einem Weihnachtsstern - Emma war in R4 C6.",
      place: { E: { row: 3, col: 5 } },
    },
    {
      text: "Fritz war in Spalte 3, nicht mit Tom (der im Auto auf der Straße sitzt) zusammen, also im Wohnzimmer: R2 C3 liegt neben dem Weihnachtsstern, Zeile 4 gehört Emma - Fritz war in R3 C3.",
      place: { F: { row: 2, col: 2 } },
    },
    {
      text: "Duna war in einer Ecke des Wohnzimmers. Zeile 1 gehört Hugo, Zeile 3 Fritz, Zeile 4 Emma: Es bleibt R2 C4.",
      place: { D: { row: 1, col: 3 } },
    },
    {
      text: "Spalte 4 ist besetzt: Hugo saß in R1 C2 und Tom im Auto in R6 C5.",
      place: { H: { row: 0, col: 1 }, T: { row: 5, col: 4 } },
    },
    {
      text: "Frei bleibt R5 C1 auf der Straße - dort ist der Weihnachtsmann, allein mit Tom. Tom hat den Weihnachtsmann gesehen!",
      place: { W: { row: 4, col: 0 } },
    },
  ],
  solution: {
    H: { row: 0, col: 1 },
    D: { row: 1, col: 3 },
    F: { row: 2, col: 2 },
    E: { row: 3, col: 5 },
    W: { row: 4, col: 0 },
    T: { row: 5, col: 4 },
  },
};
