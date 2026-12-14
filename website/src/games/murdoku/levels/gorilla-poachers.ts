/**
 * Die Gorilla-Wilderer: a cave, the jungle, a lake and a clearing in the
 * Virunga National Park, DR Congo - three gorillas, a group of people and a
 * murdered poacher.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/21. Die Gorilla-Wilderer.png`,
 * solution sheet `Lösungen 1-80/Lösungen 21-22.png` in the book folder, English edition -
 * the solver proves the solution is the only one). Obed is the victim;
 * whoever was alone with him killed him.
 *
 * The map is nine by nine. Amare, Bisengo and Chiku are gorillas (the
 * `gorilla` trait); the others are people. The palms, the shrubs, the
 * boulders and the baby gorillas cannot be stood on - the empty grid on the
 * page greys them out; the lake can be waded in, and the off-road vehicle
 * (over two fields) can be sat in.
 *
 * The photo of the page cuts off the two west columns of the map; they are
 * read off the solution sheet. The field R1 C1 lies under a pawn there: it
 * touches only fields of the cave, so it is counted to the cave. The end of
 * the second general rule ("... am Rand des Rasters.") is cut off after
 * "Kein Mensch w..."; step 1 of the solution states it: "humans cannot be on
 * the border of the grid". The victim's clue is the usual one, half hidden in
 * the fold.
 */
import { beside, inArea, on, own, victim } from "../engine/clues";
import type { Context, Level, Suspect } from "../engine/types";

/** The trait of the gorillas among the suspects. */
const GORILLA = "gorilla";

/** Whether a suspect is a gorilla. */
function isGorilla(suspect: Suspect): boolean {
  return (suspect.traits ?? []).includes(GORILLA);
}

/** Whether the suspect's field lies on the border of the grid. */
function onBorder(c: Context): boolean {
  return (
    c.cell.row === 0 ||
    c.cell.col === 0 ||
    c.cell.row === c.rows - 1 ||
    c.cell.col === c.cols - 1
  );
}

/** Whether a baby gorilla sat in the suspect's row. */
function babyInRow(c: Context): boolean {
  return Array.from({ length: c.cols }, (_, col) => col).some((col) =>
    c.is({ row: c.cell.row, col }, "babyGorilla"),
  );
}

/** Whether a baby gorilla sat in the suspect's column. */
function babyInColumn(c: Context): boolean {
  return Array.from({ length: c.rows }, (_, row) => row).some((row) =>
    c.is({ row, col: c.cell.col }, "babyGorilla"),
  );
}

/** Whether the suspect stood in a corner of the grid. */
function inCorner(c: Context): boolean {
  const edgeRow = c.cell.row === 0 || c.cell.row === c.rows - 1;
  const edgeCol = c.cell.col === 0 || c.cell.col === c.cols - 1;
  return edgeRow && edgeCol;
}

/** The case. */
export const GORILLA_POACHERS: Level = {
  id: "gorilla-poachers",
  name: "Die Gorilla-Wilderer",
  series: { book: "worldTravel", number: 21 },
  story:
    "Hier laufen gleich mehrere Verbrechen - aber konzentrieren wir uns zuerst auf den Mord.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "c",
      name: "Höhle",
      at: "in der Höhle",
      ground: "stone",
      tint: "#a8a29e",
      label: { row: 1, col: 1 },
    },
    {
      key: "j",
      name: "Dschungel",
      at: "im Dschungel",
      ground: "grass",
      tint: "#4d8f4a",
      label: { row: 5, col: 2 },
    },
    {
      key: "l",
      name: "See",
      at: "im See",
      ground: "water",
      tint: "#8fc9e6",
      label: { row: 4, col: 5 },
    },
    {
      key: "k",
      name: "Lichtung",
      at: "auf der Lichtung",
      ground: "grass",
      tint: "#9fd27f",
      label: { row: 8, col: 1 },
    },
  ],
  areaMap: [
    "ccccjjjjj",
    "ccjjjjjjj",
    "jjjllljjl",
    "jjjllllll",
    "jjjjlllll",
    "jjjkkkllk",
    "jkkkkkkkk",
    "kkkkkkkkk",
    "kkkkkkkkk",
  ],
  thingMap: [
    ".....p.g.",
    "..g.p..s.",
    "p.....g..",
    "s....r...",
    ".pr......",
    "p...p....",
    ".p....sp.",
    "..p.vvp.s",
    "p.s....r.",
  ],
  things: {
    g: "babyGorilla",
    p: "palm",
    r: "boulder",
    s: "shrub",
    v: "offroader",
  },
  extraThings: {
    babyGorilla: {
      name: "Gorillababy",
      emoji: "\u{1F98D}",
      standable: false,
    },
    offroader: {
      name: "Geländewagen",
      emoji: "\u{1F699}",
      standable: true,
    },
  },
  pieces: [{ at: { row: 7, col: 4 }, rows: 1, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Amare",
      pronoun: "er",
      traits: [GORILLA],
      clue: {
        text: "Gorilla. In seiner Zeile war ein Gorillababy.",
        ...own(babyInRow),
      },
      colour: "#9a3412",
      face: "\u{1F98D}",
    },
    {
      id: "B",
      name: "Bisengo",
      pronoun: "sie",
      traits: [GORILLA],
      clue: {
        text: "Gorilla. Sie war in einer Ecke des Rasters.",
        ...own(inCorner),
      },
      colour: "#15803d",
      face: "\u{1F98D}",
    },
    {
      id: "C",
      name: "Chiku",
      pronoun: "sie",
      traits: [GORILLA],
      clue: {
        text: "Gorilla. In ihrer Spalte war ein Gorillababy.",
        ...own(babyInColumn),
      },
      colour: "#0e7490",
      face: "\u{1F98D}",
    },
    {
      id: "D",
      name: "Djamba",
      pronoun: "er",
      clue: { text: "Er war neben einem Felsbrocken.", ...beside("boulder") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Esengo",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Faustin",
      pronoun: "er",
      clue: { text: "Er war in der Höhle.", ...inArea("c") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gisani",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Busch.", ...beside("shrub") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Héritier",
      pronoun: "er",
      clue: { text: "Er war im Geländewagen.", ...on("offroader") },
      colour: "#1e3a8a",
      face: "\u{1F9D1}\u{1F3FF}",
    },
    {
      id: "V",
      name: "Obed",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F9D4}\u{1F3FF}",
    },
  ],
  rules: [
    {
      text: "Jeder Gorilla war am Rand des Rasters.",
      unary: (suspect, c) => !isGorilla(suspect) || onBorder(c),
    },
    {
      text: "Kein Mensch war am Rand des Rasters.",
      unary: (suspect, c) => isGorilla(suspect) || !onBorder(c),
    },
  ],
  hints: [
    {
      text: "Laut der zweiten allgemeinen Regel kann kein Mensch am Rand des Rasters sein. Damit bleibt für Faustin in der Höhle nur ein Feld: R2 C2.",
      place: { F: { row: 1, col: 1 } },
    },
    {
      text: "Laut der ersten allgemeinen Regel sind die Gorillas alle Personen in R1, R9, C1 und C9. Welcher Gorilla ist in C1? In C1 ist kein Gorillababy, also kann Chiku dort nicht sein. Amare und Bisengo könnten beide in C1 sein; wer es auch ist, muss in R1 C1 stehen (das einzige freie Feld dieser Spalte mit einem Gorillababy in seiner Zeile und die einzige freie Ecke dieser Spalte). Sperre den Rest von R1. Das isoliert Chiku in R9 C7, dem letzten Randfeld in der Spalte eines Gorillababys - damit ist Bisengo der Gorilla in R1 C1 (die letzte Ecke des Rasters). Das isoliert Amare in R3 C9, dem letzten Randfeld in der Zeile eines Gorillababys.",
      place: {
        C: { row: 8, col: 6 },
        B: { row: 0, col: 0 },
        A: { row: 2, col: 8 },
      },
    },
    {
      text: "Héritier ist im Geländewagen; sperre den Rest von R8. Das isoliert Gisani auf dem letzten Feld neben einem Busch, und das isoliert Héritier im Geländewagen auf R8 C5.",
      place: { G: { row: 6, col: 5 }, H: { row: 7, col: 4 } },
    },
    {
      text: "Das isoliert Esengo auf dem letzten Feld neben einem Baum.",
      place: { E: { row: 5, col: 3 } },
    },
    {
      text: "Das isoliert Djamba auf dem letzten Feld neben einem Felsbrocken, und das isoliert Obed - allein im See mit Amare. Amare ist der Mörder! (Kein Gericht würde ihn verurteilen.)",
      place: { D: { row: 3, col: 2 }, V: { row: 4, col: 7 } },
    },
  ],
  solution: {
    A: { row: 2, col: 8 },
    B: { row: 0, col: 0 },
    C: { row: 8, col: 6 },
    D: { row: 3, col: 2 },
    E: { row: 5, col: 3 },
    F: { row: 1, col: 1 },
    G: { row: 6, col: 5 },
    H: { row: 7, col: 4 },
    V: { row: 4, col: 7 },
  },
};
