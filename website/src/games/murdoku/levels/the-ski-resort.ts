/**
 * Das Skigebiet: the summit, three chairlifts, three trails through the
 * forest, the first aid cabin, the base with its car park and the lodge -
 * and a skier who never made it down.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 70.png`
 * (English edition, "The Ski Resort"). No page of the puzzle itself is at
 * hand, so the case is rebuilt from the solution sheet - the solver proves
 * the book's solution is the only one.
 *
 * Read from the book: the map (sixteen rows by twelve columns, irregular),
 * every object on it, the solution and the culprit's name, Jolanda.
 *
 * Reconstructed from the solution steps: the general rule (the row directly
 * north of anyone on a trail was empty - "since F is on a Trail in R8, block
 * R7, per the general clue"), Flurina's trees left and right, Gianna one row
 * south and three columns west of Flurina, Hanspeter in a chairlift row,
 * Bettina two rows north and west of him, Elsbeth the only person on a
 * chairlift with Ignaz three rows south of her, Andrin on a trail, Jolanda
 * beside a chairlift, Kurt in a car, Ignaz west of Corsin, Corsin in the
 * lodge with a man west of him, and Dario beside a ski rack.
 *
 * Invented: every name but Jolanda (Swiss placeholders with the right
 * initial; the pronouns follow "her" and "him" in the steps where they
 * appear), the German wording of all clues, the title's translation and the
 * story. The dark forest strips with their trees are drawn on the sheet
 * without a sign; here they form the unnamed area "Wald". The trees, ski
 * racks (named by step 4) and tables cannot be stood on - the wooden crates
 * are tables too, the book's standard object for a block seen from above,
 * as no step names them; the chairlift seats (two per lift), the cars (each
 * over two fields) and the lodge's chairs can. The
 * chairlifts hang off the left edge of the map, as on the sheet, so a field
 * next to a lift lies in another area - "beside a chairlift" counts it all
 * the same.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The keys of the three trails. */
const TRAILS: readonly string[] = ["A", "B", "C"];

/** The thing id of a chairlift seat. */
const LIFT = "liftSeat";

/** The four fields next to one, on the map or not. */
function around(cell: Cell): readonly Cell[] {
  return [
    { row: cell.row - 1, col: cell.col },
    { row: cell.row + 1, col: cell.col },
    { row: cell.row, col: cell.col - 1 },
    { row: cell.row, col: cell.col + 1 },
  ];
}

/** Whether a field of the map holds a thing of this id or kind. */
function holds(c: Context, cell: Cell, what: string): boolean {
  return c.inside(cell) && c.is(cell, what);
}

/** Whether the suspect stood next to a chairlift seat, whatever its area. */
function besideALift(c: Context): boolean {
  return around(c.cell).some((cell) => holds(c, cell, LIFT));
}

/** Whether the suspect had a tree directly to the left and to the right. */
function treesLeftAndRight(c: Context): boolean {
  return (
    holds(c, { row: c.cell.row, col: c.cell.col - 1 }, "tree") &&
    holds(c, { row: c.cell.row, col: c.cell.col + 1 }, "tree")
  );
}

/** Whether a chairlift hangs in the suspect's row. */
function inALiftRow(c: Context): boolean {
  return Array.from({ length: c.cols }, (_, col) => col).some((col) =>
    holds(c, { row: c.cell.row, col }, LIFT),
  );
}

/** Whether nobody but the suspect sat on a chairlift. */
function onlyOneOnALift(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => !c.is(c.cellOf(id) as Cell, LIFT));
}

/** Whether Ignaz stood exactly three rows south of the suspect. */
function ignazThreeRowsSouth(c: Context): boolean {
  const ignaz = c.cellOf("I");
  return ignaz !== undefined && ignaz.row === c.cell.row + 3;
}

/** Whether the suspect stood one row south and three columns west of Flurina. */
function southWestOfFlurina(c: Context): boolean {
  const flurina = c.cellOf("F");
  return (
    flurina !== undefined &&
    c.cell.row === flurina.row + 1 &&
    c.cell.col === flurina.col - 3
  );
}

/** Whether the suspect stood exactly two rows north of Hanspeter and west of him. */
function northWestOfHanspeter(c: Context): boolean {
  const hanspeter = c.cellOf("H");
  return (
    hanspeter !== undefined &&
    c.cell.row === hanspeter.row - 2 &&
    c.cell.col < hanspeter.col
  );
}

/** Whether Corsin stood east of the suspect. */
function corsinToTheEast(c: Context): boolean {
  const corsin = c.cellOf("C");
  return corsin !== undefined && corsin.col > c.cell.col;
}

/** Whether a man stood in the lodge west of the suspect. */
function manWestInTheLodge(c: Context): boolean {
  return c
    .peopleIn("L")
    .some((id) => c.has(id, "man") && (c.cellOf(id) as Cell).col < c.cell.col);
}

/**
 * Whether nobody stands in the row directly north of anyone on a trail - as
 * far as people are placed.
 */
function northOfTrailsEmpty(c: Context): boolean {
  const cells = c.people().map((id) => c.cellOf(id) as Cell);
  return cells
    .filter((cell) => TRAILS.includes(c.areaOf(cell) ?? ""))
    .every((cell) => cells.every((other) => other.row !== cell.row - 1));
}

/**
 * For the solver only: whether Bettina, Gianna and Ignaz, whose clues hang on
 * somebody else, still have a free field where that somebody already stands -
 * standable, in a free row and column, and on a trail only below a free row.
 */
function partnersStillFit(c: Context): boolean {
  const taken = c.people().map((id) => c.cellOf(id) as Cell);
  const open = (cell: Cell): boolean =>
    c.inside(cell) &&
    c.standable(cell) &&
    taken.every((there) => there.row !== cell.row && there.col !== cell.col) &&
    (!TRAILS.includes(c.areaOf(cell) ?? "") ||
      taken.every((there) => there.row !== cell.row - 1));
  const columns = Array.from({ length: c.cols }, (_, col) => col);
  const fits = (id: string, test: (anchor: Cell) => boolean, on: string) => {
    const anchor = c.cellOf(on);
    return c.cellOf(id) !== undefined || anchor === undefined || test(anchor);
  };
  return (
    fits(
      "B",
      (h) =>
        columns.some((col) => col < h.col && open({ row: h.row - 2, col })),
      "H",
    ) &&
    fits("G", (f) => open({ row: f.row + 1, col: f.col - 3 }), "F") &&
    fits("I", (e) => columns.some((col) => open({ row: e.row + 3, col })), "E")
  );
}

/** The case. */
export const THE_SKI_RESORT: Level = {
  id: "the-ski-resort",
  name: "Das Skigebiet",
  series: { book: "worldTravel", number: 70 },
  story:
    "Auf dem Gipfel ist die Luft dünn - und für eine Skifahrerin wurde sie heute endgültig zu dünn.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Gipfel",
      at: "auf dem Gipfel",
      ground: "snow",
      tint: "#e8eef7",
      label: { row: 2, col: 5 },
    },
    {
      key: "P",
      name: "Sessellift A",
      at: "im Sessellift A",
      ground: "snow",
      tint: "#c7b5d6",
      label: { row: 1, col: 1 },
      labelOverhang: true,
    },
    {
      key: "Q",
      name: "Sessellift B",
      at: "im Sessellift B",
      ground: "snow",
      tint: "#c7b5d6",
      label: { row: 5, col: 1 },
      labelOverhang: true,
    },
    {
      key: "R",
      name: "Sessellift C",
      at: "im Sessellift C",
      ground: "snow",
      tint: "#c7b5d6",
      label: { row: 9, col: 1 },
      labelOverhang: true,
    },
    {
      key: "A",
      name: "Piste A",
      at: "auf Piste A",
      ground: "snow",
      tint: "#dbe4f2",
      label: { row: 11, col: 1 },
    },
    {
      key: "B",
      name: "Piste B",
      at: "auf Piste B",
      ground: "snow",
      tint: "#dbe4f2",
      label: { row: 10, col: 7 },
      labelOverhang: true,
    },
    {
      key: "C",
      name: "Piste C",
      at: "auf Piste C",
      ground: "snow",
      tint: "#dbe4f2",
      label: { row: 10, col: 10 },
      labelOverhang: true,
    },
    {
      key: "W",
      name: "Wald",
      at: "im Wald",
      ground: "snow",
      tint: "#8f9bbd",
      label: { row: 6, col: 5 },
    },
    {
      key: "H",
      name: "Erste-Hilfe-Hütte",
      at: "in der Erste-Hilfe-Hütte",
      ground: "floor",
      tint: "#c9a9a6",
      label: { row: 8, col: 4 },
      labelOverhang: true,
    },
    {
      key: "X",
      name: "Talstation",
      at: "an der Talstation",
      ground: "snow",
      tint: "#f4f6fa",
      label: { row: 15, col: 5 },
    },
    {
      key: "L",
      name: "Lodge",
      at: "in der Lodge",
      ground: "floor",
      tint: "#a59f9b",
      label: { row: 15, col: 9 },
    },
  ],
  areaMap: [
    "..SSSSSSS...",
    ".PPSSSSSSS..",
    "...ASSSSCC..",
    "...AAWBWCC..",
    "...AWWBWWC..",
    ".QQAWWBBWC..",
    "...AWWWBWCC.",
    "...AHHWBWWC.",
    "...AHHWBWWC.",
    ".RRAWWWBWWC.",
    "..AAWWWBXWC.",
    ".AAAXXXXXXX.",
    "XXXXXXXXXXXX",
    "XXXXXXXLLLLL",
    "XXXXXXXLLLLL",
    "XXXXXXXLLLLL",
  ],
  thingMap: [
    ".......b....",
    ".ssr...r....",
    "............",
    ".....t.t....",
    "....tt.tt...",
    ".ss.tt..t...",
    "....ttt.t...",
    "......t.tt..",
    "......t.tt..",
    ".ss.ttt.tt..",
    "....ttt..t..",
    ".....r......",
    ".aa.........",
    "aa......cc..",
    ".....r..bb..",
    "b.aab..r..bb",
  ],
  things: {
    a: "car",
    b: "table",
    c: "chair",
    r: "skiRack",
    s: LIFT,
    t: "tree",
  },
  extraThings: {
    skiRack: {
      name: "Skiständer",
      emoji: "\u{1F3BF}",
      standable: false,
    },
    liftSeat: {
      name: "Sessellift",
      emoji: "\u{1F6A1}",
      standable: true,
      kinds: ["seat"],
    },
  },
  pieces: [
    { at: { row: 1, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 12, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 13, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 15, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 14, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 15, col: 10 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Andrin",
      pronoun: "er",
      clue: { text: "Er war auf einer Piste.", ...inArea(...TRAILS) },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bettina",
      pronoun: "sie",
      clue: {
        text: "Sie war genau zwei Reihen nördlich von Hanspeter, und westlich von ihm.",
        ...about(["H"], northWestOfHanspeter),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Corsin",
      pronoun: "er",
      clue: {
        text: "Er war in der Lodge, und ein Mann war dort westlich von ihm.",
        ...all(inArea("L"), counting(manWestInTheLodge)),
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dario",
      pronoun: "er",
      clue: { text: "Er war neben einem Skiständer.", ...beside("skiRack") },
      colour: "#4f6bd8",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Elsbeth",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Sessellift. Ignaz war genau drei Reihen südlich von ihr.",
        ...all(
          on(LIFT),
          counting(onlyOneOnALift),
          about(["I"], ignazThreeRowsSouth),
        ),
      },
      colour: "#6b21a8",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Flurina",
      pronoun: "sie",
      clue: {
        text: "Sie hatte direkt links und direkt rechts von sich einen Baum.",
        ...own(treesLeftAndRight),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "G",
      name: "Gianna",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Reihe südlich und drei Spalten westlich von Flurina.",
        ...about(["F"], southWestOfFlurina),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hanspeter",
      pronoun: "er",
      clue: {
        text: "Er war in einer Reihe, in der ein Sessellift hängt.",
        ...own(inALiftRow),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Ignaz",
      pronoun: "er",
      clue: {
        text: "Corsin war östlich von ihm.",
        ...about(["C"], corsinToTheEast),
      },
      colour: "#7c8a5a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "J",
      name: "Jolanda",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Sessellift.",
        ...own(besideALift),
      },
      colour: "#8a7d6b",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "K",
      name: "Kurt",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#6b6f8f",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B3}",
    },
    {
      id: "V",
      name: "Vreni",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
  ],
  rules: [
    {
      text: "Die Reihe direkt nördlich von jeder Person auf einer Piste war leer.",
      check: northOfTrailsEmpty,
      prune: northOfTrailsEmpty,
    },
  ],
  prune: partnersStillFit,
  hints: [
    {
      text: "Flurina hat links und rechts Bäume - das gibt es nur auf Piste B. Gianna ist eine Reihe südlich und drei Spalten westlich von ihr und kann nicht auf einer Piste sein (laut der allgemeinen Regel), denn die Reihe über ihr ist nicht leer. Damit bleibt nur: Flurina in R8 C8 und Gianna in der Erste-Hilfe-Hütte in R9 C5. (Flurina in R11 C8 und Gianna in R12 C5 geht nicht, denn R11 C8 hat nicht auf beiden Seiten Bäume.) Da Flurina in R8 auf einer Piste ist, sperre R7 - laut der allgemeinen Regel.",
      place: { F: { row: 7, col: 7 }, G: { row: 8, col: 4 } },
    },
    {
      text: "Hanspeter ist in einer Reihe mit einem Sessellift (aber laut Elsbeth nicht auf einem Sessellift), und Bettina ist zwei Reihen nördlich von ihm. In R2 kann er nicht sein (zu weit im Norden, für Bettina bliebe kein Platz), in R10 auch nicht (Flurina ist in R8, zwei Reihen nördlich von R10). Also ist Hanspeter in R6 und Bettina in R4. Beide sind auf einer Piste - sperre R3 und R5.",
    },
    {
      text: "Elsbeth sitzt auf einem Sessellift und Ignaz ist drei Reihen südlich von ihr - das geht nur mit Sessellift C (nicht mit Sessellift A, denn R5 ist leer), mit Ignaz in R13. Da R10 besetzt ist, kann Andrin, der auf einer Piste ist, nicht in R11 sein; er muss in R12 auf Piste A stehen. Sperre R11. Das isoliert Jolanda auf dem letzten freien Feld neben einem Sessellift, dann Elsbeth, dann Andrin, dann Kurt auf dem letzten Autofeld.",
      place: {
        J: { row: 0, col: 2 },
        E: { row: 9, col: 1 },
        A: { row: 11, col: 3 },
        K: { row: 13, col: 0 },
      },
    },
    {
      text: "Hanspeter ist östlich von Bettina - das isoliert ihn in R6 C10. Ignaz kann nicht in C12 sein, denn Corsin ist östlich von ihm. Damit bleibt für das letzte Feld in C12, R15 C12, nur Corsin (sonst müsste Corsin in R16 in der Lodge sein, und dort könnte niemand westlich von ihm in der Lodge stehen). Das isoliert Ignaz in R13 C11, dem letzten Feld in C11. Der Mann bei Corsin muss in R16 C9 sein. Das isoliert Bettina in R4 C7 und zeigt, dass Dario der Mann bei Corsin in der Lodge ist (R16 C9 ist das letzte Feld neben einem Skiständer). Damit bleibt Vreni allein mit Jolanda auf dem Gipfel. Jolanda ist die Mörderin!",
      place: {
        H: { row: 5, col: 9 },
        C: { row: 14, col: 11 },
        I: { row: 12, col: 10 },
        D: { row: 15, col: 8 },
        B: { row: 3, col: 6 },
        V: { row: 1, col: 5 },
      },
    },
  ],
  solution: {
    A: { row: 11, col: 3 },
    B: { row: 3, col: 6 },
    C: { row: 14, col: 11 },
    D: { row: 15, col: 8 },
    E: { row: 9, col: 1 },
    F: { row: 7, col: 7 },
    G: { row: 8, col: 4 },
    H: { row: 5, col: 9 },
    I: { row: 12, col: 10 },
    J: { row: 0, col: 2 },
    K: { row: 13, col: 0 },
    V: { row: 1, col: 5 },
  },
};
