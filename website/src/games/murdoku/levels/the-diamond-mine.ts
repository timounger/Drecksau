/**
 * Die Diamantenmine: the sorting facility with its grading lab and vault,
 * and the mine below with the foreman's office, the extraction area, the
 * lift shaft and the blasting zone - and a murder among the diamonds.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 11-12.png`,
 * the top case, English edition "11. The Diamond Mine" - the solver proves
 * the solution is the only one). There is no puzzle page of this case in the
 * book folder. The victim is alone in the vault with Ashton, who killed him.
 *
 * **The sorting facility and the mine are grids of their own**: four by four
 * and five by five, one person per row and column of each grid, four people
 * in the facility and five in the mine. The engine knows one grid only, so
 * the two are laid out corner to corner along the diagonal of a nine by nine
 * map: the sorting facility in rows and columns 1-4, the mine in 5-9. Then
 * one person per row and column of the map is the same as one per row and
 * column of each grid. The hints name the fields as the book does, counted
 * within each grid.
 *
 * Read off the book (the solved maps and the steps):
 * - Both maps, their areas (the grading lab takes R4 C3 of the facility, the
 *   vault R4 C4; the blasting zone takes R4 C4 of the mine), the shelves,
 *   the chairs, the sorting table over R2-R3 C1 of the facility, the grey
 *   table in the foreman's office and the rough rocks of the mine. The chair
 *   under Emily's pawn is shown at its edge and taken from step 6.
 * - The solution, and Ashton as the culprit ("Ashton is the murderer").
 * - Ashton, Cedric and Frikkie are men, Hettie is a woman (the steps say
 *   "he" and "she").
 *
 * Reconstructed from the steps (no clue text is printed on the sheet):
 * - Hettie was in the grading lab, and no man was in the grading lab
 *   (steps 1, 6 and 7: "according to H's clue, no man can be in the Grading
 *   Lab", "since H is in the Grading Lab").
 * - Cedric sat on a chair (step 1), Frikkie was exactly one column west of
 *   somebody on a chair in the same grid (step 2), Dineo was in the lift
 *   shaft (step 3), Grace in the blasting zone (step 4), Bongani in the same
 *   area as Frikkie (step 5), Ashton in the top row of his grid (step 6) and
 *   Emily on a chair (step 6).
 *
 * Invented: all names but Ashton's (placeholders with the right initials,
 * South African like the mine), the pronouns of Bongani, Dineo, Grace, Emily
 * and the victim (Emily must be a woman: she is in the grading lab), the
 * story and the German names of the areas.
 */
import { about, all, counting, inArea, on, own, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The size of the sorting facility; the mine starts after it. */
const FACILITY = 4;

/** Whether a field lies in the mine rather than in the sorting facility. */
function inMine(cell: Cell): boolean {
  return cell.row >= FACILITY;
}

/** Whether the suspect stood in the top row of their grid. */
function topRowOfGrid(c: Context): boolean {
  return c.cell.row === 0 || c.cell.row === FACILITY;
}

/** Whether no man stood in the grading lab. */
function noManInTheLab(c: Context): boolean {
  return c.peopleIn("G").every((id) => !c.has(id, "man"));
}

/** Whether somebody sat on a chair one column east of the suspect, in the same grid. */
function westOfSomebodyOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .some((id) => {
      const there = c.cellOf(id);
      return (
        there !== undefined &&
        there.col === c.cell.col + 1 &&
        inMine(there) === inMine(c.cell) &&
        c.is(there, "chair")
      );
    });
}

/** Whether the suspect stood in the same area as Frikkie. */
function sameAreaAsFrikkie(c: Context): boolean {
  const frikkie = c.cellOf("F");
  return frikkie !== undefined && c.areaOf(frikkie) === c.areaOf(c.cell);
}

/** The case. */
export const THE_DIAMOND_MINE: Level = {
  id: "the-diamond-mine",
  name: "Die Diamantenmine",
  series: { book: "worldTravel", number: 11 },
  story: "Manche Steine sind ein Leben wert - und manche kosten eines.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "G",
      name: "Bewertungslabor",
      at: "im Bewertungslabor",
      ground: "floor",
      tint: "#b9cfe0",
      label: { row: 3, col: 0 },
    },
    {
      key: "T",
      name: "Tresorraum",
      at: "im Tresorraum",
      ground: "floor",
      tint: "#a9bccb",
      label: { row: 2, col: 2 },
    },
    {
      key: "O",
      name: "Vorarbeiterbüro",
      at: "im Vorarbeiterbüro",
      ground: "floor",
      tint: "#e0c98f",
      label: { row: 4, col: 6 },
    },
    {
      key: "X",
      name: "Abbau",
      at: "im Abbau",
      ground: "stone",
      tint: "#9c8462",
      label: { row: 7, col: 5 },
    },
    {
      key: "L",
      name: "Aufzugsschacht",
      at: "im Aufzugsschacht",
      ground: "floor",
      tint: "#7c5f55",
      label: { row: 7, col: 8 },
    },
    {
      key: "B",
      name: "Sprengzone",
      at: "in der Sprengzone",
      ground: "stone",
      tint: "#b59f6b",
      label: { row: 8, col: 4 },
    },
  ],
  areaMap: [
    "GGTT.....",
    "GGTT.....",
    "GGTT.....",
    "GGGT.....",
    "....OOOOL",
    "....OOXXL",
    "....XXXXL",
    "....XXXBL",
    "....BBBBB",
  ],
  thingMap: [
    "css......",
    "kc.......",
    "k........",
    ".s.s.....",
    "....st...",
    ".....c...",
    "....r....",
    ".....r...",
    "....r..r.",
  ],
  things: {
    c: "chair",
    k: "sortingTable",
    r: "boulder",
    s: "shelf",
    t: "table",
  },
  extraThings: {
    sortingTable: {
      name: "Sortiertisch",
      emoji: "\u{1F48E}",
      standable: false,
      kinds: ["furniture"],
    },
  },
  pieces: [{ at: { row: 1, col: 0 }, rows: 2, cols: 1 }],
  suspects: [
    {
      id: "A",
      name: "Ashton",
      pronoun: "er",
      clue: {
        text: "Er war in der obersten Reihe seines Rasters.",
        ...own(topRowOfGrid),
      },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bongani",
      pronoun: "er",
      clue: {
        text: "Er war im selben Bereich wie Frikkie.",
        ...about(["F"], sameAreaAsFrikkie),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "C",
      name: "Cedric",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dineo",
      pronoun: "sie",
      clue: { text: "Sie war im Aufzugsschacht.", ...inArea("L") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Emily",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Frikkie",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Spalte westlich von jemandem, der in seinem Raster auf einem Stuhl saß.",
        ...counting(westOfSomebodyOnAChair),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Grace",
      pronoun: "sie",
      clue: { text: "Sie war in der Sprengzone.", ...inArea("B") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hettie",
      pronoun: "sie",
      clue: {
        text: "Sie war im Bewertungslabor. Kein Mann war im Bewertungslabor.",
        ...all(inArea("G"), counting(noManInTheLab)),
      },
      colour: "#1e3a8a",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "V",
      name: "Vusi",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FF}",
    },
  ],
  hints: [
    {
      text: "Cedric sitzt auf einem Stuhl, aber nicht im Bewertungslabor - laut Hettie kann dort kein Mann sein. Das isoliert ihn auf dem einzigen anderen Stuhl, in der Mine in R2 C2.",
      place: { C: { row: 5, col: 5 } },
    },
    {
      text: "Frikkie ist eine Spalte westlich von jemandem auf einem Stuhl. Er ist ein Mann, also kann dieser Stuhl nicht im Bewertungslabor stehen (sonst müsste auch Frikkie dort sein). Er steht also auf dem einzigen freien Feld der Mine westlich von Cedrics Stuhl: R4 C1.",
      place: { F: { row: 7, col: 4 } },
    },
    {
      text: "Dineo ist im Aufzugsschacht; das andere Feld in dieser Spalte ist gesperrt.",
    },
    {
      text: "Das isoliert Grace auf dem letzten Feld der Sprengzone.",
      place: { G: { row: 8, col: 6 } },
    },
    {
      text: "Bongani ist bei Frikkie; das isoliert ihn auf dem letzten Feld im Abbau und damit Dineo auf dem letzten Feld im Aufzugsschacht.",
      place: { B: { row: 6, col: 7 }, D: { row: 4, col: 8 } },
    },
    {
      text: "Die oberste Reihe der Mine ist jetzt besetzt, also muss Ashton in der obersten Reihe der Sortieranlage sein. Laut Hettie kann er nicht im Bewertungslabor sein, also steht er in C4. Das isoliert Emily auf dem letzten Stuhl.",
      place: { A: { row: 0, col: 3 }, E: { row: 1, col: 1 } },
    },
    {
      text: "Die letzten beiden müssen in R3 C3 und R4 C1 sein. Hettie ist im Bewertungslabor, also in R4 C1. Das isoliert Vusi in R3 C3, allein mit Ashton im Tresorraum. Ashton ist der Mörder!",
      place: { H: { row: 3, col: 0 }, V: { row: 2, col: 2 } },
    },
  ],
  solution: {
    A: { row: 0, col: 3 },
    B: { row: 6, col: 7 },
    C: { row: 5, col: 5 },
    D: { row: 4, col: 8 },
    E: { row: 1, col: 1 },
    F: { row: 7, col: 4 },
    G: { row: 8, col: 6 },
    H: { row: 3, col: 0 },
    V: { row: 2, col: 2 },
  },
};
