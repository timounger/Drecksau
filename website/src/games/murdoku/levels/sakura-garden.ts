/**
 * Der Sakura-Garten: a cherry grove, a temple, a house with its engawa, a
 * pond with a bridge and the pondside lawn of a Japanese garden - and a
 * murdered visitor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 55-56.png`
 * (top, English edition). There is no photo of the puzzle page: the map, the
 * solution and the murderer's name are read off the solution sheet, the
 * clues are rebuilt from its four steps - the solver proves the solution is
 * the only one. Viktor is the victim; whoever was alone with him killed him.
 *
 * Read off the sheet: the nine by nine map (the seven areas, the cherry
 * trees, the path stones, the tables in R2 C7, R7 C3 and R9 C7, the shelves
 * in R1 C6 and R1 C9, the futon in R2 C6 - a bed -, the white rug over R7-R8
 * C1-C2 in the temple, the rock in the pond), the solved grid and the
 * murderer, Ginko.
 *
 * Reconstructed from the solution steps (wording ours):
 * - Bunta was in column 9 - step 1 ("B is in C9").
 * - Daiki was the only person on the path - step 1 ("D, who's on the path")
 *   and step 2 ("not on the path, per D's clue").
 * - Fumio was beside a table and south of Daiki - step 1 ("F is not beside
 *   the table in the House since he's south of D", "F is next to the table
 *   in the Temple").
 * - Hiroshi was south of Fumio and alone - step 1 ("H couldn't be both south
 *   of him and alone").
 * - Akira was in a corner of an area, but not in the pond; Chiyo was exactly
 *   four rows north and two columns east of him - step 2 ("A is four rows
 *   south and two columns west of C and not in the Pond", "the only corners
 *   A can occupy"). Which of the two cards carries which part is a guess.
 *   A corner is a field with its area's edge on one side and on the top or
 *   bottom.
 * - Emi was beside a tree - step 3.
 * - Ginko stood on a rug - step 3 ("G on the last carpet square").
 *
 * Read from the picture with the steps' help: the pond's water can be
 * entered (step 2 has to rule it out for Akira); only the rock in it cannot.
 * The plank field west of the pond in R4 C5, where Chiyo stands, belongs to
 * the pond, not to the engawa - step 4 has whoever is in R3 alone on the
 * engawa. Besides the temple rug there is a rug under Ginko in R1 C7 (step
 * 3 puts her on the last carpet square once the temple rows are taken); the
 * pink floor of the house is no rug.
 *
 * The futon in R2 C6 is drawn on one field; the grey field beside it, R2
 * C7, looks exactly like the pondside table in R9 C7, and step 1 names "the
 * table in the House" - so it stays a table.
 *
 * Invented: the names Akira, Bunta, Chiyo, Daiki, Emi, Fumio, Hiroshi and
 * Viktor (placeholders with the right initial; Emi's and Fumio's pronouns
 * follow the steps, the others are guessed), the German title and the story.
 *
 * Suspected book error: step 4 ends with "B must be in R3 C8", but Bunta is in
 * C9 (step 1) and the sheet shows him in R3 C9; the hint says R3 C9.
 */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  not,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** How many rows Akira was south of Chiyo. */
const ROWS_SOUTH = 4;

/** How many columns Akira was west of Chiyo. */
const COLUMNS_WEST = 2;

/** Bunta's column, as printed. */
const BUNTA_COLUMN = 9;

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

/** Whether nobody but the suspect stood on the path. */
function onlyOneOnThePath(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return id === c.self || there === undefined || c.groundAt(there) !== "path";
  });
}

/** Whether the suspect stood four rows north and two columns east of Akira. */
function northEastOfAkira(c: Context): boolean {
  const akira = c.cellOf("A");
  return (
    akira !== undefined &&
    akira.row === c.cell.row + ROWS_SOUTH &&
    akira.col === c.cell.col - COLUMNS_WEST
  );
}

/** Whether the suspect stood south of somebody. */
function southOf(id: string): (c: Context) => boolean {
  return (c) => {
    const other = c.cellOf(id);
    return other !== undefined && c.cell.row > other.row;
  };
}

/** Whether nobody else stood in the suspect's area. */
function aloneInArea(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** The case. */
export const SAKURA_GARDEN: Level = {
  id: "sakura-garden",
  name: "Der Sakura-Garten",
  series: { book: "worldTravel", number: 55 },
  story: "Unter den Kirschblüten fiel mehr als nur ein Blütenblatt.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Sakura-Hain",
      at: "im Sakura-Hain",
      ground: "grass",
      tint: "#d9ec9f",
      label: { row: 8, col: 1 },
    },
    {
      key: "E",
      name: "Engawa",
      at: "auf der Engawa",
      ground: "floor",
      tint: "#d8c8b0",
      label: { row: 2, col: 5 },
    },
    {
      key: "H",
      name: "Haus",
      at: "im Haus",
      ground: "floor",
      tint: "#e6bcbc",
      label: { row: 1, col: 5 },
    },
    {
      key: "P",
      name: "Teich",
      at: "im Teich",
      ground: "water",
      tint: "#9fd6ea",
      label: { row: 6, col: 6 },
    },
    {
      key: "B",
      name: "Brücke",
      at: "auf der Brücke",
      ground: "floor",
      tint: "#e3c3d0",
      label: { row: 4, col: 8 },
      labelEnd: true,
    },
    {
      key: "T",
      name: "Tempel",
      at: "im Tempel",
      ground: "floor",
      tint: "#f3efe2",
      label: { row: 7, col: 0 },
    },
    {
      key: "U",
      name: "Teichufer",
      at: "am Teichufer",
      ground: "grass",
      tint: "#b9e08a",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "SSSSEHHHH",
    "SSSSEHHHH",
    "SSSSEEEEE",
    "SSSSPPPPB",
    "SSSSPPPPB",
    "SSSSPPPPU",
    "TTTSSPPUU",
    "TTTSSUUUU",
    "SSSSSUUUU",
  ],
  groundMap: [
    "ggggfffff",
    "ggggfffff",
    "ggggfffff",
    "gggpfwwwf",
    "gggpwwwwf",
    "gggpwwwwg",
    "fffppwwgg",
    "fffgpgggg",
    "pppppgggg",
  ],
  grounds: { g: "grass", p: "path", f: "floor", w: "water" },
  thingMap: [
    "...t.sr.s",
    "t....bd..",
    "t.t......",
    ".........",
    "t....o...",
    "..t......",
    "rrd......",
    "rr.......",
    "......dt.",
  ],
  things: {
    b: "bed",
    d: "table",
    o: "boulder",
    r: "rug",
    s: "shelf",
    t: "tree",
  },
  pieces: [{ at: { row: 6, col: 0 }, rows: 2, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Akira",
      pronoun: "er",
      clue: {
        text: "Er war in einer Ecke eines Bereichs, aber nicht im Teich.",
        ...all(
          own((c) => inCorner(c, c.cell)),
          not(inArea("P")),
        ),
      },
      colour: "#b45309",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bunta",
      pronoun: "er",
      clue: { text: "Er war in Spalte 9.", ...column(BUNTA_COLUMN) },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chiyo",
      pronoun: "sie",
      clue: {
        text: "Sie war genau vier Reihen nördlich und zwei Spalten östlich von Akira.",
        ...about(["A"], northEastOfAkira),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Daiki",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf dem Weg.",
        ...all(onGround("path"), counting(onlyOneOnThePath)),
      },
      colour: "#4338ca",
      face: "\u{1F466}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Emi",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#6b21a8",
      face: "\u{1F467}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Fumio",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Tisch. Er war südlich von Daiki.",
        ...all(beside("table"), about(["D"], southOf("D"))),
      },
      colour: "#7f1d1d",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Ginko",
      pronoun: "sie",
      clue: { text: "Sie stand auf einem Teppich.", ...on("rug") },
      colour: "#ea580c",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hiroshi",
      pronoun: "er",
      clue: {
        text: "Er war südlich von Fumio. Er war allein.",
        ...all(about(["F"], southOf("F")), counting(aloneInArea)),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "V",
      name: "Viktor",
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
      text: "Bunta ist in C9. Fumio ist nicht neben dem Tisch im Haus, denn er ist südlich von Daiki, der auf dem Weg ist. Er kann auch nicht neben dem Tisch am Teichufer sein, denn dann könnte Hiroshi nicht zugleich südlich von ihm und allein sein (Daiki ist ja auf dem Weg im Sakura-Hain). Also ist Fumio neben dem Tisch im Tempel, und Hiroshi ist allein am Teichufer, in R8 oder R9.",
    },
    {
      text: "Akira ist vier Reihen südlich und zwei Spalten westlich von Chiyo und nicht im Teich (laut Daikis Hinweis auch nicht auf dem Weg und nicht am Teichufer, wo Hiroshi allein ist). Damit bleiben für ihn nur die Ecken R6 C1, R8 C1 oder R8 C3 (mit Chiyo in R2 C3, R4 C3 oder R4 C5). In allen drei Fällen besetzt Akira oder Chiyo C3; Fumio kann also nicht in R8 C3 sein, er ist in R7 C2. Da Fumio südlich von Daiki ist, ist Daiki in C4, in R4, R5 oder R6. Sperre den Rest von C4 und die übrigen Wegfelder.",
      place: { F: { row: 6, col: 1 } },
    },
    {
      text: "Emi ist neben einem Baum (und nicht am Teichufer, wo Hiroshi allein ist), also muss sie im Sakura-Hain sein, in C1 oder C3. Akira und Chiyo können also nicht C1 und C3 zugleich besetzen; das streicht zwei ihrer Möglichkeiten und isoliert Akira in R8 C3 und Chiyo in R4 C5. Das isoliert Hiroshi auf dem letzten Feld südlich von Fumio, das nicht in C9 liegt, dann Ginko auf dem letzten Teppichfeld, dann Emi auf dem letzten Feld neben einem Baum, dann Daiki.",
      place: {
        A: { row: 7, col: 2 },
        C: { row: 3, col: 4 },
        H: { row: 8, col: 5 },
        G: { row: 0, col: 6 },
        E: { row: 5, col: 0 },
        D: { row: 4, col: 3 },
      },
    },
    {
      text: "Bunta ist in R2 C9 oder R3 C9, und Viktor kann nur in R2 C8 oder R3 C8 sein. Wer von beiden in R3 ist, ist allein auf der Engawa; Viktor kann nicht allein sein, also muss Bunta in R3 C9 sein. Das isoliert Viktor - allein im Haus mit Ginko. Ginko ist die Mörderin!",
      place: { B: { row: 2, col: 8 }, V: { row: 1, col: 7 } },
    },
  ],
  solution: {
    A: { row: 7, col: 2 },
    B: { row: 2, col: 8 },
    C: { row: 3, col: 4 },
    D: { row: 4, col: 3 },
    E: { row: 5, col: 0 },
    F: { row: 6, col: 1 },
    G: { row: 0, col: 6 },
    H: { row: 8, col: 5 },
    V: { row: 1, col: 7 },
  },
};
