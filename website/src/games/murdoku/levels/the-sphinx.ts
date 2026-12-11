/**
 * Die Sphinx: the pyramid, the workers' tent, the east and west valleys, the
 * mausoleum, the causeway, the offerings before the sphinx, the courtyard
 * and the temple, with a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/78. Die Sphinx.png` -
 * the page itself is titled "La Esfinge"; Spanish edition, solution sheet in
 * `Lösungen 77-80.png`; the solver proves it is the only solution). Vakhoru
 * is the victim; whoever was alone with him killed him.
 *
 * The map is twelve columns by fourteen rows, with twelve people: every
 * column has somebody in it, two rows stay empty. Some fields carry a
 * hieroglyph: whoever stood on Anubis was alone in the area, whoever stood
 * on Ra was not. The sphinx (two columns, four rows) cannot be occupied, as
 * its card on the page says. Deyira's card says "una columna al norte de una
 * fila vacía" - a misprint for "una fila": north is a row, and the solution
 * sheet puts her one row above an empty row. The long slabs on the causeway,
 * on the offering place and in the temple are rugs a person can stand on
 * (the solution sheet has Eugenius and Cahnef on them); camels and beds can
 * be stood on too. Pillars, baskets, chests, the jar, the sarcophagus, the
 * statues and the sphinx cannot. The post-it of Chief Williams is only a
 * note.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  alone,
  beside,
  cellsWhere,
  counting,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Rule } from "../engine/types";

/** The rows (from nought) with a bed in them. */
const BED_ROWS: readonly number[] = [2, 4];

/** The top and the bottom row, from nought. */
const EDGE_ROWS: readonly number[] = [0, 13];

/** Clues tying two suspects together, both ways round - for the solver. */
const PAIRS: readonly {
  readonly first: string;
  readonly second: string;
  readonly fits: (one: Cell, other: Cell) => boolean;
}[] = [
  { first: "A", second: "B", fits: (a, b) => b.row === a.row - 1 },
  { first: "B", second: "A", fits: (b, a) => a.row === b.row + 1 },
  { first: "C", second: "H", fits: (c, h) => h.col === c.col + 1 },
  { first: "H", second: "C", fits: (h, c) => c.col === h.col - 1 },
];

/** The rules of the case: the two hieroglyphs and the post-it. */
const RULES: readonly Rule[] = [
  {
    text: "Wer auf einer Anubis-Hieroglyphe stand, war allein in seinem Bereich.",
    check: (c) => everyOn(c, "anubis", (count) => count === 1),
  },
  {
    text: "Wer auf einer Ra-Hieroglyphe stand, war nicht allein in seinem Bereich.",
    check: (c) => everyOn(c, "ra", (count) => count > 1),
  },
  {
    note: true,
    text: "Die Zeitmaschine! Ich glaube, ich habe herausgefunden, wie sie funktioniert. Drücken wir die Daumen. - Chief Williams",
  },
];

/** The case. */
export const THE_SPHINX: Level = {
  id: "the-sphinx",
  name: "Die Sphinx",
  series: { book: "timeTravel", number: 78 },
  story: "Gegen diesen Fall war das Rätsel der Sphinx ein Kinderspiel.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "P",
      name: "Pyramide",
      at: "in der Pyramide",
      ground: "stone",
      tint: "#eee3c8",
      label: { row: 3, col: 6 },
    },
    {
      key: "T",
      name: "Arbeiterzelt",
      at: "im Arbeiterzelt",
      ground: "floor",
      tint: "#c9dcf0",
      label: { row: 4, col: 10 },
    },
    {
      key: "E",
      name: "Osttal",
      at: "im Osttal",
      ground: "sand",
      tint: "#f1e2b0",
      label: { row: 6, col: 10 },
    },
    {
      key: "W",
      name: "Westtal",
      at: "im Westtal",
      ground: "sand",
      tint: "#f1e2b0",
      label: { row: 10, col: 0 },
    },
    {
      key: "M",
      name: "Mausoleum",
      at: "im Mausoleum",
      ground: "stone",
      tint: "#c9c9d1",
      label: { row: 7, col: 0 },
    },
    {
      key: "C",
      name: "Aufweg",
      at: "auf dem Aufweg",
      ground: "stone",
      tint: "#ecebe6",
      label: { row: 13, col: 3 },
    },
    {
      key: "O",
      name: "Opferstätte",
      at: "an der Opferstätte",
      ground: "floor",
      tint: "#f0d9cc",
      label: { row: 10, col: 8 },
    },
    {
      key: "Y",
      name: "Hof",
      at: "im Hof",
      ground: "floor",
      tint: "#efe6c4",
      label: { row: 13, col: 7 },
    },
    {
      key: "K",
      name: "Tempel",
      at: "im Tempel",
      ground: "floor",
      tint: "#ead6bd",
      label: { row: 13, col: 0 },
    },
  ],
  areaMap: [
    "..PPPPPPP...",
    "WWPPPPPPPETT",
    "WWPPPPPPPETT",
    "WWPPPPPPPETT",
    "WWWCCCEEEETT",
    "MWWCCCEEEEEE",
    "MMWCCCEEOOEE",
    "MMWCCCOOOOOO",
    "WWWCCCYOOOOY",
    "WWWCCCYOOOOY",
    "WWWCCCYOOOOY",
    "KKWCCCYYYYYY",
    "KKKCCCYYYYYY",
    "KKKCCCYYYYYY",
  ],
  thingMap: [
    "..r...acr...",
    "...ss....r.b",
    "k...ab.a..ee",
    "..ra.a..rr.b",
    "...p.p...kee",
    "...bu.k.....",
    "c..pup..xx..",
    "jc..u...xx..",
    "...pupr.xxta",
    "k...u.r.xx.a",
    "...p.pruutua",
    "tu.t.trarara",
    ".u.p.prarara",
    ".c....rarara",
  ],
  things: {
    a: "anubis",
    b: "basket",
    c: "chest",
    e: "bed",
    j: "jug",
    k: "camel",
    p: "pillar",
    r: "ra",
    s: "sarcophagus",
    t: "statue",
    u: "rug",
    x: "sphinx",
  },
  extraThings: {
    camel: { name: "Kamel", emoji: "\u{1F42A}", standable: true },
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
    sphinx: { name: "Sphinx", emoji: "\u{1F981}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 10 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 10 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 8 }, rows: 4, cols: 2 },
    { at: { row: 5, col: 4 }, rows: 5, cols: 1 },
    { at: { row: 10, col: 7 }, rows: 1, cols: 4, thing: "rug" },
    { at: { row: 11, col: 1 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Amenku",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Zeile südlich von Beyira.",
        ...about(["B"], (c) => c.cellOf("B")?.row === c.cell.row - 1),
      },
      colour: "#b91c1c",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Beyira",
      pronoun: "sie",
      clue: { text: "Sie war im Mausoleum.", ...inArea("M") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Cahnef",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Spalte westlich von Horhotep.",
        ...about(["H"], (c) => c.cellOf("H")?.col === c.cell.col + 1),
      },
      colour: "#0e7490",
      face: "\u{1F473}",
    },
    {
      id: "D",
      name: "Deyira",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Zeile nördlich einer leeren Zeile.",
        ...counting((c) => isEmptyRow(c, c.cell.row + 1)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FE}‍\u{1F9B1}",
    },
    {
      id: "E",
      name: "Eugenius",
      pronoun: "er",
      clue: { text: "Er war neben einem Korb.", ...beside("basket") },
      colour: "#a16207",
      face: "\u{1F9D4}",
    },
    {
      id: "F",
      name: "Fahmet",
      pronoun: "sie",
      clue: {
        text: "Jemand genau eine Zeile nördlich von ihr war neben einer Truhe.",
        ...all(
          own((c) =>
            cellsWhere(c.level, (cell) => c.beside(cell, "chest")).some(
              (cell) => cell.row === c.cell.row - 1,
            ),
          ),
          counting((c) =>
            c.people().some((id) => {
              const there = c.cellOf(id);
              return (
                there !== undefined &&
                there.row === c.cell.row - 1 &&
                c.beside(there, "chest")
              );
            }),
          ),
        ),
      },
      colour: "#be185d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Genu",
      pronoun: "sie",
      clue: {
        text: "Sie war in der obersten oder der untersten Zeile. Die andere dieser beiden Zeilen war leer.",
        ...all(
          own((c) => EDGE_ROWS.includes(c.cell.row)),
          counting((c) =>
            EDGE_ROWS.every(
              (edge) => edge === c.cell.row || isEmptyRow(c, edge),
            ),
          ),
        ),
        glow: (level) =>
          cellsWhere(level, (cell) => EDGE_ROWS.includes(cell.row)),
      },
      colour: "#ea580c",
      face: "\u{1F469}‍\u{1F9B1}",
    },
    {
      id: "H",
      name: "Horhotep",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Bett. Das andere Bett war in einer leeren Zeile.",
        ...all(
          on("bed"),
          counting((c) =>
            BED_ROWS.every((bed) => bed === c.cell.row || isEmptyRow(c, bed)),
          ),
        ),
      },
      colour: "#334155",
      face: "\u{1F468}\u{1F3FE}‍\u{1F9B2}",
    },
    {
      id: "I",
      name: "Ignatius",
      pronoun: "er",
      clue: { text: "Er war auf einem Kamel.", ...on("camel") },
      colour: "#7c3aed",
      face: "\u{1F468}‍\u{1F9B1}",
    },
    {
      id: "J",
      name: "Jahuren",
      pronoun: "er",
      clue: {
        text: "Er stand auf einem Hieroglyphenfeld.",
        ...on("hieroglyph"),
      },
      colour: "#57534e",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "K",
      name: "Kasira",
      pronoun: "sie",
      clue: { text: "Sie war allein.", ...alone() },
      colour: "#6366f1",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Vakhoru",
      pronoun: "er",
      clue: {
        text: "Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9f1239",
      face: "\u{1F474}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Zwölf Personen in vierzehn Zeilen lassen zwei Zeilen leer. Die Betten liegen in den Zeilen 3 und 5: Horhotep liegt auf dem einen, die Zeile des anderen bleibt leer. In den Zeilen 3 und 5 steht also niemand außer Horhotep - und der auf einem Bett.",
    },
    {
      text: "Ignatius sitzt auf einem Kamel, aber nicht auf denen in Zeile 3 und 5: Es bleiben R6C7 und R10C1, also sind R6C1 und R10C7 gesperrt. Im Mausoleum bleibt Beyira damit nur R7C2 - die übrigen Felder sind Truhen und ein Krug. Amenku steht in Zeile 8.",
      place: { B: { row: 6, col: 1 } },
    },
    {
      text: "Fahmet steht nicht in Zeile 3 oder 5, und Beyira neben den Truhen hat Amenkus Zeile unter sich. Also steht Fahmet in Zeile 2, und in Zeile 1 steht jemand neben der Truhe der Pyramide: Genu. Zeile 14 bleibt leer. Weil Fahmet und Genu in der Pyramide sind, bleiben deren Anubis-Felder in Zeile 4 leer.",
    },
    {
      text: "Horhotep steht in Spalte 11 oder 12, Cahnef eine Spalte westlich davon - einer von beiden steht in Spalte 11. An den Körben im Zelt und in der Pyramide ist dann kein Feld mehr frei: Eugenius steht neben dem Korb auf dem Aufweg, auf R6C5. Damit sitzt Ignatius auf dem Kamel in R10C1.",
      place: { E: { row: 5, col: 4 }, I: { row: 9, col: 0 } },
    },
    {
      text: "In Spalte 4 bleibt Amenku nur R8C4, in Spalte 6 bleibt nur R2C6 - das ist Fahmet. Genu ist also nicht allein in der Pyramide und steht auf dem Ra-Feld R1C9 neben der Truhe.",
      place: {
        A: { row: 7, col: 3 },
        F: { row: 1, col: 5 },
        G: { row: 0, col: 8 },
      },
    },
    {
      text: "Das Ra-Feld R4C10 ist das letzte freie Feld im Osttal - wer dort stünde, wäre allein, also bleibt es leer. Im Hof bleiben nur die Anubis-Felder in Spalte 10, der Rest des Hofs ist gesperrt. In Spalte 7 bleibt nur R4C7, und dort kann nur Deyira stehen. Zeile 5 unter ihr ist leer: Horhotep liegt in R3C12, Cahnef steht auf dem letzten freien Feld in Spalte 11, R11C11.",
      place: {
        D: { row: 3, col: 6 },
        H: { row: 2, col: 11 },
        C: { row: 10, col: 10 },
      },
    },
    {
      text: "Jahuren steht auf einem der beiden Anubis-Felder in Spalte 10. Kasira ist allein und kann nur noch in den Tempel, auf R13C3. Damit steht Jahuren auf R12C10 und Vakhoru auf R9C8 - an der Opferstätte allein mit Cahnef. Cahnef ist der Mörder!",
      place: {
        K: { row: 12, col: 2 },
        J: { row: 11, col: 9 },
        V: { row: 8, col: 7 },
      },
    },
  ],
  solution: {
    A: { row: 7, col: 3 },
    B: { row: 6, col: 1 },
    C: { row: 10, col: 10 },
    D: { row: 3, col: 6 },
    E: { row: 5, col: 4 },
    F: { row: 1, col: 5 },
    G: { row: 0, col: 8 },
    H: { row: 2, col: 11 },
    I: { row: 9, col: 0 },
    J: { row: 11, col: 9 },
    K: { row: 12, col: 2 },
    V: { row: 8, col: 7 },
  },
};

/** Whether nobody stands in a row (from nought). */
function isEmptyRow(c: Context, row: number): boolean {
  return !c.people().some((id) => c.cellOf(id)?.row === row);
}

/** Whether the head count of the area holds for everybody on a thing of this id. */
function everyOn(
  c: Context,
  thing: string,
  test: (count: number) => boolean,
): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined ||
      !c.is(there, thing) ||
      test(c.peopleIn(c.areaOf(there) ?? "").length)
    );
  });
}

/**
 * For the solver: whether a partial placement can still be finished. Whoever
 * stands on Anubis and Kasira stay alone, Vakhoru's area never holds more
 * than two, and whoever stands on Ra still has a free field for company in
 * the area. Genu's clue leaves the top or the bottom row empty, Horhotep's
 * row 3 or 5 - those are the two empty rows, so every other row still needs
 * a free field in a free column, and Deyira's row lies above one of them.
 * Amenku and Beyira, Cahnef and Horhotep still find each other's field,
 * and somebody beside a chest can still stand north of Fahmet.
 */
function stillPossible(c: Context): boolean {
  const rows = c.people().map((id) => c.cellOf(id)?.row ?? -1);
  const cols = c.people().map((id) => c.cellOf(id)?.col ?? -1);
  const open = (cell: Cell): boolean =>
    !rows.includes(cell.row) && !cols.includes(cell.col) && c.standable(cell);
  const countAt = (there: Cell): number =>
    c.peopleIn(c.areaOf(there) ?? "").length;
  const company = (there: Cell): boolean =>
    countAt(there) > 1 || c.cellsOf(c.areaOf(there) ?? "").some(open);
  const filled = Array.from({ length: c.rows }, (_, row) => row)
    .filter((row) => !EDGE_ROWS.includes(row) && !BED_ROWS.includes(row))
    .every(
      (row) =>
        rows.includes(row) ||
        Array.from({ length: c.cols }, (_, col) => ({ row, col })).some(open),
    );
  const allOpen = Array.from({ length: c.rows }, (_, row) =>
    Array.from({ length: c.cols }, (_, col) => ({ row, col })),
  )
    .flat()
    .filter(open);
  const columnsLeft = Array.from({ length: c.cols }, (_, col) => col)
    .filter((col) => !cols.includes(col))
    .every((col) => allOpen.some((cell) => cell.col === col));
  const pairs = PAIRS.every(({ first, second, fits }) => {
    const one = c.cellOf(first);
    const other = c.cellOf(second);
    return (
      one === undefined ||
      (other === undefined
        ? allOpen.some((cell) => fits(one, cell))
        : fits(one, other))
    );
  });
  const fahmet = c.cellOf("F");
  const chestNorth =
    fahmet === undefined ||
    [...c.people().map((id) => c.cellOf(id)), ...allOpen].some(
      (cell) =>
        cell !== undefined &&
        cell.row === fahmet.row - 1 &&
        c.beside(cell, "chest"),
    );
  const deyira = c.cellOf("D");
  return (
    filled &&
    pairs &&
    chestNorth &&
    columnsLeft &&
    EDGE_ROWS.some((row) => !rows.includes(row)) &&
    BED_ROWS.some((row) => !rows.includes(row)) &&
    (deyira === undefined ||
      [...EDGE_ROWS, ...BED_ROWS].includes(deyira.row + 1)) &&
    c.people().every((id) => {
      const there = c.cellOf(id);
      return (
        there === undefined ||
        ((!c.is(there, "anubis") || countAt(there) === 1) &&
          (!c.is(there, "ra") || company(there)) &&
          (id !== "K" || countAt(there) === 1) &&
          (id !== "V" || (countAt(there) <= 2 && company(there))))
      );
    })
  );
}
