/**
 * Der Leuchtturm: the gallery and the upper stairs on the top floor, the
 * sea, the lower stairs and the keeper's room on the ground floor of a
 * lighthouse in Greymouth, New Zealand - and a murdered woman.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/8. Der Leuchtturm.jpeg`,
 * solution sheet `Lösungen 1-80/Lösungen 7-8.png` in the book folder, English edition -
 * the solver proves the solution is the only one). Oriwa is the victim;
 * whoever was alone with her killed her.
 *
 * **Every floor is a grid of its own**: the upper floor three by three, the
 * lower floor four by four, one person per row and column of each floor -
 * three people upstairs, four downstairs. The engine knows one grid only, so
 * the floors are laid out corner to corner along the diagonal of a seven by
 * seven map: the upper floor in rows and columns 1-3, the lower floor in
 * 4-7. Then one person per row and column of the map is the same as one per
 * row and column of each floor. The hints count rows and columns on this
 * map; the book counts them per floor.
 *
 * The photo shows only the page with the suspects, not the map: the map is
 * read off the solution sheet. The boat (over two fields), the bed (over two
 * fields) and the chairs can be stood on; the light of the lighthouse, the
 * table and the spiral stairs cannot - the solution steps need the stairs
 * on the lower floor and the table to be blocked ("only one square available
 * in column 3", "the remaining square in row 1"), and the stairs on the
 * upper floor are drawn the same way. The sea can be walked in, as
 * everywhere in the book; nobody can stand there in any case, as Brooks
 * takes its column. A field is in a corner of its area when the area's
 * border runs along two of its sides that meet.
 */
import { alone, all, inArea, on, own, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The size of the upper floor; the lower floor starts after it. */
const UPPER = 3;

/** The size of the lower floor. */
const LOWER = 4;

/** The third column of the lower floor, counted from nought on the map. */
const LOWER_THIRD_COLUMN = UPPER + 2;

/** The top right corners of the two floors. */
const TOP_RIGHT_CORNERS: readonly Cell[] = [
  { row: 0, col: UPPER - 1 },
  { row: UPPER, col: UPPER + LOWER - 1 },
];

/** The case. */
export const GREYMOUTH_LIGHTHOUSE: Level = {
  id: "greymouth-lighthouse",
  name: "Der Leuchtturm",
  series: { book: "worldTravel", number: 8 },
  story: "Irgendwelche Warnsignale muss es hier doch gegeben haben.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "G",
      name: "Galerie",
      at: "in der Galerie",
      ground: "floor",
      tint: "#ece6c4",
      label: { row: 0, col: 2 },
    },
    {
      key: "S",
      name: "Obere Treppe",
      at: "auf der oberen Treppe",
      ground: "stone",
      tint: "#d6d8d4",
      label: { row: 2, col: 1 },
    },
    {
      key: "M",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      tint: "#8f8fc4",
      label: { row: 6, col: 3 },
    },
    {
      key: "U",
      name: "Untere Treppe",
      at: "auf der unteren Treppe",
      ground: "stone",
      tint: "#d8d3bd",
      label: { row: 4, col: 6 },
      labelEnd: true,
    },
    {
      key: "K",
      name: "Wärterstube",
      at: "in der Wärterstube",
      ground: "stone",
      tint: "#e4e2b8",
      label: { row: 6, col: 5 },
    },
  ],
  areaMap: [
    "GGG....",
    "GGS....",
    "GSS....",
    "...MKUU",
    "...MKKU",
    "...MKKK",
    "...MMKK",
  ],
  thingMap: [
    ".......",
    ".lr....",
    "..r....",
    "......r",
    ".....t.",
    "....h.e",
    "...bbhe",
  ],
  things: {
    b: "boat",
    e: "bed",
    h: "chair",
    l: "beacon",
    r: "spiralStairs",
    t: "table",
  },
  extraThings: {
    beacon: { name: "Leuchtfeuer", emoji: "\u{1F4A1}", standable: false },
    spiralStairs: {
      name: "Wendeltreppe",
      emoji: "\u{1FA9C}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 1, col: 2 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 6 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Andrew",
      pronoun: "er",
      clue: {
        text: "Er war allein auf der oberen oder der unteren Treppe.",
        ...all(inArea("S", "U"), alone()),
      },
      colour: "#9a3412",
      face: "\u{1F471}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "B",
      name: "Brooks",
      pronoun: "er",
      clue: { text: "Er war auf dem Boot.", ...on("boat") },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Claudia",
      pronoun: "sie",
      clue: {
        text: "Sie war in der dritten Spalte ihres Rasters.",
        ...own(inThirdColumnOfFloor),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Darlene",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#4338ca",
      face: "\u{1F475}",
    },
    {
      id: "E",
      name: "Edgar",
      pronoun: "er",
      clue: {
        text: "Er war in der oberen rechten Ecke seines Rasters.",
        ...own(inTopRightCorner),
      },
      colour: "#6b21a8",
      face: "\u{1F9D4}",
    },
    {
      id: "F",
      name: "Francine",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke ihres Bereichs.",
        ...own((c) => inCorner(c, c.cell)),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "O",
      name: "Oriwa",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
  ],
  hints: [
    {
      text: "Das obere Stockwerk liegt in R1-R3 und C1-C3, das untere in R4-R7 und C4-C7. Brooks ist auf dem Boot im unteren Stockwerk in R7. Sperre den Rest von R7. Das isoliert Darlene auf dem letzten Stuhl, und das isoliert Brooks auf dem Boot.",
      place: { D: { row: 5, col: 4 }, B: { row: 6, col: 3 } },
    },
    {
      text: "Im unteren Stockwerk ist in C6 jetzt nur noch ein Feld frei (in R4). Dort muss jemand sein. Sperre das übrige Feld in R4. Auch auf dem letzten freien Feld in C7 dieses Rasters (R5 C7) muss jemand sein.",
    },
    {
      text: "In der oberen rechten Ecke des unteren Stockwerks ist niemand, also muss Edgar in der oberen rechten Ecke des oberen Stockwerks sein.",
      place: { E: { row: 0, col: 2 } },
    },
    {
      text: "Claudia kann jetzt nicht in der dritten Spalte des oberen Stockwerks sein, also ist sie die Person auf R4 C6 im unteren Stockwerk.",
      place: { C: { row: 3, col: 5 } },
    },
    {
      text: "Andrew kann nicht allein auf der unteren Treppe sein, also ist er auf der oberen Treppe - auf dem einzigen dort noch freien Feld (R3 C2).",
      place: { A: { row: 2, col: 1 } },
    },
    {
      text: "Alle Ecken der Bereiche sind gesperrt oder schon von anderen besetzt, außer R5 C7 auf der unteren Treppe - also muss Francine dort sein. Das isoliert Oriwa auf dem letzten freien Feld: R2 C1 im oberen Stockwerk, allein mit Edgar in der Galerie. Edgar ist der Mörder!",
      place: { F: { row: 4, col: 6 }, O: { row: 1, col: 0 } },
    },
  ],
  solution: {
    A: { row: 2, col: 1 },
    B: { row: 6, col: 3 },
    C: { row: 3, col: 5 },
    D: { row: 5, col: 4 },
    E: { row: 0, col: 2 },
    F: { row: 4, col: 6 },
    O: { row: 1, col: 0 },
  },
};

/** Whether the suspect stood in the third column of the floor they were on. */
function inThirdColumnOfFloor(c: Context): boolean {
  const third = c.cell.row < UPPER ? UPPER - 1 : LOWER_THIRD_COLUMN;
  return c.cell.col === third;
}

/** Whether the suspect stood in the top right corner of either floor. */
function inTopRightCorner(c: Context): boolean {
  return TOP_RIGHT_CORNERS.some(
    (corner) => corner.row === c.cell.row && corner.col === c.cell.col,
  );
}

/** Whether a field lies in a corner of its area. */
function inCorner(c: Context, cell: Cell): boolean {
  const area = c.areaOf(cell);
  const outside = (row: number, col: number): boolean =>
    c.areaOf({ row, col }) !== area;
  const vertical =
    outside(cell.row - 1, cell.col) || outside(cell.row + 1, cell.col);
  const horizontal =
    outside(cell.row, cell.col - 1) || outside(cell.row, cell.col + 1);
  return vertical && horizontal;
}
