/**
 * Das Filmstudio: five film sets, the make-up room, the star trailer, the
 * editing room and the hallway between them in Hollywood, California - and a
 * murdered member of the crew.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/49. Das Filmstudio.png`,
 * German edition, cut off at the right; solution sheet
 * `Lösungen 1-80/Lösungen 49-50.png` in the book folder, English edition,
 * "49. The Movie Studio" - the solver proves the solution is the only one).
 * Whoever was alone with the victim on the sci-fi set killed her.
 *
 * Read from the book: the map (twelve by twelve) and everything on it, the
 * title and the subtitle, the names and clues of Alexa, Bella, Cornelius,
 * Evan, Falcon, Gilbert, Isla, Johnny and Kris, the rule about the cameras,
 * the solution and the steps. Only the book's standard objects are on the
 * map: the three pink pieces on the fantasy set are trees, the long sci-fi
 * desk is one table over four fields, the dark blocks in the star trailer and
 * the editing room and the two pieces beside the horror bed are tables, the
 * screens (sci-fi set, editing room, horror set) are TVs. Cacti, barrels,
 * trees, flowers, cameras, TVs, tables and shelves cannot be stood on;
 * chairs, beds (the one in the star trailer and the one on the horror set,
 * two fields each) and mud puddles can.
 *
 * The photo cuts off the third column of cards below Cornelius: the cards of
 * D, H (Hanako - her name is on Gilbert's card) and the victim are hidden.
 * Reconstructed from the steps: D was beside flowers (step 4: "the last
 * square beside flowers") and Hanako was not beside a camera (step 2); the
 * victim's clue is the usual one. With these the steps already force Hanako
 * into R10 C12 or R12 C10, so no further clue was invented for her.
 *
 * Invented: the names Dean and Vivian (placeholders with the right initial;
 * the steps give no pronoun for D or the victim) and the pronouns of the
 * hidden cards.
 */
import {
  about,
  all,
  beside,
  column,
  inArea,
  not,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether every camera on the map has somebody beside it, in its area. */
function everyCameraManned(c: Context): boolean {
  return Array.from({ length: c.rows * c.cols }, (_, at) => ({
    row: Math.floor(at / c.cols),
    col: at % c.cols,
  }))
    .filter((cell) => c.is(cell, "camera"))
    .every((cell) =>
      c.neighbours(cell).some((next) => c.personAt(next) !== null),
    );
}

/**
 * For the solver: whether every camera can still get somebody beside it -
 * a field next to it is taken, or free with its row and column still open.
 */
function camerasCanBeManned(c: Context): boolean {
  const placed = c.people().map((id) => c.cellOf(id));
  const rows = new Set(placed.map((cell) => cell?.row));
  const cols = new Set(placed.map((cell) => cell?.col));
  return Array.from({ length: c.rows * c.cols }, (_, at) => ({
    row: Math.floor(at / c.cols),
    col: at % c.cols,
  }))
    .filter((cell) => c.is(cell, "camera"))
    .every((cell) =>
      c
        .neighbours(cell)
        .some(
          (next) =>
            c.personAt(next) !== null ||
            (c.standable(next) && !rows.has(next.row) && !cols.has(next.col)),
        ),
    );
}

/** The case. */
export const THE_FILM_STUDIO: Level = {
  id: "the-film-studio",
  name: "Das Filmstudio",
  series: { book: "worldTravel", number: 49 },
  story: "Da hat jemand ›Schnitt!‹ ein bisschen zu wörtlich genommen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Western-Set",
      at: "auf dem Western-Set",
      ground: "sand",
      tint: "#f3dd8f",
      label: { row: 3, col: 4 },
    },
    {
      key: "F",
      name: "Fantasy-Set",
      at: "auf dem Fantasy-Set",
      ground: "floor",
      tint: "#e9b8dc",
      label: { row: 3, col: 9 },
    },
    {
      key: "R",
      name: "Romcom-Set",
      at: "auf dem Romcom-Set",
      ground: "grass",
      tint: "#a9d38c",
      label: { row: 6, col: 1 },
    },
    {
      key: "L",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#dcdcee",
      label: { row: 9, col: 4 },
    },
    {
      key: "S",
      name: "Sci-Fi-Set",
      at: "auf dem Sci-Fi-Set",
      ground: "floor",
      tint: "#4f93a8",
      label: { row: 7, col: 9 },
    },
    {
      key: "M",
      name: "Maske",
      at: "in der Maske",
      ground: "floor",
      tint: "#ecebf3",
      label: { row: 8, col: 2 },
    },
    {
      key: "T",
      name: "Star-Trailer",
      at: "im Star-Trailer",
      ground: "floor",
      tint: "#a8cfe3",
      label: { row: 11, col: 1 },
    },
    {
      key: "E",
      name: "Schnitt",
      at: "im Schnitt",
      ground: "floor",
      tint: "#c9d3e0",
      label: { row: 11, col: 6 },
    },
    {
      key: "H",
      name: "Horror-Set",
      at: "auf dem Horror-Set",
      ground: "floor",
      tint: "#6f7896",
      label: { row: 11, col: 9 },
    },
  ],
  areaMap: [
    "WWWWWWWFFFFF",
    "WWWWWWWFFFFF",
    "WWWWWWWFFFFF",
    "WWWWWWWLFFFF",
    "RRRRLLLLSSSS",
    "RRRRLLSSSSSS",
    "RRRRLLSSSSSS",
    "MMMMMLSSSSSS",
    "MMMMMLLLHHHH",
    "TTLLLLLEHHHH",
    "TTTTTEEEHHHH",
    "TTTTTEEEHHHH",
  ],
  thingMap: [
    "..k..k...r..",
    "bk..c.k..m..",
    "kmb.m.b.r.cr",
    "m....k......",
    ".fc.....oo..",
    ".hhf...ohho.",
    "f......tttt.",
    "hh.tt.c.....",
    "tt.hh....tdt",
    ".s......c.d.",
    "dd.h.o...o..",
    "..tf.thos..s",
  ],
  things: {
    b: "barrel",
    c: "camera",
    d: "bed",
    f: "flowers",
    h: "chair",
    k: "cactus",
    m: "mud",
    o: "tv",
    r: "tree",
    s: "shelf",
    t: "table",
  },
  pieces: [
    { at: { row: 6, col: 7 }, rows: 1, cols: 4 },
    { at: { row: 7, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 10 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 0 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Alexa",
      pronoun: "sie",
      clue: { text: "Sie war in der Maske.", ...inArea("M") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B0}",
    },
    {
      id: "B",
      name: "Bella",
      pronoun: "sie",
      clue: {
        text: "Sie war nicht neben einer Kamera.",
        ...not(beside("camera")),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Cornelius",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dean",
      pronoun: "er",
      clue: { text: "Er war neben Blumen.", ...beside("flowers") },
      colour: "#4f6fd8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Evan",
      pronoun: "er",
      clue: { text: "Er war in einer Schlammpfütze.", ...on("mud") },
      colour: "#6b21a8",
      face: "\u{1F920}",
    },
    {
      id: "F",
      name: "Falcon",
      pronoun: "er",
      clue: { text: "Er war neben einem Kaktus.", ...beside("cactus") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gilbert",
      pronoun: "er",
      clue: {
        text: "Er war mit Hanako auf dem Horror-Set.",
        ...all(
          inArea("H"),
          about(["H"], (c) => {
            const hanako = c.cellOf("H");
            return hanako !== undefined && c.areaOf(hanako) === "H";
          }),
        ),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Hanako",
      pronoun: "sie",
      clue: {
        text: "Sie war nicht neben einer Kamera.",
        ...not(beside("camera")),
      },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "I",
      name: "Isla",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Bett.", ...on("bed") },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "J",
      name: "Johnny",
      pronoun: "er",
      clue: { text: "Er war in der ersten Spalte.", ...column(1) },
      colour: "#78716c",
      face: "\u{1F60E}",
    },
    {
      id: "K",
      name: "Kris",
      pronoun: "er",
      clue: {
        text: "Er war auf derselben Diagonale wie Bella.",
        ...about(["B"], (c) => {
          const bella = c.cellOf("B");
          return (
            bella !== undefined &&
            Math.abs(c.cell.row - bella.row) ===
              Math.abs(c.cell.col - bella.col)
          );
        }),
      },
      colour: "#64748b",
      face: "\u{1F482}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vivian",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}",
    },
  ],
  rules: [
    {
      text: "Neben jeder Kamera war mindestens eine Person.",
      check: everyCameraManned,
      prune: camerasCanBeManned,
    },
  ],
  hints: [
    {
      text: "Laut der allgemeinen Regel ist neben jeder Kamera mindestens eine Person - nennen wir sie die Kameraperson. Johnny ist in C1, also kann die Schlammpfütze, in der Evan steht, nur in R3 oder C10 liegen - sperre das Kreuzungsfeld R3 C10. Damit ist die Kameraperson des Fantasy-Sets in R2 C11 oder R4 C11 - sperre den Rest von C11. Das isoliert Isla auf dem letzten Bettfeld außerhalb von C1.",
      place: { I: { row: 10, col: 1 } },
    },
    {
      text: "Laut Gilbert ist Hanako mit ihm auf dem Horror-Set. Da Hanako nicht neben einer Kamera ist, kann sie nur in R10 C12 oder R12 C10 sein - sperre das Kreuzungsfeld R10 C10. Das isoliert die Kameraperson des Horror-Sets in R9 C9, und das Alexa auf dem letzten Feld der Maske außerhalb von C1.",
      place: { A: { row: 7, col: 2 } },
    },
    {
      text: "Das isoliert die Kamerapersonen des Romcom- und des Sci-Fi-Sets in R5 C4 und R7 C7, dann Cornelius auf dem letzten Stuhl, dann Evan in der letzten Schlammpfütze und Hanako auf dem Horror-Set. Das isoliert Gilbert auf dem letzten Feld des Horror-Sets als Kameraperson. In R12 bleibt nur noch ein Feld, in C1 - dort muss Johnny sein.",
      place: {
        C: { row: 5, col: 9 },
        E: { row: 2, col: 4 },
        H: { row: 9, col: 11 },
        G: { row: 8, col: 8 },
        J: { row: 11, col: 0 },
      },
    },
    {
      text: "Dean muss die Kameraperson des Romcom-Sets in R5 C4 sein, dem letzten Feld neben Blumen, und Falcon muss in R2 C6 stehen, dem letzten Feld neben einem Kaktus. Das isoliert die Kameraperson des Fantasy-Sets in R4 C11.",
      place: { D: { row: 4, col: 3 }, F: { row: 1, col: 5 } },
    },
    {
      text: "Bella muss in R1 C8 sein, dem letzten Feld, das nicht neben einer Kamera liegt. Kris, auf derselben Diagonale wie Bella, muss die Kameraperson des Fantasy-Sets in R4 C11 sein. Das isoliert Vivian als Kameraperson des Sci-Fi-Sets in R7 C7 - allein mit Cornelius. Cornelius ist der Mörder!",
      place: {
        B: { row: 0, col: 7 },
        K: { row: 3, col: 10 },
        V: { row: 6, col: 6 },
      },
    },
  ],
  solution: {
    A: { row: 7, col: 2 },
    B: { row: 0, col: 7 },
    C: { row: 5, col: 9 },
    D: { row: 4, col: 3 },
    E: { row: 2, col: 4 },
    F: { row: 1, col: 5 },
    G: { row: 8, col: 8 },
    H: { row: 9, col: 11 },
    I: { row: 10, col: 1 },
    J: { row: 11, col: 0 },
    K: { row: 3, col: 10 },
    V: { row: 6, col: 6 },
  },
};
