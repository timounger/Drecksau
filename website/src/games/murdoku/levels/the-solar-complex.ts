/**
 * Das Solarkraftwerk: the substation, the control room and three fields of
 * solar panels in the desert of Morocco - and a murdered engineer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 15-16.png`,
 * bottom half, English edition "The Solar Complex") - there is no puzzle page
 * of this case in the book folder. The solver proves the solution is the
 * only one. The victim is alone in field 3 with Ghenima, who killed her.
 *
 * Read from the book: the nine by nine map with its five areas, the things on
 * it, the solved grid, the title and Ghenima as the murderer. The
 * transformers, the solar panels (one per field), the TVs and the table
 * cannot be stood on; the chairs can. The three dark boxes with a white
 * screen in the control room are the book's TV, the same picture as the TV
 * of case 29.
 *
 * Reconstructed from the solution steps (the clue texts are not printed on
 * the sheet): G was in field 3 and not beside a solar panel (step 1), B in a
 * corner of the grid (step 2), D exactly one row north of G (step 2), E on a
 * chair (step 3), A in the control room (step 4), H in the substation
 * (step 5), C in field 2 (step 6) and F exactly one row north of C (step 6);
 * the victim's clue is the usual one. "Beside" counts the four fields next to
 * one, as step 1 needs (R9 C5 touches a panel only across the corner).
 *
 * Invented: every name but Ghenima (placeholders with the right initial),
 * all pronouns but hers, the country (the page does not show it here), the
 * story line, the German title and the German area names.
 */
import {
  about,
  beside,
  inArea,
  not,
  on,
  own,
  all,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stood in a corner of the grid. */
function inGridCorner(c: Context): boolean {
  const top = c.cell.row === 0 || c.cell.row === c.rows - 1;
  const side = c.cell.col === 0 || c.cell.col === c.cols - 1;
  return top && side;
}

/**
 * Whether the suspect stood exactly one row north of somebody.
 *
 * @param id - whom the suspect stood north of
 * @returns the check
 */
function oneRowNorthOf(id: string): (c: Context) => boolean {
  return (c) => {
    const other = c.cellOf(id);
    return other !== undefined && c.cell.row === other.row - 1;
  };
}

/** The case. */
export const THE_SOLAR_COMPLEX: Level = {
  id: "the-solar-complex",
  name: "Das Solarkraftwerk",
  series: { book: "worldTravel", number: 16 },
  story: "Die Sonne brennt auf die Paneele - und auf einen kalten Mord.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Umspannwerk",
      at: "im Umspannwerk",
      ground: "floor",
      tint: "#d6b48a",
      label: { row: 3, col: 0 },
    },
    {
      key: "K",
      name: "Kontrollraum",
      at: "im Kontrollraum",
      ground: "floor",
      tint: "#b89096",
      label: { row: 4, col: 3 },
    },
    {
      key: "O",
      name: "Feld 1",
      at: "im Feld 1",
      ground: "sand",
      tint: "#f6e7a8",
      label: { row: 4, col: 7 },
    },
    {
      key: "T",
      name: "Feld 2",
      at: "im Feld 2",
      ground: "sand",
      tint: "#f6e7a8",
      label: { row: 8, col: 1 },
    },
    {
      key: "U",
      name: "Feld 3",
      at: "im Feld 3",
      ground: "sand",
      tint: "#f6e7a8",
      label: { row: 8, col: 6 },
    },
  ],
  areaMap: [
    "SSSSOOOOO",
    "SSSSOOOOO",
    "SSKKKOOOO",
    "SSKKKKOOO",
    "TTKKKKOOO",
    "TTTTTUUUU",
    "TTTTTUUUU",
    "TTTTUUUUU",
    "TTTTUUUUU",
  ],
  thingMap: [
    "x.xx.....",
    "x.....ppp",
    "..cll....",
    ".x..c.pp.",
    "..tc.lp..",
    ".ppp..ppp",
    ".........",
    "ppp..pppp",
    ".........",
  ],
  things: {
    c: "chair",
    l: "tv",
    p: "solarPanel",
    t: "table",
    x: "transformer",
  },
  extraThings: {
    solarPanel: {
      name: "Solarpaneel",
      emoji: "\u{1F7E6}",
      standable: false,
    },
    transformer: {
      name: "Transformator",
      emoji: "\u{26A1}",
      standable: false,
    },
  },
  suspects: [
    {
      id: "A",
      name: "Amine",
      pronoun: "er",
      clue: { text: "Er war im Kontrollraum.", ...inArea("K") },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Badia",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke des Rasters.",
        ...own(inGridCorner),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chakib",
      pronoun: "er",
      clue: { text: "Er war im Feld 2.", ...inArea("T") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dounia",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Zeile nördlich von Ghenima.",
        ...about(["G"], oneRowNorthOf("G")),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Ezzedine",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#6b21a8",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fatima",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Zeile nördlich von Chakib.",
        ...about(["C"], oneRowNorthOf("C")),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Ghenima",
      pronoun: "sie",
      clue: {
        text: "Sie war im Feld 3, aber nicht neben einem Solarpaneel.",
        ...all(inArea("U"), not(beside("solarPanel"))),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hicham",
      pronoun: "er",
      clue: { text: "Er war im Umspannwerk.", ...inArea("S") },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Viviane",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}",
    },
  ],
  hints: [
    {
      text: "Im Feld 3 gibt es nur ein Feld, das nicht neben einem Solarpaneel liegt. Das isoliert Ghenima in R9 C5.",
      place: { G: { row: 8, col: 4 } },
    },
    {
      text: "Das isoliert Badia in der letzten Ecke des Rasters. Es isoliert auch Dounia (eine Zeile nördlich von Ghenima) auf dem letzten Feld in R8.",
      place: { B: { row: 0, col: 8 }, D: { row: 7, col: 3 } },
    },
    {
      text: "Das isoliert Ezzedine auf dem letzten Stuhl.",
      place: { E: { row: 2, col: 2 } },
    },
    {
      text: "Das isoliert Amine auf dem letzten Feld im Kontrollraum.",
      place: { A: { row: 3, col: 5 } },
    },
    {
      text: "Das isoliert Hicham auf dem letzten Feld im Umspannwerk.",
      place: { H: { row: 1, col: 1 } },
    },
    {
      text: "Chakib ist im Feld 2, und die übrigen Felder von Feld 2 liegen alle in C1 - also ist er in C1. Das einzige freie Feld in R6 liegt in C1, also ist Chakib in R6 C1. Fatima ist eine Zeile nördlich von Chakib, also in R5 C8, dem letzten Feld in R5.",
      place: { C: { row: 5, col: 0 }, F: { row: 4, col: 7 } },
    },
    {
      text: "Das isoliert Viviane auf dem letzten freien Feld - allein mit Ghenima im Feld 3. Ghenima ist die Mörderin!",
      place: { V: { row: 6, col: 6 } },
    },
  ],
  solution: {
    A: { row: 3, col: 5 },
    B: { row: 0, col: 8 },
    C: { row: 5, col: 0 },
    D: { row: 7, col: 3 },
    E: { row: 2, col: 2 },
    F: { row: 4, col: 7 },
    G: { row: 8, col: 4 },
    H: { row: 1, col: 1 },
    V: { row: 6, col: 6 },
  },
};
