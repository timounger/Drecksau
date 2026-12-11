/**
 * Das Laternenfest: the lantern festival in Beijing with a mooncake stall,
 * an alleyway, the lantern riddles, the central square, a tea stall, a stage
 * and a garden - and a murdered visitor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/63. Das Laternenfest.jpg`,
 * the English edition's page, no solution sheet - the solver proves the
 * solution is the only one). Wangshu is the victim; whoever was alone with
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
      text: "Genau eine Person saß auf einem Stuhl, Hong zwei Zeilen südlich von ihr und Enlai eine Zeile südlich und eine Spalte westlich von Hong. Der Stuhl in R9 C10 fällt also weg - Hong stünde in Zeile 11. Wer die übrigen Stühle durchprobiert, landet jedes Mal in einer Sackgasse, außer mit Baozhai neben den Blumen der Gasse: Sie sitzt in R2 C4, sonst sitzt niemand.",
      place: { B: { row: 1, col: 3 } },
    },
    {
      text: "Hong steht damit in Zeile 4, Enlai diagonal südwestlich in Zeile 5. Möglich sind nur R4 C2 mit R5 C1 und R4 C9 mit R5 C8. Mit Hong in R4 C2 müssten Dofung nach R6 C3, An Yue nach R7 C5 und Cuifen auf einen Teppich in Zeile 3 - und der Rest geht nicht mehr auf. Hong steht in R4 C9, Enlai in R5 C8.",
      place: { H: { row: 3, col: 8 }, E: { row: 4, col: 7 } },
    },
    {
      text: "Für Cuifen bleiben die Teppiche R1 C2, R3 C7, R6 C10 und R7 C10; nur R6 C10 auf der Bühne führt zum Ziel. In Zeile 6 hat An Yue dann kein Drachenkostüm mehr: Sie steht in R7 C5 auf dem zentralen Platz.",
      place: { C: { row: 5, col: 9 }, A: { row: 6, col: 4 } },
    },
    {
      text: "Guangming war nicht allein, und alle in seinem Bereich standen neben einer Laterne. Auf dem zentralen Platz steht An Yue, und sie ist neben keiner Laterne. Im Garten ist nur R9 C7 neben einer Laterne - Feifei stünde dort ohne. Bleiben die Laternenrätsel, wo Hong und Enlai beide neben einer Laterne stehen: R3 C6.",
      place: { G: { row: 2, col: 5 } },
    },
    {
      text: "Frei sind die Zeilen 1, 8, 9 und 10 und die Spalten 1, 2, 3 und 7. Feifei steht im Garten in R9 C7, Dofung am Teestand in R8 C1. Jing war neben keiner Laterne: R1 C2 ist ein Teppich (Cuifens), R10 C2 liegt neben der Laterne in R10 C3 - sie steht in R1 C3.",
      place: {
        F: { row: 8, col: 6 },
        D: { row: 7, col: 0 },
        J: { row: 0, col: 2 },
      },
    },
    {
      text: "Für Wangshu bleibt R10 C2 auf dem zentralen Platz - allein mit An Yue. An Yue ist die Mörderin!",
      place: { W: { row: 9, col: 1 } },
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
