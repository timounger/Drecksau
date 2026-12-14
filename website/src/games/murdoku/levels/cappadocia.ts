/**
 * Kappadokien: a canyon, a hiking trail, a lake, a castle and three hot-air
 * balloons over the rock chimneys of Turkey - and a murdered passenger.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 35-36.png`
 * (bottom case, English edition - the solver proves the solution is the only
 * one). The puzzle page itself is missing, so the case is rebuilt from the
 * solution sheet.
 *
 * **Three grids**: the ground is six by six, with balloon 2 (two by two)
 * part of it in its top right corner, so balloon 2 shares the rows and
 * columns of the ground. Balloons 1 and 3 float apart, each a grid of two by
 * two of its own - one person per row and column of each balloon. The engine
 * knows one grid only, so they are laid out corner to corner along the
 * diagonal of a ten by ten map: the ground in rows and columns 1-6, balloon 1
 * in 7-8, balloon 3 in 9-10. The hints name the fields as the book does,
 * counted within each grid.
 *
 * Read from the book: the maps with their areas and things, the solution,
 * the murderer's name (Ekrem) and the step by step solution that the hints
 * follow. The camels and the chairs can be stood on, the boulders cannot;
 * the carpets in balloons 1 (R1 C1-C2) and 2 (C6, R1-R2) can. The chair
 * of balloon 2 stands in its top left field, R1 C5, behind Hülya's pawn.
 *
 * Reconstructed from the solution steps:
 * - Ayşe: the only person on a chair ("E can't be in a chair, per A's
 *   clue"; "isolates A ... in the last chair");
 * - Burak: alone at the lake ("B is in the Lake", "B is alone");
 * - Cansu: the only person beside a boulder ("C, beside a boulder"; B
 *   "cannot be beside the boulder, per C's clue");
 * - Deniz: on the hiking trail; Fikret: on a camel; Gül: on a carpet;
 * - Ekrem: in the top row of a balloon; Hülya: in the bottom left corner of
 *   a balloon;
 * - İpek: in column 2 of the ground ("He cannot be in C2, per I's clue";
 *   "isolates I in R4 C2") - that the column is the ground's and not a
 *   balloon's is how the steps use it.
 * The castle is taken to reach down to R6 C6, where its wall is drawn; the
 * border there is not legible. Nobody stands in the castle.
 *
 * Invented: every name except Ekrem (Turkish placeholders with the book's
 * initials; only Burak's pronoun is in the steps), the story and the German
 * names of the areas and things.
 */
import { all, counting, inArea, on, own, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The top left fields of the three balloons on the combined map. */
const BALLOONS: readonly Cell[] = [
  { row: 6, col: 6 },
  { row: 0, col: 4 },
  { row: 8, col: 8 },
];

/** The column of the ground grid İpek stood in, counted from nought. */
const IPEK_COLUMN = 1;

/** The keys of the three balloon areas. */
const BALLOON_AREAS: readonly string[] = ["1", "2", "3"];

/** Whether the suspect stood in the top row of a balloon. */
function topOfABalloon(c: Context): boolean {
  return BALLOONS.some(
    (top) =>
      c.cell.row === top.row &&
      (c.cell.col === top.col || c.cell.col === top.col + 1),
  );
}

/** Whether the suspect stood in the bottom left corner of a balloon. */
function bottomLeftOfABalloon(c: Context): boolean {
  return BALLOONS.some(
    (top) => c.cell.row === top.row + 1 && c.cell.col === top.col,
  );
}

/** Whether nobody but the suspect stands on a field passing a test. */
function onlyOne(test: (c: Context, cell: Cell) => boolean) {
  return (c: Context): boolean =>
    c
      .people()
      .filter((id) => id !== c.self)
      .every((id) => {
        const there = c.cellOf(id);
        return there === undefined || !test(c, there);
      });
}

/** Whether nobody else sat on a chair. */
const onlyOneOnAChair = onlyOne((c, cell) => c.is(cell, "chair"));

/** Whether nobody else stood beside a boulder. */
const onlyOneBesideABoulder = onlyOne((c, cell) => c.beside(cell, "boulder"));

/** Whether Burak was alone in his area. */
function alone(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** The case. */
export const CAPPADOCIA: Level = {
  id: "cappadocia",
  name: "Kappadokien",
  series: { book: "worldTravel", number: 36 },
  story:
    "Bei Sonnenaufgang steigen die Ballone - und nicht alle Passagiere landen wieder.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "K",
      name: "Schlucht",
      at: "in der Schlucht",
      ground: "sand",
      tint: "#d7d98f",
      label: { row: 1, col: 0 },
    },
    {
      key: "T",
      name: "Wanderweg",
      at: "auf dem Wanderweg",
      ground: "path",
      tint: "#e9c3c8",
      label: { row: 5, col: 3 },
      labelEnd: true,
    },
    {
      key: "L",
      name: "See",
      at: "am See",
      ground: "sand",
      tint: "#e8a7b6",
      label: { row: 5, col: 1 },
    },
    {
      key: "S",
      name: "Burg",
      at: "in der Burg",
      ground: "stone",
      tint: "#f1d3d9",
      label: { row: 4, col: 4 },
    },
    {
      key: "2",
      name: "Ballon 2",
      at: "in Ballon 2",
      ground: "floor",
      tint: "#d8c8a8",
      label: { row: 1, col: 4 },
    },
    {
      key: "1",
      name: "Ballon 1",
      at: "in Ballon 1",
      ground: "floor",
      tint: "#d8c8a8",
      label: { row: 7, col: 6 },
    },
    {
      key: "3",
      name: "Ballon 3",
      at: "in Ballon 3",
      ground: "floor",
      tint: "#d8c8a8",
      label: { row: 9, col: 8 },
    },
  ],
  areaMap: [
    "KKKK22....",
    "KKKK22....",
    "TTKKKK....",
    "LTTKSS....",
    "LLTTSS....",
    "LLLTTS....",
    "......11..",
    "......11..",
    "........33",
    "........33",
  ],
  thingMap: [
    "m.b.cr....",
    ".....r....",
    "....b.....",
    "...m......",
    "..........",
    "b.........",
    "......rr..",
    "......c...",
    ".........c",
    "..........",
  ],
  things: {
    b: "boulder",
    c: "chair",
    m: "camel",
    r: "rug",
  },
  extraThings: {
    camel: { name: "Kamel", emoji: "\u{1F42A}", standable: true },
  },
  pieces: [
    { at: { row: 0, col: 5 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 6 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Ayşe",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Burak",
      pronoun: "er",
      clue: {
        text: "Er war allein am See.",
        ...all(inArea("L"), counting(alone)),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Cansu",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person neben einem Felsen.",
        ...all(
          own((c) => c.beside(c.cell, "boulder")),
          counting(onlyOneBesideABoulder),
        ),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Deniz",
      pronoun: "er",
      clue: { text: "Er war auf dem Wanderweg.", ...inArea("T") },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Ekrem",
      pronoun: "er",
      clue: {
        text: "Er war in der oberen Reihe eines Ballons.",
        ...own(topOfABalloon),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fikret",
      pronoun: "er",
      clue: { text: "Er saß auf einem Kamel.", ...on("camel") },
      colour: "#7f1d1d",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gül",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Teppich.", ...on("rug") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Hülya",
      pronoun: "sie",
      clue: {
        text: "Sie war in der unteren linken Ecke eines Ballons.",
        ...own(bottomLeftOfABalloon),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D5}\u{1F3FB}",
    },
    {
      id: "I",
      name: "İpek",
      pronoun: "sie",
      clue: {
        text: "Sie war am Boden in Spalte 2.",
        ...own(
          (c) =>
            c.cell.col === IPEK_COLUMN &&
            !BALLOON_AREAS.includes(c.areaOf(c.cell) ?? ""),
        ),
      },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "V",
      name: "Volkan",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FC}",
    },
  ],
  hints: [
    {
      text: "Fikret sitzt auf einem Kamel, also in R1 C1 oder R4 C4 am Boden. Die Kreuzungsfelder R1 C4 und R4 C1 sind gesperrt.",
    },
    {
      text: "Burak ist am See. Laut İpek kann er nicht in C2 sein, und laut Cansu nicht neben dem Felsen; das isoliert Burak in R6 C3. Er ist allein, also ist der Rest des Sees gesperrt.",
      place: { B: { row: 5, col: 2 } },
    },
    {
      text: "Cansu, neben einem Felsen, kann jetzt nur noch in R3 sein, in R3 C4 oder R3 C6. Der Rest von R3 ist gesperrt. Das isoliert Deniz auf dem letzten Feld des Wanderwegs, das nicht in C2 liegt, was Cansu in C6 isoliert und Fikret auf dem letzten Kamel. Das setzt Gül auf den Teppich in R1 von Ballon 1.",
      place: {
        D: { row: 4, col: 3 },
        C: { row: 2, col: 5 },
        F: { row: 0, col: 0 },
      },
    },
    {
      text: "Laut Ayşe kann Ekrem nicht auf einem Stuhl sitzen. Das isoliert Ekrem auf dem letzten anderen freien Feld in der oberen Reihe eines Ballons: R1 C1 in Ballon 3.",
      place: { E: { row: 8, col: 8 } },
    },
    {
      text: "Das isoliert Ayşe in Ballon 1 auf dem letzten Stuhl, dann Gül. Das isoliert Hülya in der letzten freien unteren linken Ecke eines Ballons, R2 C5 in Ballon 2, was İpek in R4 C2 isoliert. Damit bleibt für Volkan nur das letzte freie Feld: allein in Ballon 3 mit Ekrem. Ekrem ist der Mörder!",
      place: {
        A: { row: 7, col: 6 },
        G: { row: 6, col: 7 },
        H: { row: 1, col: 4 },
        I: { row: 3, col: 1 },
        V: { row: 9, col: 9 },
      },
    },
  ],
  solution: {
    A: { row: 7, col: 6 },
    B: { row: 5, col: 2 },
    C: { row: 2, col: 5 },
    D: { row: 4, col: 3 },
    E: { row: 8, col: 8 },
    F: { row: 0, col: 0 },
    G: { row: 6, col: 7 },
    H: { row: 1, col: 4 },
    I: { row: 3, col: 1 },
    V: { row: 9, col: 9 },
  },
};
