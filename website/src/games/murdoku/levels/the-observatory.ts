/**
 * Das Observatorium: a hangar, two fields of radio telescopes, the road,
 * the quarters and the operations room in the Atacama desert, Chile - and a
 * murdered astronomer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/25. Das Observatorium.jpg`,
 * solution sheet `Lösungen 1-80/Lösungen 25-26.png` in the same folder - the solver proves
 * the solution is the only one). Virginia is the victim; whoever was alone
 * with her killed her.
 *
 * The map is ten by ten. Each telescope stands on a block of two by two
 * fields and cannot be stood on, nor can the shelves, the tables, the plant
 * and the screens (the TVs of Isidor's clue) - the empty grid on the page
 * greys them out. The two brown blocks in R2 C1 and R9 C2 look like
 * cardboard boxes; as no clue or step names them, they are plain tables. The
 * two cars (each over two fields) and the chairs can be sat in. The dirt on
 * the floor of the quarters is only a picture.
 */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The last column of the map, counted from 1 as printed. */
const LAST_COLUMN = 10;

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "chair");
    });
}

/** Whether the suspect stood north-east of Antonio. */
function northEastOfAntonio(c: Context): boolean {
  const antonio = c.cellOf("A");
  return (
    antonio !== undefined &&
    c.cell.row < antonio.row &&
    c.cell.col > antonio.col
  );
}

/** The case. */
export const THE_OBSERVATORY: Level = {
  id: "the-observatory",
  name: "Das Observatorium",
  series: { book: "worldTravel", number: 25 },
  story:
    "Wer in den Himmel schaut, sollte ab und zu auch über die Schulter blicken.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "H",
      name: "Hangar",
      at: "im Hangar",
      ground: "floor",
      tint: "#b49284",
      label: { row: 1, col: 1 },
    },
    {
      key: "W",
      name: "Westfeld",
      at: "im Westfeld",
      ground: "sand",
      tint: "#e3a27c",
      label: { row: 6, col: 0 },
    },
    {
      key: "R",
      name: "Straße",
      at: "auf der Straße",
      ground: "sand",
      tint: "#d8b47e",
      label: { row: 6, col: 3 },
    },
    {
      key: "O",
      name: "Ostfeld",
      at: "im Ostfeld",
      ground: "sand",
      tint: "#e3a27c",
      label: { row: 6, col: 7 },
    },
    {
      key: "Q",
      name: "Unterkunft",
      at: "in der Unterkunft",
      ground: "floor",
      tint: "#aeb7d8",
      label: { row: 9, col: 3 },
    },
    {
      key: "K",
      name: "Kontrollraum",
      at: "im Kontrollraum",
      ground: "floor",
      tint: "#9fcac4",
      label: { row: 9, col: 7 },
    },
  ],
  areaMap: [
    "HHHRRROOOO",
    "HHHWWROOOO",
    "WWWWWRROOO",
    "WWWWWROOOO",
    "WWWWWROOOO",
    "WWWWRROOOO",
    "WWRRRKKOOO",
    "RRRQQKKKKK",
    "RRQQQQKKKK",
    "RRQQQQKKKK",
  ],
  thingMap: [
    "s..aa.tt..",
    "b..tt.tttt",
    "...tt...tt",
    "tt....tt..",
    "tttt..tttt",
    "..tt....tt",
    ".....f....",
    "....pbcff.",
    ".b..bs.cc.",
    "aa...c...f",
  ],
  things: {
    a: "car",
    b: "table",
    c: "chair",
    f: "tv",
    p: "plant",
    s: "shelf",
    t: "telescope",
  },
  extraThings: {
    telescope: {
      name: "Teleskop",
      emoji: "\u{1F52D}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 3 }, rows: 2, cols: 2 },
    { at: { row: 3, col: 0 }, rows: 2, cols: 2 },
    { at: { row: 4, col: 2 }, rows: 2, cols: 2 },
    { at: { row: 0, col: 6 }, rows: 2, cols: 2 },
    { at: { row: 1, col: 8 }, rows: 2, cols: 2 },
    { at: { row: 3, col: 6 }, rows: 2, cols: 2 },
    { at: { row: 4, col: 8 }, rows: 2, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Antonio",
      pronoun: "er",
      clue: { text: "Er war neben einem Teleskop.", ...beside("telescope") },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bárbara",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B0}",
    },
    {
      id: "C",
      name: "Carlos",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Daniela",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#4338ca",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Ezequiel",
      pronoun: "er",
      clue: { text: "Er war in der letzten Spalte.", ...column(LAST_COLUMN) },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Fabiana",
      pronoun: "sie",
      clue: { text: "Sie war in der Unterkunft.", ...inArea("Q") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gala",
      pronoun: "sie",
      clue: {
        text: "Sie war entweder auf der Straße oder im Westfeld.",
        ...inArea("R", "W"),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FF}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Hortensia",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Teleskop. Sie war nordöstlich von Antonio.",
        ...all(beside("telescope"), about(["A"], northEastOfAntonio)),
      },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "I",
      name: "Isidor",
      pronoun: "er",
      clue: { text: "Er war neben einem Fernseher.", ...beside("tv") },
      colour: "#65a30d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Virginia",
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
      text: "Laut Daniela sitzt niemand außer ihr auf einem Stuhl - auch Bárbara nicht. Damit bleibt ihr nur das andere Feld neben einem Regal: R1 C2.",
      place: { B: { row: 0, col: 1 } },
    },
    {
      text: "Das isoliert Carlos auf dem letzten Autofeld.",
      place: { C: { row: 9, col: 0 } },
    },
    {
      text: "Das isoliert Isidor: Er ist neben einem Fernseher, sitzt aber laut Daniela nicht auf einem Stuhl und ist laut Ezequiel nicht in C10.",
      place: { I: { row: 6, col: 6 } },
    },
    {
      text: "Daniela muss in R9 auf einem der letzten Stühle sitzen - der Rest von R9 ist gesperrt. Das isoliert Fabiana auf dem letzten Feld in der Unterkunft, und damit Ezequiel auf dem letzten Feld in C10.",
      place: { F: { row: 7, col: 3 }, E: { row: 3, col: 9 } },
    },
    {
      text: "Antonio und Hortensia sind beide neben einem Teleskop, und Hortensia ist nordöstlich von Antonio. Sie kann nur in R3 C8 stehen. Das isoliert Antonio auf dem letzten Feld neben einem Teleskop und Daniela auf dem letzten Stuhl.",
      place: {
        H: { row: 2, col: 7 },
        A: { row: 4, col: 4 },
        D: { row: 8, col: 8 },
      },
    },
    {
      text: "Gala ist nicht im Westfeld, dort ist kein Feld mehr frei - sie ist auf der Straße. In R2 wäre das letzte freie Feld in C3 gesperrt, also steht sie in R6 C6. Damit bleibt für Virginia nur das letzte Feld: allein im Hangar mit Bárbara. Bárbara ist die Mörderin!",
      place: { G: { row: 5, col: 5 }, V: { row: 1, col: 2 } },
    },
  ],
  solution: {
    A: { row: 4, col: 4 },
    B: { row: 0, col: 1 },
    C: { row: 9, col: 0 },
    D: { row: 8, col: 8 },
    E: { row: 3, col: 9 },
    F: { row: 7, col: 3 },
    G: { row: 5, col: 5 },
    H: { row: 2, col: 7 },
    I: { row: 6, col: 6 },
    V: { row: 1, col: 2 },
  },
};
