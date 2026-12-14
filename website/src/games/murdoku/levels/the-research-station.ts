/**
 * Die Forschungsstation: the north field, the lab, the storage room, the
 * living quarters, the frozen lake and the south field of a polar research
 * station - and a murdered researcher.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/40. Die Forschungsstation.png`,
 * solution sheet `Lösungen 1-80/Lösungen 39-40.png` in the book folder, English edition -
 * the solver proves the solution is the only one). Onkar is the victim,
 * alone in the north field with Christy, who killed him.
 *
 * The map is nine by nine. The rocks, the computers, the tables and the
 * shelves cannot be stood on, as the empty grid on the page greys them out;
 * the chairs and the two beds (each over two fields) can. The frozen lake can
 * be walked on. The screens are TVs, drawn as in case 39 ("beside a TV").
 * Nobody can stand on a penguin field: the figure in R8 C1 of the solution
 * sheet is Hopper himself, standing on bare ice, not a penguin of the map.
 * The page prints the rule "Pinguin kann nur von Hopper besetzt sein" beside
 * the map, and solution step 5 calls R8 C1 "a penguin square, where only H
 * can fit". The case prints that rule as the book does, although it changes
 * nothing here: Hopper never stands on a penguin field and nobody else may
 * either.
 *
 * The photo of the page cuts off the left column of suspects. Diane's name is
 * read off Francisco's clue, the end of Greg's name ("...EG") and of the
 * victim's ("Onkar", hard to read) off their cards; the first suspect's name
 * is not legible at all, so Anouk is a placeholder with the right initial
 * (her pronoun is a guess too). Two clues are reconstructed from the English
 * solution steps, not read off the page: Anouk was in the lab ("A in the last
 * available Laboratory square"; only the final "r." of the card is visible),
 * and Greg was the only person on a bed ("G must be on a bed", "B ... cannot
 * be on a bed, per G's clue"; the fragments "...r die ... Person ...m Bett."
 * agree). Diane's clue is completed from "...auf ...uhl." and the step "D on
 * the last chair". Hopper's card only restates the general row-and-column
 * rule, so his clue checks nothing.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether nobody but the suspect stood beside a shelf. */
function onlyOneBesideAShelf(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.beside(there, "shelf");
    });
}

/** Whether nobody but the suspect lay on a bed. */
function onlyOneOnABed(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "bed");
    });
}

/** Whether the suspect stood east of Diane. */
function eastOfDiane(c: Context): boolean {
  const diane = c.cellOf("D");
  return diane !== undefined && c.cell.col > diane.col;
}

/** The case. */
export const THE_RESEARCH_STATION: Level = {
  id: "the-research-station",
  name: "Die Forschungsstation",
  series: { book: "worldTravel", number: 40 },
  story:
    "Du glaubst, ein Pinguin könnte keinen Mord begehen? Dann kennst du diesen hier noch nicht.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "N",
      name: "Nordfeld",
      at: "im Nordfeld",
      ground: "snow",
      tint: "#e2e8f0",
      label: { row: 3, col: 0 },
    },
    {
      key: "L",
      name: "Labor",
      at: "im Labor",
      ground: "floor",
      tint: "#d6d3d1",
      label: { row: 3, col: 4 },
    },
    {
      key: "S",
      name: "Lager",
      at: "im Lager",
      ground: "floor",
      tint: "#a5d8dd",
      label: { row: 3, col: 7 },
    },
    {
      key: "W",
      name: "Wohntrakt",
      at: "im Wohntrakt",
      ground: "floor",
      tint: "#cbd5e1",
      label: { row: 6, col: 5 },
      labelOverhang: true,
    },
    {
      key: "K",
      name: "See",
      at: "auf dem See",
      ground: "snow",
      tint: "#9fb7d6",
      label: { row: 8, col: 3 },
    },
    {
      key: "F",
      name: "Südfeld",
      at: "im Südfeld",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "NNNNNNNNN",
    "NNNNLLLSS",
    "NNNLLLLSS",
    "NNNLLSSSS",
    "KNNWWWWWW",
    "KKNWWWWWF",
    "KKKKFWWFF",
    "KKKKFFFFF",
    "KKKKKFFFF",
  ],
  thingMap: [
    "r......p.",
    ".p..mcms.",
    "p..m..t..",
    "...c.s..s",
    "...s..bbs",
    "r..bbt.t.",
    ".....c...",
    ".........",
    "r.p...p..",
  ],
  things: {
    b: "bed",
    c: "chair",
    m: "tv",
    p: "penguin",
    r: "boulder",
    s: "shelf",
    t: "table",
  },
  pieces: [
    { at: { row: 4, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 3 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Anouk",
      pronoun: "sie",
      clue: { text: "Sie war im Labor.", ...inArea("L") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Burma",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Tisch.", ...beside("table") },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Christy",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Pinguin.", ...beside("penguin") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Diane",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Stuhl.", ...on("chair") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Esther",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person neben einem Regal.",
        ...all(beside("shelf"), counting(onlyOneBesideAShelf)),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Francisco",
      pronoun: "er",
      clue: {
        text: "Er war östlich von Diane.",
        ...about(["D"], eastOfDiane),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Greg",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person in einem Bett.",
        ...all(on("bed"), counting(onlyOneOnABed)),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hopper",
      pronoun: "er",
      clue: {
        text: "Einer der Pinguine. Wie bei jedem Verdächtigen war keine andere Figur in seiner Zeile oder Spalte.",
      },
      colour: "#1e3a8a",
      face: "\u{1F427}",
    },
    {
      id: "O",
      name: "Onkar",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FB}",
    },
  ],
  rules: [
    {
      text: "Ein Pinguin-Feld kann nur von Hopper besetzt sein.",
      unary: (suspect, c) => !c.is(c.cell, "penguin") || suspect.id === "H",
    },
  ],
  hints: [
    {
      text: "Greg muss in einem Bett liegen, darf laut Esther aber nicht neben einem Regal sein - also R5 C7 oder R6 C5. Streiche die beiden Kreuzungsfelder R5 C5 und R6 C7.",
      cross: [
        { row: 4, col: 4 },
        { row: 5, col: 6 },
      ],
    },
    {
      text: "Burma ist neben einem Tisch, laut Greg aber nicht in einem Bett. Sie muss also in C6 sein (in R3, R5 oder R7). Streiche den Rest von C6.",
    },
    {
      text: "Das isoliert Diane auf dem letzten Stuhl außerhalb von C6, dann Anouk auf dem letzten freien Laborfeld außerhalb von C6.",
      place: { D: { row: 3, col: 3 }, A: { row: 2, col: 4 } },
    },
    {
      text: "Das isoliert Greg in R5 C7 und Esther in R2 C9 (dem letzten Feld neben einem Regal), dann Burma in R7 C6.",
      place: {
        G: { row: 4, col: 6 },
        E: { row: 1, col: 8 },
        B: { row: 6, col: 5 },
      },
    },
    {
      text: "Das einzige freie Feld in C1 ist R8 C1 am See. Francisco östlich von Diane kann nicht dort sein, und Christy wäre dort neben keinem Pinguin. Auch Onkar nicht: Dann müssten Francisco in R9 C8, Christy in R1 C2 und Hopper in R6 C3 stehen, und Onkar wäre ganz allein am See. Das isoliert Hopper in R8 C1.",
      place: { H: { row: 7, col: 0 } },
    },
    {
      text: "Das isoliert Francisco auf dem letzten Feld östlich von Diane.",
      place: { F: { row: 8, col: 7 } },
    },
    {
      text: "Das isoliert Christy auf dem letzten Feld neben einem Pinguin, dann Onkar - allein im Nordfeld mit Christy. Christy ist die Mörderin!",
      place: { C: { row: 0, col: 1 }, O: { row: 5, col: 2 } },
    },
  ],
  solution: {
    A: { row: 2, col: 4 },
    B: { row: 6, col: 5 },
    C: { row: 0, col: 1 },
    D: { row: 3, col: 3 },
    E: { row: 1, col: 8 },
    F: { row: 8, col: 7 },
    G: { row: 4, col: 6 },
    H: { row: 7, col: 0 },
    O: { row: 5, col: 2 },
  },
};
