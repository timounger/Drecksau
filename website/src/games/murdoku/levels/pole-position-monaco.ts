/**
 * Pole Position: a street race in Monaco over two grids - residences, a
 * hotel, a pit, a harbour and the west part of the track in the west grid,
 * gardens, a casino, a walkway, the sea and the east part of the track in the
 * east grid - and a murdered spectator.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 79.png`,
 * English edition - the solver proves the solution is the only one). There
 * is no photo of the puzzle page, so the case is rebuilt from the solution
 * sheet alone. Valentin is the victim; whoever was alone with him killed him.
 *
 * **Every grid is a grid of its own**: eight by eight, one person per row and
 * column of the grid, eight people in each. The engine knows one grid only,
 * so the grids are laid out corner to corner along the diagonal of a sixteen
 * by sixteen map: the west grid in rows and columns 1-8, the east grid in
 * 9-16. The hints name the fields as the book does, counted within each grid.
 *
 * Read from the solution sheet:
 * - the map: areas, the race cars, the yachts, the chairs, the shelves, the
 *   plants, the TVs (the screens in the casino are TVs - step 1 sends Nathalie
 *   "beside a TV" into the casino), the table, the carpets in the casino
 *   and the hotel;
 * - the solution and the culprit ("Imelda is the murderer!"); the steps are
 *   the hints, in order.
 *
 * Book error: the solved map prints the pawns L and J swapped (L in the west
 * grid R1 C6, J on the carpet of the casino). The steps are consistent only
 * the other way round - L "is the only person on a carpet" and is "the man
 * alone with M" in the casino in R5 C5, J is "beside a plant" in the west
 * grid in R1 C6 - so the solution follows the steps.
 *
 * Reconstructed from the solution steps (the wording is ours):
 * - Nathalie: beside a TV (step 1). Margaux: alone in the casino with a man
 *   (step 1). Louis: the only person on a carpet (step 1). Hugo: in a corner
 *   of a grid (step 1). Étienne: in row 7 of one of the grids (step 2).
 *   Bastien: in the east grid; Didier: in the same grid as Étienne; Antoine:
 *   between Bastien and Didier in the race (step 2). Océane: on a yacht
 *   (step 3). Fabrice: last of the drivers (step 4). Gaston: in the pit
 *   (step 5). Imelda: east of Louis in the same grid (step 5). Kévin: sat on
 *   a chair (step 6). Clément: west of Kévin in the same grid (step 6).
 *   Juliette: beside a plant (step 7).
 * - The general rule: the six drivers (Antoine, Bastien, Clément, Didier,
 *   Étienne, Fabrice - the ones the steps call drivers) sat in race cars, and
 *   nobody else was on a track (step 5: "not on a Track, per the general
 *   clue"; step 3: Hugo cannot take the car in R1 C1 "since H isn't a
 *   driver").
 * - The race order ({@link RACE_ORDER}). The page shows one circuit over both
 *   grids: it starts at the chequered line in the west grid (R3 C2), runs
 *   north and east, crosses into the east grid in row 4, round the east grid
 *   and back into the west grid in row 6, and home along row 7 and column 2.
 *   The car that has come furthest from the line leads. This order is our
 *   reading of the drawing; it is the one under which the steps hold
 *   (Fabrice in R2 C5 last, Antoine ahead of Bastien).
 *
 * Invented: all names but Imelda (placeholders with the right initials, for
 * a race in Monaco; the pronouns follow "he"/"she" in the steps where there
 * is one), the story, the names of the things where the drawing is unclear:
 * the dark grey squares on legs are tables nobody can stand on (in the
 * east grid R6 C5 must be blocked, or the steps would not hold), the white
 * armchairs are chairs.
 *
 * Read from the zoomed page: the pink piece in the hotel of the west grid is
 * a rug round the corner over three fields (R2 C7, R2 C8 and R3 C8), not a
 * sofa; R3 C7 under Kévin is a chair on plain floor. Step 1 keeps Nathalie
 * away from the TV in the hotel "as L is the only person on a carpet" - the
 * fields beside it are rug - and step 6 isolates Kévin "in the last chair"
 * in R3 C7. The yachts are one piece over two fields each.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Suspect } from "../engine/types";

/** The size of one grid. */
const GRID = 8;

/** The race cars in race order, the leader first. */
const RACE_ORDER: readonly Cell[] = [
  { row: 3, col: 1 },
  { row: 6, col: 3 },
  { row: 4, col: 7 },
  { row: 14, col: 9 },
  { row: 14, col: 13 },
  { row: 12, col: 15 },
  { row: 10, col: 13 },
  { row: 8, col: 8 },
  { row: 10, col: 8 },
  { row: 1, col: 4 },
];

/** The six drivers, by suspect id. */
const DRIVERS: readonly string[] = ["A", "B", "C", "D", "E", "F"];

/** The corners of both grids. */
const CORNERS: readonly Cell[] = [
  { row: 0, col: 0 },
  { row: 0, col: GRID - 1 },
  { row: GRID - 1, col: 0 },
  { row: GRID - 1, col: GRID - 1 },
  { row: GRID, col: GRID },
  { row: GRID, col: 2 * GRID - 1 },
  { row: 2 * GRID - 1, col: GRID },
  { row: 2 * GRID - 1, col: 2 * GRID - 1 },
];

/** Whether a field lies in the east grid. */
function inEast(cell: Cell): boolean {
  return cell.row >= GRID;
}

/** Whether two fields lie in the same grid. */
function sameGrid(one: Cell, other: Cell): boolean {
  return inEast(one) === inEast(other);
}

/** The place in the race of the car on a field, from 0, or -1 outside one. */
function placeOf(cell: Cell | undefined): number {
  return cell === undefined
    ? -1
    : RACE_ORDER.findIndex(
        (car) => car.row === cell.row && car.col === cell.col,
      );
}

/** Whether Antoine's car lay between Bastien's and Didier's in the race. */
function betweenBastienAndDidier(c: Context): boolean {
  const own = placeOf(c.cell);
  const bastien = placeOf(c.cellOf("B"));
  const didier = placeOf(c.cellOf("D"));
  return (
    own >= 0 &&
    bastien >= 0 &&
    didier >= 0 &&
    Math.min(bastien, didier) < own &&
    own < Math.max(bastien, didier)
  );
}

/** Whether the suspect's car lay behind those of the other five drivers. */
function lastOfTheDrivers(c: Context): boolean {
  const own = placeOf(c.cell);
  return DRIVERS.filter((id) => id !== c.self).every((id) => {
    const other = placeOf(c.cellOf(id));
    return other >= 0 && own > other;
  });
}

/** Whether Clément stood west of Kévin, in the same grid. */
function westOfKevin(c: Context): boolean {
  const kevin = c.cellOf("K");
  return (
    kevin !== undefined && sameGrid(kevin, c.cell) && c.cell.col < kevin.col
  );
}

/** Whether Didier stood in the same grid as Étienne. */
function sameGridAsEtienne(c: Context): boolean {
  const etienne = c.cellOf("E");
  return etienne !== undefined && sameGrid(etienne, c.cell);
}

/** Whether Imelda stood east of Louis, in the same grid. */
function eastOfLouis(c: Context): boolean {
  const louis = c.cellOf("L");
  return (
    louis !== undefined && sameGrid(louis, c.cell) && c.cell.col > louis.col
  );
}

/** Whether nobody but the suspect stood on a carpet. */
function onlyOneOnCarpet(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      id === c.self || there === undefined || c.groundAt(there) !== "carpet"
    );
  });
}

/** Whether the suspect was alone in the area with one man. */
function aloneWithAMan(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && c.has(others[0] ?? "", "man");
}

/** Whether a driver sat in a race car and nobody else was on a track. */
function driversInCars(suspect: Suspect, c: Context): boolean {
  const onTrack = ["t", "T"].includes(c.areaOf(c.cell) ?? "");
  return (suspect.traits ?? []).includes("driver")
    ? c.is(c.cell, "raceCar")
    : !onTrack;
}

/** The case. */
export const POLE_POSITION_MONACO: Level = {
  id: "pole-position-monaco",
  name: "Pole Position",
  series: { book: "worldTravel", number: 79 },
  story:
    "Beim Großen Preis zählt jede Hundertstelsekunde - und diesmal auch jedes Alibi.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "r",
      name: "Residenzen",
      at: "in den Residenzen",
      ground: "floor",
      tint: "#f2b8a2",
      label: { row: 7, col: 1 },
      labelOverhang: true,
    },
    {
      key: "h",
      name: "Hotel",
      at: "im Hotel",
      ground: "floor",
      tint: "#f6dce6",
      label: { row: 2, col: 7 },
      labelEnd: true,
    },
    {
      key: "t",
      name: "Strecke (West)",
      at: "auf der Strecke (West)",
      ground: "stone",
      tint: "#c9c6cf",
      label: { row: 6, col: 1 },
      labelOverhang: true,
    },
    {
      key: "p",
      name: "Box",
      at: "in der Box",
      ground: "floor",
      tint: "#9e90a8",
      label: { row: 4, col: 3 },
    },
    {
      key: "b",
      name: "Hafen",
      at: "im Hafen",
      ground: "water",
      tint: "#a9c4ec",
      label: { row: 7, col: 4 },
    },
    {
      key: "T",
      name: "Strecke (Ost)",
      at: "auf der Strecke (Ost)",
      ground: "stone",
      tint: "#c9c6cf",
      label: { row: 14, col: 10 },
      labelOverhang: true,
    },
    {
      key: "g",
      name: "Gärten",
      at: "in den Gärten",
      ground: "grass",
      tint: "#a9d98b",
      label: { row: 9, col: 15 },
      labelEnd: true,
    },
    {
      key: "c",
      name: "Casino",
      at: "im Casino",
      ground: "floor",
      tint: "#f3e3b5",
      label: { row: 12, col: 11 },
      labelOverhang: true,
    },
    {
      key: "w",
      name: "Promenade",
      at: "auf der Promenade",
      ground: "stone",
      tint: "#f1dfd2",
      label: { row: 12, col: 8 },
      labelOverhang: true,
    },
    {
      key: "s",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      tint: "#a9c4ec",
      label: { row: 15, col: 11 },
    },
  ],
  areaMap: [
    "rrhhhhhh........",
    "rtttthhh........",
    "rtpptthh........",
    "rtpppttt........",
    "rtpptttt........",
    "rtpttbbt........",
    "rtttbbbb........",
    "rrrbbbbb........",
    "........TTTTTTgg",
    "........TccccTgg",
    "........TccccTTT",
    "........TccccwwT",
    "........wwwccwwT",
    "........TTwwwwTT",
    "........sTTTTTTs",
    "........ssssssss",
  ],
  groundMap: [
    "ffffffff........",
    "fssssfcc........",
    "fsffssfc........",
    "fsfffsss........",
    "fsffssss........",
    "fsfsswws........",
    "fssswwww........",
    "fffwwwww........",
    "........ssssssgg",
    "........sffcfsgg",
    "........sffcfsss",
    "........sffcfsss",
    "........sssccsss",
    "........ssssssss",
    "........wssssssw",
    "........wwwwwwww",
  ],
  grounds: {
    ".": "floor",
    c: "carpet",
    f: "floor",
    g: "grass",
    s: "stone",
    w: "water",
  },
  thingMap: [
    "p..f..pv........",
    "h...at..........",
    "t..t..h.........",
    ".a..............",
    ".......a........",
    "f...............",
    "h..ayy..........",
    ".v....yy........",
    "........a.......",
    ".........v..v..x",
    "........afh.ha..",
    ".........tt.v...",
    "........h....p.a",
    "............t...",
    ".........a...a..",
    ".........yy.....",
  ],
  things: {
    a: "raceCar",
    f: "shelf",
    h: "chair",
    p: "plant",
    t: "table",
    v: "tv",
    x: "shrub",
    y: "yacht",
  },
  extraThings: {
    raceCar: { name: "Rennwagen", emoji: "\u{1F3CE}\u{FE0F}", standable: true },
    yacht: { name: "Jacht", emoji: "\u{1F6E5}\u{FE0F}", standable: true },
  },
  pieces: [
    { at: { row: 6, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 11, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 15, col: 9 }, rows: 1, cols: 2 },
  ],
  carpets: [
    [
      { row: 1, col: 6 },
      { row: 1, col: 7 },
      { row: 2, col: 7 },
    ],
    [
      { row: 9, col: 11 },
      { row: 10, col: 11 },
      { row: 11, col: 11 },
      { row: 12, col: 11 },
      { row: 12, col: 12 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Antoine",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Er lag im Rennen zwischen Bastien und Didier.",
        ...about(["B", "D"], betweenBastienAndDidier),
      },
      colour: "#c2410c",
      face: "\u{1F468}",
    },
    {
      id: "B",
      name: "Bastien",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Er war im Raster Ost.",
        ...own((c) => inEast(c.cell)),
      },
      colour: "#15803d",
      face: "\u{1F9D1}",
    },
    {
      id: "C",
      name: "Clément",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Er war westlich von Kévin, im selben Raster.",
        ...about(["K"], westOfKevin),
      },
      colour: "#0f766e",
      face: "\u{1F468}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Didier",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Er war im selben Raster wie Étienne.",
        ...about(["E"], sameGridAsEtienne),
      },
      colour: "#1d4ed8",
      face: "\u{1F474}",
    },
    {
      id: "E",
      name: "Étienne",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Er war in Zeile 7 eines der beiden Raster.",
        ...own((c) => c.cell.row % GRID === 6),
      },
      colour: "#6d28d9",
      face: "\u{1F60E}",
    },
    {
      id: "F",
      name: "Fabrice",
      pronoun: "er",
      traits: ["driver"],
      clue: {
        text: "Fahrer. Von den sechs Fahrern lag er auf dem letzten Platz.",
        ...about(["A", "B", "C", "D", "E"], lastOfTheDrivers),
      },
      colour: "#9f1239",
      face: "\u{1F468}\u{200D}\u{1F9B0}",
    },
    {
      id: "G",
      name: "Gaston",
      pronoun: "er",
      clue: { text: "Er war in der Box.", ...inArea("p") },
      colour: "#ea580c",
      face: "\u{1F477}",
    },
    {
      id: "H",
      name: "Hugo",
      pronoun: "er",
      clue: {
        text: "Er war in einer Ecke eines der beiden Raster.",
        ...own((c) =>
          CORNERS.some(
            (corner) => corner.row === c.cell.row && corner.col === c.cell.col,
          ),
        ),
      },
      colour: "#3730a3",
      face: "\u{1F9D4}",
    },
    {
      id: "I",
      name: "Imelda",
      pronoun: "sie",
      clue: {
        text: "Sie war östlich von Louis, im selben Raster.",
        ...about(["L"], eastOfLouis),
      },
      colour: "#65a30d",
      face: "\u{1F469}",
    },
    {
      id: "J",
      name: "Juliette",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Pflanze.", ...beside("plant") },
      colour: "#a8a29e",
      face: "\u{1F471}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "K",
      name: "Kévin",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("seat") },
      colour: "#64748b",
      face: "\u{1F468}\u{200D}\u{1F9B3}",
    },
    {
      id: "L",
      name: "Louis",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Teppich.",
        ...all(onGround("carpet"), counting(onlyOneOnCarpet)),
      },
      colour: "#44403c",
      face: "\u{1F935}",
    },
    {
      id: "M",
      name: "Margaux",
      pronoun: "sie",
      clue: {
        text: "Sie war im Casino, allein mit einem Mann.",
        ...all(inArea("c"), counting(aloneWithAMan)),
      },
      colour: "#86a789",
      face: "\u{1F483}",
    },
    {
      id: "N",
      name: "Nathalie",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fernseher.", ...beside("tv") },
      colour: "#ca8a04",
      face: "\u{1F469}\u{200D}\u{1F9B1}",
    },
    {
      id: "O",
      name: "Océane",
      pronoun: "sie",
      clue: { text: "Sie war auf einer Jacht.", ...on("yacht") },
      colour: "#db2777",
      face: "\u{1F478}",
    },
    {
      id: "V",
      name: "Valentin",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F474}",
    },
  ],
  rules: [
    {
      text: "Die sechs Fahrer saßen in Rennwagen. Niemand sonst war auf einer Strecke.",
      unary: driversInCars,
    },
    {
      text: "Das Rennen startet am Zielstrich im Raster West (R3 C2), läuft nach Norden und Osten, wechselt in Zeile 4 ins Raster Ost, umrundet es und kommt in Zeile 6 zurück ins Raster West. Wer weiter vom Zielstrich weg ist, liegt vorn.",
      note: true,
    },
    {
      text: "In jedem Raster war in jeder Zeile und jeder Spalte genau eine Person.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Nathalie ist neben einem Fernseher, aber nicht im Casino, denn Margaux ist dort allein mit einem Mann. Sie kann auch nicht neben dem Fernseher im Hotel sein, denn Louis ist die einzige Person auf einem Teppich. Also ist Nathalie neben dem Fernseher in den Residenzen, im Raster West in R8 C1 oder R8 C3. Sperre den Rest von R8 in diesem Raster. Hugo, in einer Ecke, passt nun nicht mehr ins Raster West und muss im Raster Ost sein.",
    },
    {
      text: "Étienne ist in R7 eines der Raster. Wäre er im Raster Ost, wie viele Fahrer müssten dort sein? Laut ihren Hinweisen ist Bastien im Raster Ost, Didier im selben Raster wie Étienne, und Antoine liegt zwischen Bastien und Didier - er muss also im Raster Ost sein, wenn Bastien und Didier es sind. Das wären vier Fahrer: Antoine, Bastien, Didier und Étienne. Damit vier Fahrer ins Raster Ost passen, muss einer in R1 C1 und ein anderer in R5 C8 sein; das würde alle Ecken für Hugo sperren. Also muss Étienne im Raster West sein - das isoliert ihn in R7 C4.",
      place: { E: { row: 6, col: 3 } },
    },
    {
      text: "Damit ist Océane im Raster Ost in R8 auf der letzten Jacht; sperre den Rest von R8 in diesem Raster. Das isoliert Hugo im Raster Ost in R1 C8, der letzten freien Ecke. (R1 C1 geht nicht, denn Hugo ist kein Fahrer.)",
      place: { H: { row: 8, col: 15 } },
    },
    {
      text: "Es bleiben genau sechs Zeilen mit Rennwagen, und jede braucht einen Fahrer. Das isoliert Fahrer im Raster West in R2 C5, R4 C2 und R5 C8 und setzt die übrigen Fahrer im Raster Ost in R3 und R7. Sperre den Rest von R3 und R7 im Raster Ost. Von den sechs Fahrern liegt Fabrice auf dem letzten Platz, also ist Fabrice der Fahrer in R2 C5 im Raster West.",
      place: { F: { row: 1, col: 4 } },
    },
    {
      text: "Damit ist Gaston, der in der Box ist, in C3 im Raster West; das isoliert Nathalie in R8 C1. Im Raster Ost ist R5 C5 das letzte freie Feld in C5; es liegt auf dem Teppich, also ist Louis dort, und er ist der Mann, mit dem Margaux allein ist - sie selbst muss in R2 C3 sein (das letzte freie Feld des Casinos ohne Teppich). Das isoliert Océane in R8 C2, dann einen Fahrer in R7 C6 und den letzten Fahrer in R3 C1. Imelda ist östlich von Louis im selben Raster und laut der allgemeinen Regel nicht auf einer Strecke; das isoliert sie in R4 C7.",
      place: {
        N: { row: 7, col: 0 },
        L: { row: 12, col: 12 },
        M: { row: 9, col: 10 },
        O: { row: 15, col: 9 },
        I: { row: 11, col: 14 },
      },
    },
    {
      text: "Kévin ist nun auf dem letzten Stuhl isoliert, im Raster West in R3 C7. Das isoliert Clément (westlich von Kévin im selben Raster) in R4 C2 und Gaston in der Box in R6 C3. Das isoliert Didier in R5 C8, dem letzten Rennwagen im Raster West. Das isoliert Antoine und Bastien im Raster Ost in R7 C6 und R3 C1 (Antoine vor Bastien).",
      place: {
        K: { row: 2, col: 6 },
        C: { row: 3, col: 1 },
        G: { row: 5, col: 2 },
        D: { row: 4, col: 7 },
        A: { row: 14, col: 13 },
        B: { row: 10, col: 8 },
      },
    },
    {
      text: "Zwei Felder bleiben: R1 C6 im Raster West und R6 C4 im Raster Ost. Juliette, neben einer Pflanze, muss im Raster West sein; das isoliert Valentin, allein auf der Promenade mit Imelda. Imelda ist die Mörderin!",
      place: { J: { row: 0, col: 5 }, V: { row: 13, col: 11 } },
    },
  ],
  solution: {
    A: { row: 14, col: 13 },
    B: { row: 10, col: 8 },
    C: { row: 3, col: 1 },
    D: { row: 4, col: 7 },
    E: { row: 6, col: 3 },
    F: { row: 1, col: 4 },
    G: { row: 5, col: 2 },
    H: { row: 8, col: 15 },
    I: { row: 11, col: 14 },
    J: { row: 0, col: 5 },
    K: { row: 2, col: 6 },
    L: { row: 12, col: 12 },
    M: { row: 9, col: 10 },
    N: { row: 7, col: 0 },
    O: { row: 15, col: 9 },
    V: { row: 13, col: 11 },
  },
};
