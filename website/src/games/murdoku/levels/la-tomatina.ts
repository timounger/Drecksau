/**
 * La Tomatina: seven houses, a walkway and an alleyway in Buñol, Spain, on
 * the day of the tomato fight - and a murder among the tomato splatters.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 77.png`,
 * English edition - the puzzle page itself is missing). The solver proves the
 * solution is the only one. Vicente is the victim; whoever was alone with him
 * killed him.
 *
 * **Read from the book:** the twelve by twelve map (the seven houses, the
 * walkway, the alleyway, every bed, table, shelf, chair, plant and tomato
 * splatter, the seven doors), the solved grid, the culprit Heriberto and the
 * solution steps. Beds (each over two fields), chairs and tomato splatters
 * can be stood on; tables, shelves and plants cannot (the steps rule out
 * every field the book treats as blocked).
 *
 * **Reconstructed from the solution steps** (the clue cards are not on the
 * sheet):
 * - Alejandro "in front of a door" (steps 2, 3, 6). A field is in front of a
 *   door when the door lies on one of its sides - on either side of the wall
 *   ({@link DOORS}); the steps count R6 C5 and R6 C6, R2 C4 and R10 C4 so.
 * - Bernardo "alone in House F" (step 1).
 * - Carmen "in the Walkway" (step 6: "the only other available tomato
 *   splatters in the Walkway").
 * - Diego "the only person in a chair" (step 1).
 * - Esteban "beside a plant", Fernando "beside a table", Gonzalo "beside a
 *   shelf" (step 2).
 * - Heriberto "in the Alleyway, not on a tomato splatter" (step 1).
 * - Ignacio "south-east of Heriberto, in a different area" (step 1) - south
 *   and east of him, not necessarily on his diagonal.
 * - Juana "alone with a man who was on a bed" (step 2).
 * - Koldo "in the bottom row of a House" (steps 2, 7).
 * - The general clue "exactly six people were on a tomato splatter" (step
 *   3), as a rule.
 * - Who is a man: Alejandro, Diego, Esteban, Fernando, Gonzalo, Heriberto
 *   and Koldo (step 2 weighs them as "the man on the bed"), Ignacio ("he",
 *   step 1); Juana is a woman ("she", step 2).
 *
 * **Invented:** every name but Heriberto (placeholders with the right
 * initials, Spanish), the genders of Bernardo, Carmen and Vicente (the steps
 * do not need them), the story, the German area names, and that the L-shaped
 * green counter in House B is a table (no step needs it either way). The
 * dark round mark under Gonzalo's pawn (R8 C11) is taken as plain floor.
 *
 * **Book errors:** step 1 says "the only squares in the Alleyway northeast of
 * any part of House E"; the squares meant (R8 C8 and R8 C9) lie north-west of
 * House E, as "south-east of H" needs.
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
import type { Cell, Context, Level } from "../engine/types";

/** The doors: the two fields on either side of each. */
const DOORS: readonly (readonly [Cell, Cell])[] = [
  [
    { row: 1, col: 3 },
    { row: 2, col: 3 },
  ],
  [
    { row: 3, col: 6 },
    { row: 3, col: 7 },
  ],
  [
    { row: 6, col: 2 },
    { row: 6, col: 3 },
  ],
  [
    { row: 5, col: 4 },
    { row: 5, col: 5 },
  ],
  [
    { row: 5, col: 9 },
    { row: 6, col: 9 },
  ],
  [
    { row: 9, col: 3 },
    { row: 10, col: 3 },
  ],
  [
    { row: 11, col: 6 },
    { row: 11, col: 7 },
  ],
];

/** The keys of the seven houses. */
const HOUSES: readonly string[] = ["a", "b", "c", "d", "e", "f", "g"];

/** How many people stood on a tomato splatter, by the general clue. */
const ON_TOMATOES = 6;

/** Whether a door lies on one of a field's sides. */
function beforeDoor(c: Context): boolean {
  return DOORS.some((door) =>
    door.some((one) => one.row === c.cell.row && one.col === c.cell.col),
  );
}

/** Whether somebody stands on a thing of this id or kind. */
function standsOn(c: Context, id: string, what: string): boolean {
  const there = c.cellOf(id);
  return there !== undefined && c.is(there, what);
}

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c.people().every((id) => id === c.self || !standsOn(c, id, "chair"));
}

/** Whether the suspect stood in the bottom row of a house. */
function bottomRowOfAHouse(c: Context): boolean {
  const key = c.areaOf(c.cell) ?? "";
  return (
    HOUSES.includes(key) && c.cellsOf(key).every((one) => one.row <= c.cell.row)
  );
}

/** Whether the suspect stood south-east of Heriberto, in another area. */
function southEastOfHeriberto(c: Context): boolean {
  const heriberto = c.cellOf("H");
  return (
    heriberto !== undefined &&
    c.cell.row > heriberto.row &&
    c.cell.col > heriberto.col &&
    c.areaOf(heriberto) !== c.areaOf(c.cell)
  );
}

/**
 * Whether a field of the alleyway without a tomato splatter (where Heriberto
 * stood) lies north-west of the suspect, in another area - what Ignacio's
 * clue asks of his own field.
 */
function southEastOfTheAlleyway(c: Context): boolean {
  return c
    .cellsOf("y")
    .some(
      (one) =>
        one.row < c.cell.row &&
        one.col < c.cell.col &&
        c.standable(one) &&
        !c.is(one, "tomatoSplat") &&
        c.areaOf(c.cell) !== "y",
    );
}

/** Whether the suspect's area has a bed in it - what Juana's clue asks of her own field. */
function areaWithABed(c: Context): boolean {
  return c.cellsOf(c.areaOf(c.cell) ?? "").some((one) => c.is(one, "bed"));
}

/** Whether the suspect was alone with a man, and he was on a bed. */
function aloneWithAManOnABed(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return (
    others.length === 1 &&
    others.every((id) => c.has(id, "man") && standsOn(c, id, "bed"))
  );
}

/** How many people stood on a tomato splatter. */
function onTomatoes(c: Context): number {
  return c.people().filter((id) => standsOn(c, id, "tomatoSplat")).length;
}

/** How many people stood in the area of somebody placed, or none if not placed. */
function companyOf(c: Context, id: string): number {
  const there = c.cellOf(id);
  return there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
}

/**
 * Who can never stand on a tomato splatter: Diego on his chair, Fernando
 * beside a table (the only splatters beside one are in House F, Bernardo's
 * alone), Gonzalo beside a shelf (no splatter is) and Heriberto.
 */
const NEVER_ON_TOMATOES: readonly string[] = ["D", "F", "G", "H"];

/** For the solver only: how many of those who never stand on a splatter are still to be placed. */
function offTomatoesLater(c: Context): number {
  return NEVER_ON_TOMATOES.filter((id) => c.cellOf(id) === undefined).length;
}

/** For the solver only: whether nobody placed stands in a field's row or column. */
function lineFree(c: Context, cell: Cell): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined || (there.row !== cell.row && there.col !== cell.col)
    );
  });
}

/**
 * For the solver only: whether somebody placed, if still alone, can still get
 * company in the area - on a free field of this thing, or of any.
 */
function companyInReach(c: Context, id: string, what: string | null): boolean {
  const there = c.cellOf(id);
  const area = there === undefined ? "" : (c.areaOf(there) ?? "");
  return (
    there === undefined ||
    c.peopleIn(area).length > 1 ||
    c
      .cellsOf(area)
      .some(
        (one) =>
          c.standable(one) &&
          (what === null || c.is(one, what)) &&
          lineFree(c, one),
      )
  );
}

/** For the solver only: whether Juana's company can still be one man on a bed. */
function juanaStillPossible(c: Context): boolean {
  const juana = c.cellOf("J");
  const others =
    juana === undefined
      ? []
      : c.peopleIn(c.areaOf(juana) ?? "").filter((id) => id !== "J");
  return (
    others.length <= 1 &&
    others.every((id) => c.has(id, "man") && standsOn(c, id, "bed"))
  );
}

/**
 * For the solver only: whether every row and every column nobody stands in
 * yet still has a free field somebody could take.
 */
function everyLineOpen(c: Context): boolean {
  const taken = c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined ? [] : [there];
  });
  const freeRows = Array.from({ length: c.rows }, (_, at) => at).filter((at) =>
    taken.every((one) => one.row !== at),
  );
  const freeCols = Array.from({ length: c.cols }, (_, at) => at).filter((at) =>
    taken.every((one) => one.col !== at),
  );
  const open = (row: number, col: number): boolean => {
    const cell = { row, col };
    return (
      c.standable(cell) &&
      (c.cellOf("D") === undefined || !c.is(cell, "chair")) &&
      (c.cellOf("B") === undefined || c.areaOf(cell) !== "f")
    );
  };
  return (
    freeRows.every((row) => freeCols.some((col) => open(row, col))) &&
    freeCols.every((col) => freeRows.some((row) => open(row, col)))
  );
}

/**
 * For the solver only: whether a partial placement can still be finished -
 * nobody but Diego on a chair, nobody but Bernardo in House F, Juana with
 * nobody or one man on a bed, at most two people in Vicente's area, company
 * still in reach for both of them, a free
 * field left in every free row and column, and six on and six off a tomato
 * splatter still in reach.
 */
function stillPossible(c: Context): boolean {
  const people = c.people();
  const tomatoes = onTomatoes(c);
  return (
    people.every((id) => id === "D" || !standsOn(c, id, "chair")) &&
    c.peopleIn("f").every((id) => id === "B") &&
    juanaStillPossible(c) &&
    companyInReach(c, "J", "bed") &&
    companyInReach(c, "V", null) &&
    companyOf(c, "V") <= 2 &&
    everyLineOpen(c) &&
    tomatoes <= ON_TOMATOES &&
    people.length - tomatoes + offTomatoesLater(c) <= ON_TOMATOES &&
    tomatoes + c.level.suspects.length - people.length - offTomatoesLater(c) >=
      ON_TOMATOES
  );
}

/** The case. */
export const LA_TOMATINA: Level = {
  id: "la-tomatina-bunol",
  name: "La Tomatina",
  series: { book: "worldTravel", number: 77 },
  story:
    "Bei der Tomatenschlacht in Buñol fliegt alles durch die Gassen - aber nicht jeder rote Fleck stammt von einer Tomate.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "a",
      name: "Haus A",
      at: "in Haus A",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 3, col: 0 },
    },
    {
      key: "b",
      name: "Haus B",
      at: "in Haus B",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 3, col: 8 },
    },
    {
      key: "c",
      name: "Haus C",
      at: "in Haus C",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 7, col: 0 },
    },
    {
      key: "d",
      name: "Haus D",
      at: "in Haus D",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 7, col: 6 },
    },
    {
      key: "e",
      name: "Haus E",
      at: "in Haus E",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 8, col: 10 },
    },
    {
      key: "f",
      name: "Haus F",
      at: "in Haus F",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 11, col: 1 },
    },
    {
      key: "g",
      name: "Haus G",
      at: "in Haus G",
      ground: "floor",
      tint: "#f3c6c6",
      label: { row: 11, col: 9 },
    },
    {
      key: "w",
      name: "Gehweg",
      at: "auf dem Gehweg",
      ground: "stone",
      tint: "#bcd3ee",
      label: { row: 4, col: 6 },
    },
    {
      key: "y",
      name: "Gasse",
      at: "in der Gasse",
      ground: "path",
      tint: "#ecdcab",
      label: { row: 9, col: 1 },
    },
  ],
  areaMap: [
    "aaaawwbbbbbb",
    "aaaawwbbbbbb",
    "aaawwwwbbbbb",
    "aaawwwwbbbbb",
    "wwwwwwwwwwww",
    "ccwwwddddwee",
    "cccwwddddeee",
    "cccwwddyyeee",
    "yyyyyyyyyeee",
    "yyyyyyyggggg",
    "yffffyyggggg",
    "yffffyyggggg",
  ],
  thingMap: [
    "..t..pbt.stt",
    ".xh.x.bp...t",
    ".b..xx.x.b..",
    "tbt...x..bs.",
    "x.x..xpx.xpt",
    ".xpx..bh..ht",
    "s......bth.h",
    "t...xs.xxx.s",
    "x.x.x..xx..p",
    "....h..shths",
    "p..xt.x.bbx.",
    "x.bbxx...x..",
  ],
  things: {
    b: "bed",
    h: "chair",
    p: "plant",
    s: "shelf",
    t: "table",
    x: "tomatoSplat",
  },
  extraThings: {
    tomatoSplat: {
      name: "Tomatenfleck",
      emoji: "\u{1F345}",
      standable: true,
    },
  },
  pieces: [
    { at: { row: 2, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 0, col: 6 }, rows: 2, cols: 1 },
    { at: { row: 2, col: 9 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 6 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 11, col: 2 }, rows: 1, cols: 2 },
  ],
  // The L-shaped counter in the kitchen of House B.
  shapes: [
    [
      { row: 0, col: 10 },
      { row: 0, col: 11 },
      { row: 1, col: 11 },
    ],
  ],
  windows: [
    { at: { row: 1, col: 3 }, side: "bottom", door: true },
    { at: { row: 3, col: 6 }, side: "right", door: true },
    { at: { row: 6, col: 2 }, side: "right", door: true },
    { at: { row: 5, col: 4 }, side: "right", door: true },
    { at: { row: 5, col: 9 }, side: "bottom", door: true },
    { at: { row: 9, col: 3 }, side: "bottom", door: true },
    { at: { row: 11, col: 6 }, side: "right", door: true },
  ],
  suspects: [
    {
      id: "A",
      name: "Alejandro",
      pronoun: "er",
      clue: { text: "Er war vor einer Tür.", ...own(beforeDoor) },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bernardo",
      pronoun: "er",
      clue: {
        text: "Er war allein in Haus F.",
        ...all(
          inArea("f"),
          counting((c) => c.peopleIn("f").length === 1),
        ),
      },
      colour: "#15803d",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Carmen",
      pronoun: "sie",
      clue: { text: "Sie war auf dem Gehweg.", ...inArea("w") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Diego",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Stuhl.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#3b82f6",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Esteban",
      pronoun: "er",
      clue: { text: "Er war neben einer Pflanze.", ...beside("plant") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "F",
      name: "Fernando",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Gonzalo",
      pronoun: "er",
      clue: { text: "Er war neben einem Regal.", ...beside("shelf") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "H",
      name: "Heriberto",
      pronoun: "er",
      clue: {
        text: "Er war in der Gasse, aber nicht auf einem Tomatenfleck.",
        ...all(inArea("y"), not(on("tomatoSplat"))),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Ignacio",
      pronoun: "er",
      clue: {
        text: "Er war südöstlich von Heriberto, in einem anderen Bereich.",
        ...all(own(southEastOfTheAlleyway), about(["H"], southEastOfHeriberto)),
      },
      colour: "#6b8f5e",
      face: "\u{1F466}\u{1F3FB}",
    },
    {
      id: "J",
      name: "Juana",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit einem Mann, der auf einem Bett war.",
        ...all(own(areaWithABed), counting(aloneWithAManOnABed)),
      },
      colour: "#a8a29e",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "K",
      name: "Koldo",
      pronoun: "er",
      clue: {
        text: "Er war in der untersten Reihe eines Hauses.",
        ...own(bottomRowOfAHouse),
      },
      colour: "#64748b",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "V",
      name: "Vicente",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Genau sechs Personen waren auf einem Tomatenfleck.",
      check: (c: Context): boolean => onTomatoes(c) === ON_TOMATOES,
      prune: stillPossible,
    },
  ],
  hints: [
    {
      text: "Bernardo ist allein in Haus F, Diego ist die einzige Person auf einem Stuhl, und Heriberto ist in der Gasse, aber nicht auf einem Tomatenfleck. Wo kann Ignacio sein? Er ist südöstlich von Heriberto, in einem anderen Bereich. Das geht nur in Haus E, F oder G. Haus E scheidet aus: Die einzigen Felder der Gasse nordwestlich von Haus E sind die Tomatenflecken in R8. Haus F scheidet aus, weil Bernardo dort allein ist. Ignacio ist also in Haus G, und weil er nicht auf einem Stuhl sitzt (laut Diegos Hinweis), in R11 oder R12. Bernardo und Ignacio belegen R11 und R12 in irgendeiner Reihenfolge; sperre die Felder der Gasse in diesen Zeilen.",
    },
    {
      text: "Juana war allein mit einem Mann auf einem Bett. Das geht nicht in Haus F (dort ist Bernardo allein) und nicht in Haus G: Mit Ignacio dort müsste sie in R10 auf einem Stuhl sein, doch Diego ist die einzige Person auf einem Stuhl. Der Mann auf dem Bett ist auch nicht Alejandro (kein Bett liegt vor einer Tür), Diego (Stuhl) oder Heriberto (Gasse). Es bleiben Esteban (R2 C7 neben einer Pflanze), Fernando (R1 C7, R4 C2 oder R7 C7 neben einem Tisch), Gonzalo (R4 C10 neben einem Regal) und Koldo (R4 C2 oder R4 C10 in der untersten Reihe eines Hauses). Alle Möglichkeiten sperren R4 C7.",
    },
    {
      text: "Ohne R4 C7 kann Alejandro, der vor einer Tür ist, nicht auf einem Tomatenfleck sein (der einzige andere Tomatenfleck vor einer Tür ist in Haus F, wo Bernardo allein ist). Genau sechs der zwölf Personen sind auf einem Tomatenfleck, also sechs nicht: Alejandro, Diego (kein Tomatenfleck ist ein Stuhl), Fernando (kein Tomatenfleck liegt neben einem Tisch, außer in Haus F), Gonzalo (kein Tomatenfleck liegt neben einem Regal), Heriberto (laut seinem Hinweis) und Koldo (kein Tomatenfleck liegt in der untersten Reihe eines Hauses, außer in R12, die nicht frei ist). Alle anderen - Bernardo, Carmen, Esteban, Ignacio, Juana und Vicente - müssen auf einem Tomatenfleck sein.",
    },
    {
      text: "Bernardo und Ignacio sind in R11 und R12; sperre alle Felder in R11 und R12, die keine Tomatenflecken sind.",
    },
    {
      text: "Juana kann nicht in R2 C2 sein, sonst sperrt sie das Bett in ihrem Bereich. Das isoliert Juana auf dem letzten Tomatenfleck in einem Bereich mit Bett: R3 C8. Sie war allein mit jemandem auf einem Bett, also sperre alle Felder in Haus B, die kein Bett sind. Damit ist in C12 nur noch R7 C12 frei. Dort muss jemand sein, und das kann nur Diego sein, die einzige Person auf einem Stuhl. Sperre alle anderen Stühle.",
      place: { J: { row: 2, col: 7 }, D: { row: 6, col: 11 } },
    },
    {
      text: "Alle übrigen Felder vor einer Tür liegen in R6 oder C4, und Alejandro steht auf einem davon; sperre das Kreuzungsfeld R6 C4. Damit ist Esteban in R5 (auf einem der drei übrigen Tomatenflecken neben einer Pflanze, in C3, C6 oder C10), und Carmen auf einem Tomatenfleck in R2 C5 oder R8 C5 (die einzigen übrigen Tomatenflecken auf dem Gehweg). Das isoliert Bernardo in R11 C4, dann Ignacio in R12 C10, dann Alejandro in R6 C6 (das letzte Feld vor einer Tür), dann Esteban in R5 C3.",
      place: {
        B: { row: 10, col: 3 },
        I: { row: 11, col: 9 },
        A: { row: 5, col: 5 },
        E: { row: 4, col: 2 },
      },
    },
    {
      text: "Allein mit Juana kann jetzt nur noch Fernando sein, in R1 C7 neben dem Tisch. Das isoliert Gonzalo in R8 C11 (das letzte Feld neben einem Regal), dann Carmen in R2 C5 und Koldo in R4 C2 (das letzte Feld in der untersten Reihe eines Hauses). Das isoliert Heriberto in R10 C1 (das letzte Feld der Gasse ohne Tomatenfleck), dann Vicente, allein mit Heriberto in der Gasse. Heriberto ist der Mörder!",
      place: {
        F: { row: 0, col: 6 },
        G: { row: 7, col: 10 },
        C: { row: 1, col: 4 },
        K: { row: 3, col: 1 },
        H: { row: 9, col: 0 },
        V: { row: 8, col: 8 },
      },
    },
  ],
  solution: {
    A: { row: 5, col: 5 },
    B: { row: 10, col: 3 },
    C: { row: 1, col: 4 },
    D: { row: 6, col: 11 },
    E: { row: 4, col: 2 },
    F: { row: 0, col: 6 },
    G: { row: 7, col: 10 },
    H: { row: 9, col: 0 },
    I: { row: 11, col: 9 },
    J: { row: 2, col: 7 },
    K: { row: 3, col: 1 },
    V: { row: 8, col: 8 },
  },
};
