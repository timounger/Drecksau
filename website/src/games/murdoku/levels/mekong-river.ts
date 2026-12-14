/**
 * Der Mekong: a gazebo, a stilt house, the north shore, the river and the
 * south shore of the Mekong - and a murdered boatman.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, book "Murdoku 3 - Auf
 * Weltreise", case 57. Only the solution sheet is there
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 57-58.png`,
 * top, English edition); the puzzle page is missing. The solver proves the
 * solution is the only one. Vinh is the victim, alone in the river with Èn,
 * who killed him.
 *
 * Read from the book (the solution sheet):
 * - The map, nine by nine: the gazebo (R3-R4 C1-C2), the house (R1-R3 C5-C9
 *   and R4 C6-C9), the north shore, the river (R6 C2-C4, R6 C7-C9, R7
 *   C3-C9, R8 C5-C7) and the south shore. The palms, the potted plants, the
 *   TV, the armchair (here a chair), the chair under F, the two rugs and the
 *   table (each over two fields) are drawn on it.
 * - The solution, the culprit's name Èn and the solution steps (the hints).
 *
 * Reconstructed from the solution steps:
 * - Anh was east of Giang ("A is east of G", "the last available square
 *   east of G").
 * - Bao was in the house, not beside the TV, and somebody else was beside
 *   it ("Someone is beside the TV, per B's clue", "the only available square
 *   in that area that isn't beside the TV").
 * - Châu was in the gazebo; Dũng was in column 1 ("Because D is in C1").
 * - Èn: somebody in the same area was northwest of him ("the others do not
 *   have anyone in the same area to the northwest").
 * - Fah was on the north shore, and somebody stood on a rug ("per F's
 *   clue", "the last square available in the North Shore").
 * - Giang was in row 2 (step 2 already knows "G, who is in R2").
 * - Hùng was beside a tree and east of Fah.
 * - The general rule: somebody sat on a chair ("per the general clue ...
 *   the last available chair").
 *
 * Invented:
 * - The names Anh, Bao, Châu, Dũng, Fah, Giang, Hùng and Vinh (only Èn is
 *   named in the book), their pronouns, the German title and the story line.
 * - The exact wording of every clue; the book's own sentences are unknown.
 * - The gazebo's object in R3 C2 is taken for a table (the steps leave only
 *   R4 C2 there for Châu). Whether the field R6 C1 (palm, cut off by D's
 *   pawn) belongs to the north or the south shore is not legible; it is
 *   counted to the north shore - the solution does not depend on it.
 */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  not,
  row,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stood east of Giang. */
function eastOfGiang(c: Context): boolean {
  const giang = c.cellOf("G");
  return giang !== undefined && c.cell.col > giang.col;
}

/** Whether the suspect stood east of Fah. */
function eastOfFah(c: Context): boolean {
  const fah = c.cellOf("F");
  return fah !== undefined && c.cell.col > fah.col;
}

/** Whether somebody other than the suspect stood beside the TV. */
function someoneElseBesideTheTv(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return id !== c.self && there !== undefined && c.beside(there, "tv");
  });
}

/** Whether somebody stood on a rug. */
function someoneOnARug(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "rug");
  });
}

/** Whether somebody in the suspect's area stood northwest of the suspect. */
function someoneNorthwestInTheArea(c: Context): boolean {
  const area = c.areaOf(c.cell);
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      there !== undefined &&
      c.areaOf(there) === area &&
      there.row < c.cell.row &&
      there.col < c.cell.col
    );
  });
}

/** Whether somebody sat on a chair. */
function someoneOnAChair(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "chair");
  });
}

/** The case. */
export const MEKONG_RIVER: Level = {
  id: "mekong-river",
  name: "Der Mekong",
  series: { book: "worldTravel", number: 57 },
  story: "Auf dem großen Fluss treibt nicht nur Treibholz.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "G",
      name: "Pavillon",
      at: "im Pavillon",
      ground: "floor",
      tint: "#d8b4e2",
      label: { row: 3, col: 0 },
    },
    {
      key: "H",
      name: "Haus",
      at: "im Haus",
      ground: "floor",
      tint: "#f5e6c4",
      label: { row: 3, col: 6 },
    },
    {
      key: "N",
      name: "Nordufer",
      at: "am Nordufer",
      ground: "grass",
      tint: "#9fd3c0",
      label: { row: 4, col: 2 },
    },
    {
      key: "R",
      name: "Fluss",
      at: "im Fluss",
      ground: "water",
      tint: "#8ccfc4",
      label: { row: 6, col: 3 },
    },
    {
      key: "S",
      name: "Südufer",
      at: "am Südufer",
      ground: "grass",
      tint: "#a8dcc8",
      label: { row: 8, col: 2 },
    },
  ],
  areaMap: [
    "NNNNHHHHH",
    "NNNNHHHHH",
    "GGNNHHHHH",
    "GGNNNHHHH",
    "NNNNNNNNN",
    "NRRRNNRRR",
    "SSRRRRRRR",
    "SSSSRRRSS",
    "SSSSSSSSS",
  ],
  thingMap: [
    "t...p...v",
    "..tr.k.rc",
    ".k.r.k.rp",
    "..t......",
    "....c....",
    "t....t...",
    ".........",
    "t.t......",
    ".......t.",
  ],
  things: {
    c: "chair",
    k: "table",
    p: "plant",
    r: "rug",
    t: "palm",
    v: "tv",
  },
  pieces: [
    { at: { row: 1, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 5 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 7 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Anh",
      pronoun: "sie",
      clue: {
        text: "Sie war östlich von Giang.",
        ...about(["G"], eastOfGiang),
      },
      colour: "#c2410c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bao",
      pronoun: "er",
      clue: {
        text: "Er war im Haus, aber nicht neben dem Fernseher. Jemand anderes war neben dem Fernseher.",
        ...all(
          inArea("H"),
          not(beside("tv")),
          counting(someoneElseBesideTheTv),
        ),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Châu",
      pronoun: "sie",
      clue: { text: "Sie war im Pavillon.", ...inArea("G") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Dũng",
      pronoun: "er",
      clue: { text: "Er war in Spalte 1.", ...column(1) },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Èn",
      pronoun: "er",
      clue: {
        text: "Jemand in seinem Bereich war nordwestlich von ihm.",
        ...counting(someoneNorthwestInTheArea),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B2}",
    },
    {
      id: "F",
      name: "Fah",
      pronoun: "sie",
      clue: {
        text: "Sie war am Nordufer. Jemand stand auf einem Teppich.",
        ...all(inArea("N"), counting(someoneOnARug)),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Giang",
      pronoun: "sie",
      clue: { text: "Sie war in Zeile 2.", ...row(2) },
      colour: "#ea580c",
      face: "\u{1F467}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hùng",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Baum, östlich von Fah.",
        ...all(beside("tree"), about(["F"], eastOfFah)),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vinh",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
  ],
  rules: [
    {
      text: "Jemand saß auf einem Stuhl.",
      check: someoneOnAChair,
    },
  ],
  hints: [
    {
      text: "Weil Dũng in C1 ist, bleibt für Châu im Pavillon nur ein Feld: R4 C2.",
      place: { C: { row: 3, col: 1 } },
    },
    {
      text: "Laut Bao ist jemand neben dem Fernseher, in R1 C8 oder R2 C9. Wäre es R2 C9, müsste es Giang sein, die in R2 ist - aber Anh ist östlich von Giang, also kann Giang nicht in C9 sein. Damit steht jemand neben dem Fernseher in R1 C8, und laut der allgemeinen Regel sitzt jemand auf dem letzten freien Stuhl, in R5 C5.",
    },
    {
      text: "Das isoliert Bao im Haus in R3 C7 (das einzige freie Feld dort, das nicht neben dem Fernseher und nicht in R2, Giangs Zeile, liegt). Das isoliert laut Fah jemanden auf dem letzten freien Teppichfeld, R2 C4. Weil dieses Feld in R2 liegt, muss Giang dort auf dem Teppich stehen.",
      place: { B: { row: 2, col: 6 }, G: { row: 1, col: 3 } },
    },
    {
      text: "Das isoliert Fah auf dem letzten freien Feld am Nordufer (auf dem Stuhl), und damit Hùng auf dem letzten Feld neben einem Baum östlich von Fah.",
      place: { F: { row: 4, col: 4 }, H: { row: 8, col: 8 } },
    },
    {
      text: "Das isoliert Dũng auf dem letzten Feld in C1.",
      place: { D: { row: 6, col: 0 } },
    },
    {
      text: "Für die letzten drei Personen bleiben drei Felder: R1 C8, R6 C3 und R8 C6. Èn kann nur in R8 C6 sein - auf den anderen Feldern ist niemand im selben Bereich nordwestlich. Das isoliert Anh in R1 C8, dem letzten freien Feld östlich von Giang, und Vinh allein im Fluss mit Èn. Èn ist der Mörder!",
      place: {
        E: { row: 7, col: 5 },
        A: { row: 0, col: 7 },
        V: { row: 5, col: 2 },
      },
    },
  ],
  solution: {
    A: { row: 0, col: 7 },
    B: { row: 2, col: 6 },
    C: { row: 3, col: 1 },
    D: { row: 6, col: 0 },
    E: { row: 7, col: 5 },
    F: { row: 4, col: 4 },
    G: { row: 1, col: 3 },
    H: { row: 8, col: 8 },
    V: { row: 5, col: 2 },
  },
};
