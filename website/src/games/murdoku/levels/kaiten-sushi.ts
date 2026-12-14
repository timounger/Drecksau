/**
 * Kaiten-Sushi: a conveyor belt sushi bar with the entrance, three tables,
 * the bar seats, the chefs' island and the washroom - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, built from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 66.png`) -
 * the puzzle page is missing. The solver proves the solution is the only
 * one.
 *
 * Read from the book: the map (ten by ten, the eight areas, the conveyor
 * belt round the chefs' island - drawn as one piece, the plates on top -,
 * the tables - the bar counter over three fields, the counters on the
 * chefs' island and the two grey blocks in the washroom are tables too, the
 * book's standard object for a block seen from above -, chairs, plants and
 * carpets, the washroom's over four fields with one of the tables on it;
 * Dana stands on a chair, its edge shows below her pawn), where the three
 * kinds of sushi lie (maki on the blue plates, nigiri on the pink ones, shrimp rolls
 * on the green ones - told apart by the steps: R4 C1 and R3 C9 are "beside
 * maki", R5 C4 and R9 C3 beside shrimp rolls, R7 C7 beside nigiri), the
 * solution, the murderer's name (Chiyoko) and the steps of the solution,
 * translated as the hints. The two fields under Fumiko (R8 C8) and Isamu
 * (R10 C6) are hidden: by step 6 Fumiko sits on "the last chair", Isamu
 * stands where no plate is beside him (drawn as floor).
 *
 * Reconstructed from the solution steps: the general clue that only the
 * chefs (Akira and Bunta) were on the chefs' island (step 1); Gorō in C10
 * and Fumiko on a chair (steps 1 and 6) - the page shows Dana on a chair
 * too, so Fumiko's clue is reconstructed as "the only one on a chair without
 * a plate beside it", which keeps Gorō off the chairs in R6 C10 and R8
 * C10; Akira beside the same kind of sushi as Dana, Bunta beside the same kind as Hana, Chiyoko beside a kind
 * nobody else was beside (step 1, "whichever pair is beside maki (A/D or
 * B/H) ... C must be beside the remaining type"); Dana beside a plate and at
 * a table with a man (steps 2 and 4); Eiji on a carpet (step 3); Hana alone
 * (step 5); Isamu not beside a plate (step 6). A plate counts beside a field
 * across the belt's edge too - the chefs reach the sushi on the belt.
 *
 * Invented: every name but Chiyoko (Japanese names with the book's
 * initials, Dana a tourist; pronouns where the steps give none - Dana and
 * Hana are women, Isamu a man, as the steps say), the story line, and that
 * the washroom's seats count as chairs.
 */
import {
  about,
  all,
  alone,
  column,
  counting,
  not,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- fields and columns as printed */

/** The three kinds of sushi, by thing id. */
const SUSHI = ["maki", "nigiri", "shrimpRoll"] as const;

/** The trait of the two chefs. */
const CHEF = "chef";

/** The key of the chefs' island. */
const ISLAND = "I";

/** The four tables a guest can sit at, each by its fields. */
const TABLES: readonly (readonly Cell[])[] = [
  [
    { row: 0, col: 5 },
    { row: 0, col: 6 },
    { row: 0, col: 7 },
    { row: 1, col: 5 },
    { row: 1, col: 6 },
    { row: 1, col: 7 },
  ],
  [
    { row: 3, col: 8 },
    { row: 4, col: 8 },
    { row: 5, col: 8 },
  ],
  [
    { row: 4, col: 0 },
    { row: 4, col: 1 },
    { row: 5, col: 0 },
    { row: 5, col: 1 },
  ],
  [
    { row: 8, col: 3 },
    { row: 8, col: 4 },
    { row: 9, col: 3 },
    { row: 9, col: 4 },
  ],
];

/** The four fields round one, inside the map - across area borders too. */
function around(c: Context, cell: Cell): readonly Cell[] {
  return [
    { row: cell.row - 1, col: cell.col },
    { row: cell.row + 1, col: cell.col },
    { row: cell.row, col: cell.col - 1 },
    { row: cell.row, col: cell.col + 1 },
  ].filter((next) => c.inside(next));
}

/** The kinds of sushi beside a field. */
function sushiBeside(c: Context, cell: Cell): readonly string[] {
  return SUSHI.filter((kind) =>
    around(c, cell).some((next) => c.thingAt(next) === kind),
  );
}

/** Whether a field has a plate of sushi beside it. */
function besidePlate(c: Context): boolean {
  return sushiBeside(c, c.cell).length > 0;
}

/**
 * The check that the suspect stood beside a kind of sushi that another
 * stood beside too.
 *
 * @param other - the other one's id
 * @returns the check
 */
function sameSushiAs(other: string): (c: Context) => boolean {
  return (c) => {
    const there = c.cellOf(other);
    const mine = sushiBeside(c, c.cell);
    return (
      there !== undefined &&
      sushiBeside(c, there).some((kind) => mine.includes(kind))
    );
  };
}

/** Whether nobody else stood beside a kind of sushi the suspect stood beside. */
function sushiOfHerOwn(c: Context): boolean {
  const others = c
    .people()
    .filter((id) => id !== c.self)
    .flatMap((id) => {
      const there = c.cellOf(id);
      return there === undefined ? [] : sushiBeside(c, there);
    });
  return sushiBeside(c, c.cell).some((kind) => !others.includes(kind));
}

/** The tables a field is at. */
function tablesAt(c: Context, cell: Cell): readonly number[] {
  return TABLES.flatMap((table, index) =>
    table.some((part) =>
      around(c, cell).some(
        (next) => next.row === part.row && next.col === part.col,
      ),
    )
      ? [index]
      : [],
  );
}

/** Whether a man sat at the same table as the suspect. */
function atTableWithAMan(c: Context): boolean {
  const mine = tablesAt(c, c.cell);
  return c
    .people()
    .filter((id) => id !== c.self && c.has(id, "man"))
    .some((id) => {
      const there = c.cellOf(id);
      return (
        there !== undefined &&
        tablesAt(c, there).some((table) => mine.includes(table))
      );
    });
}

/** Whether nobody but the suspect sat on a chair without a plate beside it. */
function onlyOneOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return (
        there === undefined ||
        !c.is(there, "chair") ||
        sushiBeside(c, there).length > 0
      );
    });
}

/** The case. */
export const KAITEN_SUSHI: Level = {
  id: "kaiten-sushi",
  name: "Kaiten-Sushi",
  series: { book: "worldTravel", number: 66 },
  story:
    "Die Teller drehen ihre Runden auf dem Band - nur ein Gast steht nicht mehr auf.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "N",
      name: "Eingang",
      at: "im Eingang",
      ground: "floor",
      tint: "#e2cdb8",
      label: { row: 1, col: 2 },
    },
    {
      key: "O",
      name: "Tisch 1",
      at: "an Tisch 1",
      ground: "floor",
      tint: "#d8bfa8",
      label: { row: 1, col: 7 },
    },
    {
      key: "T",
      name: "Tisch 2",
      at: "an Tisch 2",
      ground: "floor",
      tint: "#d8bfa8",
      label: { row: 7, col: 0 },
    },
    {
      key: "K",
      name: "Förderband",
      at: "auf dem Förderband",
      ground: "stone",
      tint: "#8fb3b3",
      label: { row: 7, col: 3 },
    },
    {
      key: ISLAND,
      name: "Kocheninsel",
      at: "auf der Kocheninsel",
      ground: "floor",
      tint: "#ececec",
      label: { row: 4, col: 5 },
    },
    {
      key: "S",
      name: "Bar",
      at: "an der Bar",
      ground: "floor",
      tint: "#d8bfa8",
      label: { row: 6, col: 8 },
    },
    {
      key: "D",
      name: "Tisch 3",
      at: "an Tisch 3",
      ground: "floor",
      tint: "#d8bfa8",
      label: { row: 9, col: 4 },
    },
    {
      key: "W",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#aab4c8",
      label: { row: 9, col: 8 },
    },
  ],
  areaMap: [
    "NNNNOOOOOO",
    "NNNNOOOOOO",
    "TTKKKKKKSS",
    "TTKIIIIKSS",
    "TTKIIIIKSS",
    "TTKIIKKKSS",
    "TTKIIKSSSS",
    "TTKKKKDWWW",
    "DDDDDDDWWW",
    "DDDDDDDWWW",
  ],
  groundMap: [
    "..........",
    "ccc.......",
    "..........",
    "..........",
    "..........",
    "..........",
    "..........",
    "..........",
    "cc......cc",
    "cc......cc",
  ],
  grounds: { ".": "floor", c: "carpet" },
  thingMap: [
    "p...cstt..",
    "....cttsc.",
    "..bbmnsb.p",
    ".cb....bmc",
    "mts.t..bsc",
    "ttbt.bnbtc",
    ".cbtmb....",
    ".pbbbb.c.c",
    "..csnc.t.t",
    "..ctt.....",
  ],
  things: {
    b: "sushiBelt",
    c: "chair",
    m: "maki",
    n: "nigiri",
    p: "plant",
    s: "shrimpRoll",
    t: "table",
  },
  extraThings: {
    sushiBelt: {
      name: "Förderband",
      emoji: "\u{27B0}",
      standable: false,
    },
    maki: {
      name: "Maki",
      emoji: "\u{1F363}",
      standable: false,
      kinds: ["sushi"],
    },
    nigiri: {
      name: "Nigiri",
      emoji: "\u{1F359}",
      standable: false,
      kinds: ["sushi"],
    },
    shrimpRoll: {
      name: "Garnelenrolle",
      emoji: "\u{1F364}",
      standable: false,
      kinds: ["sushi"],
    },
  },
  pieces: [
    { at: { row: 2, col: 2 }, rows: 6, cols: 6, thing: "sushiBelt" },
    { at: { row: 0, col: 5 }, rows: 2, cols: 3, thing: "table" },
    { at: { row: 3, col: 8 }, rows: 3, cols: 1, thing: "table" },
    { at: { row: 4, col: 0 }, rows: 2, cols: 2, thing: "table" },
    { at: { row: 8, col: 3 }, rows: 2, cols: 2, thing: "table" },
  ],
  shapes: [
    [
      { row: 5, col: 3 },
      { row: 6, col: 3 },
      { row: 6, col: 4 },
    ],
  ],
  carpets: [
    [
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
    [
      { row: 8, col: 0 },
      { row: 8, col: 1 },
      { row: 9, col: 0 },
      { row: 9, col: 1 },
    ],
    [
      { row: 8, col: 8 },
      { row: 8, col: 9 },
      { row: 9, col: 8 },
      { row: 9, col: 9 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Akira",
      pronoun: "er",
      traits: [CHEF],
      clue: {
        text: "Er war neben derselben Sushi-Sorte wie Dana.",
        ...about(["D"], sameSushiAs("D")),
      },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F373}",
    },
    {
      id: "B",
      name: "Bunta",
      pronoun: "er",
      traits: [CHEF],
      clue: {
        text: "Er war neben derselben Sushi-Sorte wie Hana.",
        ...about(["H"], sameSushiAs("H")),
      },
      colour: "#15803d",
      face: "\u{1F9D1}\u{1F3FB}\u{200D}\u{1F373}",
    },
    {
      id: "C",
      name: "Chiyoko",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einer Sushi-Sorte, neben der sonst niemand war.",
        ...counting(sushiOfHerOwn),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dana",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Teller. Sie war mit einem Mann am selben Tisch.",
        ...all(own(besidePlate), counting(atTableWithAMan)),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Eiji",
      pronoun: "er",
      clue: { text: "Er war auf einem Teppich.", ...onGround("carpet") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Fumiko",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Stuhl ohne Teller daneben.",
        ...all(on("chair"), not(own(besidePlate)), counting(onlyOneOnAChair)),
      },
      colour: "#7f1d1d",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gorō",
      pronoun: "er",
      clue: { text: "Er war in Spalte 10.", ...column(10) },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hana",
      pronoun: "sie",
      clue: { text: "Sie war allein.", ...alone() },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "I",
      name: "Isamu",
      pronoun: "er",
      clue: {
        text: "Er war nicht neben einem Teller.",
        ...not(own(besidePlate)),
      },
      colour: "#65a30d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "W",
      name: "Wakana",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
  ],
  rules: [
    {
      text: "Nur die beiden Köche, Akira und Bunta, waren auf der Kocheninsel - und sie waren beide dort.",
      unary: (suspect, c) =>
        (suspect.traits ?? []).includes(CHEF) === (c.areaOf(c.cell) === ISLAND),
    },
    {
      text: "Ein Teller zählt auch über den Rand des Förderbands hinweg als daneben.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Gorō ist in C10. Laut Fumiko sitzt außer ihr niemand auf einem Stuhl ohne Teller daneben - die Stühle in R6 C10 und R8 C10 sind für Gorō gesperrt. Damit bleibt in R6 nur R6 C5, und dort steht laut der allgemeinen Regel ein Koch, Akira oder Bunta. Das Feld ist neben Maki, also ist auch Dana oder Hana neben Maki. Alle anderen freien Felder der Kocheninsel sind neben anderen Sorten: Das Paar neben Maki (Akira/Dana oder Bunta/Hana) - die anderen beiden sind entweder beide neben Nigiri oder beide neben Garnelenrollen, und Chiyoko ist neben der übrigen Sorte. Neben jeder Sorte steht also mindestens ein Gast.",
    },
    {
      text: "C5 hat ein Koch, C10 hat Gorō - Dana und ein Mann passen nicht zusammen an Tisch 1 oder an die Bar. Sie sitzen an Tisch 2 oder Tisch 3: dort belegen sie entweder C1 und C2 oder R9 und R10. Die Schnittfelder dieser Zeilen und Spalten sind gesperrt: die vier Teppichfelder unten links.",
    },
    {
      text: "Ohne den Teppich unten links muss Eiji auf einem Teppich in R2 oder C9 stehen (nicht in C10, dort ist Gorō). Das Schnittfeld R2 C9 ist gesperrt. Damit bleibt nur ein Feld, auf dem ein Gast neben einer Garnelenrolle sein kann: R9 C3 - und laut Schritt 1 muss dort ein Gast stehen. Ein weiterer Gast steht auf dem letzten freien Feld neben Nigiri: R7 C7.",
    },
    {
      text: "R7 C7 ist besetzt, also können Dana und ein Mann nicht mehr zusammen an Tisch 2 sitzen - sie sind an Tisch 3. Dana ist neben einem Teller, also steht sie in R9 C3, der Mann bei ihr in R10 C6. Der andere Koch steht damit in R5 C4, dem letzten Feld der Kocheninsel neben Sushi. Dana und der Koch in R5 C4 sind beide neben Garnelenrollen: Akira ist der Koch in R5 C4, Bunta der in R6 C5.",
      place: {
        D: { row: 8, col: 2 },
        A: { row: 4, col: 3 },
        B: { row: 5, col: 4 },
      },
    },
    {
      text: "Bunta ist neben Maki, also ist Hana der Gast neben Maki, und Chiyoko steht neben Nigiri in R7 C7. Neben Maki sind noch R3 C9 und R4 C1 frei - Hana ist allein, also nicht in R3 C9 (Chiyoko ist an der Bar), sondern in R4 C1.",
      place: { C: { row: 6, col: 6 }, H: { row: 3, col: 0 } },
    },
    {
      text: "Das isoliert Fumiko auf dem letzten Stuhl ohne Teller daneben und Eiji auf dem letzten Teppichfeld, dann Gorō auf dem letzten Feld in C10, dann Isamu als den Mann in R10 C6 (das letzte Feld, das nicht neben einem Teller ist), und schließlich Wakana: allein an der Bar mit Chiyoko. Chiyoko ist die Mörderin!",
      place: {
        F: { row: 7, col: 7 },
        E: { row: 1, col: 1 },
        G: { row: 0, col: 9 },
        I: { row: 9, col: 5 },
        W: { row: 2, col: 8 },
      },
    },
  ],
  solution: {
    A: { row: 4, col: 3 },
    B: { row: 5, col: 4 },
    C: { row: 6, col: 6 },
    D: { row: 8, col: 2 },
    E: { row: 1, col: 1 },
    F: { row: 7, col: 7 },
    G: { row: 0, col: 9 },
    H: { row: 3, col: 0 },
    I: { row: 9, col: 5 },
    W: { row: 2, col: 8 },
  },
};
