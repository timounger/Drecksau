/**
 * Mit Muskelkraft: three houses, two pavements, a bicycle lane, a canal and a
 * park in Copenhagen - and a murdered cyclist.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from its solution
 * sheet `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 76.png`
 * (the solver proves the solution is the only one). There is no picture of
 * the puzzle page, so only this is read off the book:
 * - the map (areas, beds, chairs, tables, shelves, plants, flowers, trees,
 *   the statue, the lampposts and the bicycles), the solved grid and the
 *   culprit;
 * - the name Frederik ("Frederik is the murderer!").
 *
 * Reconstructed from the (English) solution steps:
 * - the general clue (exactly one person on a bicycle, one on a bed and one
 *   on a chair - steps 5 to 8);
 * - Astrid's clue "in a corner of an area" (step 10);
 * - Birte's clue "alone in House A" (steps 1 and 6);
 * - Carsten's clue "beside a table" (step 7);
 * - Dorthe's clue "in the Park, with someone beside the statue" (step 3);
 * - Emma's clue "on a pavement beside a lamppost, like exactly one other
 *   person on the same pavement" (steps 2 and 10);
 * - Frederik's clue "on the same diagonal as Birte" (step 9: "every square
 *   that shares a diagonal with the bed in House A");
 * - Gustav's clue "the only person beside flowers" (steps 1 and 4);
 * - Henrik's clue "beside a shelf or a tree" (step 1);
 * - Ida's clue "south of Birte" (step 10);
 * - Jonas's clue "beside a bicycle" (step 5).
 *
 * Invented: every name but Frederik (placeholders with the right initials;
 * Danish after Frederik, the canal and the bicycles), the pronouns of those
 * the steps do not call "he" or "she", the German title and the story, and
 * the kinds of a few objects: the flat boxes in the houses are tables, the
 * chest of drawers in House C and the bookcase in House A are shelves. The
 * hidden fields are read from the steps: Birte lies on the bed, Dorthe sits
 * on a chair and Ida on a bicycle; the others are empty.
 *
 * The map is eleven by eleven. Beds, chairs and bicycles can be stood on;
 * tables, shelves, plants, flowers, trees, the statue and the lampposts
 * cannot. The canal is water and has nobody in it.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The keys of the two pavements. */
const PAVEMENTS: readonly string[] = ["N", "S"];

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

/** Where everybody placed stands, with their ids. */
function placed(c: Context): readonly { id: string; cell: Cell }[] {
  return c.people().flatMap((id) => {
    const cell = c.cellOf(id);
    return cell === undefined ? [] : [{ id, cell }];
  });
}

/** How many placed people stand where the test holds. */
function howMany(c: Context, test: (cell: Cell) => boolean): number {
  return placed(c).filter((one) => test(one.cell)).length;
}

/** Whether a field is on a pavement, beside a lamppost. */
function lampOnPavement(c: Context, cell: Cell): boolean {
  return (
    PAVEMENTS.includes(c.areaOf(cell) ?? "") && c.beside(cell, "streetLamp")
  );
}

/**
 * Whether exactly two people stood on a pavement beside a lamppost, both on
 * the same pavement - the suspect one of them.
 */
function twoUnderLamps(c: Context): boolean {
  const lit = placed(c).filter((one) => lampOnPavement(c, one.cell));
  return (
    lit.length === 2 &&
    lit.some((one) => one.id === c.self) &&
    c.areaOf(lit[0].cell) === c.areaOf(lit[1].cell)
  );
}

/** Whether somebody else in the Park stood beside the statue. */
function companyAtStatue(c: Context): boolean {
  return placed(c).some(
    (one) =>
      one.id !== c.self &&
      c.areaOf(one.cell) === "P" &&
      c.beside(one.cell, "statue"),
  );
}

/** Whether nobody but the suspect stood beside flowers. */
function onlyOneBesideFlowers(c: Context): boolean {
  return placed(c).every(
    (one) => one.id === c.self || !c.beside(one.cell, "flowers"),
  );
}

/** Whether the suspect was alone in the area. */
function aloneHere(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** Whether the suspect stood on the same diagonal as Birte. */
function diagonalToBirte(c: Context): boolean {
  const birte = c.cellOf("B");
  return (
    birte !== undefined &&
    Math.abs(birte.row - c.cell.row) === Math.abs(birte.col - c.cell.col)
  );
}

/** Whether the suspect stood south of Birte. */
function southOfBirte(c: Context): boolean {
  const birte = c.cellOf("B");
  return birte !== undefined && c.cell.row > birte.row;
}

/** Whether at most one person each was on a bicycle, a bed and a chair. */
function atMostOneEach(c: Context): boolean {
  return ["bicycle", "bed", "chair"].every(
    (what) => howMany(c, (cell) => c.is(cell, what)) <= 1,
  );
}

/** Whether exactly one person each was on a bicycle, a bed and a chair. */
function exactlyOneEach(c: Context): boolean {
  return ["bicycle", "bed", "chair"].every(
    (what) => howMany(c, (cell) => c.is(cell, what)) === 1,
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
  const gustav = placed(c).filter((one) => c.beside(one.cell, "flowers"));
  const lit = howMany(c, (cell) => lampOnPavement(c, cell));
  const victim = c.cellOf("V");
  return (
    gustav.every((one) => one.id === "G") &&
    c.peopleIn("A").every((id) => id === "B") &&
    lit <= 2 &&
    (lit === 2 || canStillTake(c, (cell) => lampOnPavement(c, cell))) &&
    ["bicycle", "bed", "chair"].every(
      (what) =>
        howMany(c, (cell) => c.is(cell, what)) === 1 ||
        canStillTake(c, (cell) => c.is(cell, what)),
    ) &&
    (victim === undefined ||
      crowdAround(c, "V") === 2 ||
      canStillTake(c, (cell) => c.areaOf(cell) === c.areaOf(victim))) &&
    crowdAround(c, "V") <= 2
  );
}

/** Whether a free field (row and column still empty) passes the test. */
function canStillTake(c: Context, test: (cell: Cell) => boolean): boolean {
  const taken = placed(c).map((one) => one.cell);
  let found = false;
  for (let row = 0; row < c.rows && !found; row += 1) {
    for (let col = 0; col < c.cols && !found; col += 1) {
      const cell = { row, col };
      found =
        !taken.some((there) => there.row === row || there.col === col) &&
        c.standable(cell) &&
        test(cell);
    }
  }
  return found;
}

/** The case. */
export const PEDAL_POWER: Level = {
  id: "pedal-power",
  name: "Mit Muskelkraft",
  series: { book: "worldTravel", number: 76 },
  story: "In der Stadt der Fahrräder kam einer nicht mehr zum Treten.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "N",
      name: "Nördlicher Gehweg",
      at: "auf dem nördlichen Gehweg",
      ground: "stone",
      tint: "#a9adc6",
      label: { row: 0, col: 3 },
    },
    {
      key: "K",
      name: "Kanal",
      at: "im Kanal",
      ground: "water",
      label: { row: 4, col: 9 },
    },
    {
      key: "A",
      name: "Haus A",
      at: "in Haus A",
      ground: "floor",
      tint: "#a8d4a0",
      label: { row: 4, col: 0 },
    },
    {
      key: "B",
      name: "Haus B",
      at: "in Haus B",
      ground: "floor",
      tint: "#a9c2d6",
      label: { row: 4, col: 3 },
    },
    {
      key: "C",
      name: "Haus C",
      at: "in Haus C",
      ground: "floor",
      tint: "#f1d55a",
      label: { row: 4, col: 6 },
    },
    {
      key: "L",
      name: "Radweg",
      at: "auf dem Radweg",
      ground: "stone",
      tint: "#f0b8b8",
      label: { row: 6, col: 8 },
    },
    {
      key: "S",
      name: "Südlicher Gehweg",
      at: "auf dem südlichen Gehweg",
      ground: "stone",
      tint: "#b3b8cf",
      label: { row: 7, col: 4 },
    },
    {
      key: "P",
      name: "Park",
      at: "im Park",
      ground: "grass",
      label: { row: 10, col: 2 },
    },
  ],
  areaMap: [
    "NNNNNNNNNKK",
    "AAABBBCCNKK",
    "AAABBBCCNKK",
    "AABBBCCCNKK",
    "AABBBCCCNKK",
    "LLLLLLLLLLL",
    "LLLLLLLLLLL",
    "SSSSSSSSSSS",
    "PPPPPPPPPPS",
    "PPPPPPPPPPS",
    "PPPPPPPPPPS",
  ],
  thingMap: [
    "l.....l....",
    "bhsbTpph...",
    "b.hb.......",
    "..f.hb.....",
    "T.T..bTsl..",
    "...c.....c.",
    "....c.c....",
    "..l..l..l..",
    ".hft.u...f.",
    "f...f.h...l",
    ".....f.h.t.",
  ],
  things: {
    T: "table",
    b: "bed",
    c: "bicycle",
    f: "flowers",
    h: "chair",
    l: "streetLamp",
    p: "plant",
    s: "shelf",
    t: "tree",
    u: "statue",
  },
  extraThings: {
    bicycle: { name: "Fahrrad", emoji: "\u{1F6B2}", standable: true },
    streetLamp: { name: "Laterne", emoji: "\u{1F3EE}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 3, col: 5 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Astrid",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke eines Bereichs.",
        ...own((c) => inCorner(c, c.cell)),
      },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Birte",
      pronoun: "sie",
      clue: {
        text: "Sie war allein in Haus A.",
        ...all(inArea("A"), counting(aloneHere)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B3}",
    },
    {
      id: "C",
      name: "Carsten",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Dorthe",
      pronoun: "sie",
      clue: {
        text: "Sie war im Park, zusammen mit einer Person, die neben der Statue stand.",
        ...all(inArea("P"), counting(companyAtStatue)),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Emma",
      pronoun: "sie",
      clue: {
        text: "Sie war auf einem Gehweg neben einer Laterne - und genau eine weitere Person auch, auf demselben Gehweg.",
        ...all(
          own((c) => lampOnPavement(c, c.cell)),
          counting(twoUnderLamps),
        ),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Frederik",
      pronoun: "er",
      clue: {
        text: "Er war auf derselben Diagonale wie Birte.",
        ...about(["B"], diagonalToBirte),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gustav",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person neben Blumen.",
        ...all(beside("flowers"), counting(onlyOneBesideFlowers)),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "H",
      name: "Henrik",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Regal oder einem Baum.",
        ...own((c) => c.beside(c.cell, "shelf") || c.beside(c.cell, "tree")),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Ida",
      pronoun: "sie",
      clue: {
        text: "Sie war südlich von Birte.",
        ...about(["B"], southOfBirte),
      },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "J",
      name: "Jonas",
      pronoun: "er",
      clue: { text: "Er war neben einem Fahrrad.", ...beside("bicycle") },
      colour: "#a16207",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Viggo",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FB}",
    },
  ],
  rules: [
    {
      text: "Genau eine Person war auf einem Fahrrad, genau eine auf einem Bett und genau eine auf einem Stuhl.",
      check: exactlyOneEach,
      prune: atMostOneEach,
    },
  ],
  hints: [
    {
      text: "Henrik ist neben einem Regal oder einem Baum, aber laut Gustavs Hinweis nicht neben Blumen, und laut Birtes Hinweis nicht in Haus A. Damit bleiben für Henrik nur zwei Felder: R4 C8 oder R11 C9. Schließe die Kreuzungsfelder R4 C9 und R11 C8 aus.",
      cross: [
        { row: 3, col: 8 },
        { row: 10, col: 7 },
      ],
    },
    {
      text: "Da R4 C9 ausgeschlossen ist, können die beiden Personen, die laut Emmas Hinweis auf einem Gehweg neben einer Laterne stehen, nur auf dem südlichen Gehweg sein - eine in R8 und eine in C11. Schließe den Rest von C11 aus, dazu R8 C1 (es liegt nicht neben einer Laterne) und das Kreuzungsfeld R8 C11.",
    },
    {
      text: "Dorthe ist im Park mit jemandem neben der Statue. Die beiden und wer auch immer auf dem südlichen Gehweg in C11 steht, belegen R9 bis R11 in irgendeiner Reihenfolge - also alle Personen dieser drei Zeilen. Henrik kann daher nicht in R11 sein und steht in R4 C8.",
      place: { H: { row: 3, col: 7 } },
    },
    {
      text: "Da R4 belegt ist, kann Gustav, der neben Blumen steht, nur noch im Park sein. Er ist also die Person bei Dorthe und steht neben der Statue, in R9 C5 oder R10 C6. Schließe alle anderen Felder neben Blumen aus.",
    },
    {
      text: "Jonas ist neben einem Fahrrad, und laut der allgemeinen Regel sitzt jemand anderes auf einem Fahrrad. Zusammen belegen sie R6 und R7; schließe jedes Feld auf dem Radweg aus, das weder ein Fahrrad ist noch neben einem liegt.",
    },
    {
      text: "In C1 sind nur noch die Felder auf dem Bett in Haus A frei; dort muss Birte sein. Birte ist allein, also schließe alle anderen Felder in Haus A aus. Außerdem liegt laut der allgemeinen Regel niemand sonst auf einem Bett; schließe die Betten in Haus B und Haus C aus.",
    },
    {
      text: "Jetzt ist nur noch ein Stuhl frei: R10 C7. Laut der allgemeinen Regel sitzt dort jemand - das ist Dorthes Platz im Park. Das isoliert Gustav in R9 C5, dann Carsten auf dem letzten Feld neben einem Tisch (R5 C4) und eine noch unbekannte Person in R11 C11.",
      place: {
        D: { row: 9, col: 6 },
        G: { row: 8, col: 4 },
        C: { row: 4, col: 3 },
      },
    },
    {
      text: "Laut der allgemeinen Regel sitzt jemand auf dem letzten freien Fahrrad, in R6 C10. Das isoliert Jonas auf dem letzten Feld neben einem Fahrrad (R7 C6) und eine Person in R8 C2, dem letzten freien Feld in R8.",
      place: { J: { row: 6, col: 5 } },
    },
    {
      text: "Jedes Feld, das mit dem Bett in Haus A auf einer Diagonale liegt, ist ausgeschlossen oder besetzt - bis auf R1 C3. Das isoliert Birte in R3 C1 und Frederik in R1 C3.",
      place: { B: { row: 2, col: 0 }, F: { row: 0, col: 2 } },
    },
    {
      text: "Das isoliert Astrid in der letzten freien Ecke eines Bereichs (R11 C11). Damit ist Emma die andere Person auf dem südlichen Gehweg, in R8 C2. Ida steht auf dem letzten freien Feld südlich von Birte - sie ist die Person auf dem Fahrrad in R6 C10. Viggo bleibt allein mit Frederik auf dem nördlichen Gehweg. Frederik ist der Mörder!",
      place: {
        A: { row: 10, col: 10 },
        E: { row: 7, col: 1 },
        I: { row: 5, col: 9 },
        V: { row: 1, col: 8 },
      },
    },
  ],
  prune: stillPossible,
  solution: {
    A: { row: 10, col: 10 },
    B: { row: 2, col: 0 },
    C: { row: 4, col: 3 },
    D: { row: 9, col: 6 },
    E: { row: 7, col: 1 },
    F: { row: 0, col: 2 },
    G: { row: 8, col: 4 },
    H: { row: 3, col: 7 },
    I: { row: 5, col: 9 },
    J: { row: 6, col: 5 },
    V: { row: 1, col: 8 },
  },
};
