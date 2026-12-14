/**
 * Casa Chorizo: the terrace, the living room, the bedroom, the bathroom, the
 * gallery and the kitchen of a narrow town house - and a murdered hostess.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 23-24.png`,
 * bottom half, English edition) - there is no puzzle page of this case in the
 * book folder. The solver proves the solution is the only one. The victim is
 * alone in the bedroom with Emiliano, who killed her.
 *
 * Read from the book: the map of twelve rows by seven columns with its six
 * areas, the things on it, the seven doors in the walls, the solved grid, the
 * title and Emiliano as the murderer. The two beds stand over two fields each
 * (C4 and C7, R5 and R6), the dark table on the terrace over two fields (C2,
 * R4 and R5), the dresser in the bedroom over two (R5, C5 and C6); the
 * kitchen counter is an L round R11 C7 and R12 C6-C7, with a cupboard in
 * R11 C6 inside the L. Chairs and beds can be stood on; the shelves, tables,
 * plants, the TV, the stove, the sink and the counter cannot.
 *
 * Reconstructed from the solution steps (the clue texts are not printed on
 * the sheet): A was the only person in a corner, B the only person beside a
 * plant and C the only person in front of a door (step 1, "A, B, and C's
 * clues prevent anyone else from being in a corner, beside a plant, or in
 * front of a door"); F was beside the TV (step 1), E on a bed (step 2), D on
 * a chair (step 4); the victim's clue is the usual one. A corner is a corner
 * of one's room, as A's field R4 C3 shows; a field is in front of a door when
 * the door lies on one of its sides - the fields on both sides of a door
 * between two rooms.
 *
 * Invented: every name but Emiliano (placeholders with the right initial,
 * Spanish names), all pronouns but his, the story line and the German area
 * names. The dark pieces of furniture are named after what they look like
 * (table, dresser, nightstand, stove, sink), and the white seat under D in
 * the bathroom is taken for a chair, as step 4 calls it "the last chair".
 */
import { all, beside, counting, on, own, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The fields in front of a door: both sides of each, or the one inside an outer wall. */
const BEFORE_DOORS: readonly Cell[] = [
  { row: 1, col: 1 },
  { row: 1, col: 2 },
  { row: 4, col: 0 },
  { row: 6, col: 1 },
  { row: 6, col: 2 },
  { row: 6, col: 6 },
  { row: 7, col: 6 },
  { row: 7, col: 0 },
  { row: 8, col: 0 },
  { row: 8, col: 3 },
  { row: 9, col: 3 },
  { row: 10, col: 1 },
  { row: 10, col: 2 },
];

/** Whether a field lies in front of a door. */
function beforeDoor(cell: Cell): boolean {
  return BEFORE_DOORS.some(
    (one) => one.row === cell.row && one.col === cell.col,
  );
}

/** Whether a field lies in a corner of its room. */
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

/**
 * Whether nobody but the suspect stood on a field that passes a test.
 *
 * @param test - the test of a field
 * @returns the check
 */
function nobodyElse(
  test: (c: Context, cell: Cell) => boolean,
): (c: Context) => boolean {
  return (c) =>
    c
      .people()
      .filter((id) => id !== c.self)
      .every((id) => {
        const there = c.cellOf(id);
        return there === undefined || !test(c, there);
      });
}

/** The case. */
export const CASA_CHORIZO: Level = {
  id: "casa-chorizo",
  name: "Casa Chorizo",
  series: { book: "worldTravel", number: 24 },
  story:
    "Zur Hausschlachtung waren alle geladen - nur die Gastgeberin kam nicht mehr zum Essen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "T",
      name: "Terrasse",
      at: "auf der Terrasse",
      ground: "floor",
      tint: "#e8d6dc",
      label: { row: 7, col: 0 },
    },
    {
      key: "L",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#c9ad98",
      label: { row: 3, col: 2 },
    },
    {
      key: "B",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#efe2c0",
      label: { row: 6, col: 2 },
    },
    {
      key: "W",
      name: "Badezimmer",
      at: "im Badezimmer",
      ground: "floor",
      tint: "#b9c8d6",
      label: { row: 8, col: 3 },
    },
    {
      key: "G",
      name: "Galerie",
      at: "in der Galerie",
      ground: "floor",
      tint: "#f3e7c4",
      label: { row: 11, col: 0 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#a9c4dd",
      label: { row: 11, col: 3 },
    },
  ],
  areaMap: [
    "TTLLLLL",
    "TTLLLLL",
    "TTLLLLL",
    "TTLLLLL",
    "TTBBBBB",
    "TTBBBBB",
    "TTBBBBB",
    "TTWWWWW",
    "GGWWWWW",
    "GGKKKKK",
    "GGKKKKK",
    "GGKKKKK",
  ],
  thingMap: [
    "....v..",
    "c....pc",
    ".ssc.t.",
    ".t..ccp",
    ".tsbddb",
    ".pnb.cb",
    ".......",
    ".sp.c..",
    ".....w.",
    ".po....",
    "n....sk",
    "ppsp.kk",
  ],
  things: {
    b: "bed",
    c: "chair",
    d: "dresser",
    k: "counter",
    n: "nightstand",
    o: "stove",
    p: "plant",
    s: "shelf",
    t: "table",
    v: "tv",
    w: "sink",
  },
  extraThings: {
    dresser: {
      name: "Kommode",
      emoji: "\u{1F5C4}\u{FE0F}",
      standable: false,
      kinds: ["furniture"],
    },
    nightstand: {
      name: "Nachttisch",
      emoji: "\u{1F7EB}",
      standable: false,
      kinds: ["furniture"],
    },
    sink: {
      name: "Waschbecken",
      emoji: "\u{1F6B0}",
      standable: false,
    },
    counter: {
      name: "Küchenzeile",
      emoji: "\u{1F52A}",
      standable: false,
      kinds: ["furniture"],
    },
  },
  pieces: [
    { at: { row: 4, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 4, col: 6 }, rows: 2, cols: 1 },
    { at: { row: 3, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 4, col: 4 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 10, col: 6 },
      { row: 11, col: 5 },
      { row: 11, col: 6 },
    ],
  ],
  windows: [
    { at: { row: 1, col: 1 }, side: "right", door: true },
    { at: { row: 4, col: 0 }, side: "left", door: true },
    { at: { row: 6, col: 1 }, side: "right", door: true },
    { at: { row: 6, col: 6 }, side: "bottom", door: true },
    { at: { row: 7, col: 0 }, side: "bottom", door: true },
    { at: { row: 8, col: 3 }, side: "bottom", door: true },
    { at: { row: 10, col: 1 }, side: "right", door: true },
  ],
  suspects: [
    {
      id: "A",
      name: "Alba",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person in einer Ecke ihres Raumes.",
        ...all(
          own((c) => inCorner(c, c.cell)),
          counting(nobodyElse(inCorner)),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bruno",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person neben einer Pflanze.",
        ...all(
          beside("plant"),
          counting(nobodyElse((c, cell) => c.beside(cell, "plant"))),
        ),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Carmen",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person vor einer Tür.",
        ...all(
          own((c) => beforeDoor(c.cell)),
          counting(nobodyElse((_c, cell) => beforeDoor(cell))),
        ),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Diego",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Emiliano",
      pronoun: "er",
      clue: { text: "Er lag auf einem Bett.", ...on("bed") },
      colour: "#6b21a8",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Francisca",
      pronoun: "sie",
      clue: { text: "Sie war neben dem Fernseher.", ...beside("tv") },
      colour: "#7f1d1d",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Valeria",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}",
    },
  ],
  hints: [
    {
      text: "Die Hinweise von Alba, Bruno und Carmen verbieten allen anderen, in einer Ecke, neben einer Pflanze oder vor einer Tür zu sein. Das isoliert Francisca auf dem einzigen Feld, das neben dem Fernseher, aber nicht neben einer Pflanze liegt (laut Brunos Hinweis).",
      place: { F: { row: 0, col: 3 } },
    },
    {
      text: "Das isoliert Emiliano auf dem letzten Bettfeld, das nicht in einer Ecke liegt (laut Albas Hinweis). Das isoliert Alba in der letzten freien Ecke, die weder neben einer Pflanze noch vor einer Tür liegt (laut Brunos und Carmens Hinweisen). Sperre die übrigen Ecken.",
      place: { E: { row: 5, col: 6 }, A: { row: 3, col: 2 } },
    },
    {
      text: "Die drei übrigen freien Felder in C2 liegen alle vor einer Tür, also kann nur Carmen in dieser Spalte sein. Das isoliert Carmen auf dem einzigen dieser Felder, das nicht neben einer Pflanze liegt (laut Brunos Hinweis).",
      place: { C: { row: 1, col: 1 } },
    },
    {
      text: "Das isoliert Diego auf dem letzten Stuhl, was Bruno auf dem letzten Feld neben einer Pflanze isoliert.",
      place: { D: { row: 7, col: 4 }, B: { row: 9, col: 0 } },
    },
    {
      text: "Das isoliert Valeria auf dem letzten freien Feld - allein mit Emiliano im Schlafzimmer. Emiliano ist der Mörder!",
      place: { V: { row: 6, col: 5 } },
    },
  ],
  solution: {
    A: { row: 3, col: 2 },
    B: { row: 9, col: 0 },
    C: { row: 1, col: 1 },
    D: { row: 7, col: 4 },
    E: { row: 5, col: 6 },
    F: { row: 0, col: 3 },
    V: { row: 6, col: 5 },
  },
};
