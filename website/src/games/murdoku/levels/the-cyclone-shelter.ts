/**
 * Der Zyklonschutzraum: a supply room, the main hall, a dormitory, a
 * washroom and the lawn of a cyclone shelter - and a murder while the storm
 * raged outside.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 9-10.png`,
 * the bottom case, English edition "10. Cyclone Shelter" - the solver proves
 * the solution is the only one). There is no puzzle page of this case in the
 * book folder. Whoever was alone with the victim in the dormitory killed
 * them: David.
 *
 * Read off the book (the solved map and the steps):
 * - The map of nine by nine, its five areas, the shelves, the beds (one over
 *   R1-R2 C4, one over R1 C8-C9, one over R3 C7-C8), the chairs, the puddles,
 *   the trees, the van over R9 C2-C3 and the carpet over R6-R7 C2 and
 *   R7 C3-C5 (the field under Brodie's pawn, R7 C5, is carpet: step 4 puts
 *   him "on the last carpet square"). The chair under Emily (R5 C6) and the
 *   puddles under Georgia and Fletcher are hidden by the pawns and taken from
 *   the steps; the bed under David is taken from the visible half of it and
 *   step 4.
 * - The solution, and David as the culprit ("David is the murderer").
 *
 * Reconstructed from the steps (no clue text is printed on the sheet):
 * - Amelia was beside a shelf, in the same area as Georgia; Georgia was on a
 *   puddle (step 1).
 * - Chloe was in the van (step 2), Fletcher on a puddle (step 3), Brodie on
 *   a carpet (step 4), David the only person on a bed (step 4), Emily on a
 *   chair (step 5).
 * - Harrison: step 3 only says that step 2 "places H somewhere in column 4".
 *   His clue is guessed to fit that: he was exactly one column east of Chloe.
 *
 * Invented: all names but David's (placeholders with the right initials),
 * the story, the German names of the areas, and the kind of the grey boxes
 * with legs (taken as tables) and of the blue tub in the washroom (taken as a
 * bathtub that cannot be stood on). Nothing in the steps depends on them.
 */
import {
  about,
  all,
  beside,
  counting,
  on,
  onGround,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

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

/** Whether the suspect stood in the same area as Georgia. */
function sameAreaAsGeorgia(c: Context): boolean {
  const georgia = c.cellOf("G");
  return georgia !== undefined && c.areaOf(georgia) === c.areaOf(c.cell);
}

/** Whether the suspect stood exactly one column east of Chloe. */
function oneColumnEastOfChloe(c: Context): boolean {
  const chloe = c.cellOf("C");
  return chloe !== undefined && c.cell.col === chloe.col + 1;
}

/** The case. */
export const THE_CYCLONE_SHELTER: Level = {
  id: "the-cyclone-shelter",
  name: "Der Zyklonschutzraum",
  series: { book: "worldTravel", number: 10 },
  story:
    "Draußen tobt der Zyklon - doch die größte Gefahr lauert im Schutzraum.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Lager",
      at: "im Lager",
      ground: "floor",
      tint: "#a8a29e",
      label: { row: 4, col: 0 },
    },
    {
      key: "M",
      name: "Haupthalle",
      at: "in der Haupthalle",
      ground: "stone",
      tint: "#cbd5e1",
      label: { row: 6, col: 2 },
    },
    {
      key: "D",
      name: "Schlafsaal",
      at: "im Schlafsaal",
      ground: "floor",
      tint: "#d6cfc4",
      label: { row: 2, col: 3 },
    },
    {
      key: "W",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#d6cfc4",
      label: { row: 4, col: 6 },
    },
    {
      key: "L",
      name: "Wiese",
      at: "auf der Wiese",
      ground: "grass",
      tint: "#a3b18a",
      label: { row: 8, col: 3 },
    },
  ],
  areaMap: [
    "SSMDDDDDD",
    "SSMDDDDDD",
    "SSMDDDDDD",
    "SSMMMWWWW",
    "SSMMMWWWW",
    "LMMMMMMMM",
    "LMMMMLLLL",
    "LLLLLLLLL",
    "LLLLLLLLL",
  ],
  groundMap: [
    ".........",
    ".........",
    ".........",
    ".........",
    ".........",
    ".c.......",
    ".cccc....",
    ".........",
    ".........",
  ],
  grounds: { ".": "floor", c: "carpet" },
  thingMap: [
    "s..b.stbb",
    "s..b.....",
    ".p....bb.",
    ".s.c.tuut",
    "..p..c..c",
    ".........",
    ".p.....cT",
    "p....ctp.",
    "Taa..p...",
  ],
  things: {
    T: "tree",
    a: "car",
    b: "bed",
    c: "chair",
    p: "puddle",
    s: "shelf",
    t: "table",
    u: "bathtub",
  },
  extraThings: {
    puddle: { name: "Pfütze", emoji: "\u{1F4A7}", standable: true },
    bathtub: { name: "Badewanne", emoji: "\u{1F6C1}", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 0, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 1 }, rows: 1, cols: 2 },
  ],
  // The carpet of the main hall, as the page draws it - round a corner.
  carpets: [
    [
      { row: 5, col: 1 },
      { row: 6, col: 1 },
      { row: 6, col: 2 },
      { row: 6, col: 3 },
      { row: 6, col: 4 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Amelia",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Regal, im selben Bereich wie Georgia.",
        ...all(beside("shelf"), about(["G"], sameAreaAsGeorgia)),
      },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Brodie",
      pronoun: "er",
      clue: { text: "Er stand auf einem Teppich.", ...onGround("carpet") },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chloe",
      pronoun: "sie",
      clue: { text: "Sie war in dem Auto.", ...on("car") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "David",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Bett.",
        ...all(on("bed"), counting(onlyOneOnABed)),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Emily",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fletcher",
      pronoun: "er",
      clue: { text: "Er stand in einer Pfütze.", ...on("puddle") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Georgia",
      pronoun: "sie",
      clue: { text: "Sie stand in einer Pfütze.", ...on("puddle") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Harrison",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Spalte östlich von Chloe.",
        ...about(["C"], oneColumnEastOfChloe),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "V",
      name: "Victoria",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F475}\u{1F3FB}",
    },
  ],
  hints: [
    {
      text: "Amelia und Georgia sind im selben Bereich, Amelia neben einem Regal und Georgia in einer Pfütze. Nur im Lager gibt es beides, Regal und Pfütze. Das isoliert Georgia in der Pfütze in R3 C2 und damit Amelia auf dem letzten Feld neben einem Regal in diesem Bereich.",
      place: { G: { row: 2, col: 1 }, A: { row: 3, col: 0 } },
    },
    {
      text: "Das isoliert Chloe auf dem letzten Feld im Auto.",
      place: { C: { row: 8, col: 2 } },
    },
    {
      text: "Damit steht Harrison irgendwo in Spalte 4, und Fletcher ist in der letzten Pfütze isoliert.",
      place: { F: { row: 7, col: 7 } },
    },
    {
      text: "Das isoliert Brodie auf dem letzten Teppichfeld, das nicht in Spalte 4 liegt, und David auf dem letzten Bettfeld, das nicht in Spalte 4 liegt. Weil David die einzige Person auf einem Bett ist, sind alle anderen Bettfelder gesperrt.",
      place: { B: { row: 6, col: 4 }, D: { row: 0, col: 8 } },
    },
    {
      text: "Emily muss auf dem letzten Stuhl sitzen, in R5 C6.",
      place: { E: { row: 4, col: 5 } },
    },
    {
      text: "Das isoliert Harrison auf dem letzten Feld in Spalte 4, und Victoria auf dem letzten freien Feld: R2 C7, allein im Schlafsaal mit David. David ist der Mörder!",
      place: { H: { row: 5, col: 3 }, V: { row: 1, col: 6 } },
    },
  ],
  solution: {
    A: { row: 3, col: 0 },
    B: { row: 6, col: 4 },
    C: { row: 8, col: 2 },
    D: { row: 0, col: 8 },
    E: { row: 4, col: 5 },
    F: { row: 7, col: 7 },
    G: { row: 2, col: 1 },
    H: { row: 5, col: 3 },
    V: { row: 1, col: 6 },
  },
};
