/**
 * Das Drachenbootrennen: the stands, the commentators' booth, the race canal
 * with four dragon boats, the launch, the dock and the supplies - and a
 * murder at the water's edge.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, built from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 65.png`) -
 * the puzzle page is missing. The solver proves the solution is the only
 * one.
 *
 * Read from the book: the map (nine rows, eleven columns, the six areas,
 * the four dragon boats of seven seats each, the launch over two fields, the
 * chairs, tables and shelves), the solution, the murderer's name
 * (Enmei) and the steps of the solution, translated as the hints.
 *
 * Reconstructed from the solution steps: the general clue that nobody was
 * in the water (step 1); Gao beside a shelf and alone (step 2); Hua on a
 * chair (step 2); Chun on the westernmost seat of a dragon boat (step 3);
 * Dong as the only one in C1 or C11 (step 3); Bo in C4 (step 3); An on a
 * dragon boat north-east of Chun (step 3); Enmei two columns west of Hua
 * with an empty column between them (step 4: "Per E's and H's clues ...");
 * Fang on a dragon boat (step 6).
 *
 * Invented: every name but Enmei (Chinese names - Vivian for the victim V, as in Hong Kong - with the book's initials,
 * pronouns where the steps give none), the story line, and the area names'
 * German wording. In the book the dragon heads reach over the water past
 * the boats' last seat; here each boat is drawn as one piece over its seven
 * fields, the head at the east end of the last one. The small brown
 * blocks on the dock and in the supplies (R7 C4, R9 C1, R9 C3, R9 C11) are
 * tables - the book's standard object for a block seen from above; no clue
 * names them. The two
 * columns left empty (nine people, eleven columns) are C7 and C11.
 */
import {
  about,
  all,
  alone,
  beside,
  column,
  counting,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- columns as printed in the clues */

/** The id of the dragon boats. */
const DRAGON_BOAT = "dragonBoat";

/** Whether a field is the westernmost seat of a dragon boat. */
function westernmostSeat(c: Context): boolean {
  const west = { row: c.cell.row, col: c.cell.col - 1 };
  return (
    c.is(c.cell, DRAGON_BOAT) && !(c.inside(west) && c.is(west, DRAGON_BOAT))
  );
}

/** Whether the suspect stood north-east of Chun. */
function northEastOfChun(c: Context): boolean {
  const chun = c.cellOf("C");
  return chun !== undefined && c.cell.row < chun.row && c.cell.col > chun.col;
}

/** Whether Hua stood exactly two columns east of the suspect. */
function twoWestOfHua(c: Context): boolean {
  const hua = c.cellOf("H");
  return hua !== undefined && hua.col === c.cell.col + 2;
}

/** Whether nobody stood in the column directly west of the suspect. */
function emptyColumnWest(c: Context): boolean {
  return (
    c.cell.col > 0 &&
    c.people().every((id) => c.cellOf(id)?.col !== c.cell.col - 1)
  );
}

/** Whether nobody but the suspect stood in the first or the last column. */
function onlyOneAtTheEdge(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || (there.col !== 0 && there.col !== 10);
    });
}

/**
 * For the solver: whether a partial placement can still keep Dong's and
 * Hua's column clues - nobody else in C1 or C11, nobody west of Hua.
 */
function columnsStillFree(c: Context): boolean {
  const others = c.people().filter((id) => id !== "D");
  const hua = c.cellOf("H");
  return others.every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined ||
      (there.col !== 0 &&
        there.col !== 10 &&
        (hua === undefined || there.col !== hua.col - 1))
    );
  });
}

/** The case. */
export const THE_DRAGON_BOAT_RACE: Level = {
  id: "the-dragon-boat-race",
  name: "Das Drachenbootrennen",
  series: { book: "worldTravel", number: 65 },
  story:
    "Trommeln, Paddel, Jubel am Kanal - nur am Steg wurde es plötzlich still.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Tribüne",
      at: "auf der Tribüne",
      ground: "floor",
      tint: "#f3b8bd",
      label: { row: 1, col: 5 },
    },
    {
      key: "B",
      name: "Sprecherkabine",
      at: "in der Sprecherkabine",
      ground: "floor",
      tint: "#e79aa1",
      label: { row: 1, col: 8 },
    },
    {
      key: "K",
      name: "Rennkanal",
      at: "im Rennkanal",
      ground: "water",
      label: { row: 5, col: 0 },
    },
    {
      key: "L",
      name: "Motorboot",
      at: "am Motorboot",
      ground: "water",
      label: { row: 7, col: 0 },
    },
    {
      key: "D",
      name: "Steg",
      at: "auf dem Steg",
      ground: "floor",
      tint: "#c9b3d6",
      label: { row: 8, col: 3 },
    },
    {
      key: "V",
      name: "Vorräte",
      at: "bei den Vorräten",
      ground: "floor",
      tint: "#f2e2b4",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "SSSSSSSSBBB",
    "SSSSSSSSBBB",
    "KKKKKKKKKKK",
    "KKKKKKKKKKK",
    "KKKKKKKKKKK",
    "KKKKKKKKKKK",
    "LLLDDDDVVVV",
    "LLLDVVVVVVV",
    "DDDDVVVVVVV",
  ],
  thingMap: [
    ".c.c.ccc..c",
    ".ctcc....tt",
    "..ggggggg..",
    "....ggggggg",
    "ggggggg....",
    "...ggggggg.",
    "...t....c..",
    ".bb....s...",
    "t.t..sc..st",
  ],
  things: {
    b: "boat",
    c: "chair",
    g: DRAGON_BOAT,
    s: "shelf",
    t: "table",
  },
  extraThings: {
    [DRAGON_BOAT]: {
      name: "Drachenboot",
      emoji: "\u{1F409}",
      standable: true,
      kinds: ["boat"],
    },
  },
  pieces: [
    { at: { row: 1, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 2 }, rows: 1, cols: 7 },
    { at: { row: 3, col: 4 }, rows: 1, cols: 7 },
    { at: { row: 4, col: 0 }, rows: 1, cols: 7 },
    { at: { row: 5, col: 3 }, rows: 1, cols: 7 },
    { at: { row: 7, col: 1 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "An",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Drachenboot, nordöstlich von Chun.",
        ...all(on(DRAGON_BOAT), about(["C"], northEastOfChun)),
      },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bo",
      pronoun: "er",
      clue: { text: "Er war in Spalte 4.", ...column(4) },
      colour: "#15803d",
      face: "\u{1F9D1}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chun",
      pronoun: "sie",
      clue: {
        text: "Sie saß auf dem westlichsten Platz eines Drachenboots.",
        ...own(westernmostSeat),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dong",
      pronoun: "sie",
      clue: {
        text: "Niemand außer ihr war in Spalte 1 oder Spalte 11.",
        ...counting(onlyOneAtTheEdge),
      },
      colour: "#4338ca",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Enmei",
      pronoun: "sie",
      clue: {
        text: "Sie war genau zwei Spalten westlich von Hua.",
        ...about(["H"], twoWestOfHua),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "F",
      name: "Fang",
      pronoun: "er",
      clue: { text: "Er war auf einem Drachenboot.", ...on(DRAGON_BOAT) },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gao",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Regal. Sie war allein.",
        ...all(beside("shelf"), alone()),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "H",
      name: "Hua",
      pronoun: "er",
      clue: {
        text: "Er saß auf einem Stuhl. Die Spalte direkt westlich von ihm war leer.",
        ...all(on("chair"), counting(emptyColumnWest)),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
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
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B3}",
    },
  ],
  rules: [
    {
      text: "Niemand war im Wasser - wer im Kanal war, saß in einem Boot.",
      unary: (_suspect, c) =>
        c.groundAt(c.cell) !== "water" || c.is(c.cell, "boat"),
    },
  ],
  prune: columnsStillFree,
  hints: [
    {
      text: "Laut der allgemeinen Regel war niemand im Wasser: Alle Wasserfelder sind gesperrt.",
    },
    {
      text: "Gao ist neben einem Regal, also bei den Vorräten. Sie ist allein, also ist Hua nicht dort und sitzt auf einem Stuhl auf der Tribüne oder in der Sprecherkabine.",
    },
    {
      text: "Chun sitzt auf dem westlichsten Platz eines Drachenboots: R3 C3, R4 C5, R5 C1 oder R6 C4. Laut Dong sind C1 und C11 leer oder mit Dong besetzt. Bo ist in C4. An ist auf einem Drachenboot nordöstlich von Chun, also ist Chun nicht im nördlichsten Boot. Damit fallen drei ihrer Möglichkeiten weg: Chun sitzt in R4 C5.",
      place: { C: { row: 3, col: 4 } },
    },
    {
      text: "Laut Enmei und Hua gibt es drei Spalten nebeneinander: Enmeis Spalte, eine leere Spalte, Huas Spalte. Hua kann nur auf dem Stuhl in R1 C8 sitzen - westlich von C2 ist kein Platz, C4 und C5 gehören Bo und Chun (auch C6 und C7 fallen deshalb weg), und C11 ist leer oder Dongs. Enmei ist in C6, C7 ist leer. Damit bleibt für An nur das letzte Drachenbootfeld nordöstlich von Chun.",
      place: { H: { row: 0, col: 7 }, A: { row: 2, col: 8 } },
    },
    {
      text: "Das isoliert Gao auf dem letzten Feld neben einem Regal. Sie ist allein, also sind alle anderen Felder bei den Vorräten gesperrt. Enmei steht damit in R7 C6, dem letzten Feld in R7. Das letzte freie Feld in C11 fällt weg: C11 ist die zweite leere Spalte, und Dong ist in C1.",
      place: { G: { row: 7, col: 9 }, E: { row: 6, col: 5 } },
    },
    {
      text: "Fang kann nur auf dem Drachenboot in R5 sitzen (Bo hat C4 und sperrt das letzte Feld des Boots in R6). In C3 ist nur noch R5 C3 frei - dort sitzt Fang. Das isoliert Dong in R2 C1.",
      place: { F: { row: 4, col: 2 }, D: { row: 1, col: 0 } },
    },
    {
      text: "Damit bleibt für Bo nur R6 C4, das letzte Feld in R6, und für Vivian das letzte Feld: allein auf dem Steg mit Enmei. Enmei ist die Mörderin!",
      place: { B: { row: 5, col: 3 }, V: { row: 8, col: 1 } },
    },
  ],
  solution: {
    A: { row: 2, col: 8 },
    B: { row: 5, col: 3 },
    C: { row: 3, col: 4 },
    D: { row: 1, col: 0 },
    E: { row: 6, col: 5 },
    F: { row: 4, col: 2 },
    G: { row: 7, col: 9 },
    H: { row: 0, col: 7 },
    V: { row: 8, col: 1 },
  },
};
