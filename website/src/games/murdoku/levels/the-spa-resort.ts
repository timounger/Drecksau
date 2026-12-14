/**
 * Das Wellnesshotel: three saunas, two spas, a massage room, the lockers,
 * the reception and the courtyard of a spa resort in Finland - and a
 * murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from its solution
 * sheet `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 74.png`
 * (the solver proves the solution is the only one). There is no picture of
 * the puzzle page, so only this is read off the book:
 * - the map (areas, chairs, trees, tables, shelves, the carpet in the
 *   courtyard and the one in the reception, the off-map fields), the
 *   solved grid and the culprit;
 * - the name Essi ("Essi is the murderer!");
 * - who is a man and who a woman: men stand in odd columns, women in even
 *   ones (step 1), so C, D, G, H, K and V are men, A, B, E, F, I and J women.
 *
 * Reconstructed from the (English) solution steps:
 * - the general clue (no two men and no two women in neighbouring columns,
 *   step 1);
 * - Amber's clue "in a spa" (step 6: "the last even-column Spa square");
 * - Birgitta's clue "the only person beside a tree" (steps 2 and 3);
 * - Christer's clue "alone in an area with a table" (step 2);
 * - Daniel's clue "the only man on a carpet" (step 2: "per D's clue, G is
 *   not on a carpet"; step 6: R7 C2 cannot be his, being off the carpet);
 * - Essi's clue "not in a corner of an area" (steps 3 and 6);
 * - Fanni's clue "beside a chair" (step 3);
 * - Gunnar's clue "in column 9" (step 1: "Since G is in C9");
 * - Heikki's clue "in a sauna, not in front of a door" (step 4);
 * - Iida's clue "in a sauna" (step 4);
 * - Jenni's clue "in an area with exactly two others: a man and a woman
 *   sitting on a chair" (step 3: "an area that can fit three people in it,
 *   one of whom is a woman sitting in a chair" and "the man in the Courtyard
 *   with B and J"). The man is read from the second phrase; without him a
 *   second solution appears, with Essi on a chair in the courtyard. The
 *   book's errata adds that the woman is the only one there on a chair and
 *   that Jenni herself was not on one;
 * - Kalle's clue "the only person sitting on a chair in a sauna" (steps 3
 *   and 4: no woman and not Heikki or Iida in a sauna chair).
 *
 * Invented: every name but Essi (placeholders with the right initials, and
 * Finnish after Essi and the saunas), the German title, the story, and the
 * kinds of a few objects: the teal boxes in the courtyard and the massage
 * room are tables; the long block on legs in the reception (R11 C6 to C8)
 * is a table over three fields, and the flat one without legs below it (R12
 * C6 to C8) is a carpet over three fields that can be stood on (the book
 * uses no special desk object); the two lockers in the locker room are
 * shelves; the white ledge in Spa B (under Amber) is plain floor.
 * The field under each pawn is read from the steps: Birgitta and Kalle sit
 * on chairs, the other hidden fields are empty.
 *
 * The map is twelve by twelve with off-map fields in the south-west and
 * south-east corners. Chairs and the water of the two spas can be stood on;
 * trees, tables and shelves cannot. "Beside" counts only
 * fields of the same area, so a door does not join two areas.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  all,
  beside,
  column,
  counting,
  inArea,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The keys of the three saunas. */
const SAUNAS: readonly string[] = ["A", "B", "C"];

/** The sauna fields right in front of a door. */
const IN_FRONT_OF_A_DOOR: readonly Cell[] = [
  { row: 1, col: 1 },
  { row: 2, col: 10 },
  { row: 2, col: 11 },
  { row: 8, col: 2 },
];

/** Whether a field lies in a corner of its area. */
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

/** Whether nobody but the owner stands where the test holds. */
function nobodyBut(
  c: Context,
  owner: string,
  test: (id: string, cell: Cell) => boolean,
): boolean {
  return c
    .people()
    .filter((id) => id !== owner)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !test(id, there);
    });
}

/** Whether nobody but Birgitta stood beside a tree. */
function onlyBirgittaBesideATree(c: Context): boolean {
  return nobodyBut(c, "B", (_id, cell) => c.beside(cell, "tree"));
}

/** Whether no man but Daniel stood on the carpet. */
function onlyDanielOnCarpet(c: Context): boolean {
  return nobodyBut(
    c,
    "D",
    (id, cell) => c.has(id, "man") && c.groundAt(cell) === "carpet",
  );
}

/** Whether nobody but Kalle sat on a chair in a sauna. */
function onlyKalleOnASaunaChair(c: Context): boolean {
  return nobodyBut(
    c,
    "K",
    (_id, cell) => c.is(cell, "chair") && SAUNAS.includes(c.areaOf(cell) ?? ""),
  );
}

/** How many people stand in the area of somebody placed, or 0 while not. */
function crowdAround(c: Context, id: string): number {
  const there = c.cellOf(id);
  return there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
}

/**
 * For the solver only: whether the clues about counts of people can still
 * hold - none of them can be mended by placing more people.
 */
function stillPossible(c: Context): boolean {
  return (
    onlyBirgittaBesideATree(c) &&
    onlyDanielOnCarpet(c) &&
    onlyKalleOnASaunaChair(c) &&
    parityHolds(c) &&
    crowdAround(c, "C") <= 1 &&
    crowdAround(c, "J") <= 3 &&
    crowdAround(c, "V") <= 2
  );
}

/** Whether the suspect's area has a table in it. */
function areaWithTable(c: Context): boolean {
  return c.cellsOf(c.areaOf(c.cell) ?? "").some((cell) => c.is(cell, "table"));
}

/** Whether the suspect was alone in the area. */
function aloneHere(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** Whether the suspect stood in a sauna, not in front of its door. */
function inSaunaAwayFromDoor(c: Context): boolean {
  return (
    SAUNAS.includes(c.areaOf(c.cell) ?? "") &&
    !IN_FRONT_OF_A_DOOR.some(
      (cell) => cell.row === c.cell.row && cell.col === c.cell.col,
    )
  );
}

/**
 * Whether the suspect's area held exactly three people: the suspect, a man
 * and a woman sitting on a chair.
 */
function withManAndSeatedWoman(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  const seated = (id: string): boolean => {
    const there = c.cellOf(id);
    return c.has(id, "woman") && there !== undefined && c.is(there, "chair");
  };
  // The book's errata: Jenni herself did not sit on a chair.
  return (
    !c.is(c.cell, "chair") &&
    others.length === 2 &&
    others.some((id) => c.has(id, "man")) &&
    others.some(seated)
  );
}

/** Whether no two people of the same sex stand in neighbouring columns. */
function sexesAlternate(c: Context): boolean {
  const placed = c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined ? [] : [{ id, col: there.col }];
  });
  return placed.every((one) =>
    placed.every(
      (other) =>
        Math.abs(one.col - other.col) !== 1 ||
        c.has(one.id, "man") !== c.has(other.id, "man"),
    ),
  );
}

/**
 * For the solver only: with every column taken, alternating sexes means all
 * men stand in columns of one parity and all women in the other.
 */
function parityHolds(c: Context): boolean {
  const parities = c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined
      ? []
      : [(there.col + (c.has(id, "man") ? 0 : 1)) % 2];
  });
  return parities.every((one) => one === parities[0]);
}

/** The case. */
export const THE_SPA_RESORT: Level = {
  id: "the-spa-resort",
  name: "Das Wellnesshotel",
  series: { book: "worldTravel", number: 74 },
  story: "Nach der Sauna ist vor dem Mord.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "A",
      name: "Sauna A",
      at: "in Sauna A",
      ground: "floor",
      tint: "#c9a9b8",
      label: { row: 2, col: 0 },
    },
    {
      key: "B",
      name: "Sauna B",
      at: "in Sauna B",
      ground: "floor",
      tint: "#c4b2d1",
      label: { row: 1, col: 9 },
    },
    {
      key: "C",
      name: "Sauna C",
      at: "in Sauna C",
      ground: "floor",
      tint: "#b9a6bf",
      label: { row: 9, col: 1 },
    },
    {
      key: "H",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "floor",
      tint: "#e4f0f6",
      label: { row: 7, col: 0 },
    },
    {
      key: "P",
      name: "Spa A",
      at: "in Spa A",
      ground: "water",
      tint: "#cfd0ea",
      label: { row: 4, col: 5 },
    },
    {
      key: "Q",
      name: "Spa B",
      at: "in Spa B",
      ground: "water",
      tint: "#a9d4ef",
      label: { row: 7, col: 10 },
    },
    {
      key: "M",
      name: "Massage",
      at: "im Massageraum",
      ground: "floor",
      tint: "#d8b4c0",
      label: { row: 8, col: 5 },
    },
    {
      key: "L",
      name: "Umkleide",
      at: "in der Umkleide",
      ground: "floor",
      tint: "#b9dbe8",
      label: { row: 10, col: 9 },
    },
    {
      key: "R",
      name: "Empfang",
      at: "am Empfang",
      ground: "floor",
      tint: "#c9cde6",
      label: { row: 11, col: 5 },
    },
  ],
  areaMap: [
    "AAHHHHHHHBBB",
    "AAHHHHHHHBBB",
    "AAHHPPPPHHBB",
    "HHHHPPPPHHHH",
    "HHHHPPPPHHHH",
    "HHHHHHHHHHHH",
    "HHHHHHHHHHQQ",
    "HHHHRMMMRQQQ",
    ".CCCRMMMRLL.",
    ".CCCRRRRRLL.",
    "...RRRRRRLL.",
    "...RRRRRRR..",
  ],
  groundMap: [
    "ffffffffffff",
    "ffkkkkkkkfff",
    "fffkwwwwkfff",
    "fffkwwwwkfkk",
    "fffkwwwwkfkf",
    "ffkkkkkkkkkf",
    "ffkfkfffkfww",
    "ffkfkfffkfww",
    "ffffkfffkfff",
    "ffffffffffff",
    "ffffffffffff",
    "fffffkkkffff",
  ],
  grounds: { f: "floor", k: "carpet", w: "water" },
  thingMap: [
    ".h..thhhTh.h",
    "..........hh",
    "hhh......h..",
    ".t.......h..",
    "..h......T.t",
    "t...........",
    ".........h..",
    "......T.....",
    ".h.h......s.",
    ".hhh......s.",
    ".....TTT....",
    "...h........",
  ],
  things: {
    T: "table",
    h: "chair",
    s: "shelf",
    t: "tree",
  },
  pieces: [{ at: { row: 10, col: 5 }, rows: 1, cols: 3 }],
  carpets: [
    [
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
      { row: 1, col: 5 },
      { row: 1, col: 6 },
      { row: 1, col: 7 },
      { row: 1, col: 8 },
      { row: 2, col: 3 },
      { row: 2, col: 8 },
      { row: 3, col: 3 },
      { row: 3, col: 8 },
      { row: 3, col: 10 },
      { row: 3, col: 11 },
      { row: 4, col: 3 },
      { row: 4, col: 8 },
      { row: 4, col: 10 },
      { row: 5, col: 2 },
      { row: 5, col: 3 },
      { row: 5, col: 4 },
      { row: 5, col: 5 },
      { row: 5, col: 6 },
      { row: 5, col: 7 },
      { row: 5, col: 8 },
      { row: 5, col: 9 },
      { row: 5, col: 10 },
      { row: 6, col: 2 },
      { row: 6, col: 4 },
      { row: 6, col: 8 },
      { row: 7, col: 2 },
    ],
    [
      { row: 7, col: 4 },
      { row: 8, col: 4 },
    ],
    [
      { row: 7, col: 8 },
      { row: 8, col: 8 },
    ],
    [
      { row: 11, col: 5 },
      { row: 11, col: 6 },
      { row: 11, col: 7 },
    ],
  ],
  windows: [
    { at: { row: 1, col: 1 }, side: "right", door: true },
    { at: { row: 2, col: 10 }, side: "bottom", door: true },
    { at: { row: 2, col: 11 }, side: "bottom", door: true },
    { at: { row: 3, col: 7 }, side: "right", door: true },
    { at: { row: 8, col: 2 }, side: "top", door: true },
    { at: { row: 7, col: 4 }, side: "top", door: true },
    { at: { row: 7, col: 8 }, side: "top", door: true },
    { at: { row: 9, col: 9 }, side: "left", door: true },
  ],
  suspects: [
    {
      id: "A",
      name: "Aino",
      pronoun: "sie",
      clue: { text: "Sie war in einem der Spas.", ...inArea("P", "Q") },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Birgitta",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person neben einem Baum.",
        ...all(beside("tree"), counting(onlyBirgittaBesideATree)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B3}",
    },
    {
      id: "C",
      name: "Christer",
      pronoun: "er",
      clue: {
        text: "Er war allein in einem Bereich mit einem Tisch.",
        ...all(own(areaWithTable), counting(aloneHere)),
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Daniel",
      pronoun: "er",
      clue: {
        text: "Er war der einzige Mann auf einem Teppich.",
        ...all(onGround("carpet"), counting(onlyDanielOnCarpet)),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Essi",
      pronoun: "sie",
      clue: {
        text: "Sie war nicht in einer Ecke eines Bereichs.",
        ...own((c) => !inCorner(c, c.cell)),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Fanni",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Stuhl.", ...beside("chair") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Gunnar",
      pronoun: "er",
      clue: { text: "Er war in Spalte 9.", ...column(9) },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "H",
      name: "Heikki",
      pronoun: "er",
      clue: {
        text: "Er war in einer Sauna, aber nicht direkt vor einer Tür.",
        ...own(inSaunaAwayFromDoor),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Iida",
      pronoun: "sie",
      clue: { text: "Sie war in einer Sauna.", ...inArea(...SAUNAS) },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "J",
      name: "Jenni",
      pronoun: "sie",
      clue: {
        text: "Sie war mit genau zwei anderen Personen in einem Bereich: einem Mann und der einzigen Frau dort, die auf einem Stuhl saß. Sie selbst saß nicht auf einem Stuhl.",
        ...counting(withManAndSeatedWoman),
      },
      colour: "#a16207",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "K",
      name: "Kalle",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die in einer Sauna auf einem Stuhl saß.",
        ...all(
          on("chair"),
          inArea(...SAUNAS),
          counting(onlyKalleOnASaunaChair),
        ),
      },
      colour: "#475569",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Ville",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FE}",
    },
  ],
  rules: [
    {
      text: "Keine zwei Männer waren in benachbarten Spalten, und auch keine zwei Frauen.",
      check: sexesAlternate,
      prune: sexesAlternate,
    },
  ],
  hints: [
    {
      text: "Laut der allgemeinen Regel sind keine zwei Männer und keine zwei Frauen in benachbarten Spalten - Männer und Frauen wechseln sich also spaltenweise ab. Da Gunnar in C9 ist, stehen alle Männer in ungeraden und alle Frauen in geraden Spalten.",
    },
    {
      text: "Laut Daniels Hinweis steht Gunnar nicht auf einem Teppich, was die meisten Felder in C9 ausschließt; Gunnar ist am Empfang, in R10 bis R12. Christer kann also nicht allein am Empfang sein. Auch im Innenhof nicht (unter anderem muss Birgitta, neben einem Baum, im Innenhof sein, dem einzigen Bereich mit Bäumen). Christer ist also allein im einzigen anderen Bereich mit einem Tisch: der Massage. Da er in einer ungeraden Spalte steht, ist er in R9 C7.",
      place: { C: { row: 8, col: 6 } },
    },
    {
      text: "Wo ist Jenni? In ihrem Bereich sind drei Personen, eine davon eine Frau auf einem Stuhl. Keine der anderen fünf Frauen kann auf dem Stuhl in R12 C4 sitzen (Aino, Birgitta und Iida sind in anderen Bereichen, Essi kann nicht in einer Ecke sein und Fanni muss neben einem Stuhl stehen) - Jenni ist also nicht am Empfang. In Sauna B hätten drei Personen Platz, doch laut Kalles Hinweis sitzt keine Frau in einer Sauna auf einem Stuhl. Jenni ist also im Innenhof. Birgitta ist im Innenhof, also ist sie die Frau auf dem Stuhl: Das isoliert sie auf dem einzigen Stuhl neben einem Baum. Da sie die einzige Person neben einem Baum ist, schließe alle anderen Felder neben Bäumen aus. Der Mann im Innenhof mit Birgitta und Jenni muss Daniel sein (Gunnar, Heikki und Kalle sind in anderen Bereichen, und Ville kann nicht in einem Bereich mit zwei anderen Personen sein).",
      place: { B: { row: 0, col: 5 } },
    },
    {
      text: "Heikki ist in einer Sauna und sitzt laut Kalles Hinweis nicht auf einem Stuhl. Das isoliert ihn auf dem einzigen Saunafeld ohne Stuhl, das nicht vor einer Tür und in einer ungeraden Spalte liegt (R2 C1). Das isoliert Kalle auf dem letzten freien Saunastuhl in einer ungeraden Spalte (R10 C3) und Iida, die in einer Sauna, aber laut Kalles Hinweis nicht auf einem Stuhl ist, auf dem letzten Saunafeld ohne Stuhl in einer geraden Spalte (R3 C12).",
      place: {
        H: { row: 1, col: 0 },
        K: { row: 9, col: 2 },
        I: { row: 2, col: 11 },
      },
    },
    {
      text: "Das isoliert Fanni auf dem letzten freien Feld in einer geraden Spalte neben einem Stuhl (R11 C4), dann Gunnar.",
      place: { F: { row: 10, col: 3 }, G: { row: 11, col: 8 } },
    },
    {
      text: "Jedes verbleibende Feld in einer geraden Spalte liegt im Innenhof oder in einer Ecke seines Bereichs - bis auf eines: R4 C8 in Spa A. Dort muss Essi sein. Das isoliert Aino auf dem letzten Spa-Feld in einer geraden Spalte, dann Jenni auf dem letzten freien Feld in C2 (es muss ihres sein, denn es liegt im Innenhof, aber nicht auf einem Teppich), dann Daniel auf dem letzten freien Feld in C11, dann Ville, allein mit Essi in Spa A. Essi ist die Mörderin!",
      place: {
        E: { row: 3, col: 7 },
        A: { row: 7, col: 9 },
        J: { row: 6, col: 1 },
        D: { row: 5, col: 10 },
        V: { row: 4, col: 4 },
      },
    },
  ],
  prune: stillPossible,
  solution: {
    A: { row: 7, col: 9 },
    B: { row: 0, col: 5 },
    C: { row: 8, col: 6 },
    D: { row: 5, col: 10 },
    E: { row: 3, col: 7 },
    F: { row: 10, col: 3 },
    G: { row: 11, col: 8 },
    H: { row: 1, col: 0 },
    I: { row: 2, col: 11 },
    J: { row: 6, col: 1 },
    K: { row: 9, col: 2 },
    V: { row: 4, col: 4 },
  },
};
