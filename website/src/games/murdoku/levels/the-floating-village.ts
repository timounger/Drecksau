/**
 * Das schwimmende Dorf: a bank, a lake, three houses on stilts, a boat cove,
 * a food stall and a dock of a floating village on the Tonlé Sap - and a
 * murdered fisherman.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, book "Murdoku 3 - Auf
 * Weltreise", case 58. Only the solution sheet is there
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 57-58.png`,
 * bottom, English edition); the puzzle page is missing. The solver proves
 * the solution is the only one. Veasna is the victim, alone in the boat cove
 * with Khat, who killed him.
 *
 * Read from the book (the solution sheet):
 * - The map, nine by nine: the bank (R1 C1-C4, R2 C1), the lake, house A
 *   (R1-R2 C6-C8), house B (R4 C3-C4, R5 C2-C4), house C (R5-R9 C8-C9), the
 *   boat cove (R6-R8 C4-C7 with the planks in R6-R7 C7), the food stall
 *   (R7-R9 C1-C2) and the dock (R5 C1, R6 C1-C3, R7-R8 C3, R9 C3-C7). The
 *   shrubs, the potted plants, the three beds, the five boats, the armchairs
 *   (here chairs), the tables, the counter of the food stall and the crate
 *   are drawn on it; the lake and the cove can be waded in (E stands in the
 *   lake).
 * - The solution, the culprit's name Khat and the solution steps (the hints).
 *
 * Reconstructed from the solution steps:
 * - Achariya was beside a plant ("A is not on a bed ... beside a shrub").
 * - Bopha was on a boat ("B on the last boat square").
 * - Chanthy sat on a chair; Dara was at the food stall.
 * - Ean was northwest of Veasna ("E in R3 C4, the square in the northwest
 *   corner of the four remaining squares").
 * - Heng was alone in house A.
 * - Khat was on a boat on the same diagonal as Achariya.
 * - Pich was the only person on a bed ("per P's clue", "A is not on a bed",
 *   "H, who isn't on a bed").
 *
 * Invented:
 * - The names Achariya, Bopha, Chanthy, Dara, Ean, Heng, Pich and Veasna
 *   (only Khat is named in the book), their pronouns, the German title, the
 *   place and the story line.
 * - The exact wording of every clue; the book's own sentences are unknown.
 * - The object in R8 C9 is taken for a chest nobody can stand on, the
 *   checkered one in R7 C1 for a crate.
 */
import {
  about,
  all,
  alone,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stood northwest of Veasna. */
function northwestOfVeasna(c: Context): boolean {
  const veasna = c.cellOf("V");
  return (
    veasna !== undefined && c.cell.row < veasna.row && c.cell.col < veasna.col
  );
}

/** Whether the suspect stood on the same diagonal as Achariya. */
function diagonalToAchariya(c: Context): boolean {
  const achariya = c.cellOf("A");
  return (
    achariya !== undefined &&
    Math.abs(achariya.row - c.cell.row) === Math.abs(achariya.col - c.cell.col)
  );
}

/** Whether nobody but the suspect stood on a bed. */
function onlyOneOnABed(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "bed");
    });
}

/** The case. */
export const THE_FLOATING_VILLAGE: Level = {
  id: "the-floating-village",
  name: "Das schwimmende Dorf",
  series: { book: "worldTravel", number: 58 },
  story:
    "Hier steht kein Haus auf festem Boden - und kein Alibi auf sicheren Beinen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "U",
      name: "Ufer",
      at: "am Ufer",
      ground: "grass",
      tint: "#9bcf6b",
      label: { row: 0, col: 1 },
    },
    {
      key: "L",
      name: "See",
      at: "im See",
      ground: "water",
      tint: "#5fc4b0",
      label: { row: 4, col: 5 },
    },
    {
      key: "a",
      name: "Haus A",
      at: "in Haus A",
      ground: "floor",
      tint: "#e9dcc0",
      label: { row: 1, col: 6 },
    },
    {
      key: "b",
      name: "Haus B",
      at: "in Haus B",
      ground: "floor",
      tint: "#d9c7a5",
      label: { row: 4, col: 2 },
    },
    {
      key: "c",
      name: "Haus C",
      at: "in Haus C",
      ground: "floor",
      tint: "#9aa39a",
      label: { row: 8, col: 7 },
    },
    {
      key: "K",
      name: "Bootsbucht",
      at: "in der Bootsbucht",
      ground: "water",
      tint: "#3fae9a",
      label: { row: 7, col: 4 },
    },
    {
      key: "I",
      name: "Imbissstand",
      at: "am Imbissstand",
      ground: "floor",
      tint: "#a8a596",
      label: { row: 8, col: 0 },
    },
    {
      key: "S",
      name: "Steg",
      at: "auf dem Steg",
      ground: "floor",
      tint: "#e2cfa4",
      label: { row: 8, col: 4 },
    },
  ],
  areaMap: [
    "UUUULaaaL",
    "ULLLLaaaL",
    "LLLLLLLLL",
    "LLbbLLLLL",
    "SbbbLLLcc",
    "SSSKKKKcc",
    "IISKKKKcc",
    "IISKKKKcc",
    "IISSSSScc",
  ],
  groundMap: [
    "ggggwfffw",
    "gwwwwfffw",
    "wwwwwwwww",
    "wwffwwwww",
    "ffffwwwff",
    "fffwwwfff",
    "fffwwwfff",
    "fffwwwwff",
    "fffffffff",
  ],
  grounds: { f: "floor", g: "grass", w: "water" },
  thingMap: [
    "s..s..ee.",
    "...oo..t.",
    ".........",
    "oo.t...oo",
    ".eep...h.",
    "h.h....e.",
    "x..oo.tep",
    ".n...oo.z",
    ".n......h",
  ],
  things: {
    e: "bed",
    h: "chair",
    n: "counter",
    o: "boat",
    p: "plant",
    s: "shrub",
    t: "table",
    x: "crate",
    z: "chest",
  },
  extraThings: {
    counter: { name: "Theke", emoji: "\u{1F9CA}", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 7 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 1 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Achariya",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Pflanze.", ...beside("plant") },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bopha",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Boot.", ...on("boat") },
      colour: "#15803d",
      face: "\u{1F467}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chanthy",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dara",
      pronoun: "er",
      clue: { text: "Er war am Imbissstand.", ...inArea("I") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Ean",
      pronoun: "er",
      clue: {
        text: "Er war nordwestlich von Veasna.",
        ...about(["V"], northwestOfVeasna),
      },
      colour: "#6b21a8",
      face: "\u{1F466}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Heng",
      pronoun: "er",
      clue: {
        text: "Er war allein in Haus A.",
        ...all(inArea("a"), alone()),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "K",
      name: "Khat",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Boot, auf derselben Diagonale wie Achariya.",
        ...all(on("boat"), about(["A"], diagonalToAchariya)),
      },
      colour: "#7c6f9b",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "P",
      name: "Pich",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Bett.",
        ...all(on("bed"), counting(onlyOneOnABed)),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Veasna",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FB}",
    },
  ],
  hints: [
    {
      text: "Heng ist allein in Haus A, also kann Pich nur auf einem Bett in Haus B oder Haus C sein. Schließe das Feld aus, in dem sich beide kreuzen: R5 C8. Ohne diesen Stuhl bleiben für Chanthy nur Stühle in R6 oder in C9. Schließe das Feld aus, in dem sich beide kreuzen: R6 C9.",
      cross: [
        { row: 4, col: 7 },
        { row: 5, col: 8 },
      ],
    },
    {
      text: "Laut Pich ist Achariya nicht auf einem Bett, also bleiben für Achariya nur Felder in R1 oder R2, neben einem Strauch am Ufer. Heng in Haus A ist ebenfalls in R1 oder R2 - schließe alle Felder des Sees in R1 und R2 aus.",
    },
    {
      text: "Khat auf einem Boot hat nun nur noch ein Feld, das auf derselben Diagonale wie Achariya liegen kann. Das isoliert Achariya und Khat, und damit Heng (der laut Pich nicht auf einem Bett ist) auf dem letzten freien Feld in Haus A und Dara auf dem letzten Feld am Imbissstand.",
      place: {
        A: { row: 1, col: 0 },
        K: { row: 7, col: 6 },
        H: { row: 0, col: 5 },
        D: { row: 6, col: 1 },
      },
    },
    {
      text: "Für Pich bleiben nur noch die Bettfelder R5 C3 und R6 C8. Schließe das Feld aus, in dem sich beide kreuzen: R6 C3. Das isoliert Chanthy auf dem letzten Stuhl, in R9 C9.",
      cross: [{ row: 5, col: 2 }],
      place: { C: { row: 8, col: 8 } },
    },
    {
      text: "Das isoliert Bopha auf dem letzten Bootsfeld, dann Pich auf dem letzten Bettfeld. Das isoliert Ean in R3 C4 (dem nordwestlichen der vier übrigen Felder in R3/R6 und C4/C5), dann Veasna allein in der Bootsbucht mit Khat. Khat ist der Mörder!",
      place: {
        B: { row: 3, col: 7 },
        P: { row: 4, col: 2 },
        E: { row: 2, col: 3 },
        V: { row: 5, col: 4 },
      },
    },
  ],
  solution: {
    A: { row: 1, col: 0 },
    B: { row: 3, col: 7 },
    C: { row: 8, col: 8 },
    D: { row: 6, col: 1 },
    E: { row: 2, col: 3 },
    H: { row: 0, col: 5 },
    K: { row: 7, col: 6 },
    P: { row: 4, col: 2 },
    V: { row: 5, col: 4 },
  },
};
