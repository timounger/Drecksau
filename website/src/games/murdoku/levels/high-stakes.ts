/**
 * Hoher Einsatz: a casino over two floors - blackjack, poker, roulette and
 * the washroom downstairs, the dealer's seat and a private table upstairs -
 * and a murdered player.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 78.png`,
 * English edition "High Stakes" - the puzzle page itself is missing). The
 * solver proves the solution is the only one. Victoria is the victim; whoever
 * was alone with her killed her.
 *
 * **Every floor is a grid of its own**: the 1st floor seven by seven, the 2nd
 * floor three by three, one person per row and column of each floor. The
 * engine knows one grid only, so the floors are laid out corner to corner
 * along the diagonal of a ten by ten map: the 1st floor in rows and columns
 * 1-7, the 2nd floor in 8-10. Then one person per row and column of the map
 * is the same as one per row and column of each floor. The hints name the
 * fields as the book does, counted within each floor. Clues about
 * neighbouring rows, columns and corners stay within one floor.
 *
 * **Read from the book:** both maps (the six areas, the tables, chairs, the
 * two plants and the carpets), the solved grid, the culprit Hudson and the
 * solution steps. Chairs can be stood on; tables and plants cannot. The two
 * grey blocks in the washroom are tables, as the steps call them.
 *
 * **Reconstructed from the solution steps** (the clue cards are not on the
 * sheet):
 * - Abigail "in the Dealer's Seat" (step 1).
 * - Brandon "in a corner" - of his floor (steps 1-3).
 * - Carter "the only man in a chair" (steps 1, 5, 6: "C is the only man in
 *   a chair").
 * - Daisy "in a column with a plant" (steps 1, 2).
 * - Ethan "in the last column" - of his floor (steps 1, 2).
 * - Fiona "one column west of someone who was beside a plant" (steps 1, 2).
 * - Grace "directly south of a table" (steps 1, 2, 4).
 * - Hudson "a woman was two rows north and one column west of him" (steps 1,
 *   2, 4, 6).
 * - Isabella "on a carpet" (steps 1, 2).
 * - The general clue (step 1: of the two others on the 2nd floor "one is the
 *   murderer and the other is V") as the rule "the murder happened on the
 *   2nd floor".
 * - Who is a woman: Abigail (step 1 counts her as the woman north-west of
 *   Hudson), Daisy, Fiona, Grace and Isabella (step 2: "none of the women"),
 *   and Victoria (she sits in a chair, and Carter is the only man in one);
 *   Brandon, Carter, Ethan and Hudson are men ("his", "him", "he").
 * - What is under the pawns: a chair under Carter (R1 C6), the dealer's chair
 *   under Abigail and a chair under Victoria (both drawn half visible),
 *   a chair under Fiona (R4 C3, its foot shows); plain floor under Daisy
 *   (R3 C4), Brandon, Ethan and Grace.
 *
 * **Invented:** every name but Hudson (placeholders with the right initials),
 * the German title (a translation) and the story.
 *
 * **Book errors:** step 6 says "R3 C4 can only be occupied by F, and the
 * person one column east of her must be D" - the map (and the clues) put
 * Fiona in R4 C3 and Daisy in R3 C4.
 */
import {
  all,
  counting,
  inArea,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The first row and column of the 2nd floor on the combined map. */
const UPSTAIRS = 7;

/** The size of the 1st floor. */
const DOWNSTAIRS_SIZE = 7;

/** The size of the 2nd floor. */
const UPSTAIRS_SIZE = 3;

/** Whether a field lies on the 2nd floor. */
function upstairs(cell: Cell): boolean {
  return cell.row >= UPSTAIRS;
}

/** The first row and column of the floor a field is on, and its size. */
function floorOf(cell: Cell): {
  readonly start: number;
  readonly size: number;
} {
  return upstairs(cell)
    ? { start: UPSTAIRS, size: UPSTAIRS_SIZE }
    : { start: 0, size: DOWNSTAIRS_SIZE };
}

/** Whether two fields lie on the same floor. */
function sameFloor(one: Cell, other: Cell): boolean {
  return upstairs(one) === upstairs(other);
}

/** Whether the suspect stood in a corner of the floor. */
function inCorner(c: Context): boolean {
  const { start, size } = floorOf(c.cell);
  const edges = [start, start + size - 1];
  return edges.includes(c.cell.row) && edges.includes(c.cell.col);
}

/** Whether the suspect stood in the last (easternmost) column of the floor. */
function lastColumn(c: Context): boolean {
  const { start, size } = floorOf(c.cell);
  return c.cell.col === start + size - 1;
}

/** Whether a plant stands in the suspect's column. */
function columnWithPlant(c: Context): boolean {
  return Array.from({ length: c.rows }, (_, row) => ({
    row,
    col: c.cell.col,
  })).some((cell) => c.inside(cell) && c.is(cell, "plant"));
}

/** Whether the field right north of the suspect holds a table. */
function southOfTable(c: Context): boolean {
  const north = { row: c.cell.row - 1, col: c.cell.col };
  return c.inside(north) && sameFloor(north, c.cell) && c.is(north, "table");
}

/** Whether somebody one column east, on the same floor, stood beside a plant. */
function westOfSomeoneBesidePlant(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      there !== undefined &&
      sameFloor(there, c.cell) &&
      there.col === c.cell.col + 1 &&
      c.beside(there, "plant")
    );
  });
}

/** Whether a woman stood two rows north and one column west of the suspect. */
function womanNorthWest(c: Context): boolean {
  const cell = { row: c.cell.row - 2, col: c.cell.col - 1 };
  const there = c.inside(cell) ? c.personAt(cell) : null;
  return there !== null && sameFloor(cell, c.cell) && c.has(there, "woman");
}

/** Whether no other man sat on a chair. */
function onlyManOnAChair(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      id === c.self ||
      !c.has(id, "man") ||
      there === undefined ||
      !c.is(there, "chair")
    );
  });
}

/** The case. */
export const HIGH_STAKES: Level = {
  id: "high-stakes-casino",
  name: "Hoher Einsatz",
  series: { book: "worldTravel", number: 78 },
  story:
    "Im Kasino wird um hohe Summen gespielt - und am privaten Tisch im 2. Stock geht es um mehr als nur Geld.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "j",
      name: "Blackjack",
      at: "am Blackjack",
      ground: "floor",
      tint: "#eadfc4",
      label: { row: 3, col: 0 },
    },
    {
      key: "p",
      name: "Poker",
      at: "beim Poker",
      ground: "floor",
      tint: "#eadfc4",
      label: { row: 3, col: 5 },
    },
    {
      key: "r",
      name: "Roulette",
      at: "beim Roulette",
      ground: "floor",
      tint: "#eadfc4",
      label: { row: 6, col: 1 },
    },
    {
      key: "w",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "stone",
      tint: "#e7e8dd",
      label: { row: 6, col: 5 },
    },
    {
      key: "s",
      name: "Platz des Croupiers",
      at: "am Platz des Croupiers",
      ground: "floor",
      tint: "#e8b4b8",
      label: { row: 7, col: 8 },
    },
    {
      key: "t",
      name: "Privater Tisch",
      at: "am privaten Tisch",
      ground: "floor",
      tint: "#e8b4b8",
      label: { row: 9, col: 7 },
    },
  ],
  areaMap: [
    "jjjjppp...",
    "jjjjppp...",
    "jjjjppp...",
    "jjjjppp...",
    "rrrrwww...",
    "rrrrwww...",
    "rrrrwww...",
    ".......tss",
    ".......ttt",
    ".......ttt",
  ],
  groundMap: [
    "..........",
    ".cc.......",
    "..........",
    "..........",
    ".cc.......",
    "..........",
    "..........",
    "..........",
    "..........",
    ".......ccc",
  ],
  grounds: { ".": "floor", c: "carpet" },
  thingMap: [
    ".....h....",
    "..h.hth...",
    "htt.hth...",
    ".hhp.th...",
    "....t.....",
    "httt..t...",
    ".hh.h.....",
    "........hp",
    ".......htt",
    "........h.",
  ],
  things: { h: "chair", p: "plant", t: "table" },
  pieces: [
    { at: { row: 2, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 5 }, rows: 3, cols: 1 },
    { at: { row: 5, col: 1 }, rows: 1, cols: 3 },
    { at: { row: 8, col: 8 }, rows: 1, cols: 2 },
  ],
  // The rugs, as the page draws them.
  carpets: [
    [
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
    [
      { row: 4, col: 1 },
      { row: 4, col: 2 },
    ],
    [
      { row: 9, col: 7 },
      { row: 9, col: 8 },
      { row: 9, col: 9 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Abigail",
      pronoun: "sie",
      clue: { text: "Sie war am Platz des Croupiers.", ...inArea("s") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Brandon",
      pronoun: "er",
      clue: { text: "Er war in einer Ecke.", ...own(inCorner) },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Carter",
      pronoun: "er",
      clue: {
        text: "Er war der einzige Mann auf einem Stuhl.",
        ...all(on("chair"), counting(onlyManOnAChair)),
      },
      colour: "#0e7490",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Daisy",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Spalte mit einer Pflanze.",
        ...own(columnWithPlant),
      },
      colour: "#3b82f6",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "E",
      name: "Ethan",
      pronoun: "er",
      clue: { text: "Er war in der letzten Spalte.", ...own(lastColumn) },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Spalte westlich von einer Person, die neben einer Pflanze war.",
        ...counting(westOfSomeoneBesidePlant),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "G",
      name: "Grace",
      pronoun: "sie",
      clue: {
        text: "Sie war direkt südlich von einem Tisch.",
        ...own(southOfTable),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hudson",
      pronoun: "er",
      clue: {
        text: "Eine Frau war zwei Reihen nördlich und eine Spalte westlich von ihm.",
        ...counting(womanNorthWest),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "I",
      name: "Isabella",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Teppich.", ...onGround("carpet") },
      colour: "#6b8f5e",
      face: "\u{1F469}\u{1F3FE}",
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
  rules: [
    {
      text: "Der Mord geschah im 2. Stock.",
      unary: (suspect, c): boolean => suspect.id !== "V" || upstairs(c.cell),
    },
  ],
  hints: [
    {
      text: "Abigail ist sofort isoliert: am Platz des Croupiers im 2. Stock, in R1 C2. Damit bleiben für die beiden anderen Personen im 2. Stock R2 C1 und R3 C3. Laut der allgemeinen Regel ist eine von ihnen der Mörder und die andere Victoria. Wer der Mörder ist, lässt sich noch nicht sagen, denn jeder Verdächtige könnte auf einem dieser Felder sein: Brandon in der Ecke R3 C3, Carter auf dem Stuhl in R2 C1, Daisy in R3 C3 (in einer Spalte mit einer Pflanze), Ethan in R3 C3 (letzte Spalte), Fiona in R2 C1 (eine Spalte westlich von Abigail, die neben einer Pflanze ist), Grace in R3 C3 (direkt südlich eines Tisches), Hudson in R3 C3 (mit Abigail zwei Reihen nördlich und eine Spalte westlich) und Isabella auf dem Teppich in R3 C3. Schauen wir also in den 1. Stock.",
      place: { A: { row: 7, col: 8 } },
    },
    {
      text: "Wer kann im 1. Stock in C6 sein? Nicht Brandon (C1 und C7 sind seine einzigen Spalten in diesem Stock), nicht Daisy (die einzige Pflanze hier steht in C4), nicht Ethan (nur C7), nicht Fiona (nur neben R3 C4 und R4 C3 kann jemand neben einer Pflanze sein, also bleiben ihr nur C2 und C3), nicht Grace (kein freies Feld liegt direkt südlich eines Tisches) und nicht Isabella (nur C2 und C3 haben Teppiche). Es bleiben Carter und Hudson. Hudson müsste in R5 oder R6 sein, mit einer Frau in R3 C5 oder R4 C5 - doch keine Frau kann dort sein (falsche Spalte für Daisy, Fiona und Isabella, kein Tisch für Grace in R2 C5 oder R3 C5). Also ist Carter in C6, isoliert in R1 C6.",
      place: { C: { row: 0, col: 5 } },
    },
    {
      text: "Wer kann in C1 sein? Daisy, Ethan, Fiona und Isabella scheiden wegen ihrer Spalten aus, Grace ebenso (in dieser Spalte gibt es keinen Tisch), und Hudson nicht, weil eine Frau eine Spalte westlich von ihm sein muss. Es bleibt nur Brandon, isoliert in der Ecke R7 C1.",
      place: { B: { row: 6, col: 0 } },
    },
    {
      text: "R6 C5 ist das letzte freie Feld in R6; dort muss jemand sein. Hudson nicht, denn zwei Reihen nördlich und eine Spalte westlich steht eine Pflanze. Also nur Grace.",
      place: { G: { row: 5, col: 4 } },
    },
    {
      text: "Wer kann in C7 sein? Nur Ethan, auf dem einzigen Feld ohne Stuhl (laut Carters Hinweis): R5 C7.",
      place: { E: { row: 4, col: 6 } },
    },
    {
      text: "Nur Fiona und Isabella können in C2 sein. Wäre Fiona dort, müsste jemand in R4 C3 neben der Pflanze sein, doch das kann niemand der Übrigen (Hudson nicht, selbst mit einer Frau zwei Reihen nördlich und eine Spalte westlich, denn Carter ist der einzige Mann auf einem Stuhl). Also ist Isabella in C2, auf dem Teppich in R2 C2. Damit bleiben im 1. Stock die letzten zwei Felder R3 C4 und R4 C3. R4 C3 kann nur Fiona belegen, und die Person eine Spalte östlich von ihr muss Daisy sein, neben der Pflanze in ihrer Spalte.",
      place: {
        I: { row: 1, col: 1 },
        F: { row: 3, col: 2 },
        D: { row: 2, col: 3 },
      },
    },
    {
      text: "Durch Ausschluss ist Hudson im 2. Stock, isoliert am privaten Tisch in R3 C3. Das isoliert Victoria in R2 C1. Hudson ist der Mörder!",
      place: { H: { row: 9, col: 9 }, V: { row: 8, col: 7 } },
    },
  ],
  solution: {
    A: { row: 7, col: 8 },
    B: { row: 6, col: 0 },
    C: { row: 0, col: 5 },
    D: { row: 2, col: 3 },
    E: { row: 4, col: 6 },
    F: { row: 3, col: 2 },
    G: { row: 5, col: 4 },
    H: { row: 9, col: 9 },
    I: { row: 1, col: 1 },
    V: { row: 8, col: 7 },
  },
};
