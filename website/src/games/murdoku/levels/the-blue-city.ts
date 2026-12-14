/**
 * Die Blaue Stadt: two houses, a workshop, a café, a tannery and the alley
 * between them in Chefchaouen, Morocco - and a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/15. Die Blaue Stadt.png`,
 * solution sheet `Lösungen 1-80/Lösungen 15-16.png` in the book folder, English edition -
 * the solver proves the solution is the only one). The victim was alone with
 * the culprit.
 *
 * The map is nine by nine. The beds (each over two fields) and the chairs
 * can be stood on; the shelves, the tables, the plants, the workbench in the
 * workshop (over two fields), the L-shaped counter in the tannery (a table
 * here) and the tanning vat cannot - the empty grid on the page greys them
 * out. The steps in the alley are only a picture.
 *
 * The photo of the page cuts off the right edge of the third column of
 * suspects. Chadi, Farah and Oualid are completions of the cut-off names
 * ("Chad...", "Fara...", "Ouali...") with the right initial and pronoun. The
 * clues of Chadi and Farah are read from their visible beginnings ("Er war
 * in d... Werkstat...", "Sie war au... einem Be...") and agree with the
 * solution steps ("the last square in the Workshop", "the last square on a
 * bed"); the victim's clue is the usual one, its visible beginning agrees.
 */
import {
  all,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The people Badra was alone with in the alley, herself included. */
const ALLEY_PEOPLE: readonly string[] = ["A", "B", "H"];

/** The case. */
export const THE_BLUE_CITY: Level = {
  id: "the-blue-city",
  name: "Die Blaue Stadt",
  series: { book: "worldTravel", number: 15 },
  story: "Jetzt mit ein paar Spritzern Rot.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "A",
      name: "Haus A",
      at: "in Haus A",
      ground: "floor",
      tint: "#9fc9d6",
      label: { row: 3, col: 0 },
    },
    {
      key: "B",
      name: "Haus B",
      at: "in Haus B",
      ground: "floor",
      tint: "#a8cde0",
      label: { row: 4, col: 3 },
    },
    {
      key: "W",
      name: "Werkstatt",
      at: "in der Werkstatt",
      ground: "floor",
      tint: "#9fc4dc",
      label: { row: 2, col: 7 },
    },
    {
      key: "C",
      name: "Café",
      at: "im Café",
      ground: "stone",
      tint: "#d5e3ec",
      label: { row: 7, col: 5 },
    },
    {
      key: "T",
      name: "Gerberei",
      at: "in der Gerberei",
      ground: "floor",
      tint: "#e3c34a",
      label: { row: 8, col: 1 },
    },
    {
      key: "G",
      name: "Gasse",
      at: "in der Gasse",
      ground: "stone",
      tint: "#6f9fd8",
      label: { row: 8, col: 6 },
    },
  ],
  areaMap: [
    "AAAGGGGWW",
    "AAGGBBGWW",
    "AAGBBBGWW",
    "AGGBBBGGG",
    "GGGBBCCGG",
    "TGGGCCCCG",
    "TTTGCCCCG",
    "TTTGCCCCG",
    "TTTGGGGGG",
  ],
  thingMap: [
    "s.....psh",
    "et...shww",
    "eh.p.t...",
    ".p..ee...",
    "...t..h..",
    ".ph.tht.p",
    "t.....hhh",
    ".ht.htht.",
    "vtt......",
  ],
  things: {
    e: "bed",
    h: "chair",
    p: "plant",
    s: "shelf",
    t: "table",
    v: "vat",
    w: "workbench",
  },
  extraThings: {
    vat: { name: "Gerbbottich", emoji: "\u{1FAA3}", standable: false },
    workbench: {
      name: "Werkbank",
      emoji: "\u{1F6E0}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 1, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 3, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 7 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 7, col: 2 },
      { row: 8, col: 1 },
      { row: 8, col: 2 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Asim",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#9a3412",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Badra",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit Asim und Hayat in der Gasse.",
        ...all(inArea("G"), counting(aloneWithAsimAndHayat)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
    {
      id: "C",
      name: "Chadi",
      pronoun: "er",
      clue: { text: "Er war in der Werkstatt.", ...inArea("W") },
      colour: "#0e7490",
      face: "\u{1F473}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Driss",
      pronoun: "er",
      clue: {
        text: "Er war nicht neben einem Tisch.",
        ...not(beside("table")),
      },
      colour: "#4338ca",
      face: "\u{1F60E}",
    },
    {
      id: "E",
      name: "Elham",
      pronoun: "sie",
      clue: { text: "Sie saß nicht auf einem Stuhl.", ...not(on("chair")) },
      colour: "#6b21a8",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Farah",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Bett.", ...on("bed") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Ghaith",
      pronoun: "er",
      clue: { text: "Er war neben einer Pflanze.", ...beside("plant") },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hayat",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke des Rasters.",
        ...own(inGridCorner),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D5}\u{1F3FE}",
    },
    {
      id: "O",
      name: "Oualid",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FD}",
    },
  ],
  hints: [
    {
      text: "Laut Badras Hinweis ist Hayat in der Gasse. In der Gasse liegt nur eine Ecke des Rasters - das isoliert Hayat auf R9 C9.",
      place: { H: { row: 8, col: 8 } },
    },
    {
      text: "Das isoliert Chadi auf dem letzten Feld in der Werkstatt.",
      place: { C: { row: 2, col: 7 } },
    },
    {
      text: "Laut Badras Hinweis sind Asim, Badra und Hayat die einzigen Personen in der Gasse, also kann Ghaith nicht in der Gasse sein. Damit bleibt für Ghaith nur ein Feld neben einer Pflanze: R4 C4.",
      place: { G: { row: 3, col: 3 } },
    },
    {
      text: "Das isoliert Farah auf dem letzten Feld auf einem Bett.",
      place: { F: { row: 1, col: 0 } },
    },
    {
      text: "Das isoliert Asim auf dem letzten Stuhl in der Gasse.",
      place: { A: { row: 5, col: 2 } },
    },
    {
      text: "Für Driss, der laut Badras Hinweis ebenfalls nicht in der Gasse ist, bleibt nur noch ein Feld, das nicht neben einem Tisch liegt: R5 C6.",
      place: { D: { row: 4, col: 5 } },
    },
    {
      text: "Das isoliert Badra auf dem letzten Feld in der Gasse.",
      place: { B: { row: 0, col: 4 } },
    },
    {
      text: "Das isoliert Elham auf dem letzten Feld ohne Stuhl, und das isoliert Oualid auf dem letzten Feld - allein im Café mit Driss. Driss ist der Mörder!",
      place: { E: { row: 6, col: 1 }, O: { row: 7, col: 6 } },
    },
  ],
  solution: {
    A: { row: 5, col: 2 },
    B: { row: 0, col: 4 },
    C: { row: 2, col: 7 },
    D: { row: 4, col: 5 },
    E: { row: 6, col: 1 },
    F: { row: 1, col: 0 },
    G: { row: 3, col: 3 },
    H: { row: 8, col: 8 },
    O: { row: 7, col: 6 },
  },
};

/** Whether Asim, Hayat and Badra herself were the only people in the alley. */
function aloneWithAsimAndHayat(c: Context): boolean {
  const there = c.peopleIn("G");
  return (
    there.length === ALLEY_PEOPLE.length &&
    ALLEY_PEOPLE.every((id) => there.includes(id))
  );
}

/** Whether the suspect stood in one of the four corners of the map. */
function inGridCorner(c: Context): boolean {
  const atEdgeRow = c.cell.row === 0 || c.cell.row === c.rows - 1;
  const atEdgeCol = c.cell.col === 0 || c.cell.col === c.cols - 1;
  return atEdgeRow && atEdgeCol;
}
