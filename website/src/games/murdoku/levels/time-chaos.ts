/**
 * Zeitchaos: a bank office, the bank's hall, an antique shop, a corridor
 * with a fountain, the museum hall and its entrance and a fine restaurant -
 * suspects from every era, an outlaw among them and a murdered knight.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/80. Zeitchaos.png` -
 * the page itself is titled "Caos temporal"; Spanish edition, solution sheet
 * in `Lösungen 77-80.png`; the solver proves it is the only solution). Varick
 * is the victim; whoever was alone with him killed him.
 *
 * **Who the outlaw is, is not printed.** Exactly one suspect is the outlaw,
 * it is not Varick, and the outlaw stood on a hieroglyph field; Aset stood
 * north of the outlaw and Frankie south of the same one
 * ({@link outlawFits}). "North of" means any row further up. The estates
 * are the sheet's: Aset, Blake and Cedric only in the crowned areas (the
 * bank office and the restaurant), Dediya, Eleanor, Frankie, Gwen and Henut
 * only outside them, everybody else anywhere - {@link ranks}. Whoever stood
 * on Anubis was alone in the area, whoever stood on Ra was not; every field
 * of the fountain is an Anubis field. The three cats sit on corners between
 * four fields; beside a cat is any of those four ({@link CAT_CORNERS}).
 * Chairs and the TVs can be stood on; tables (the counter and the
 * restaurant tables too), shelves, the safe, the till, the chest, the piano,
 * the pillars, the sarcophagi, the statue, the museum's showcases and the
 * plants cannot. **The plants are a reading of the solution sheet, not of
 * the page:** the page's legend says TVs and plants "pueden estar
 * ocupadas", but with standable plants the case has several solutions (Aset
 * or Blake on the plant in the bank office, Cedric on the one in the
 * restaurant, Dediya on the one in the corridor), and the sheet's own
 * reasoning leaves Blake only R4C1 or R12C7 and Cedric only R12C7 - both
 * true only when nobody stands on a plant. So plants are in the way here,
 * as in the catalog; the TVs stay standable as the legend says (no
 * solution uses one either way). Whether the three pillars of the museum
 * entrance stand in row 5 or 6 (the photo is not clear) and what the teal
 * box at R12C9 is changes nothing - the solution is the only one either
 * way.
 */
import {
  all,
  beside,
  cellsWhere,
  counting,
  inArea,
  not,
  on,
  own,
  ranks,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Rule } from "../engine/types";

/** The fields round the three corners the cats sit on. */
const CAT_CORNERS: readonly Cell[] = [
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 2, col: 0 },
  { row: 2, col: 1 },
  { row: 6, col: 7 },
  { row: 6, col: 8 },
  { row: 7, col: 7 },
  { row: 7, col: 8 },
  { row: 9, col: 0 },
  { row: 9, col: 1 },
  { row: 10, col: 0 },
  { row: 10, col: 1 },
];

/** The crowned areas: the bank office and the restaurant. */
const CROWNED: readonly string[] = ["O", "R"];

/** Who cannot be the outlaw: Varick, as his card says. */
const NOT_OUTLAWS: readonly string[] = ["V"];

/**
 * Whether somebody may be the outlaw everything says: on a hieroglyph,
 * south of Aset and north of Frankie.
 *
 * @param c - the context, with everybody placed
 * @returns whether such an outlaw exists
 */
function outlawFits(c: Context): boolean {
  const aset = c.cellOf("A");
  const frankie = c.cellOf("F");
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      !NOT_OUTLAWS.includes(id) &&
      there !== undefined &&
      aset !== undefined &&
      frankie !== undefined &&
      c.is(there, "hieroglyph") &&
      aset.row < there.row &&
      there.row < frankie.row
    );
  });
}

/** The rules of the case: the estates, the outlaw and the hieroglyphs. */
const RULES: readonly Rule[] = [
  ranks(
    "Aset, Blake und Cedric waren in einem Adelsbereich (\u{1F451}). Dediya, Eleanor, Frankie, Gwen und Henut waren nicht in einem Adelsbereich. Ipuher, Joachim, Kate und Varick konnten überall sein.",
    CROWNED,
  ),
  {
    text: "Es versteckt sich genau ein Gesetzloser unter den Verdächtigen. Der Gesetzlose kann der Mörder sein oder auch nicht.",
  },
  {
    text: "Der Gesetzlose stand auf einem Hieroglyphenfeld.",
    check: outlawFits,
  },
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
export const TIME_CHAOS: Level = {
  id: "time-chaos",
  name: "Zeitchaos",
  series: { book: "timeTravel", number: 80 },
  story:
    "Wie wir alle wieder nach Hause bringen, klären wir, sobald dieser Fall gelöst ist. Leider wird uns die Fingerabdruck-Datenbank hier nicht viel nützen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "O",
      name: "Bankbüro",
      at: "im Bankbüro",
      ground: "floor",
      tint: "#e4dcec",
      label: { row: 3, col: 0 },
    },
    {
      key: "L",
      name: "Schalterhalle",
      at: "in der Schalterhalle",
      ground: "floor",
      tint: "#dededa",
      label: { row: 6, col: 0 },
    },
    {
      key: "N",
      name: "Antiquariat",
      at: "im Antiquariat",
      ground: "floor",
      tint: "#eadcbc",
      label: { row: 11, col: 1 },
    },
    {
      key: "P",
      name: "Flur",
      at: "im Flur",
      ground: "stone",
      tint: "#ecd9cc",
      label: { row: 9, col: 6 },
    },
    {
      key: "F",
      name: "Brunnen",
      at: "im Brunnen",
      ground: "water",
      label: { row: 8, col: 5 },
    },
    {
      key: "M",
      name: "Museumssaal",
      at: "im Museumssaal",
      ground: "sand",
      tint: "#f1e6b8",
      label: { row: 2, col: 5 },
    },
    {
      key: "E",
      name: "Museumseingang",
      at: "im Museumseingang",
      ground: "sand",
      tint: "#e9d9a6",
      label: { row: 5, col: 5 },
    },
    {
      key: "R",
      name: "Nobelrestaurant",
      at: "im Nobelrestaurant",
      ground: "floor",
      tint: "#dbe9ee",
      label: { row: 11, col: 7 },
    },
  ],
  areaMap: [
    "OOOOOMMMMMMM",
    "OOOOOMMMMMMM",
    "OOOOPMMMMMMM",
    "OOOOPEEEMMMM",
    "LLLLPEEEEEMM",
    "LLLLPEEEEEEE",
    "LLLLPPPPPEEP",
    "NNNPPFFPPPPP",
    "NNNNPFFPRRRR",
    "NNNNPPPPRRRR",
    "NNNNNPRRRRRR",
    "NNNNNPRRRRRR",
  ],
  thingMap: [
    "xrvcpaerer.a",
    "z.ttcy....u.",
    "..cv.....yy.",
    "..r...crr...",
    "..tt.qt.q.rr",
    "v.ta.......q",
    "zcta.....c..",
    "z....aa.....",
    ".kz..aa.rctr",
    "r.h..p..t..c",
    ".o.r..tcc.pt",
    "c......cd.cc",
  ],
  things: {
    a: "anubis",
    c: "chair",
    d: "locker",
    e: "showcase",
    h: "chest",
    k: "cashRegister",
    o: "piano",
    p: "plant",
    q: "pillar",
    r: "ra",
    t: "table",
    u: "statue",
    v: "tv",
    x: "safe",
    y: "sarcophagus",
    z: "shelf",
  },
  extraThings: {
    tv: { name: "Fernseher", emoji: "\u{1F4FA}", standable: true },
    showcase: { name: "Vitrine", emoji: "\u{1F451}", standable: false },
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
    cashRegister: { name: "Kasse", emoji: "\u{1F4B5}", standable: false },
    safe: { name: "Tresor", emoji: "\u{1F512}", standable: false },
    piano: { name: "Klavier", emoji: "\u{1F3B9}", standable: false },
    locker: { name: "Schrank", emoji: "\u{1F5C4}\u{FE0F}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 9 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 4, col: 2 },
      { row: 4, col: 3 },
      { row: 5, col: 2 },
      { row: 6, col: 2 },
    ],
  ],
  corners: [
    { at: { row: 1, col: 0 }, thing: "cat" },
    { at: { row: 6, col: 7 }, thing: "cat" },
    { at: { row: 9, col: 0 }, thing: "cat" },
  ],
  suspects: [
    {
      id: "A",
      name: "Aset",
      pronoun: "sie",
      traits: ["noble"],
      clue: {
        text: "Sie war nördlich des Gesetzlosen.",
        ...counting(outlawFits),
      },
      colour: "#7c3aed",
      face: "\u{1F478}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Blake",
      pronoun: "er",
      traits: ["noble"],
      clue: {
        text: "Er war in einer Ecke seines Bereichs.",
        ...own(isCorner),
      },
      colour: "#334155",
      face: "\u{1F935}",
    },
    {
      id: "C",
      name: "Cedric",
      pronoun: "er",
      traits: ["noble"],
      clue: { text: "Er war im Nobelrestaurant.", ...inArea("R") },
      colour: "#a16207",
      face: "\u{1F934}",
    },
    {
      id: "D",
      name: "Dediya",
      pronoun: "sie",
      traits: ["villager"],
      clue: {
        text: "Jemand war im Brunnen, eine Zeile nördlich von ihr.",
        ...all(
          own((c) =>
            c.cellsOf("F").some((cell) => cell.row === c.cell.row - 1),
          ),
          counting((c) =>
            c.people().some((id) => {
              const there = c.cellOf(id);
              return (
                there !== undefined &&
                c.areaOf(there) === "F" &&
                there.row === c.cell.row - 1
              );
            }),
          ),
        ),
      },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Eleanor",
      pronoun: "sie",
      traits: ["villager"],
      clue: {
        text: "Sie war nicht auf einem Hieroglyphenfeld.",
        ...not(on("hieroglyph")),
      },
      colour: "#be185d",
      face: "\u{1F469}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Frankie",
      pronoun: "er",
      traits: ["villager"],
      clue: {
        text: "Er war südlich des Gesetzlosen.",
        ...counting(outlawFits),
      },
      colour: "#9a3412",
      face: "\u{1F920}",
    },
    {
      id: "G",
      name: "Gwen",
      pronoun: "sie",
      traits: ["villager"],
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#15803d",
      face: "\u{1F475}",
    },
    {
      id: "H",
      name: "Henut",
      pronoun: "sie",
      traits: ["villager"],
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "I",
      name: "Ipuher",
      pronoun: "er",
      clue: {
        text: "Er war neben einer Katze.",
        ...own((c) =>
          CAT_CORNERS.some(
            (one) => one.row === c.cell.row && one.col === c.cell.col,
          ),
        ),
        glow: () => CAT_CORNERS,
      },
      colour: "#57534e",
      face: "\u{1F474}",
    },
    {
      id: "J",
      name: "Joachim",
      pronoun: "er",
      clue: {
        text: "Er war der einzige Mann, der auf einem Stuhl saß.",
        ...all(
          on("chair"),
          counting((c) =>
            c.people().every((id) => {
              const there = c.cellOf(id);
              return (
                id === c.self ||
                there === undefined ||
                !c.has(id, "man") ||
                !c.is(there, "chair")
              );
            }),
          ),
        ),
      },
      colour: "#475569",
      face: "\u{1F977}",
    },
    {
      id: "K",
      name: "Kate",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Tisch.", ...beside("table") },
      colour: "#c2410c",
      face: "\u{1F469}\u{200D}\u{1F9B0}",
    },
    {
      id: "V",
      name: "Varick",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Nicht der Gesetzlose. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9f1239",
      face: "\u{1F9D4}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Dediya hat jemanden im Brunnen eine Zeile nördlich von sich. Jedes Brunnenfeld ist ein Anubis-Feld: Diese Person ist dort allein. Adlige dürfen nicht in den Brunnen, und von den anderen lässt nur Frankies Hinweis den Brunnen zu (Eleanor steht auf keiner Hieroglyphe, Gwen am Regal, Henut und Joachim auf Stühlen, Ipuher bei einer Katze, Kate am Tisch, und Varick wäre allein). Frankie steht im Brunnen, in Zeile 8 oder 9, Dediya eine Zeile darunter.",
    },
    {
      text: "Der Gesetzlose steht auf einer Hieroglyphe südlich von Aset und nördlich von Frankie, also nördlich des Brunnens - und Aset als Adlige nördlich davon im Bankbüro. Dort passt nur Kate: neben der Theke in der Schalterhalle, auf einem Anubis-Feld in Spalte 4 (R6C4 oder R7C4). Kate ist die Gesetzlose und allein in der Schalterhalle.",
    },
    {
      text: "Frankie und Dediya belegen die Zeilen 8 und 9 oder 9 und 10 - Zeile 9 ist in jedem Fall weg. Gwen steht neben einem Regal, nicht im Bankbüro und nicht bei Kate: R8C2, R8C3, R9C1 oder R9C4. Also steht Gwen in Zeile 8, Frankie in Zeile 9 und Dediya in Zeile 10.",
    },
    {
      text: "Blake sitzt auf keinem Stuhl, denn Joachim ist der einzige Mann auf einem Stuhl. Als freie Ecke eines Adelsbereichs bleiben nur R4C1 und R12C7 - das sperrt R4C7 und R12C1. Henut sitzt außerhalb der Adelsbereiche: Der Stuhl R7C2 liegt bei Kate, also bleibt R7C10. Damit steht Kate in R6C4.",
      place: { H: { row: 6, col: 9 }, K: { row: 5, col: 3 } },
    },
    {
      text: "Cedric sitzt im Nobelrestaurant ebenfalls auf keinem Stuhl. Die Zeilen 9 und 10 sind belegt, Spalte 10 ist Henuts: Es bleibt R12C7. Blake steht damit in R4C1 und Frankie in R9C6.",
      place: {
        C: { row: 11, col: 6 },
        B: { row: 3, col: 0 },
        F: { row: 8, col: 5 },
      },
    },
    {
      text: "Ipuher steht neben einer Katze: Die Felder an den Katzen in R7/R8 und R10/R11 sind belegt oder gesperrt, es bleiben R2C2 und R3C2. Gwen steht also in R8C3. Aset bleibt im Bankbüro nur R2C5, Ipuher damit R3C2. Dediya steht außerhalb der Adelsbereiche in R10C8, Joachim auf dem letzten Stuhl R11C9.",
      place: {
        G: { row: 7, col: 2 },
        A: { row: 1, col: 4 },
        I: { row: 2, col: 1 },
        D: { row: 9, col: 7 },
        J: { row: 10, col: 8 },
      },
    },
    {
      text: "Für Eleanor und Varick bleiben die Zeilen 1 und 5 und die Spalten 11 und 12. Eleanor steht auf keiner Hieroglyphe: R1C11. Varick steht auf dem Ra-Feld R5C12, im Museumssaal allein mit Eleanor. Eleanor ist die Mörderin!",
      place: { E: { row: 0, col: 10 }, V: { row: 4, col: 11 } },
    },
  ],
  solution: {
    A: { row: 1, col: 4 },
    B: { row: 3, col: 0 },
    C: { row: 11, col: 6 },
    D: { row: 9, col: 7 },
    E: { row: 0, col: 10 },
    F: { row: 8, col: 5 },
    G: { row: 7, col: 2 },
    H: { row: 6, col: 9 },
    I: { row: 2, col: 1 },
    J: { row: 10, col: 8 },
    K: { row: 5, col: 3 },
    V: { row: 4, col: 11 },
  },
};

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

/** Whether the suspect's field is a corner of its area: the edge on two sides that meet. */
function isCorner(c: Context): boolean {
  const area = c.areaOf(c.cell);
  const out = (row: number, col: number): boolean =>
    c.areaOf({ row: c.cell.row + row, col: c.cell.col + col }) !== area;
  return (out(-1, 0) || out(1, 0)) && (out(0, -1) || out(0, 1));
}

/**
 * Whether a field is still open for somebody not yet placed: standable,
 * with nobody in its row or column.
 */
function open(c: Context, cell: Cell): boolean {
  return (
    c.standable(cell) &&
    c.people().every((id) => {
      const there = c.cellOf(id);
      return (
        there === undefined ||
        (there.row !== cell.row && there.col !== cell.col)
      );
    })
  );
}

/** Whether somebody stands on a field, or somebody still could. */
function takenOrOpen(c: Context, cell: Cell): boolean {
  return c.personAt(cell) !== null || open(c, cell);
}

/**
 * For the solver: whether a partial placement can still be finished.
 * Whoever stands on Anubis stays alone, whoever stands on Ra (and Varick)
 * can still get company, Varick's area never holds more than two, no man
 * but Joachim sits on a chair, and Aset and Frankie leave a hieroglyph
 * between their rows for the outlaw.
 */
function stillPossible(c: Context): boolean {
  const aset = c.cellOf("A");
  const frankie = c.cellOf("F");
  return (
    (aset === undefined ||
      frankie === undefined ||
      cellsWhere(
        c.level,
        (cell) =>
          cell.row > aset.row &&
          cell.row < frankie.row &&
          c.is(cell, "hieroglyph"),
      ).some(
        (cell) =>
          (c.personAt(cell) !== null && c.personAt(cell) !== "V") ||
          open(c, cell),
      )) &&
    c.people().every((id) => {
      const there = c.cellOf(id);
      const area = there === undefined ? "" : (c.areaOf(there) ?? "");
      const count = c.peopleIn(area).length;
      const lonely = (needs: boolean): boolean =>
        !needs || count > 1 || c.cellsOf(area).some((cell) => open(c, cell));
      return (
        there === undefined ||
        ((!c.is(there, "anubis") || count === 1) &&
          lonely(c.is(there, "ra") || id === "V") &&
          (id !== "V" || count <= 2) &&
          (id === "J" || !c.has(id, "man") || !c.is(there, "chair")) &&
          (id !== "D" ||
            c
              .cellsOf("F")
              .some(
                (cell) => cell.row === there.row - 1 && takenOrOpen(c, cell),
              )))
      );
    })
  );
}
