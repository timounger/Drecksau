/**
 * Das Mahjong-Turnier: a tournament court with four mahjong tables, a tea
 * pavilion, a washroom, an arcade and an observation deck - and a murdered
 * spectator.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 64.png`,
 * English edition) - there is no page of the puzzle itself. The solver proves
 * the solution is the only one. Wenling is the victim; she was alone in the
 * arcade with Huitan, who killed her.
 *
 * Read from the book: the map (nine by nine), its areas and things, where
 * everybody stood, the names on the ranking card (En 1st, Dingxiang 2nd, Fen
 * 3rd, Ai 4th, Bing 5th), the name Huitan, the eight solution steps
 * (translated into the hints) and from them who is a man and who a woman.
 *
 * The ranks: five of the nine people played and took places 1 to 5, but who
 * played and in which place is not given - it is part of the puzzle (step 2
 * works out Ai's place). So no rank is stored with the suspects: the rules
 * and the clues that speak of places hold when there is at least one ranking
 * of five people that meets all of them together ({@link rankingFits}).
 *
 * Reconstructed from the solution steps: the general rule (every player was
 * beside a table, "per the general clue, every player is beside a table"; the
 * 5th was in the washroom, "B is 5th, which per the general clue sets him in
 * the Washroom"); Chenguang was in the observation area alone with the 2nd
 * ("C is in the Observation area, alone with the 2nd-rank player"); Bing was
 * placed worse than Ai ("B must have a worse rank than hers"); Ai was beside
 * the same table as the 3rd ("A has the 3rd-rank player beside her table with
 * her"); Huitan was four rows south of Ai ("she's four rows north of H");
 * Dingxiang was east of Ai ("who's east of A"); En was 1st ("since E is
 * 1st") and did not sit in a chair ("E in the last other square beside a
 * table that doesn't contain a chair" - without this he could sit at the
 * table in R3 and the victim would move to R7); Fen was the only woman sitting in a chair ("A is not in a chair, per
 * F's clue", "it's not a woman, per F's clue", "F is in a chair"); Guiying did
 * not play ("G (who's not a player)"). Which of Ai and Huitan carries the
 * four-row clue is not known.
 *
 * Invented: the names Chenguang, Guiying and Wenling (with the pronouns the
 * steps give: "the only man" left is Dingxiang, so Guiying and Wenling are
 * women; Chenguang's is free), the story, and what some things are: the
 * washstand in the washroom cannot be stood on and the counter beside it is
 * its table, the cart in the tea pavilion is a tea trolley, not a table (the
 * solution stays the only one if it were a table), and the board in its
 * corner is a table. The gate posts at the top edge are only decoration.
 * The lookahead ({@link lookahead}) only speeds up the solver.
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
import type { Cell, Context, Level, Placement } from "../engine/types";

/** How many people played in the tournament. */
const PLAYERS = 5;

/** How many rows Huitan was south of Ai. */
const ROWS_APART = 4;

/** Whether two fields are the same. */
function same(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

/** Whether a ranking (ids, 1st first) meets every rule and clue about places. */
function rankingHolds(c: Context, ranking: readonly string[]): boolean {
  const [first, second, third, , fifth] = ranking;
  const cellOf = (id: string | undefined): Cell | undefined =>
    id === undefined ? undefined : c.cellOf(id);
  const ai = cellOf("A");
  const thirdCell = cellOf(third);
  const fifthCell = cellOf(fifth);
  const chen = cellOf("C");
  const company = chen === undefined ? [] : c.peopleIn(c.areaOf(chen) ?? "");
  const tablesByAi =
    ai === undefined ? [] : c.neighbours(ai).filter((n) => c.is(n, "table"));
  return (
    first === "E" &&
    !ranking.includes("G") &&
    ranking.indexOf("B") > ranking.indexOf("A") &&
    ranking.includes("A") &&
    ranking.every((id) => {
      const there = c.cellOf(id);
      return there !== undefined && c.beside(there, "table");
    }) &&
    fifthCell !== undefined &&
    c.areaOf(fifthCell) === "W" &&
    company.length === 2 &&
    second !== undefined &&
    second !== "C" &&
    company.includes(second) &&
    third !== "A" &&
    thirdCell !== undefined &&
    c
      .neighbours(thirdCell)
      .some((n) => tablesByAi.some((table) => same(n, table)))
  );
}

/** What {@link rankingFits} found per placement, so it runs once for all clues. */
const FOUND = new WeakMap<Placement, boolean>();

/**
 * The rankings worth trying: En 1st, the one with Chenguang 2nd, somebody in
 * the washroom 5th, and only people beside a table who are not Guiying.
 */
function candidates(c: Context): readonly (readonly string[])[] {
  const pool = c.people().filter((id) => {
    const there = c.cellOf(id);
    return id !== "G" && there !== undefined && c.beside(there, "table");
  });
  const chen = c.cellOf("C");
  const company = chen === undefined ? [] : c.peopleIn(c.areaOf(chen) ?? "");
  const second = company.find((id) => id !== "C") ?? "";
  const fifths = pool.filter((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.areaOf(there) === "W";
  });
  return fifths.flatMap((fifth) =>
    pool.flatMap((third) =>
      pool.map((fourth) => ["E", second, third, fourth, fifth]),
    ),
  );
}

/**
 * Whether five of the people can be given places 1 to 5 so that every rule
 * and clue about places holds at once.
 */
function rankingFits(c: Context): boolean {
  let found = FOUND.get(c.placement);
  if (found === undefined) {
    found = candidates(c).some(
      (ranking) =>
        new Set(ranking).size === PLAYERS && rankingHolds(c, ranking),
    );
    FOUND.set(c.placement, found);
  }
  return found;
}

/** Whether a field is free and nobody placed shares its row or column. */
function open(c: Context, cell: Cell): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined || (there.row !== cell.row && there.col !== cell.col)
    );
  });
}

/**
 * Whether somebody who may play (not Guiying, not Chenguang, not the ones
 * left out) stands, or could still stand, on one of these fields.
 */
function playerCanBeOn(
  c: Context,
  cells: readonly Cell[],
  out: readonly string[],
): boolean {
  return cells
    .filter((cell) => c.standable(cell))
    .some((cell) => {
      const who = c.personAt(cell);
      return who === null
        ? open(c, cell)
        : who !== "G" && who !== "C" && !out.includes(who);
    });
}

/** The standable fields of an area beside a table. */
function besideATable(c: Context, area: string): readonly Cell[] {
  return c.cellsOf(area).filter((cell) => c.beside(cell, "table"));
}

/** Whether the 3rd can still stand beside one of the tables next to Ai. */
function thirdCanJoinAi(c: Context): boolean {
  const ai = c.cellOf("A");
  return (
    ai === undefined ||
    c
      .neighbours(ai)
      .filter((n) => c.is(n, "table"))
      .some((table) =>
        playerCanBeOn(
          c,
          c.neighbours(table).filter((n) => !same(n, ai)),
          ["A", "E"],
        ),
      )
  );
}

/**
 * For the solver only: no woman but Fen sits in a chair, at most two people
 * are in the observation area, and the 2nd and the 5th can still stand beside
 * a table there and in the washroom - as the clues and the rule say.
 */
function lookahead(c: Context): boolean {
  const ai = c.cellOf("A");
  return (
    (ai === undefined || ai.row < c.rows - ROWS_APART) &&
    !(c.peopleIn("O").includes("C") && c.peopleIn("O").includes("G")) &&
    c.peopleIn("O").length <= 2 &&
    playerCanBeOn(c, besideATable(c, "O"), []) &&
    playerCanBeOn(c, besideATable(c, "W"), ["E"]) &&
    thirdCanJoinAi(c) &&
    c.people().every((id) => {
      const there = c.cellOf(id);
      return (
        id === "F" ||
        !c.has(id, "woman") ||
        there === undefined ||
        !c.is(there, "chair")
      );
    })
  );
}

/** Whether no woman but the suspect sat in a chair. */
function onlyWomanInAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self && c.has(id, "woman"))
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "chair");
    });
}

/** Whether the suspect stood exactly four rows south of Ai. */
function fourSouthOfAi(c: Context): boolean {
  const ai = c.cellOf("A");
  return ai !== undefined && c.cell.row === ai.row + ROWS_APART;
}

/** Whether the suspect stood in a column east of Ai. */
function eastOfAi(c: Context): boolean {
  const ai = c.cellOf("A");
  return ai !== undefined && c.cell.col > ai.col;
}

/** The case. */
export const THE_MAHJONG_TOURNAMENT: Level = {
  id: "the-mahjong-tournament",
  name: "Das Mahjong-Turnier",
  series: { book: "worldTravel", number: 64 },
  story:
    "Die Steine klappern, der Tee dampft - und in der Spielhalle liegt eine Zuschauerin, die das Finale nicht mehr erlebt.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#f2a99c",
      label: { row: 1, col: 0 },
    },
    {
      key: "T",
      name: "Turnierplatz",
      at: "auf dem Turnierplatz",
      ground: "grass",
      tint: "#4fa57f",
      label: { row: 7, col: 1 },
    },
    {
      key: "P",
      name: "Teepavillon",
      at: "im Teepavillon",
      ground: "floor",
      tint: "#b08868",
      label: { row: 2, col: 7 },
    },
    {
      key: "A",
      name: "Spielhalle",
      at: "in der Spielhalle",
      ground: "floor",
      tint: "#e8c9a0",
      label: { row: 8, col: 2 },
    },
    {
      key: "O",
      name: "Aussichtsbereich",
      at: "im Aussichtsbereich",
      ground: "floor",
      tint: "#e39a9a",
      label: { row: 8, col: 6 },
    },
  ],
  areaMap: [
    "WWWTTTPPP",
    "WWWTTTPPP",
    "ATTTTTTPP",
    "ATTTTTTTO",
    "ATTTTTTTO",
    "ATTTTTTTO",
    "ATTTTTTTO",
    "ATTTTTOOO",
    "AAAAAAOOO",
  ],
  thingMap: [
    "......k.t",
    "sth.h....",
    ".p.hth.h.",
    "..h.h.h..",
    ".ht.p.th.",
    "....h.h..",
    ".p.ht..p.",
    "..p.h.hth",
    "h......p.",
  ],
  things: {
    h: "chair",
    k: "teaTrolley",
    p: "plant",
    s: "washstand",
    t: "table",
  },
  extraThings: {
    teaTrolley: {
      name: "Teewagen",
      emoji: "\u{1FAD6}",
      standable: false,
    },
    washstand: {
      name: "Waschtisch",
      emoji: "\u{1F6B0}",
      standable: false,
    },
  },
  suspects: [
    {
      id: "A",
      name: "Ai",
      pronoun: "sie",
      clue: {
        text: "Sie war neben demselben Tisch wie die Person auf Platz 3.",
        ...all(beside("table"), counting(rankingFits)),
      },
      colour: "#c2410c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bing",
      pronoun: "er",
      clue: {
        text: "Er belegte einen schlechteren Platz als Ai.",
        ...all(beside("table"), counting(rankingFits)),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chenguang",
      pronoun: "er",
      clue: {
        text: "Er war im Aussichtsbereich, allein mit der Person auf Platz 2.",
        ...all(inArea("O"), counting(rankingFits)),
      },
      colour: "#0e7490",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dingxiang",
      pronoun: "er",
      clue: {
        text: "Er war irgendwo östlich von Ai.",
        ...all(
          own((c) => c.cell.col > 0),
          about(["A"], eastOfAi),
        ),
      },
      colour: "#4f46e5",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "E",
      name: "En",
      pronoun: "er",
      clue: {
        text: "Er belegte Platz 1 und saß nicht auf einem Stuhl.",
        ...all(beside("table"), not(on("chair")), counting(rankingFits)),
      },
      colour: "#6d28d9",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "F",
      name: "Fen",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Frau, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyWomanInAChair)),
      },
      colour: "#881337",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "G",
      name: "Guiying",
      pronoun: "sie",
      clue: {
        text: "Sie spielte nicht im Turnier mit.",
        ...counting(rankingFits),
      },
      colour: "#ea580c",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Huitan",
      pronoun: "sie",
      clue: {
        text: "Sie war genau vier Zeilen südlich von Ai.",
        ...all(
          own((c) => c.cell.row >= ROWS_APART),
          about(["A"], fourSouthOfAi),
        ),
      },
      colour: "#3730a3",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "W",
      name: "Wenling",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9d174d",
      face: "\u{1F467}\u{1F3FB}",
    },
  ],
  prune: lookahead,
  rules: [
    {
      text: "Fünf der Anwesenden spielten im Turnier und belegten die Plätze 1 bis 5.",
      note: true,
    },
    {
      text: "Jede Person, die im Turnier spielte, war neben einem Tisch. Die Person auf Platz 5 war im Waschraum.",
      check: rankingFits,
    },
  ],
  hints: [
    {
      text: "Chenguang ist im Aussichtsbereich, allein mit der Person auf Platz 2. Laut der allgemeinen Regel ist jede Person, die spielt, neben einem Tisch. Die Person auf Platz 2 muss also neben dem einzigen Tisch dieses Bereichs sein, in R8 C7 oder R8 C9. Sperre den Rest von R8.",
    },
    {
      text: "Welchen Platz hat Ai? Nicht Platz 5, denn Bing hat einen schlechteren Platz als sie. Nicht Platz 3, denn die Person auf Platz 3 ist mit ihr am selben Tisch. Nicht Platz 2, denn im Aussichtsbereich passt nur eine spielende Person an den Tisch, und Ai hat die Person auf Platz 3 mit an ihrem Tisch. Und nicht Platz 1, denn den hat En. Ai hat also Platz 4. Bing ist schlechter als Ai, also auf Platz 5 - laut der allgemeinen Regel ist er damit im Waschraum, in R1 C2 oder R2 C3.",
    },
    {
      text: "Ai und die Person auf Platz 3 passen gemeinsam an einen Tisch nur auf dem Turnierplatz. (Wären sie im Teepavillon in R1-R2, würden sie Bing im Waschraum ganz einsperren.) Laut Fen sitzt Ai nicht auf einem Stuhl, und weil sie vier Zeilen nördlich von Huitan ist, kann sie nicht weiter südlich als R5 sein. Sie kann also nur in R5 C4 oder R5 C6 sein. Damit ist Huitan in R9 (in der Spielhalle, denn sie ist keine der beiden Personen im Aussichtsbereich), Chenguang ist in C9, und die Person auf Platz 2 steht in R8 C7 fest.",
    },
    {
      text: "Um den Tisch in R5 C7 passen jetzt keine zwei Personen mehr. Also ist Ai in R5 C4, und die Person auf Platz 3 in R4 C3 oder R6 C3. Das isoliert Bing in R1 C2 und En auf dem letzten anderen Feld neben einem Tisch, das keinen Stuhl hat. (In C3 kann En nicht sein, denn er hat Platz 1, nicht Platz 3.)",
      place: {
        A: { row: 4, col: 3 },
        B: { row: 0, col: 1 },
        E: { row: 6, col: 5 },
      },
    },
    {
      text: "Laut Fen sitzt Huitan nicht auf einem Stuhl, sie ist also nicht in R9 C1, sondern in R9 C5, dem letzten freien Feld in R9.",
      place: { H: { row: 8, col: 4 } },
    },
    {
      text: "Wer hat Platz 3? Von denen, die noch nicht stehen, kann es nicht Dingxiang sein (er ist östlich von Ai und damit nicht in C3), nicht Guiying (sie spielt nicht mit) und nicht Wenling (sie kann nicht in einem Bereich mit zwei anderen Personen sein). Es bleibt nur Fen. Sie sitzt auf einem Stuhl, also in R4 C3. Das isoliert Chenguang auf dem letzten Feld im Aussichtsbereich.",
      place: { F: { row: 3, col: 2 }, C: { row: 5, col: 8 } },
    },
    {
      text: "Die Person auf Platz 2 sitzt auf einem Stuhl, ist laut Fen also keine Frau. Es muss Dingxiang sein, der einzige Mann, der noch nicht steht.",
      place: { D: { row: 7, col: 6 } },
    },
    {
      text: "In R3 C1, dem letzten freien Feld in C1, muss jemand sein. Das isoliert eine weitere noch offene Person auf dem letzten Feld des Rasters, R2 C8. Wer in R2 C8 ist, ist allein - das kann nicht Wenling sein, also ist es Guiying. Damit ist Wenling in R3 C1, allein in der Spielhalle mit Huitan. Huitan ist die Mörderin!",
      place: { G: { row: 1, col: 7 }, W: { row: 2, col: 0 } },
    },
  ],
  solution: {
    A: { row: 4, col: 3 },
    B: { row: 0, col: 1 },
    C: { row: 5, col: 8 },
    D: { row: 7, col: 6 },
    E: { row: 6, col: 5 },
    F: { row: 3, col: 2 },
    G: { row: 1, col: 7 },
    H: { row: 8, col: 4 },
    W: { row: 2, col: 0 },
  },
};
