/**
 * Alexandria: the lighthouse, the sea, the harbour, the barracks, the
 * corridor, the temple and the library, with a murdered woman.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/75. Alexandria.png`
 * and `75. Alexandria 2.png` - the page itself is titled "Alejandría";
 * Spanish edition, solution sheet in `Lösungen 73-76.png`; the solver proves
 * it is the only solution). Venet is the victim; whoever was alone with her
 * killed her.
 *
 * The map is twelve by twelve. Some fields carry a hieroglyph: whoever stood
 * on Anubis was alone in the area, whoever stood on Ra was not
 * ({@link RULES}). The three cats sit on corners between four fields; beside
 * a cat is any of those four ({@link CATS}). The blue cat statues in the
 * temple are statues, not cats - the official solution never counts them.
 * Boats and rugs can be stood on, as the empty grid on the page shows them;
 * baskets, tables, shelves, weapon racks, pillars, obelisks, statues and the
 * rock in the sea cannot, the grid greys them out.
 */
import {
  about,
  all,
  alone,
  beside,
  cellsWhere,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Rule } from "../engine/types";

/** The corners the three cats sit on: the field whose bottom right corner it is. */
const CAT_AT: readonly Cell[] = [
  { row: 1, col: 0 },
  { row: 5, col: 5 },
  { row: 10, col: 9 },
];

/** The four fields round each cat, the cat at the lighthouse first. */
const CATS: readonly (readonly Cell[])[] = CAT_AT.map((at) => [
  at,
  { row: at.row, col: at.col + 1 },
  { row: at.row + 1, col: at.col },
  { row: at.row + 1, col: at.col + 1 },
]);

/** The cat at the harbour. */
const HARBOUR_CAT: readonly Cell[] = CATS[1] ?? [];

/** The rules of the case: the two hieroglyphs. */
const RULES: readonly Rule[] = [
  {
    text: "Wer auf einer Anubis-Hieroglyphe stand, war allein in seinem Bereich.",
    check: (c) => everyOn(c, "anubis", (count) => count === 1),
  },
  {
    text: "Wer auf einer Ra-Hieroglyphe stand, war nicht allein in seinem Bereich.",
    check: (c) => everyOn(c, "ra", (count) => count > 1),
  },
];

/** The case. */
export const ALEXANDRIA: Level = {
  id: "alexandria",
  name: "Alexandria",
  series: { book: "timeTravel", number: 75 },
  story:
    "Verpasse nicht den legendären Leuchtturm oder die beeindruckende Bibliothek. Oder die Hafenkatze, die ganz reizend ist.",
  culprit: { name: "die Mörderin", dative: "der Mörderin" },
  areas: [
    {
      key: "F",
      name: "Leuchtturm",
      at: "am Leuchtturm",
      ground: "floor",
      tint: "#e2cfb3",
      label: { row: 2, col: 1 },
    },
    {
      key: "M",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      label: { row: 4, col: 2 },
    },
    {
      key: "H",
      name: "Hafen",
      at: "im Hafen",
      ground: "stone",
      tint: "#cbbfae",
      label: { row: 7, col: 4 },
    },
    {
      key: "K",
      name: "Kaserne",
      at: "in der Kaserne",
      ground: "stone",
      tint: "#f1e6c0",
      label: { row: 5, col: 9 },
    },
    {
      key: "G",
      name: "Gang",
      at: "im Gang",
      ground: "sand",
      tint: "#efe3a2",
      label: { row: 7, col: 8 },
    },
    {
      key: "T",
      name: "Tempel",
      at: "im Tempel",
      ground: "stone",
      tint: "#e9dfc4",
      label: { row: 11, col: 2 },
    },
    {
      key: "B",
      name: "Bibliothek",
      at: "in der Bibliothek",
      ground: "floor",
      tint: "#e8dcdc",
      label: { row: 11, col: 9 },
    },
  ],
  areaMap: [
    "FFFFFMMMMMMM",
    "FFFFFMMMMKKK",
    "FFFMMMMMMKKK",
    "FMMMMHMMKKKK",
    "MMMMMHMHKKKK",
    "MMHHHHHHKKKK",
    "MMHHHHHHKGGG",
    "GGHHHHHGGGGG",
    "GGGGGGGGBBBB",
    "TTTTTTGBBBBB",
    "TTTTTTGBBBBB",
    "TTTTTTGBBBBB",
  ],
  thingMap: [
    ".tab.o......",
    "suua....o..w",
    "......o.....",
    "...........w",
    "...o....wata",
    "x...t.b.....",
    "....t..b..rr",
    "reb...b...re",
    "rr..........",
    "puyaupasr.ts",
    "auuuuaarruus",
    "p...yp.ss.sa",
  ],
  things: {
    a: "anubis",
    b: "basket",
    e: "obelisk",
    o: "boat",
    p: "pillar",
    r: "ra",
    s: "shelf",
    t: "table",
    u: "rug",
    w: "weaponRack",
    x: "boulder",
    y: "statue",
  },
  extraThings: {
    obelisk: { name: "Obelisk", emoji: "\u{1F5FC}", standable: false },
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 4 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 9 }, rows: 1, cols: 2 },
  ],
  // The rug in the temple, round two corners, as the page draws it.
  shapes: [
    [
      { row: 9, col: 1 },
      { row: 10, col: 1 },
      { row: 10, col: 2 },
      { row: 10, col: 3 },
      { row: 10, col: 4 },
      { row: 9, col: 4 },
    ],
  ],
  corners: CAT_AT.map((at) => ({ at, thing: "cat" })),
  suspects: [
    {
      id: "A",
      name: "Akhet",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Teppich.",
        ...all(
          on("rug"),
          counting((c) =>
            c.people().every((id) => id === c.self || !isOn(c, id, "rug")),
          ),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Barek",
      pronoun: "er",
      clue: {
        text: "Er stand auf einer Anubis-Hieroglyphe. Er war nicht neben einer Säule.",
        ...all(on("anubis"), not(beside("pillar"))),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Chera",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Obelisken.", ...beside("obelisk") },
      colour: "#0e7490",
      face: "\u{1F469}",
    },
    {
      id: "D",
      name: "Djura",
      pronoun: "sie",
      clue: {
        text: "Sie war neben der Katze im Hafen.",
        ...own((c) => isAmong(HARBOUR_CAT, c.cell) && c.areaOf(c.cell) === "H"),
        glow: () => HARBOUR_CAT,
      },
      colour: "#15803d",
      face: "\u{1F9D5}",
    },
    {
      id: "E",
      name: "Enhur",
      pronoun: "sie",
      clue: {
        text: "Sie war in der ersten oder der letzten Spalte.",
        ...own((c) => c.cell.col === 0 || c.cell.col === c.cols - 1),
        glow: (level) =>
          cellsWhere(
            level,
            (cell) =>
              cell.col === 0 ||
              cell.col === (level.areaMap[0]?.length ?? 0) - 1,
          ),
      },
      colour: "#7c3aed",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fareh",
      pronoun: "sie",
      clue: {
        text: "Sie war allein, neben einer Katze.",
        ...all(
          own((c) => CATS.some((cat) => isAmong(cat, c.cell))),
          alone(),
        ),
        glow: () => CATS.flat(),
      },
      colour: "#be185d",
      face: "\u{1F469}‍\u{1F9B1}",
    },
    {
      id: "G",
      name: "Gemun",
      pronoun: "er",
      clue: {
        text: "Er war östlich von Akhet.",
        ...about(["A"], (c) => {
          const akhet = c.cellOf("A");
          return akhet !== undefined && c.cell.col > akhet.col;
        }),
      },
      colour: "#ea580c",
      face: "\u{1F473}",
    },
    {
      id: "H",
      name: "Hanut",
      pronoun: "er",
      clue: {
        text: "Jemand stand auf einem Boot genau eine Zeile nördlich von ihm.",
        ...counting((c) =>
          c.people().some((id) => {
            const there = c.cellOf(id);
            return (
              there !== undefined &&
              there.row === c.cell.row - 1 &&
              c.is(there, "boat")
            );
          }),
        ),
      },
      colour: "#334155",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "I",
      name: "Ishru",
      pronoun: "er",
      clue: { text: "Er war neben einem Korb.", ...beside("basket") },
      colour: "#57534e",
      face: "\u{1F474}",
    },
    {
      id: "J",
      name: "Jemet",
      pronoun: "sie",
      clue: {
        text: "Sie war im Meer, neben einem Boot.",
        ...all(inArea("M"), beside("boat")),
      },
      colour: "#a16207",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "K",
      name: "Khedu",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#0f766e",
      face: "\u{1F9D4}",
    },
    {
      id: "V",
      name: "Venet",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#7f1d1d",
      face: "\u{1F478}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Neben den Obelisken liegen im Gang nur Ra-Felder: R8C1, R9C2, R7C12 und R8C11. Chera steht also auf Ra im Gang und ist dort nicht allein - auf den Anubis-Feldern des Gangs, R10C7 und R11C7, steht niemand.",
    },
    {
      text: "Die Zeilen 10 und 11 brauchen je eine Person. Im Tempel gibt es dort nur Teppiche (nur für Akhet) und Anubis-Felder (nur für jemanden allein), im Gang nur die leeren Anubis-Felder - mindestens eine der beiden steht also in der Bibliothek. Wer in Zeile 12 der Bibliothek steht, ist dort nicht allein: Niemand steht auf R12C12, und Fareh (allein, nicht auf einem Teppich) steht nicht an der Katze der Bibliothek. An der Hafenkatze steht Djura. Fareh steht allein am Leuchtturm neben der Katze, in R3C1 oder R3C2.",
    },
    {
      text: "Barek steht auf einem Anubis-Feld, das nicht neben einer Säule liegt: R5C10, R5C12 oder R10C4 - auf das Boot R5C4 kommt also niemand. Hanut steht eine Zeile südlich von jemandem auf einem Boot. R3C7 liegt in Farehs Zeile, und unter R2C9 stünde Hanut in ihrer Zeile. Also steht jemand auf dem Boot R1C6 und Hanut in Zeile 2. Djura steht an der Hafenkatze, nicht in Spalte 6: R7C7.",
      place: { D: { row: 6, col: 6 } },
    },
    {
      text: "Chera und ihre Begleitung im Gang stehen nicht in Zeile 7 (Djura) und nicht in Spalte 7: Sie belegen die Zeilen 8 und 9. Ishru steht neben einem Korb: R6C6 liegt in Spalte 6, R7C3 in Zeile 7, die übrigen Felder in Zeile 8. Ishru steht in R6C8.",
      place: { I: { row: 5, col: 7 } },
    },
    {
      text: "In Spalte 12 bleibt nur R5C12: Dort steht jemand allein in der Kaserne. Hanut steht also im Meer in Zeile 2 - die Spalten 6 bis 8 sind belegt, er steht auf dem Boot R2C9. Jemet steht im Meer neben einem Boot, in Zeile 4: R4C4. Barek bleibt nur Zeile 5, also R5C12.",
      place: {
        H: { row: 1, col: 8 },
        J: { row: 3, col: 3 },
        B: { row: 4, col: 11 },
      },
    },
    {
      text: "Enhur steht in Spalte 1, also Fareh in R3C2. Chera bleibt nur R8C11 (R8C1 liegt in Enhurs Spalte, R9C2 in Farehs). Khedu steht neben einem Tisch: Nur R10C10 an der Bibliothek ist noch frei.",
      place: {
        F: { row: 2, col: 1 },
        C: { row: 7, col: 10 },
        K: { row: 9, col: 9 },
      },
    },
    {
      text: "Frei sind noch die Spalten 1, 3, 5 und 6. In Zeile 12 bleibt nur R12C3, in Zeile 11 nur der Teppich R11C5 - beide im Tempel, also steht dort Akhet. Enhur steht in R9C1 bei Chera im Gang, Gemun östlich von Akhet auf dem Boot R1C6, und Venet steht in R12C3 - allein mit Akhet im Tempel. Akhet ist die Mörderin!",
      place: {
        A: { row: 10, col: 4 },
        E: { row: 8, col: 0 },
        G: { row: 0, col: 5 },
        V: { row: 11, col: 2 },
      },
    },
  ],
  solution: {
    A: { row: 10, col: 4 },
    B: { row: 4, col: 11 },
    C: { row: 7, col: 10 },
    D: { row: 6, col: 6 },
    E: { row: 8, col: 0 },
    F: { row: 2, col: 1 },
    G: { row: 0, col: 5 },
    H: { row: 1, col: 8 },
    I: { row: 5, col: 7 },
    J: { row: 3, col: 3 },
    K: { row: 9, col: 9 },
    V: { row: 11, col: 2 },
  },
};

/** Whether a field is one of these. */
function isAmong(cells: readonly Cell[], cell: Cell): boolean {
  return cells.some((one) => one.row === cell.row && one.col === cell.col);
}

/** Whether somebody stands on a thing of this id. */
function isOn(c: Context, id: string, thing: string): boolean {
  const there = c.cellOf(id);
  return there !== undefined && c.is(there, thing);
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
 * For the solver: whether a partial placement can still be finished.
 * Whoever stands on Anubis stays alone, so does Fareh, nobody but Akhet
 * stands on a rug, and Venet's area never holds more than two.
 */
function stillPossible(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    const count =
      there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
    return (
      there === undefined ||
      ((!c.is(there, "anubis") || count === 1) &&
        (id !== "F" || count === 1) &&
        (id === "A" || !c.is(there, "rug")) &&
        (id !== "V" || count <= 2))
    );
  });
}
