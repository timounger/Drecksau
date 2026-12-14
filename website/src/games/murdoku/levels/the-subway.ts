/**
 * Die U-Bahn: the entrance with a musician's corner, the stairs, two
 * platforms and the two cars of a train in between - and fifteen suspects
 * for a case that only had nine.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/45. Die U-Bahn.png`,
 * German edition, cut off at the left; solution sheet
 * `Lösungen 1-80/Lösungen 45-46.png` in the book folder, the upper case,
 * English edition - the solver proves the solution is the only one). Odell
 * is the victim; he is alone on the southern platform with Dario, who
 * killed him.
 *
 * **Absent suspects.** The page lists fifteen suspects and the victim, but
 * only nine suspects were at the scene: Amari, Bonita, Cyrus and Dario
 * surely, and five of Eliana to Paula - the other six (Fabian, Hayden,
 * Jamila, Kareem, Mary and Nick) cannot have been there. The engine puts
 * every piece on the map, so each of Eliana to Paula gets a field of their
 * own "Nicht am Tatort", laid out corner to corner below and right of the
 * ten by ten scene (map rows and columns 11-21, in alphabetical order).
 * Whoever stands there is not bound by their clue - every clue of Eliana
 * to Paula holds "or the suspect was not at the scene" - and the rules keep
 * Amari, Bonita, Cyrus, Dario and the victim at the scene and put exactly
 * ten people there, so one in every row and column of the scene. The
 * solver then proves exactly which six are absent, as the book does. A
 * lookahead for the solver (`prune`) keeps it at about twenty seconds.
 *
 * **Read from the book**: the map (stairs, trash cans, chairs, the guitar
 * case, the eight areas), the solution, all sixteen names, the subtitle,
 * the beards (Dario, Hayden and Nick, as the portraits and the steps
 * "the only other bearded man is D" show) and the clues of Bonita, Cyrus,
 * Fabian, Gael, Hayden, Idris, Jamila, Kareem, Lucia, Nick and Paula,
 * verbatim from the German page; the rules from the visible part of the
 * text under the suspects ("Am Tatort waren genau ... Verdächtige plus das
 * Opfer. Von Amari, Bonita, Cyrus und Dario wissen wir, dass sie wirklich
 * dort waren. Bei allen von Eliana bis Paula musst du herausfinden, welche
 * sechs unmöglich dort gewesen sein können."; "neun" is the count the
 * steps give).
 *
 * **Completed from the solution steps** where the page is cut off: Amari
 * was beside the guitar case ("... ben dem ... koffer", "A is ... next to
 * the guitar case"); Dario was beside a trash can, directly north of it
 * (partly legible; "D ... in either R1 C9 or R9 C10"); Mary was in a
 * corner of the grid ("... war in einer ... des Rasters", "M can't be in
 * R1 C10 ... can't be in C1"); Eliana was not beside a chair ("... ar
 * nicht ... inem Stuhl."). Of the two readings of Eliana's clue, "neben
 * einem Stuhl" is taken: "auf einem Stuhl" leaves a second solution
 * (Eliana in R10 C6 next to a bench, Bonita in R5 C1, the victim on the
 * chair in R6 C2 with Cyrus).
 *
 * **Guessed or invented**: Amari's pronoun (the portrait is cut off; "er"),
 * the fields of the absent (one per suspect, outside the scene), the German
 * names of the areas, the ids: the English sheet marks Paula as "O" and
 * the victim as "V"; here Paula is "P" (her German name) and the victim
 * Odell keeps "V".
 *
 * The chairs can be sat on; the trash cans and the guitar case cannot. The
 * stairs are walkable fields. Under the pawns the fields are plain floor
 * (Cyrus and Gael do not sit, as the steps say; Bonita sits on the chair
 * in R6 C1).
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the fields of the corners and the hints */
import {
  about,
  all,
  alone,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
  row,
  victim,
  type ClueParts,
} from "../engine/clues";
import { contextOf, isStandableFor } from "../engine/rules";
import type { Cell, Context, Level, Suspect } from "../engine/types";

/** The key of the strip for the suspects who were not at the scene. */
const AWAY = "X";

/** The people who surely were at the scene. */
const PRESENT: readonly string[] = ["A", "B", "C", "D", "V"];

/** The four corners of the scene's grid, counted from nought. */
const GRID_CORNERS: readonly Cell[] = [
  { row: 0, col: 0 },
  { row: 0, col: 9 },
  { row: 9, col: 0 },
  { row: 9, col: 9 },
];

/** The corners of both cars, counted from nought. */
const CAR_CORNERS: readonly Cell[] = [
  { row: 5, col: 0 },
  { row: 5, col: 4 },
  { row: 7, col: 0 },
  { row: 7, col: 4 },
  { row: 5, col: 5 },
  { row: 5, col: 9 },
  { row: 7, col: 5 },
  { row: 7, col: 9 },
];

/** Whether the suspect stood outside the scene. */
function away(c: Context): boolean {
  return c.areaOf(c.cell) === AWAY;
}

/**
 * A clue of Eliana to Paula: it holds - or the suspect was not there.
 *
 * @param parts - the clue as printed
 * @returns the clue's parts, met as well by standing outside the scene
 */
function unlessAway(parts: ClueParts): ClueParts {
  const unary = parts.unary;
  const check = parts.check;
  return {
    ...parts,
    unary: unary === undefined ? undefined : (c) => away(c) || unary(c),
    check: check === undefined ? undefined : (c) => away(c) || check(c),
  };
}

/** Whether a field is one of a list. */
function among(cell: Cell, cells: readonly Cell[]): boolean {
  return cells.some((one) => one.row === cell.row && one.col === cell.col);
}

/** Everybody at the scene with a field, besides the suspect. */
function othersAtTheScene(c: Context): readonly string[] {
  return c
    .people()
    .filter((id) => id !== c.self && c.areaOf(c.cellOf(id) as Cell) !== AWAY);
}

/** Whether every other woman at the scene stood east of the suspect. */
function westernmostWoman(c: Context): boolean {
  return othersAtTheScene(c)
    .filter((id) => c.has(id, "woman"))
    .every((id) => (c.cellOf(id) as Cell).col > c.cell.col);
}

/** Whether the suspect was alone with the one person who sat on a chair. */
function aloneWithTheSeated(c: Context): boolean {
  const seated = c.people().filter((id) => c.is(c.cellOf(id) as Cell, "chair"));
  const area = c.areaOf(c.cell) ?? "";
  const company = c.peopleIn(area).filter((id) => id !== c.self);
  return (
    seated.length === 1 && company.length === 1 && company[0] === seated[0]
  );
}

/** Whether the suspect stood directly north of a trash can in the same area. */
function northOfATrashCan(c: Context): boolean {
  const below = { row: c.cell.row + 1, col: c.cell.col };
  return (
    c.inside(below) &&
    c.is(below, "trashCan") &&
    c.areaOf(below) === c.areaOf(c.cell)
  );
}

/** Whether a bearded man at the scene stood one row south and one column west. */
function northEastOfABeard(c: Context): boolean {
  return othersAtTheScene(c).some((id) => {
    const there = c.cellOf(id) as Cell;
    return (
      c.has(id, "man") &&
      c.has(id, "beard") &&
      there.row === c.cell.row + 1 &&
      there.col === c.cell.col - 1
    );
  });
}

/** Whether the suspect was in Mary's area. */
function withMary(c: Context): boolean {
  const mary = c.cellOf("M");
  return mary !== undefined && c.areaOf(mary) === c.areaOf(c.cell);
}

/** Whether exactly three people were in the entrance. */
function threeInTheEntrance(c: Context): boolean {
  return c.peopleIn("E").length === 3;
}

/** The scene's size: ten rows and ten columns. */
const SCENE = 10;

/** The suspects who may have been elsewhere, in the order of their own field outside. */
const MAYBE_AWAY: readonly string[] = [
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "P",
];

/** Whether a field outside the scene is the suspect's own. */
function ownFieldAway(suspect: Suspect, c: Context): boolean {
  const at = MAYBE_AWAY.indexOf(suspect.id);
  return (
    !away(c) ||
    (at >= 0 && c.cell.row === SCENE + at && c.cell.col === SCENE + at)
  );
}

/** How many people stand at the scene. */
function atTheScene(c: Context): number {
  return c.people().filter((id) => c.areaOf(c.cellOf(id) as Cell) !== AWAY)
    .length;
}

/** The suspects who were alone in their area, when at the scene. */
const LONERS: readonly string[] = ["K", "N", "P"];

/** Whether somebody placed is at the scene. */
function placedHere(c: Context, id: string): boolean {
  const there = c.cellOf(id);
  return there !== undefined && c.areaOf(there) !== AWAY;
}

/** The fields each suspect could stand on by their own clue, once worked out. */
const OWN_FIELDS = new Map<string, readonly Cell[]>();

/**
 * The fields a suspect could stand on by their own clue and the rules that
 * only look at their field - for the solver's lookahead.
 */
function ownFields(level: Level, suspect: Suspect): readonly Cell[] {
  const known = OWN_FIELDS.get(suspect.id);
  const fields: Cell[] = [];
  if (known === undefined) {
    level.areaMap.forEach((line, row) => {
      [...line].forEach((_, col) => {
        const cell = { row, col };
        const alone = contextOf(level, { [suspect.id]: cell }, suspect.id);
        if (
          isStandableFor(level, suspect.id, cell) &&
          (suspect.clue.unary === undefined || suspect.clue.unary(alone)) &&
          (level.rules ?? []).every(
            (rule) => rule.unary === undefined || rule.unary(suspect, alone),
          )
        ) {
          fields.push(cell);
        }
      });
    });
    OWN_FIELDS.set(suspect.id, fields);
  }
  return known ?? fields;
}

/**
 * Whether every row and every column still free can still be filled by
 * somebody not yet placed - with sixteen people on sixteen rows and
 * columns, each of them is taken in the end.
 */
function everyLineFillable(c: Context): boolean {
  const unplaced = c.level.suspects.filter(
    (one) => c.cellOf(one.id) === undefined,
  );
  const scene = (cell: Cell) => cell.row < SCENE && cell.col < SCENE;
  const fields = unplaced.map((one) =>
    freeFieldsOf(c, one.id).filter((cell) => scene(cell)),
  );
  const open = fields.flat();
  const lines = Array.from({ length: SCENE }, (_, at) => at);
  const freeRows = lines.filter((at) => isFree(c, { row: at, col: -1 }));
  const freeCols = lines.filter((at) => isFree(c, { row: -1, col: at }));
  return (
    fields.filter((one) => one.length > 0).length >= freeRows.length &&
    freeRows.every((at) => open.some((cell) => cell.row === at)) &&
    freeCols.every((at) => open.some((cell) => cell.col === at))
  );
}

/** Whether a field is in a row and a column nobody stands in yet. */
function isFree(c: Context, cell: Cell): boolean {
  const taken = takenOf(c);
  return !taken.rows.has(cell.row) && !taken.cols.has(cell.col);
}

/** The rows and columns taken, worked out once per placement. */
const TAKEN = new WeakMap<
  Context,
  { rows: ReadonlySet<number>; cols: ReadonlySet<number> }
>();

/** The rows and columns somebody stands in. */
function takenOf(c: Context): {
  rows: ReadonlySet<number>;
  cols: ReadonlySet<number>;
} {
  const cells = c.people().map((id) => c.cellOf(id) as Cell);
  const known = TAKEN.get(c) ?? {
    rows: new Set(cells.map((cell) => cell.row)),
    cols: new Set(cells.map((cell) => cell.col)),
  };
  TAKEN.set(c, known);
  return known;
}

/** The free fields an unplaced suspect could still take by their own clue. */
function freeFieldsOf(c: Context, id: string): readonly Cell[] {
  const suspect = c.level.suspects.find((one) => one.id === id) as Suspect;
  const cache = FREE_FIELDS.get(c) ?? new Map<string, readonly Cell[]>();
  const fields =
    cache.get(id) ??
    ownFields(c.level, suspect).filter(
      (cell) => isFree(c, cell) && fitsLookahead(c, id, cell),
    );
  cache.set(id, fields);
  FREE_FIELDS.set(c, cache);
  return fields;
}

/** The free fields per suspect, worked out once per placement. */
const FREE_FIELDS = new WeakMap<Context, Map<string, readonly Cell[]>>();

/**
 * What the lookahead knows beyond a suspect's own field: Hayden is with
 * Mary, so where Mary is or can be (a corner of the grid); Cyrus does not
 * sit.
 */
function fitsLookahead(c: Context, id: string, cell: Cell): boolean {
  const mary = c.cellOf("M");
  const area = c.areaOf(cell);
  const maryAreas =
    mary === undefined
      ? GRID_CORNERS.map((corner) => c.areaOf(corner))
      : [c.areaOf(mary)];
  return (
    (id !== "H" || area === AWAY || maryAreas.includes(area)) &&
    (id !== "C" || !c.is(cell, "chair"))
  );
}

/**
 * Cyrus' clue, looked ahead: exactly one person sits on a chair, and Cyrus
 * ends up alone with them - so nobody else, and no loner, is with them.
 */
function cyrusStillPossible(c: Context): boolean {
  const seated = c.people().filter((id) => c.is(c.cellOf(id) as Cell, "chair"));
  const cyrus = c.cellOf("C");
  const one = seated[0];
  const area = one === undefined ? "" : (c.areaOf(c.cellOf(one) as Cell) ?? "");
  let possible: boolean;
  if (seated.length > 1) {
    possible = false;
  } else if (one === undefined) {
    possible = c.level.suspects.some(
      (suspect) =>
        c.cellOf(suspect.id) === undefined &&
        freeFieldsOf(c, suspect.id).some((cell) => c.is(cell, "chair")),
    );
  } else if (cyrus === undefined) {
    possible =
      c.peopleIn(area).length === 1 &&
      !LONERS.includes(one) &&
      freeFieldsOf(c, "C").some((cell) => c.areaOf(cell) === area);
  } else {
    possible = c.areaOf(cyrus) === area && c.peopleIn(area).length <= 2;
  }
  return possible;
}

/** Bonita's clue, looked ahead: no woman at the scene west of her. */
function bonitaStillPossible(c: Context): boolean {
  const women = c
    .people()
    .filter((id) => id !== "B" && placedHere(c, id) && c.has(id, "woman"))
    .map((id) => (c.cellOf(id) as Cell).col);
  const west = Math.min(...women);
  const bonita = c.cellOf("B");
  return bonita === undefined
    ? freeFieldsOf(c, "B").some((cell) => cell.col < west)
    : bonita.col < west;
}

/** The victim, looked ahead: a field left in an area with at most one person. */
function victimStillPossible(c: Context): boolean {
  return (
    c.cellOf("V") !== undefined ||
    freeFieldsOf(c, "V").some(
      (cell) => c.peopleIn(c.areaOf(cell) ?? "").length <= 1,
    )
  );
}

/** Hayden, looked ahead: a field left outside the scene or with Mary. */
function haydenStillPossible(c: Context): boolean {
  const mary = c.cellOf("M");
  return (
    c.cellOf("H") !== undefined ||
    mary === undefined ||
    freeFieldsOf(c, "H").some(
      (cell) => c.areaOf(cell) === AWAY || c.areaOf(cell) === c.areaOf(mary),
    )
  );
}

/** Jamila, looked ahead: enough people left to make three in the entrance. */
function jamilaStillPossible(c: Context): boolean {
  const inside = c.peopleIn("E").length;
  const coming = c.level.suspects.filter(
    (one) =>
      c.cellOf(one.id) === undefined &&
      freeFieldsOf(c, one.id).some((cell) => c.areaOf(cell) === "E"),
  ).length;
  return !placedHere(c, "J") || (inside <= 3 && inside + coming >= 3);
}

/** Fabian, looked ahead: a bearded man stands, or can still stand, south-west of him. */
function fabianStillPossible(c: Context): boolean {
  const fabian = c.cellOf("F") ?? { row: -1, col: -1 };
  const spot = { row: fabian.row + 1, col: fabian.col - 1 };
  const there = c.personAt(spot);
  return (
    !placedHere(c, "F") ||
    (there !== null && c.has(there, "beard")) ||
    (there === null &&
      c.level.suspects.some(
        (one) =>
          c.cellOf(one.id) === undefined &&
          (one.traits ?? []).includes("beard") &&
          freeFieldsOf(c, one.id).some(
            (cell) => cell.row === spot.row && cell.col === spot.col,
          ),
      ))
  );
}

/**
 * For the solver only: whether a partial placement can still be finished -
 * at most ten at the scene and six away, every line of the scene fillable, Cyrus' and Bonita's clues still
 * possible, nobody with the loners and at most three in the entrance with
 * Jamila.
 */
function stillPossible(c: Context): boolean {
  return (
    atTheScene(c) <= SCENE &&
    c.people().length - atTheScene(c) <= MAYBE_AWAY.length - 5 &&
    everyLineFillable(c) &&
    jamilaStillPossible(c) &&
    fabianStillPossible(c) &&
    cyrusStillPossible(c) &&
    bonitaStillPossible(c) &&
    victimStillPossible(c) &&
    haydenStillPossible(c) &&
    LONERS.every(
      (id) =>
        !placedHere(c, id) ||
        c.peopleIn(c.areaOf(c.cellOf(id) as Cell) ?? "").length === 1,
    )
  );
}

/** The case. */
export const THE_SUBWAY: Level = {
  id: "the-subway",
  name: "Die U-Bahn",
  series: { book: "worldTravel", number: 45 },
  story: "Kommt mir hier ein bisschen überfüllt vor.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "E",
      name: "Eingang",
      at: "im Eingang",
      ground: "stone",
      tint: "#a9c1d3",
      label: { row: 2, col: 1 },
    },
    {
      key: "M",
      name: "Musikerecke",
      at: "in der Musikerecke",
      ground: "stone",
      tint: "#9fb8cc",
      label: { row: 1, col: 1 },
    },
    {
      key: "T",
      name: "Treppe",
      at: "auf der Treppe",
      ground: "stone",
      tint: "#8ea4b8",
      label: { row: 3, col: 9 },
      labelOverhang: true,
    },
    {
      key: "N",
      name: "Bahnsteig (Nord)",
      at: "auf dem Bahnsteig (Nord)",
      ground: "stone",
      tint: "#9a9a9a",
      label: { row: 4, col: 4 },
    },
    {
      key: "W",
      name: "Wagen (West)",
      at: "im Wagen (West)",
      ground: "floor",
      tint: "#e3d9cc",
      label: { row: 7, col: 0 },
    },
    {
      key: "O",
      name: "Wagen (Ost)",
      at: "im Wagen (Ost)",
      ground: "floor",
      tint: "#e3d9cc",
      label: { row: 7, col: 7 },
    },
    {
      key: "S",
      name: "Bahnsteig (Süd)",
      at: "auf dem Bahnsteig (Süd)",
      ground: "stone",
      tint: "#9a9a9a",
      label: { row: 9, col: 2 },
    },
    {
      key: AWAY,
      name: "Nicht am Tatort",
      at: "nicht am Tatort",
      ground: "floor",
      tint: "#d6d3d1",
      label: { row: 10, col: 10 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "EMMMEETTTT...........",
    "EMMMEETTTT...........",
    "EEEEEENNTT...........",
    "NNNNNNNNTT...........",
    "NNNNNNNNNN...........",
    "WWWWWOOOOO...........",
    "WWWWWOOOOO...........",
    "WWWWWOOOOO...........",
    "SSSSSSSSSS...........",
    "SSSSSSSSSS...........",
    "..........X..........",
    "...........X.........",
    "............X........",
    ".............X.......",
    "..............X......",
    "...............X.....",
    "................X....",
    ".................X...",
    "..................X..",
    "...................X.",
    "....................X",
  ],
  thingMap: [
    ".cg..m...............",
    "........m............",
    "......m..............",
    "...cccc..............",
    ".....................",
    "ccccccc..c...........",
    ".....c...............",
    "ccc.ccc.cc...........",
    ".....................",
    "ccccc...cm...........",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
    ".....................",
  ],
  things: {
    c: "chair",
    g: "guitarCase",
    m: "trashCan",
  },
  extraThings: {
    guitarCase: {
      name: "Gitarrenkoffer",
      emoji: "\u{1F3B8}",
      standable: false,
    },
    trashCan: {
      name: "Mülleimer",
      emoji: "\u{1F5D1}\u{FE0F}",
      standable: false,
    },
  },
  suspects: [
    {
      id: "A",
      name: "Amari",
      pronoun: "er",
      clue: {
        text: "Er war neben dem Gitarrenkoffer.",
        ...beside("guitarCase"),
      },
      colour: "#b4472f",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Bonita",
      pronoun: "sie",
      clue: {
        text: "Sie war die Frau, die am westlichsten stand.",
        ...counting(westernmostWoman),
      },
      colour: "#2e7d32",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Cyrus",
      pronoun: "er",
      clue: {
        text: "Er war allein mit der einzigen Person, die auf einem Stuhl saß.",
        ...counting(aloneWithTheSeated),
      },
      colour: "#3aa99f",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dario",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Er war neben einem Mülleimer, direkt nördlich davon.",
        ...own(northOfATrashCan),
      },
      colour: "#4f6bc7",
      face: "\u{1F9D4}\u{1F3FD}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "E",
      name: "Eliana",
      pronoun: "sie",
      clue: {
        text: "Sie war nicht neben einem Stuhl.",
        ...unlessAway(not(beside("chair"))),
      },
      colour: "#5b3a8c",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "F",
      name: "Fabian",
      pronoun: "er",
      clue: {
        text: "Er war eine Zeile nördlich und eine Spalte östlich eines bärtigen Mannes.",
        ...unlessAway(
          all(
            own(
              (c) =>
                c.areaOf({ row: c.cell.row + 1, col: c.cell.col - 1 }) !==
                  null &&
                c.areaOf({ row: c.cell.row + 1, col: c.cell.col - 1 }) !== AWAY,
            ),
            counting(northEastOfABeard),
          ),
        ),
      },
      colour: "#c27a8f",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Gael",
      pronoun: "er",
      clue: {
        text: "Er war in einem Wagen. Er saß nicht auf einem Stuhl.",
        ...unlessAway(all(inArea("W", "O"), not(on("chair")))),
      },
      colour: "#e0663a",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Hayden",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Er war mit Mary zusammen.",
        ...unlessAway(about(["M"], withMary)),
      },
      colour: "#2f3f9a",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "I",
      name: "Idris",
      pronoun: "er",
      clue: { text: "Er war auf der Treppe.", ...unlessAway(inArea("T")) },
      colour: "#9a9a6a",
      face: "\u{1F468}\u{1F3FC}\u{200D}\u{1F4BC}",
    },
    {
      id: "J",
      name: "Jamila",
      pronoun: "sie",
      clue: {
        text: "Sie war mit zwei weiteren Personen im Eingang.",
        ...unlessAway(all(inArea("E"), counting(threeInTheEntrance))),
      },
      colour: "#c9b458",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "K",
      name: "Kareem",
      pronoun: "er",
      clue: {
        text: "Er war allein. Er war in einer Ecke eines Wagens.",
        ...unlessAway(
          all(
            alone(),
            own((c) => among(c.cell, CAR_CORNERS)),
          ),
        ),
      },
      colour: "#3b3b4f",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "L",
      name: "Lucia",
      pronoun: "sie",
      clue: { text: "Sie war in der dritten Zeile.", ...unlessAway(row(3)) },
      colour: "#b08d57",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "M",
      name: "Mary",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke des Rasters.",
        ...unlessAway(own((c) => among(c.cell, GRID_CORNERS))),
      },
      colour: "#6b6b6b",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F393}",
    },
    {
      id: "N",
      name: "Nick",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Er war neben einem Mülleimer auf einem Bahnsteig. Er war allein.",
        ...unlessAway(all(beside("trashCan"), inArea("N", "S"), alone())),
      },
      colour: "#d4c24a",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "P",
      name: "Paula",
      pronoun: "sie",
      clue: {
        text: "Sie war allein im Eingang.",
        ...unlessAway(all(inArea("E"), alone())),
      },
      colour: "#2b2b2b",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F3A4}",
    },
    {
      id: "V",
      name: "Odell",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#a3213e",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
  ],
  rules: [
    {
      text: "Am Tatort waren genau neun Verdächtige plus das Opfer.",
      check: (c: Context): boolean => atTheScene(c) === SCENE,
      prune: stillPossible,
    },
    {
      text: "Von Amari, Bonita, Cyrus und Dario wissen wir, dass sie wirklich dort waren.",
      unary: (suspect: Suspect, c: Context): boolean =>
        !PRESENT.includes(suspect.id) || !away(c),
    },
    {
      text: "Bei allen von Eliana bis Paula musst du herausfinden, welche sechs unmöglich dort gewesen sein können.",
      note: true,
    },
    {
      text: "Wer nicht am Tatort war, steht auf seinem eigenen Feld unter Nicht am Tatort (in alphabetischer Reihenfolge von Eliana bis Paula), und sein Hinweis gilt nicht.",
      unary: ownFieldAway,
    },
  ],
  hints: [
    {
      text: "Wer passt nicht ins Raster? Jamila kann nicht mit zwei weiteren Personen im Eingang sein - das würde R1 bis R3 füllen, und Amari ist in R1 oder R2 neben dem Gitarrenkoffer. Wäre Kareem allein in einer Ecke eines Wagens, säße er auf einem Stuhl - aber die einzige sitzende Person ist bei Cyrus. Mary kann nicht in R1 C10 sein (das sperrt beide möglichen Felder für Dario), aber auch nicht in C1, denn Bonita ist die westlichste Frau. Ist Mary nicht im Raster, kann Hayden es auch nicht sein. Nick kann nicht allein neben einem Mülleimer auf einem der Bahnsteige sein, denn jemand in R5, R9 oder R10 wäre auf seinem Bahnsteig. Damit sind Hayden, Jamila, Kareem, Mary und Nick ausgeschieden. Ohne Hayden und Nick kann keiner von beiden der bärtige Mann aus Fabians Hinweis sein. Der einzige andere bärtige Mann ist Dario, der in R1 C9 oder R9 C10 ist - aber nördlich von R1 gibt es keine Zeile und östlich von C10 keine Spalte, also ist auch Fabian ausgeschieden. Die sechs stehen auf ihren Feldern unter Nicht am Tatort.",
      place: {
        F: { row: 11, col: 11 },
        H: { row: 13, col: 13 },
        J: { row: 15, col: 15 },
        K: { row: 16, col: 16 },
        M: { row: 18, col: 18 },
        N: { row: 19, col: 19 },
      },
    },
    {
      text: "Alle anderen sind im Raster. Da Lucia in R3 ist, müssen Amari und Paula in R1 und R2 sein, in irgendeiner Reihenfolge. Das isoliert Dario in R9 C10, was Idris auf dem letzten freien Feld der Treppe isoliert, was Lucia isoliert (die laut Paulas Hinweis nicht im Eingang sein kann).",
      place: {
        D: { row: 8, col: 9 },
        I: { row: 3, col: 8 },
        L: { row: 2, col: 7 },
      },
    },
    {
      text: "Die Person auf einem Stuhl bei Cyrus muss in einem Wagen in R6 sein, wo nur noch Stühle frei sind. Sperre jeden anderen Stuhl. Cyrus und Gael sind beide in einem Wagen, aber keiner sitzt auf einem Stuhl; einer von ihnen muss in R8 C4 sein. Das isoliert Amari, was Paula isoliert (die östlich von Bonita sein muss). Laut Cyrus' Hinweis sind Cyrus und Gael nicht im selben Wagen; der andere muss in R7 C7 sein. Das isoliert Eliana (die ebenfalls östlich von Bonita sein muss), dann Bonita, dann Cyrus, dann Gael, dann Odell - allein auf dem Bahnsteig (Süd) mit Dario. Dario ist der Mörder!",
      place: {
        A: { row: 1, col: 2 },
        P: { row: 0, col: 4 },
        E: { row: 4, col: 1 },
        B: { row: 5, col: 0 },
        C: { row: 7, col: 3 },
        G: { row: 6, col: 6 },
        V: { row: 9, col: 5 },
      },
    },
  ],
  solution: {
    A: { row: 1, col: 2 },
    B: { row: 5, col: 0 },
    C: { row: 7, col: 3 },
    D: { row: 8, col: 9 },
    E: { row: 4, col: 1 },
    F: { row: 11, col: 11 },
    G: { row: 6, col: 6 },
    H: { row: 13, col: 13 },
    I: { row: 3, col: 8 },
    J: { row: 15, col: 15 },
    K: { row: 16, col: 16 },
    L: { row: 2, col: 7 },
    M: { row: 18, col: 18 },
    N: { row: 19, col: 19 },
    P: { row: 0, col: 4 },
    V: { row: 9, col: 5 },
  },
};
