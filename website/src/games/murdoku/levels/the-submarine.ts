/**
 * Das U-Boot: the bow section (sonar, torpedo room, crew quarters) and the
 * stern section (control room, galley, engine room) of a submarine - and a
 * murdered sailor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 53-54.png`
 * (bottom, English edition). There is no photo of the puzzle page: the map,
 * the solution and the murderer's name are read off the solution sheet, the
 * clues are rebuilt from its five steps - the solver proves the solution is
 * the only one. Victor is the victim; whoever was alone with him killed him.
 *
 * **Every section is a grid of its own**: seven rows by five columns, one
 * person per row and column of the section, five people in each ("There are
 * ten people and two grids with five columns each"). The engine knows one
 * grid only, so the sections are laid out corner to corner along the
 * diagonal of a fourteen by ten map: the bow section in rows 1-7 and columns
 * 1-5, the stern section in rows 8-14 and columns 6-10. Then one person per
 * row and column of the map is the same as one per row and column of each
 * section. The hints name the fields as the book does, counted within each
 * section.
 *
 * Read off the sheet: the map (shape of both sections, the six areas, the
 * torpedoes (each one piece over two fields, the warhead to the north),
 * beds, chairs, tables, screens, the grey lumps, the patterned cabinet in
 * the control room, taken as a shelf, and the galley counters, taken as
 * tables: the L round the corner and the one over two fields), the solved
 * grid and the murderer, Drew.
 *
 * Reconstructed from the solution steps (wording ours):
 * - Gina: the two bottom rows of her section were empty - step 1 ("If G were
 *   in the Head Section with the two bottom rows empty ...").
 * - Finn: the top and the bottom row of his section were empty, and he was
 *   beside a table - step 1 ("F now must be in the Head Section; block R1
 *   and R7 in that section") and step 4 ("the last available square beside
 *   a table").
 * - Hank was in the engine room - step 1 ("This sets H in R5" once the
 *   stern's R6 and R7 are empty; the engine room is the bottom of the stern).
 * - Erin was in the galley, not sitting - step 2 ("E is in R2 C4 or R3 C5 in
 *   the Galley").
 * - Beth: someone sat on a chair in the row directly north of her, in her
 *   section - step 3 ("she could only be in R6 with someone in a chair in
 *   R5", "she must be in R2 with someone sitting in R1 C2").
 * - Alan was in column 2 of his section and not on a chair - step 4.
 * - Cole was beside a torpedo - step 4 ("beside the other torpedo").
 * - Drew lay on a bed - step 4 ("the last available bed square").
 * - Iris was beside a screen - step 5 ("the last square beside a TV").
 *
 * Invented: the names Alan, Beth, Cole, Erin, Finn, Gina, Hank, Iris and
 * Victor (placeholders with the right initial; Beth's and Alan's pronouns
 * follow the steps, the others are guessed), the German title and the story.
 * The square under Gina in the stern's R1 C2 is a chair ("someone sitting in
 * R1 C2"); every other field under a pawn is plain floor or, under Drew, the
 * bed. The grey lumps in the engine room are called rocks after the picture;
 * like the torpedoes, tables, screens and the shelf they cannot be stood on.
 */
import { all, beside, inArea, not, on, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** How many rows one section has. */
const SECTION_ROWS = 7;

/** How many columns one section has. */
const SECTION_COLS = 5;

/** The column of his section Alan stood in, counted from nought (C2). */
const ALAN_COLUMN = 1;

/** Whether a field lies in the stern section. */
function inStern(cell: Cell): boolean {
  return cell.row >= SECTION_ROWS;
}

/** A field's row within its section, counted from nought. */
function sectionRow(cell: Cell): number {
  return inStern(cell) ? cell.row - SECTION_ROWS : cell.row;
}

/** A field's column within its section, counted from nought. */
function sectionCol(cell: Cell): number {
  return inStern(cell) ? cell.col - SECTION_COLS : cell.col;
}

/** The section rows of everybody else in the suspect's own section. */
function rowsOfSection(c: Context): readonly number[] {
  return c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined || inStern(there) !== inStern(c.cell)
      ? []
      : [sectionRow(there)];
  });
}

/** Whether the two bottom rows of the suspect's section were empty. */
function bottomRowsEmpty(c: Context): boolean {
  return rowsOfSection(c).every((at) => at < SECTION_ROWS - 2);
}

/** Whether the top and the bottom row of the suspect's section were empty. */
function topAndBottomEmpty(c: Context): boolean {
  return rowsOfSection(c).every((at) => at > 0 && at < SECTION_ROWS - 1);
}

/** Whether somebody sat on a chair in the row directly north, same section. */
function sitterJustNorth(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      there !== undefined &&
      inStern(there) === inStern(c.cell) &&
      there.row === c.cell.row - 1 &&
      c.is(there, "chair")
    );
  });
}

/** The case. */
export const THE_SUBMARINE: Level = {
  id: "the-submarine",
  name: "Das U-Boot",
  series: { book: "worldTravel", number: 54 },
  story: "Tief unter dem Meer kann niemand davonlaufen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "N",
      name: "Sonar",
      at: "im Sonarraum",
      ground: "floor",
      tint: "#9fb4c4",
      label: { row: 0, col: 3 },
    },
    {
      key: "T",
      name: "Torpedoraum",
      at: "im Torpedoraum",
      ground: "floor",
      tint: "#8fa6b8",
      label: { row: 3, col: 0 },
    },
    {
      key: "L",
      name: "Mannschaftsquartier",
      at: "im Mannschaftsquartier",
      ground: "floor",
      tint: "#a9bccb",
      label: { row: 6, col: 1 },
    },
    {
      key: "K",
      name: "Kontrollraum",
      at: "im Kontrollraum",
      ground: "floor",
      tint: "#9fb4c4",
      label: { row: 10, col: 6 },
    },
    {
      key: "G",
      name: "Kombüse",
      at: "in der Kombüse",
      ground: "floor",
      tint: "#b3c3d0",
      label: { row: 10, col: 8 },
    },
    {
      key: "M",
      name: "Maschinenraum",
      at: "im Maschinenraum",
      ground: "floor",
      tint: "#8fa6b8",
      label: { row: 13, col: 6 },
    },
  ],
  areaMap: [
    ".NNN......",
    ".NNN......",
    "TTTTT.....",
    "TTTTT.....",
    "LLTLL.....",
    "LLLLL.....",
    "LLLLL.....",
    ".....KKKGG",
    ".....KKGGG",
    ".....KKGGG",
    ".....KKKGG",
    ".....MMMMM",
    ".....MMMMM",
    "......MMM.",
  ],
  thingMap: [
    "..t.......",
    "..........",
    "od..o.....",
    "o...o.....",
    ".h.b......",
    "bd.b......",
    "b.h.t.....",
    "......hskk",
    "......hh.k",
    ".....t.dh.",
    ".......hkk",
    ".....r..r.",
    ".....r..tr",
    "......r...",
  ],
  things: {
    b: "bed",
    d: "table",
    h: "chair",
    k: "table",
    o: "torpedo",
    r: "boulder",
    s: "shelf",
    t: "tv",
  },
  extraThings: {
    torpedo: { name: "Torpedo", emoji: "\u{1F680}", standable: false },
  },
  pieces: [
    { at: { row: 2, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 2, col: 4 }, rows: 2, cols: 1 },
    { at: { row: 4, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 8 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 7, col: 8 },
      { row: 7, col: 9 },
      { row: 8, col: 9 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Alan",
      pronoun: "er",
      clue: {
        text: "Er war in Spalte C2 seiner Sektion. Er saß nicht auf einem Stuhl.",
        ...all(
          { unary: (c) => sectionCol(c.cell) === ALAN_COLUMN },
          not(on("chair")),
        ),
      },
      colour: "#c2410c",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Beth",
      pronoun: "sie",
      clue: {
        text: "In ihrer Sektion saß jemand in der Reihe direkt nördlich von ihr auf einem Stuhl.",
        global: true,
        check: sitterJustNorth,
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Cole",
      pronoun: "er",
      clue: { text: "Er war neben einem Torpedo.", ...beside("torpedo") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Drew",
      pronoun: "er",
      clue: { text: "Er lag auf einem Bett.", ...on("bed") },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Erin",
      pronoun: "sie",
      clue: {
        text: "Sie war in der Kombüse. Sie saß nicht.",
        ...all(inArea("G"), not(on("chair"))),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Finn",
      pronoun: "er",
      clue: {
        text: "In seiner Sektion waren die oberste und die unterste Reihe leer. Er war neben einem Tisch.",
        ...all(beside("table"), { global: true, check: topAndBottomEmpty }),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gina",
      pronoun: "sie",
      clue: {
        text: "In ihrer Sektion waren die beiden untersten Reihen leer.",
        global: true,
        check: bottomRowsEmpty,
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hank",
      pronoun: "er",
      clue: { text: "Er war im Maschinenraum.", ...inArea("M") },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "I",
      name: "Iris",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fernseher.", ...beside("tv") },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Victor",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FB}",
    },
  ],
  hints: [
    {
      text: "Es gibt zehn Personen und zwei Raster mit je fünf Spalten, also müssen in jedes Raster fünf Personen passen. Wäre Gina in der Bugsektion und deren zwei unterste Reihen leer, passten dort nur vier Personen hinein (drei in C2-C3-C4 und eine in R5 C1 oder R5 C5). Gina muss also in der Hecksektion sein; sperre dort R6 und R7. Das setzt Hank in R5. Finn muss nun in der Bugsektion sein; sperre dort R1 und R7.",
    },
    {
      text: "Erin ist in der Kombüse in R2 C4 oder R3 C5. Sperre das Kreuzungsfeld R3 C4.",
    },
    {
      text: "Wäre Beth in der Bugsektion, könnte sie nur in R6 sein, mit jemandem auf einem Stuhl in R5 - das geht nicht, denn dann käme Drew auf kein Bett mehr. Also ist Beth in der Hecksektion. Sie kann nicht in R3 sein, während jemand in R2 sitzt, denn zusammen sperrten sie beide Felder von Erin. Natürlich kann sie auch nicht in R4 sein (der einzige Stuhl in R3 ist gesperrt) oder in R5 (dort ist Hank). Also ist sie in R2, und jemand sitzt in R1 C2. Das isoliert Erin in R3 C5, dann Hank in R5 C3. Jemand muss in R4 C1 sein (das letzte Feld in R4); das isoliert Beth in R2 C4.",
      place: {
        E: { row: 9, col: 9 },
        H: { row: 11, col: 7 },
        B: { row: 8, col: 8 },
      },
    },
    {
      text: "Alan ist in einer der Sektionen in C2 und sitzt nicht auf einem Stuhl, also muss er in C2 der Bugsektion sein; sperre den Stuhl in dieser Spalte. Das setzt Cole in C4 (neben den anderen Torpedo), was Drew auf dem letzten freien Bettfeld isoliert. Das isoliert Finn in R3 C3 (dem letzten freien Feld neben einem Tisch), dann Cole, dann Alan.",
      place: {
        D: { row: 5, col: 0 },
        F: { row: 2, col: 2 },
        C: { row: 3, col: 3 },
        A: { row: 1, col: 1 },
      },
    },
    {
      text: "Das isoliert Iris in R4 C1 der Hecksektion (dem letzten Feld neben einem Fernseher), dann Gina auf dem letzten Feld der Hecksektion, dann Victor - allein im Mannschaftsquartier mit Drew. Drew ist der Mörder!",
      place: {
        I: { row: 10, col: 5 },
        G: { row: 7, col: 6 },
        V: { row: 4, col: 4 },
      },
    },
  ],
  solution: {
    A: { row: 1, col: 1 },
    B: { row: 8, col: 8 },
    C: { row: 3, col: 3 },
    D: { row: 5, col: 0 },
    E: { row: 9, col: 9 },
    F: { row: 2, col: 2 },
    G: { row: 7, col: 6 },
    H: { row: 11, col: 7 },
    I: { row: 10, col: 5 },
    V: { row: 4, col: 4 },
  },
};
