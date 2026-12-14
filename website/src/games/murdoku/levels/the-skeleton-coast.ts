/**
 * Die Skelettküste: the shoreline, the sea, two shipwrecks and the dunes of
 * the Skeleton Coast in Namibia - and a murdered traveller.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 11-12.png`,
 * the bottom case, English edition "12. The Skeleton Coast" - the solver
 * proves the solution is the only one). There is no puzzle page of this case
 * in the book folder. The victim is alone on the shoreline with Erastus, who
 * killed him.
 *
 * Read off the book (the solved map and the steps):
 * - The map of eight by eight and its five areas (the shoreline takes R3 C3,
 *   R6 C4 and R7 C3), the crates, the wreckage, the animal skeletons, the
 *   boulders (one on the shoreline, one in the sea) and the truck over
 *   R5 C6-C7, which can be sat in.
 * - The solution, and Erastus as the culprit ("Erastus is the murderer").
 * - Gloria is a woman (the steps say "she").
 *
 * Reconstructed from the steps (no clue text is printed on the sheet):
 * - Dawid was two columns east of somebody inside the truck (step 1),
 *   Bernadus in a corner of the map (step 2), Gloria beside a crate
 *   (step 3), Erastus beside a boulder (step 4), Claudia beside bones and
 *   Frieda south of Claudia (step 5).
 * - Aina was alone on a shipwreck: step 3 says that with Gloria on the North
 *   Shipwreck she "can only be alone on the South Shipwreck". A plain "alone"
 *   is not enough - she could then also be alone on the shoreline, with the
 *   victim and Gloria on the North Shipwreck - so the clue names the
 *   shipwrecks.
 *
 * Invented: all names but Erastus' (placeholders with the right initials,
 * Namibian like the coast), the pronouns of everybody but Erastus and
 * Gloria, the story and the German names of the areas.
 */
import {
  about,
  all,
  alone,
  beside,
  counting,
  inArea,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stood on a corner field of the map. */
function inACorner(c: Context): boolean {
  const edgeRow = c.cell.row === 0 || c.cell.row === c.rows - 1;
  const edgeCol = c.cell.col === 0 || c.cell.col === c.cols - 1;
  return edgeRow && edgeCol;
}

/** Whether somebody sat in the truck exactly two columns west of the suspect. */
function twoColumnsEastOfTheTruck(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .some((id) => {
      const there = c.cellOf(id);
      return (
        there !== undefined &&
        there.col === c.cell.col - 2 &&
        c.is(there, "truck")
      );
    });
}

/** Whether the suspect stood south of Claudia. */
function southOfClaudia(c: Context): boolean {
  const claudia = c.cellOf("C");
  return claudia !== undefined && c.cell.row > claudia.row;
}

/** The case. */
export const THE_SKELETON_COAST: Level = {
  id: "the-skeleton-coast",
  name: "Die Skelettküste",
  series: { book: "worldTravel", number: 12 },
  story:
    "An dieser Küste bleichen nicht nur die Knochen der Wale in der Sonne.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Uferstreifen",
      at: "auf dem Uferstreifen",
      ground: "sand",
      tint: "#b08d6e",
      label: { row: 5, col: 1 },
    },
    {
      key: "M",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      tint: "#c4c2dc",
      label: { row: 7, col: 1 },
    },
    {
      key: "N",
      name: "Nördliches Schiffswrack",
      at: "im nördlichen Schiffswrack",
      ground: "floor",
      tint: "#ead2a0",
      label: { row: 2, col: 3 },
    },
    {
      key: "D",
      name: "Dünen",
      at: "in den Dünen",
      ground: "sand",
      tint: "#f1e2c2",
      label: { row: 7, col: 6 },
    },
    {
      key: "W",
      name: "Südliches Schiffswrack",
      at: "im südlichen Schiffswrack",
      ground: "floor",
      tint: "#ead2a0",
      label: { row: 7, col: 3 },
    },
  ],
  areaMap: [
    "SSSNNNNN",
    "SSNNNNNN",
    "MSSNNNNN",
    "MSSDDDDD",
    "MSSDDDDD",
    "MSSSDDDD",
    "MMSWWWDD",
    "MMMWWWDD",
  ],
  thingMap: [
    "x....xk.",
    ".b......",
    "....k..x",
    ".......b",
    "...x.tt.",
    "..r.....",
    "r...x.b.",
    "........",
  ],
  things: {
    b: "skeleton",
    k: "woodCrate",
    r: "boulder",
    t: "truck",
    x: "wreckage",
  },
  extraThings: {
    skeleton: { name: "Knochen", emoji: "\u{1F480}", standable: false },
    truck: { name: "Geländewagen", emoji: "\u{1F699}", standable: true },
    wreckage: { name: "Wrackteile", emoji: "\u{1FAB5}", standable: false },
  },
  pieces: [{ at: { row: 4, col: 5 }, rows: 1, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Aina",
      pronoun: "sie",
      clue: {
        text: "Sie war allein in einem Schiffswrack.",
        ...all(inArea("N", "W"), alone()),
      },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "B",
      name: "Bernadus",
      pronoun: "er",
      clue: {
        text: "Er war in einer Ecke des Rasters.",
        ...own(inACorner),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Claudia",
      pronoun: "sie",
      clue: { text: "Sie war neben Knochen.", ...beside("skeleton") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dawid",
      pronoun: "er",
      clue: {
        text: "Er war genau zwei Spalten östlich von jemandem, der im Geländewagen saß.",
        ...counting(twoColumnsEastOfTheTruck),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Erastus",
      pronoun: "er",
      clue: { text: "Er war neben einem Felsen.", ...beside("boulder") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "F",
      name: "Frieda",
      pronoun: "sie",
      clue: {
        text: "Sie war südlich von Claudia.",
        ...about(["C"], southOfClaudia),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gloria",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Kiste.", ...beside("woodCrate") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
    {
      id: "V",
      name: "Vilho",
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
      text: "Dawid war zwei Spalten östlich von jemandem im Geländewagen. Der Wagen steht in C6 und C7, also kann die Person darin nur in C6 sein, mit Dawid in C8. Damit steht eine noch unbekannte Person in R5 C6.",
    },
    {
      text: "Bernadus kann nicht in C8 sein, das ist Dawids Spalte. Das isoliert ihn in der letzten freien Ecke des Rasters: R8 C1.",
      place: { B: { row: 7, col: 0 } },
    },
    {
      text: "Gloria ist neben einer Kiste, also im nördlichen Schiffswrack - nur dort gibt es Kisten. Damit kann Aina nur im südlichen Schiffswrack allein sein. Das isoliert sie auf dem letzten Feld des südlichen Schiffswracks.",
      place: { A: { row: 6, col: 3 } },
    },
    {
      text: "Das isoliert Erastus auf dem letzten Feld neben einem Felsen.",
      place: { E: { row: 5, col: 1 } },
    },
    {
      text: "Das isoliert Claudia auf dem letzten Feld neben Knochen. Frieda, die südlich von Claudia ist, muss die Person im Geländewagen sein.",
      place: { C: { row: 3, col: 6 }, F: { row: 4, col: 5 } },
    },
    {
      text: "Gloria muss in R2 C5 sein, dem letzten Feld neben einer Kiste, das nicht in C8 liegt. Das isoliert Dawid auf dem letzten Feld in C8 und Vilho auf dem letzten freien Feld, allein mit Erastus auf dem Uferstreifen. Erastus ist der Mörder!",
      place: {
        G: { row: 1, col: 4 },
        D: { row: 0, col: 7 },
        V: { row: 2, col: 2 },
      },
    },
  ],
  solution: {
    A: { row: 6, col: 3 },
    B: { row: 7, col: 0 },
    C: { row: 3, col: 6 },
    D: { row: 0, col: 7 },
    E: { row: 5, col: 1 },
    F: { row: 4, col: 5 },
    G: { row: 1, col: 4 },
    V: { row: 2, col: 2 },
  },
};
