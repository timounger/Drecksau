/**
 * Camping in der Wildnis: four tents in the woods - and a murdered camper.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 49-50.png`,
 * bottom, English edition - the solver proves the solution is the only
 * one). There is no photo of the puzzle page, so the case is rebuilt from
 * the solution sheet. Violet is the victim; she is alone in tent 1 with
 * Dustin, who killed her.
 *
 * Read from the book (the solved map and the steps):
 * - The map, nine by nine: the woods round four tents. Tent 1 covers R2-R4
 *   C2-C3, tent 2 R2-R5 C6-C7 and R5 C5, tent 3 R7-R8 C2-C4, tent 4 R7-R8
 *   C6-C8. Every tent has a bed over two fields (sleeping mats with a
 *   pillow): tent 1 and tent 2 in R2, tent 3 in R7. The table stands over
 *   R6 C5-C6. The windows are the frames in the tent walls: on both sides
 *   of tent 1 in R3, on the east side of tent 2 in R5 and of tent 4 in R7.
 * - The solution, the culprit Dustin, and the pronouns of Dustin, Emma,
 *   Fiona and Violet.
 *
 * Reconstructed from the solution steps (the clues are not printed on the
 * sheet):
 * - The two general clues: exactly one person sat on a chair ("she must be
 *   the person sitting in a chair, per the general clue"), and exactly five
 *   people were in tents ("According to the general clue, exactly five
 *   people are in Tents").
 * - Dustin was on a bed, Emma beside the table, Fiona beside a bed, Hunter
 *   in a tent southeast of Fiona ("H is in a Tent and southeast of her"),
 *   Grant in front of a window ("the last Woods square in front of a
 *   window"), Clara south of Emma ("the last Woods square south of E").
 *   "Beside a bed" means next to one, not on it - only so can Fiona be
 *   "only in Tent 3". "In front of a window" holds on both sides of a
 *   window's wall.
 *
 * Invented:
 * - The clues of Amelia ("Sie war in einem Zelt.") and Brody ("Er war
 *   neben einem Baum."): the steps place both by elimination alone.
 * - All names but Dustin, the pronouns of Amelia, Brody, Clara, Grant and
 *   Hunter, and the subtitle.
 *
 * Trees, the table and the beds' neighbours are as drawn; trees and the
 * table cannot be stood on, the beds and the chairs can.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the window fields and the people in tents and woods */
import {
  about,
  all,
  beside,
  cellsWhere,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The keys of the tents' areas. */
const TENTS: readonly string[] = ["K", "L", "M", "N"];

/** The fields in front of a window, on either side of the tent wall. */
const BY_WINDOW: readonly Cell[] = [
  { row: 2, col: 0 },
  { row: 2, col: 1 },
  { row: 2, col: 2 },
  { row: 2, col: 3 },
  { row: 4, col: 6 },
  { row: 4, col: 7 },
  { row: 6, col: 7 },
  { row: 6, col: 8 },
];

/** Whether a field is in front of a window. */
function byWindow(cell: Cell): boolean {
  return BY_WINDOW.some((one) => one.row === cell.row && one.col === cell.col);
}

/** How many placed people stand in a tent. */
function inTents(c: Context): number {
  return TENTS.reduce((sum, key) => sum + c.peopleIn(key).length, 0);
}

/** How many placed people sit on a chair. */
function onChairs(c: Context): number {
  return c.people().filter((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "chair");
  }).length;
}

/** Whether the suspect stood south of Emma. */
function southOfEmma(c: Context): boolean {
  const emma = c.cellOf("E");
  return emma !== undefined && c.cell.row > emma.row;
}

/** Whether the suspect stood southeast of Fiona. */
function southeastOfFiona(c: Context): boolean {
  const fiona = c.cellOf("F");
  return (
    fiona !== undefined && c.cell.row > fiona.row && c.cell.col > fiona.col
  );
}

/** The case. */
export const CAMPING_IN_THE_WILD: Level = {
  id: "camping-in-the-wild",
  name: "Camping in der Wildnis",
  series: { book: "worldTravel", number: 50 },
  story:
    "Vier Zelte, ein Lagerplatz - und eine Nacht, die nicht alle überlebten.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Wald",
      at: "im Wald",
      ground: "grass",
      tint: "#d9c76a",
      label: { row: 8, col: 3 },
    },
    {
      key: "K",
      name: "Zelt 1",
      at: "in Zelt 1",
      ground: "floor",
      tint: "#8fcfc6",
      label: { row: 3, col: 1 },
    },
    {
      key: "L",
      name: "Zelt 2",
      at: "in Zelt 2",
      ground: "floor",
      tint: "#8fcfc6",
      label: { row: 4, col: 5 },
    },
    {
      key: "M",
      name: "Zelt 3",
      at: "in Zelt 3",
      ground: "floor",
      tint: "#8fcfc6",
      label: { row: 7, col: 1 },
    },
    {
      key: "N",
      name: "Zelt 4",
      at: "in Zelt 4",
      ground: "floor",
      tint: "#8fcfc6",
      label: { row: 7, col: 6 },
    },
  ],
  areaMap: [
    "WWWWWWWWW",
    "WKKWWLLWW",
    "WKKWWLLWW",
    "WKKWWLLWW",
    "WWWWLLLWW",
    "WWWWWWWWW",
    "WMMMWNNNW",
    "WMMMWNNNW",
    "WWWWWWWWW",
  ],
  thingMap: [
    "t...h...t",
    ".bb..bb..",
    "....t..t.",
    "th.......",
    "t..t....t",
    "...hkkh..",
    "tbb.t..h.",
    ".h.....ht",
    "t....t...",
  ],
  things: { b: "bed", h: "chair", k: "table", t: "tree" },
  pieces: [
    { at: { row: 1, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 4 }, rows: 1, cols: 2 },
  ],
  windows: [
    { at: { row: 2, col: 1 }, side: "left" },
    { at: { row: 2, col: 2 }, side: "right" },
    { at: { row: 4, col: 6 }, side: "right" },
    { at: { row: 6, col: 7 }, side: "right" },
  ],
  suspects: [
    {
      id: "A",
      name: "Amelia",
      pronoun: "sie",
      clue: { text: "Sie war in einem Zelt.", ...inArea(...TENTS) },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Brody",
      pronoun: "er",
      clue: { text: "Er war neben einem Baum.", ...beside("tree") },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Clara",
      pronoun: "sie",
      clue: {
        text: "Sie war südlich von Emma.",
        ...about(["E"], southOfEmma),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dustin",
      pronoun: "er",
      clue: { text: "Er lag auf einem Bett.", ...on("bed") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Emma",
      pronoun: "sie",
      clue: { text: "Sie war neben dem Tisch.", ...beside("table") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Bett.",
        ...all(beside("bed"), not(on("bed"))),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Grant",
      pronoun: "er",
      clue: {
        text: "Er war vor einem Fenster.",
        ...own((c) => byWindow(c.cell)),
        glow: (level) => cellsWhere(level, byWindow),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hunter",
      pronoun: "er",
      clue: {
        text: "Er war in einem Zelt, südöstlich von Fiona.",
        ...all(inArea(...TENTS), about(["F"], southeastOfFiona)),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Violet",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
  ],
  rules: [
    {
      text: "Genau eine Person saß auf einem Stuhl.",
      check: (c) => onChairs(c) === 1,
      prune: (c) => onChairs(c) <= 1,
    },
    {
      text: "Genau fünf Personen waren in Zelten.",
      check: (c) => inTents(c) === 5,
      prune: (c) => inTents(c) <= 5 && c.peopleIn("W").length <= 4,
    },
  ],
  hints: [
    {
      text: "Emma ist neben dem Tisch, also in R6 C4 oder R6 C7. So oder so sitzt sie auf einem Stuhl - laut der allgemeinen Regel ist sie also die Person auf dem Stuhl. Sperre den Rest von R6 und jeden anderen Stuhl.",
    },
    {
      text: "Laut der allgemeinen Regel sind genau fünf Personen in Zelten, also vier im Wald. Drei davon sind Emma, wer in R1 ist, und wer in C1 ist. Da R9 und C9 nicht leer sein können, muss die vierte Person im Wald beide Linien abdecken, also in R9 C9 sein. Sperre den Rest von R9 und C9. Damit sind alle Personen im Wald erfasst, also sperre alle anderen Felder im Wald. In C8 ist nun jedes Feld außer R1 C8 gesperrt - dort muss jemand sein.",
    },
    {
      text: "Amelia muss in R5 C5 sein, dem letzten freien Feld in C5.",
      place: { A: { row: 4, col: 4 } },
    },
    {
      text: "Die übrigen Personen in Zelten sind Dustin (auf einem Bett), Fiona (neben einem Bett), Hunter und Violet (sie muss allein mit dem Mörder sein, kann also nicht im Wald sein). Damit sind alle fünf Personen in Zelten erfasst, also sind Brody, Clara und Grant im Wald. Das isoliert Grant auf dem letzten Waldfeld vor einem Fenster, dann Clara auf dem letzten Waldfeld südlich von Emma, dann Brody als die Person in R1 C8.",
      place: {
        G: { row: 2, col: 0 },
        C: { row: 8, col: 8 },
        B: { row: 0, col: 7 },
      },
    },
    {
      text: "Fiona, neben einem Bett, kann nun nur in Zelt 3 sein. In R8 kann sie nicht sein, denn Hunter ist in einem Zelt südöstlich von ihr - also ist sie in R7 C4. Das isoliert Emma, dann Hunter.",
      place: {
        F: { row: 6, col: 3 },
        E: { row: 5, col: 6 },
        H: { row: 7, col: 5 },
      },
    },
    {
      text: "Damit bleiben für die letzten beiden Personen R2 C2 und R4 C3. (Wäre jemand in R2 C3, gäbe es keinen Platz für eine neunte Person.) Dustin, auf einem Bett, muss in R2 C2 sein, das isoliert Violet in R4 C3 - allein in Zelt 1 mit Dustin. Dustin ist der Mörder!",
      place: { D: { row: 1, col: 1 }, V: { row: 3, col: 2 } },
    },
  ],
  solution: {
    A: { row: 4, col: 4 },
    B: { row: 0, col: 7 },
    C: { row: 8, col: 8 },
    D: { row: 1, col: 1 },
    E: { row: 5, col: 6 },
    F: { row: 6, col: 3 },
    G: { row: 2, col: 0 },
    H: { row: 7, col: 5 },
    V: { row: 3, col: 2 },
  },
};
