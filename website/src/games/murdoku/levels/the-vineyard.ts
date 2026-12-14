/**
 * Das Weingut: two vineyards, the court, the fermentation room and the wine
 * cellar of a French winery - and a murdered winemaker.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 67-68.png`
 * (top). The puzzle page itself is not in the folder, so the case is rebuilt
 * from the solution sheet; the solver proves the solution is the only one.
 * Valérie is the victim; whoever was alone with her killed her.
 *
 * Read from the book (solution sheet): the map (areas, vines, crates, tanks,
 * the table, the statue, the barrels, the wine spills), the solution, the
 * murderer's name Henri, and the pronouns used in the steps. The round
 * brown thing half hidden behind Gaston's pawn (R5 C6) is a barrel like
 * the two in the cellar - not a grey tank: step 1 puts Antoine, beside a
 * tank, into the fermentation room, which a tank in R5 C6 would not.
 *
 * Reconstructed from the solution steps:
 * - Antoine "beside a tank" (step 1).
 * - Brigitte: north of Camille, in the other vineyard (step 2 "per B's clue,
 *   C is in a Vineyard", step 4 "north of C in a different Vineyard").
 * - Camille "beside a crate" (step 2).
 * - Delphine: west of Camille, in another area (step 2).
 * - Étienne: one row north of the person beside the statue (step 1).
 * - Florence: in the West Vineyard, where nobody was beside a crate (step 4
 *   "someone is beside a crate in every area except the West Vineyard; F
 *   must be there" - the exact wording of the clue is not known).
 * - Gaston: the only person on a wine spill (steps 2 and 3).
 * - Henri "beside a barrel" (step 3).
 *
 * Invented: "in einem Weinberg" in Étienne's clue - without it he could also
 * stand in the court in R5 C6 and the case had two solutions; step 3 only
 * weighs R5 C2 against R5 C4, so the book rules the court out somehow. The
 * names other than Henri (French, with the initials of the
 * pawns), the German title and the story line. The grey block on legs in
 * the fermentation room (R8 C1) is a table, the book's standard object; step
 * 2 needs it to be a thing nobody can stand on. The vines are rows of vines
 * over several fields that nobody can stand on, each row drawn as one hedge.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The two vineyards. */
const VINEYARDS: readonly string[] = ["W", "O"];

/** Whether nobody but the suspect stood on a wine spill. */
function onlyOneOnASpill(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "wineSpill");
    });
}

/** Whether somebody beside the statue stood exactly one row south of the suspect. */
function rowNorthOfStatuePerson(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .some((id) => {
      const there = c.cellOf(id);
      return (
        there !== undefined &&
        c.beside(there, "statue") &&
        there.row === c.cell.row + 1
      );
    });
}

/** Whether the suspect stood north of Camille, in the other vineyard. */
function northOfCamilleOtherVineyard(c: Context): boolean {
  const camille = c.cellOf("C");
  const mine = c.areaOf(c.cell) ?? "";
  const hers = camille === undefined ? "" : (c.areaOf(camille) ?? "");
  return (
    camille !== undefined &&
    c.cell.row < camille.row &&
    VINEYARDS.includes(mine) &&
    VINEYARDS.includes(hers) &&
    mine !== hers
  );
}

/** Whether the suspect stood west of Camille, in another area. */
function westOfCamilleOtherArea(c: Context): boolean {
  const camille = c.cellOf("C");
  return (
    camille !== undefined &&
    c.cell.col < camille.col &&
    c.areaOf(camille) !== c.areaOf(c.cell)
  );
}

/** Whether nobody in the suspect's area stood beside a crate. */
function nobodyBesideACrateHere(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").every((id) => {
    const there = c.cellOf(id);
    return there === undefined || !c.beside(there, "crate");
  });
}

/** The case. */
export const THE_VINEYARD: Level = {
  id: "the-vineyard",
  name: "Das Weingut",
  series: { book: "worldTravel", number: 67 },
  story: "Ein guter Jahrgang braucht Zeit - ein Mord nur einen Augenblick.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Westweinberg",
      at: "im Westweinberg",
      ground: "grass",
      tint: "#9ccc65",
      label: { row: 4, col: 0 },
    },
    {
      key: "K",
      name: "Hof",
      at: "im Hof",
      ground: "stone",
      tint: "#c9c4bd",
      label: { row: 6, col: 4 },
    },
    {
      key: "O",
      name: "Ostweinberg",
      at: "im Ostweinberg",
      ground: "grass",
      tint: "#9ccc65",
      label: { row: 4, col: 6 },
    },
    {
      key: "F",
      name: "Gärraum",
      at: "im Gärraum",
      ground: "floor",
      tint: "#e6d77a",
      label: { row: 8, col: 1 },
    },
    {
      key: "L",
      name: "Weinkeller",
      at: "im Weinkeller",
      ground: "floor",
      tint: "#a47a5a",
      label: { row: 8, col: 6 },
    },
  ],
  areaMap: [
    "WWWWKOOOO",
    "WWWWKOOOO",
    "WWWWKOOOO",
    "WWWWKOOOO",
    "WWWWKKOOO",
    "FFFKKKOOO",
    "FFFKKKLLL",
    "FFFFFLLLL",
    "FFFFFLLLL",
  ],
  groundMap: [
    "GGGGSGGGG",
    "GGGGSGGGG",
    "GGGGSGGGG",
    "GGGGSGGGG",
    "GGGGSSGGG",
    "FFFSSSSSS",
    "FFFSSSFFF",
    "FFFFFFFFF",
    "FFFFFFFFF",
  ],
  grounds: { G: "grass", S: "stone", F: "floor" },
  thingMap: [
    "......v..",
    ".xv...v..",
    "v.v...v.v",
    "v.v.s.vxv",
    "vsv.xbv.v",
    "..t.ms...",
    "t......b.",
    "p.x..b.x.",
    "s...s....",
  ],
  things: {
    b: "barrel",
    m: "statue",
    p: "table",
    s: "wineSpill",
    t: "fermentationTank",
    v: "vine",
    x: "crate",
  },
  extraThings: {
    vine: {
      name: "Weinreben",
      emoji: "\u{1F347}",
      standable: false,
      kinds: ["plant"],
    },
    wineSpill: { name: "Weinpfütze", emoji: "\u{1F377}", standable: true },
    fermentationTank: {
      name: "Gärtank",
      emoji: "\u{1F6E2}️",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 6 }, rows: 5, cols: 1 },
    { at: { row: 1, col: 2 }, rows: 4, cols: 1 },
    { at: { row: 2, col: 0 }, rows: 3, cols: 1 },
    { at: { row: 2, col: 8 }, rows: 3, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Antoine",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Gärtank.",
        ...beside("fermentationTank"),
      },
      colour: "#c2410c",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Brigitte",
      pronoun: "sie",
      clue: {
        text: "Sie war nördlich von Camille, aber in dem anderen Weinberg.",
        ...about(["C"], northOfCamilleOtherVineyard),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Camille",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Kiste.", ...beside("crate") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Delphine",
      pronoun: "sie",
      clue: {
        text: "Sie war westlich von Camille, aber in einem anderen Gebiet.",
        ...about(["C"], westOfCamilleOtherArea),
      },
      colour: "#4f46e5",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Étienne",
      pronoun: "er",
      clue: {
        text: "Er war in einem Weinberg, genau eine Reihe nördlich der Person neben der Statue.",
        ...all(inArea(...VINEYARDS), counting(rowNorthOfStatuePerson)),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Florence",
      pronoun: "sie",
      clue: {
        text: "Sie war im Westweinberg. Dort war niemand neben einer Kiste.",
        ...all(inArea("W"), counting(nobodyBesideACrateHere)),
      },
      colour: "#7f1d1d",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gaston",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einer Weinpfütze.",
        ...all(on("wineSpill"), counting(onlyOneOnASpill)),
      },
      colour: "#ea580c",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Henri",
      pronoun: "er",
      clue: { text: "Er war neben einem Fass.", ...beside("barrel") },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Valérie",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
  ],
  hints: [
    {
      text: "Antoine ist neben einem Gärtank, also im Gärraum in R6 oder R7. Laut Étienne ist jemand neben der Statue, ebenfalls in R6 oder R7, und Étienne steht eine Reihe nördlich davon. Da R6 und R7 schon von Antoine und der Person neben der Statue belegt sind, passt Étienne nicht in R6 und muss in R5 sein - die Person neben der Statue ist also in R6 und Antoine in R7. Der Rest von R6 und R7 ist gesperrt.",
    },
    {
      text: "Delphine ist westlich von Camille und in einem anderen Gebiet. Laut Brigitte ist Camille in einem Weinberg. Wäre Camille neben der Kiste im Westweinberg, müsste sie in C2 stehen und Delphine in C1 - aber im Gärraum ist in C1 nichts frei (R6 ist vergeben, und Delphine steht nicht auf einer Weinpfütze). Also ist Camille im Ostweinberg, und es bleibt nur R3 C8 (nicht R5, dort ist Étienne).",
      place: { C: { row: 2, col: 7 } },
    },
    {
      text: "Das isoliert Étienne in R5 C4 (nicht C2 - laut Gaston steht er nicht auf einer Weinpfütze). Damit ist die Person neben der Statue in R6 C6, und das ist Gaston, die einzige Person auf einer Weinpfütze. Das isoliert Henri auf dem letzten Feld neben einem Fass und jemanden in R4 C2 (das letzte Feld in R4, das keine Weinpfütze ist). Das isoliert Antoine in R7 C3.",
      place: {
        E: { row: 4, col: 3 },
        G: { row: 5, col: 5 },
        H: { row: 7, col: 6 },
        A: { row: 6, col: 2 },
      },
    },
    {
      text: "In jedem Gebiet außer dem Westweinberg ist jemand neben einer Kiste - dort muss Florence sein. R2 C1 ist gesperrt. Das isoliert Brigitte (nördlich von Camille, im anderen Weinberg) in R1 C1, und Florence ist die Person in R4 C2.",
      place: { B: { row: 0, col: 0 }, F: { row: 3, col: 1 } },
    },
    {
      text: "Das isoliert Delphine auf dem letzten Feld westlich von Camille ohne Weinpfütze, und dann Valérie - allein mit Henri im Weinkeller. Henri ist der Mörder!",
      place: { D: { row: 1, col: 4 }, V: { row: 8, col: 8 } },
    },
  ],
  solution: {
    A: { row: 6, col: 2 },
    B: { row: 0, col: 0 },
    C: { row: 2, col: 7 },
    D: { row: 1, col: 4 },
    E: { row: 4, col: 3 },
    F: { row: 3, col: 1 },
    G: { row: 5, col: 5 },
    H: { row: 7, col: 6 },
    V: { row: 8, col: 8 },
  },
};
