/**
 * Der Bayou: the bayou, the dock, the marshland, a house and its porch in
 * the swamps of Louisiana - and a murdered angler.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 51-52.png`,
 * bottom, English edition - the solver proves the solution is the only
 * one). There is no photo of the puzzle page, so the case is rebuilt from
 * the solution sheet. Vivienne is the victim; she is alone on the dock with
 * Farley, who killed her.
 *
 * Read from the book (the solved map and the steps):
 * - The map, nine by nine. The bayou R1 C1-C5, R2-R4 C1-C3 and R5 C1; the
 *   dock R1 C6, R2 C4-C6, R3 C4 and R4 C4; the house R4-R7 C7-C9; the porch
 *   R7 C6 and R8 C6-C9; the marshland the rest. Two boats (R1 C4-C5, R2
 *   C2-C3), three alligators, cypress trees, shrubs, two rocks in the
 *   water, a bed over R5-R6 C7, a chair in the house (R5 C9) and two
 *   rocking chairs on the porch (R7 C6, R8 C6).
 * - The solution, the culprit Farley, and the pronouns of Celeste ("this
 *   isolates her east of G") and of Etienne and Farley (men).
 *
 * Reconstructed from the solution steps (the clues are not printed on the
 * sheet): Dale sat on a chair; Etienne was in a boat; Farley was on the
 * dock, north of Vivienne; Beau beside a shrub; Genevieve in the marshland,
 * one row south of Beau; Hank one row south of Genevieve, in another area;
 * Antoinette with a man who was beside an alligator; Celeste east of
 * Genevieve. "B, G and H are in three consecutive rows" is read as the two
 * clues of Genevieve and Hank.
 *
 * Invented: the names but Farley, the pronouns of Antoinette, Beau, Dale,
 * Genevieve, Hank and Vivienne, the subtitle, and what the furniture of the
 * house is called (bookshelf, dressers, a small table - none of them can be
 * stood on). The rocks, trees, shrubs and alligators cannot be stood on
 * either; the boats, the bed and the chairs can, and so can the water.
 *
 * Suspected book error: step 2 says only R6 C3 and R7 C3 are beside a shrub
 * with two rows south of them, but R5 C6 (beside the shrub in R6 C6) is
 * one too. It fails later anyway: with Beau there, Genevieve and Hank would
 * be in R6 and R7, and Dale would have no chair left (R5 is Beau's, the
 * porch chairs in C6 are in his column).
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

/** Whether a man beside an alligator stood in the suspect's area. */
function withAManByAnAlligator(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      c.has(id, "man") &&
      there !== undefined &&
      c.beside(there, "alligator")
    );
  });
}

/** Whether the suspect stood east of Genevieve. */
function eastOfGenevieve(c: Context): boolean {
  const genevieve = c.cellOf("G");
  return genevieve !== undefined && c.cell.col > genevieve.col;
}

/** Whether the suspect stood north of Vivienne. */
function northOfVivienne(c: Context): boolean {
  const vivienne = c.cellOf("V");
  return vivienne !== undefined && c.cell.row < vivienne.row;
}

/** Whether the suspect stood exactly one row south of Beau. */
function rowSouthOfBeau(c: Context): boolean {
  const beau = c.cellOf("B");
  return beau !== undefined && c.cell.row === beau.row + 1;
}

/** Whether the suspect stood exactly one row south of Genevieve, in another area. */
function rowSouthOfGenevieveElsewhere(c: Context): boolean {
  const genevieve = c.cellOf("G");
  return (
    genevieve !== undefined &&
    c.cell.row === genevieve.row + 1 &&
    c.areaOf(c.cell) !== c.areaOf(genevieve)
  );
}

/** The case. */
export const THE_BAYOU: Level = {
  id: "the-bayou",
  name: "Der Bayou",
  series: { book: "worldTravel", number: 52 },
  story: "Im Sumpf lauern nicht nur die Alligatoren.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "Y",
      name: "Bayou",
      at: "im Bayou",
      ground: "water",
      tint: "#5f7f9a",
      label: { row: 3, col: 1 },
    },
    {
      key: "K",
      name: "Steg",
      at: "auf dem Steg",
      ground: "floor",
      tint: "#8a8a8f",
      label: { row: 1, col: 4 },
    },
    {
      key: "M",
      name: "Marschland",
      at: "im Marschland",
      ground: "grass",
      tint: "#7fa89c",
      label: { row: 8, col: 1 },
    },
    {
      key: "U",
      name: "Haus",
      at: "im Haus",
      ground: "floor",
      tint: "#b8acb8",
      label: { row: 6, col: 6 },
    },
    {
      key: "P",
      name: "Veranda",
      at: "auf der Veranda",
      ground: "floor",
      tint: "#a29aa6",
      label: { row: 7, col: 5 },
      labelEnd: true,
    },
  ],
  areaMap: [
    "YYYYYKMMM",
    "YYYKKKMMM",
    "YYYKMMMMM",
    "YYYKMMUUU",
    "YMMMMMUUU",
    "MMMMMMUUU",
    "MMMMMPUUU",
    "MMMMMPPPP",
    "MMMMMMMMM",
  ],
  thingMap: [
    "r.soo.ts.",
    ".oo......",
    ".a.......",
    "r...t.f..",
    "...ta.b.h",
    ".t.stsb.k",
    "as.t.hdd.",
    ".....h...",
    ".....s.s.",
  ],
  things: {
    a: "alligator",
    b: "bed",
    d: "dresser",
    f: "shelf",
    h: "chair",
    k: "table",
    o: "boat",
    r: "boulder",
    s: "shrub",
    t: "tree",
  },
  extraThings: {
    alligator: {
      name: "Alligator",
      emoji: "\u{1F40A}",
      standable: false,
      kinds: ["animal"],
    },
    dresser: {
      name: "Kommode",
      emoji: "\u{1F5C4}\u{FE0F}",
      standable: false,
      kinds: ["furniture"],
    },
  },
  pieces: [
    { at: { row: 0, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 6 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Antoinette",
      pronoun: "sie",
      clue: {
        text: "Sie war mit einem Mann zusammen, der neben einem Alligator war.",
        ...counting(withAManByAnAlligator),
      },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Beau",
      pronoun: "er",
      clue: { text: "Er war neben einem Strauch.", ...beside("shrub") },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Celeste",
      pronoun: "sie",
      clue: {
        text: "Sie war östlich von Genevieve.",
        ...about(["G"], eastOfGenevieve),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dale",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#4338ca",
      face: "\u{1F474}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Etienne",
      pronoun: "er",
      clue: { text: "Er war in einem Boot.", ...on("boat") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Farley",
      pronoun: "er",
      clue: {
        text: "Er war auf dem Steg, nördlich von Vivienne.",
        ...all(inArea("K"), about(["V"], northOfVivienne)),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Genevieve",
      pronoun: "sie",
      clue: {
        text: "Sie war im Marschland, genau eine Zeile südlich von Beau.",
        ...all(inArea("M"), about(["B"], rowSouthOfBeau)),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "H",
      name: "Hank",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Zeile südlich von Genevieve, aber in einem anderen Bereich.",
        ...about(["G"], rowSouthOfGenevieveElsewhere),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "V",
      name: "Vivienne",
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
      text: "Dale sitzt auf einem Stuhl: in R5 C9, R7 C6 oder R8 C6. Sperre das Feld, in dem sich die Linien kreuzen: R5 C6.",
      cross: [{ row: 4, col: 5 }],
    },
    {
      text: "Beau, Genevieve und Hank sind in drei aufeinanderfolgenden Zeilen, in dieser Reihenfolge von Nord nach Süd. Wo passt diese Kette hin? Etienne (in einem Boot) und Farley (auf dem Steg) belegen zwei Zeilen in R1-R4. Beau, Genevieve und Hank passen nicht mit ihnen zusammen in R1-R4 - das wären fünf Personen in vier Zeilen. Also kann Beau nicht in R1 oder R2 neben einem der Sträucher in R1 sein. Es bleiben nur zwei Felder neben einem Strauch mit zwei Zeilen südlich davon: R6 C3 und R7 C3. So oder so kann Dale nicht in R7 oder R8 sein und muss auf dem Stuhl in R5 C9 sitzen.",
      place: { D: { row: 4, col: 8 } },
    },
    {
      text: "Genevieve ist im Marschland (in R7 oder R8, eine Zeile südlich von Beau), und Hank ist in einem anderen Bereich eine Zeile südlich von Genevieve. Dieser andere Bereich muss die Veranda sein, also ist Genevieve in R7 und Hank auf der Veranda in R8. Das isoliert Beau in R6 C3 und Genevieve in R7 C5.",
      place: { B: { row: 5, col: 2 }, G: { row: 6, col: 4 } },
    },
    {
      text: "Antoinette ist mit einem Mann zusammen, der neben einem Alligator ist. Wer kann das sein? Alle Männer außer Etienne und Farley stehen schon fest, und Farley ist auf dem Steg - also kann es nur Etienne sein. Das isoliert Etienne im Boot in R2 C2.",
      place: { E: { row: 1, col: 1 } },
    },
    {
      text: "Farley, auf dem Steg, ist in R1 C6, R3 C4 oder R4 C4. Sperre das Feld, in dem sich die Linien kreuzen: R1 C4. Das isoliert Antoinette auf dem letzten Feld im Bayou.",
      place: { A: { row: 2, col: 0 } },
      cross: [{ row: 0, col: 3 }],
    },
    {
      text: "Wer kann in R9 sein? Nicht Farley (auf dem Steg), nicht Hank (in R8) und nicht Vivienne, die allein mit dem Mörder ist - im Marschland sind schon zu viele. Es muss Celeste sein; das isoliert sie östlich von Genevieve in R9 C7.",
      place: { C: { row: 8, col: 6 } },
    },
    {
      text: "Vivienne ist nicht in R5-R9, also kann Farley, nördlich von ihr, nicht in R4 sein und muss in R1 C6 sein. Das isoliert Hank auf dem letzten Feld der Veranda, dann Vivienne - allein auf dem Steg mit Farley. Farley ist der Mörder!",
      place: {
        F: { row: 0, col: 5 },
        H: { row: 7, col: 7 },
        V: { row: 3, col: 3 },
      },
    },
  ],
  solution: {
    A: { row: 2, col: 0 },
    B: { row: 5, col: 2 },
    C: { row: 8, col: 6 },
    D: { row: 4, col: 8 },
    E: { row: 1, col: 1 },
    F: { row: 0, col: 5 },
    G: { row: 6, col: 4 },
    H: { row: 7, col: 7 },
    V: { row: 3, col: 3 },
  },
};
