/**
 * Das Laternenfest: the lantern festival in Beijing with a mooncake stall,
 * an alleyway, the lantern riddles, the central square, a tea stall, a stage
 * and a garden - and a murdered visitor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/63. Das Laternenfest.jpg`,
 * the English edition's page, solution sheet `Lösungen 1-80/Lösungen 62-63.png` in the
 * same folder - the solver proves the solution is the only one). Wangshu is the victim; whoever was alone with
 * him killed him.
 *
 * The map is ten by ten. The lanterns, the flowers, the tables and the
 * shelves cannot be stood on, as the empty grid on the page greys them out;
 * the chairs, the carpets and both halves of the two dragon costumes (each
 * over two fields, drawn with the head where the page has it) can. Guangming was not alone, and everybody in his area -
 * he too - stood beside a lantern ({@link allByALantern}). Hong was two rows
 * south of the only person sitting in a chair ({@link belowTheOneSitting}).
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether nobody but the suspect stood on a carpet. */
function onlyOneOnACarpet(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "rug");
    });
}

/** Whether somebody else was in the suspect's area, and all there stood beside a lantern. */
function allByALantern(c: Context): boolean {
  const company = c.peopleIn(c.areaOf(c.cell) ?? "");
  return (
    company.length > 1 &&
    company.every((id) => {
      const there = c.cellOf(id);
      return there !== undefined && c.beside(there, "lantern");
    })
  );
}

/** Whether exactly one person sat in a chair, two rows north of the suspect. */
function belowTheOneSitting(c: Context): boolean {
  const sitting = c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "chair") ? [there] : [];
  });
  const [only] = sitting;
  return (
    sitting.length === 1 && only !== undefined && only.row === c.cell.row - 2
  );
}

/** Whether some chair of the map stands two rows north of the suspect. */
function chairTwoNorth(c: Context): boolean {
  let found = false;
  for (let col = 0; col < c.cols; col += 1) {
    const cell = { row: c.cell.row - 2, col };
    found = found || (c.inside(cell) && c.is(cell, "chair"));
  }
  return found;
}

/**
 * For the solver only: at most one person sits in a chair and at most one
 * stands on a carpet, as Hong's and Cuifen's clues say - and once Hong and
 * the one sitting are placed, Hong is two rows south of that person.
 */
function atMostOneEach(c: Context): boolean {
  const on = (what: string) =>
    c.people().flatMap((id) => {
      const there = c.cellOf(id);
      return there !== undefined && c.is(there, what) ? [there] : [];
    });
  const sitting = on("chair");
  const [seat] = sitting;
  const hong = c.cellOf("H");
  return (
    sitting.length <= 1 &&
    on("rug").length <= 1 &&
    (seat === undefined || hong === undefined || hong.row === seat.row + 2)
  );
}

/** The case. */
export const THE_LANTERN_FESTIVAL: Level = {
  id: "the-lantern-festival",
  name: "Das Laternenfest",
  series: { book: "worldTravel", number: 63 },
  story: "Da hat jemand seinen Neujahrsvorsatz etwas zu wörtlich genommen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "M",
      name: "Mondkuchenstand",
      at: "am Mondkuchenstand",
      ground: "floor",
      tint: "#9fb4dc",
      label: { row: 2, col: 0 },
    },
    {
      key: "A",
      name: "Gasse",
      at: "in der Gasse",
      ground: "stone",
      tint: "#8fa79a",
      label: { row: 2, col: 3 },
    },
    {
      key: "L",
      name: "Laternenrätsel",
      at: "bei den Laternenrätseln",
      ground: "floor",
      tint: "#f2cfd6",
      label: { row: 4, col: 6 },
    },
    {
      key: "Z",
      name: "Zentraler Platz",
      at: "auf dem zentralen Platz",
      ground: "stone",
      tint: "#b9a9c4",
      label: { row: 9, col: 0 },
    },
    {
      key: "T",
      name: "Teestand",
      at: "am Teestand",
      ground: "floor",
      tint: "#a9cbb8",
      label: { row: 7, col: 0 },
    },
    {
      key: "B",
      name: "Bühne",
      at: "auf der Bühne",
      ground: "floor",
      tint: "#f4c4b4",
      label: { row: 7, col: 8 },
    },
    {
      key: "G",
      name: "Garten",
      at: "im Garten",
      ground: "grass",
      tint: "#b9d1c6",
      label: { row: 9, col: 6 },
    },
  ],
  areaMap: [
    "MMAAAALLLL",
    "MMMAALLLLL",
    "MMMAALLLLL",
    "ZZZZZZLLLL",
    "ZZZZZZLLBB",
    "TTTZZZZZBB",
    "TTTZZZZZBB",
    "TTTZZZZZBB",
    "ZZZZZZGGGG",
    "ZZZZZGGGGG",
  ],
  thingMap: [
    "sr.f..f.c.",
    ".rrc.n.nrt",
    ".ttnn.rrrn",
    ".....nrn.c",
    ".n......fn",
    "...c..ee.r",
    ".ctdd....r",
    ".st...n.nn",
    ".......nfc",
    "..n...ff.f",
  ],
  things: {
    c: "chair",
    d: "dragon",
    e: "dragonWest",
    f: "flowers",
    n: "lantern",
    r: "rug",
    s: "shelf",
    t: "table",
  },
  extraThings: {
    dragon: { name: "Drachenkostüm", emoji: "\u{1F409}", standable: true },
    // The same costume, its head at the west end - only the look.
    dragonWest: {
      name: "Drachenkostüm",
      emoji: "\u{1F409}",
      standable: true,
      kinds: ["dragon"],
    },
    lantern: { name: "Laterne", emoji: "\u{1F3EE}", standable: false },
  },
  pieces: [
    { at: { row: 2, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 9 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 2 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 3 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 0, col: 1 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
    [
      { row: 1, col: 8 },
      { row: 2, col: 8 },
      { row: 2, col: 7 },
      { row: 2, col: 6 },
      { row: 3, col: 6 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "An Yue",
      pronoun: "sie",
      clue: { text: "Sie war in einem Drachenkostüm.", ...on("dragon") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Baozhai",
      pronoun: "sie",
      clue: { text: "Sie war neben Blumen.", ...beside("flowers") },
      colour: "#e11d48",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "C",
      name: "Cuifen",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Teppich.",
        ...all(on("rug"), counting(onlyOneOnACarpet)),
      },
      colour: "#dc2626",
      face: "\u{1F467}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dofung",
      pronoun: "er",
      clue: {
        text: "Er war entweder am Mondkuchenstand oder am Teestand.",
        ...inArea("M", "T"),
      },
      colour: "#0f766e",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Enlai",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Zeile südlich und eine Spalte westlich von Hong.",
        ...about(["H"], (c) => {
          const hong = c.cellOf("H");
          return (
            hong !== undefined &&
            c.cell.row === hong.row + 1 &&
            c.cell.col === hong.col - 1
          );
        }),
      },
      colour: "#6d28d9",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B3}",
    },
    {
      id: "F",
      name: "Feifei",
      pronoun: "sie",
      clue: { text: "Sie war im Garten.", ...inArea("G") },
      colour: "#be123c",
      face: "\u{1F483}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Guangming",
      pronoun: "er",
      clue: {
        text: "Er war nicht allein. Alle in seinem Bereich waren neben einer Laterne.",
        ...all(beside("lantern"), counting(allByALantern)),
      },
      colour: "#ca8a04",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hong",
      pronoun: "er",
      clue: {
        text: "Er war genau zwei Zeilen südlich der einzigen Person, die auf einem Stuhl saß.",
        ...all(own(chairTwoNorth), counting(belowTheOneSitting)),
      },
      colour: "#9f1239",
      face: "\u{1F913}",
    },
    {
      id: "J",
      name: "Jing",
      pronoun: "sie",
      clue: {
        text: "Sie war nicht neben einer Laterne.",
        ...not(beside("lantern")),
      },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "W",
      name: "Wangshu",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#991b1b",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
  ],
  prune: atMostOneEach,
  hints: [
    {
      text: "Guangming ist nicht allein, und alle in seinem Bereich (auch er selbst) sind neben einer Laterne. Auf dem zentralen Platz kann er nicht sein, denn dort ist An Yue in einem Drachenkostüm, und keines der beiden Drachenkostüme ist neben einer Laterne. Auf der Bühne kann er auch nicht mit jemandem sein, denn zusammen würden sie beide Drachenkostüme sperren. In der Gasse und im Garten kann höchstens eine Person neben einer Laterne sein. Guangming kann also nur bei den Laternenrätseln sein - sperre dort jedes Feld, das nicht neben einer Laterne liegt.",
    },
    {
      text: "Laut Hong sitzt genau eine Person auf einem Stuhl. Dieser Stuhl kann nicht R4 C10 sein, sonst wären Hong (zwei Zeilen südlich) und Enlai (eine Zeile südlich von Hong) in R6 und R7 und würden beide Drachenkostüme sperren. Er kann auch nicht in R9 sein, dann stünde Hong außerhalb des Rasters. Die zwei übrigen Felder in C10 sind Teppichfelder, dort kann nur Cuifen sein. Sperre alle anderen Teppichfelder.",
    },
    {
      text: "An Yue und Cuifen belegen R6 und R7, in irgendeiner Reihenfolge - sperre in diesen Zeilen alle Felder außer dem Teppich und den Drachenkostümen. Damit ist Dofung in C1, am Mondkuchenstand oder am Teestand. Das isoliert die Person auf dem Stuhl in R2 C4, und Hong ist zwei Zeilen südlich in R4. In R4 gibt es nur ein Feld, von dem aus eine Zeile südlich und eine Spalte westlich ein Feld frei ist. Das isoliert Hong auf R4 C9 und Enlai auf R5 C8.",
      place: { H: { row: 3, col: 8 }, E: { row: 4, col: 7 } },
    },
    {
      text: "Das isoliert Guangming auf dem letzten Feld bei den Laternenrätseln, dann Dofung am Teestand in R8 C1 und Feifei auf dem letzten Feld im Garten, dann An Yue auf dem letzten Feld eines Drachenkostüms, dann Cuifen auf dem Teppich der Bühne.",
      place: {
        G: { row: 2, col: 5 },
        D: { row: 7, col: 0 },
        F: { row: 8, col: 6 },
        A: { row: 6, col: 4 },
        C: { row: 5, col: 9 },
      },
    },
    {
      text: "Das isoliert Jing auf dem letzten Feld, das nicht neben einer Laterne liegt, dann Baozhai auf dem Stuhl (dem letzten Feld neben Blumen), dann Wangshu - allein auf dem zentralen Platz mit An Yue. An Yue ist die Mörderin!",
      place: {
        J: { row: 0, col: 2 },
        B: { row: 1, col: 3 },
        W: { row: 9, col: 1 },
      },
    },
  ],
  solution: {
    A: { row: 6, col: 4 },
    B: { row: 1, col: 3 },
    C: { row: 5, col: 9 },
    D: { row: 7, col: 0 },
    E: { row: 4, col: 7 },
    F: { row: 8, col: 6 },
    G: { row: 2, col: 5 },
    H: { row: 3, col: 8 },
    J: { row: 0, col: 2 },
    W: { row: 9, col: 1 },
  },
};
