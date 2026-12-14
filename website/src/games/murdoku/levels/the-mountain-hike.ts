/**
 * Die Wanderung: the summit, two trails, the pine forest, the bear woods,
 * the grove, a ranger's hut, a kiosk and a lake - and a murdered hiker.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 47-48.png`
 * (English edition, "47. The Hiking Trip"). The puzzle page itself is not in
 * the book folder, so the case is rebuilt from that sheet alone; the solver
 * proves the solution is the only one. Valerie is the victim; whoever was
 * alone with her on the Rocky Trail killed her.
 *
 * Read from the book: the map (fifteen rows by twelve columns, the summit and
 * the hut cut into the top corners - fields off the map are `.`), every tree,
 * shrub, boulder and bear, the chair, the table in the kiosk (two fields) and
 * the thing in the hut (drawn as a table), the solution, the culprit's name
 * (Joe) and the steps of the solution.
 *
 * Reconstructed from the steps: every clue. A was one row south of D, B two
 * rows south of A, C and D beside a bear, E in the grove, F not with a man,
 * G in the column of a bear at least five rows north of it, H on a trail
 * ("H, with a cap and on a trail") with a man on a trail one row south of him, I on a chair, J east of I and west of D, K beside
 * a boulder. The general clues: on the Windy Trail everyone wore a cap, on the
 * Rocky Trail everyone wore glasses (step 1: K "with no cap or glasses" cannot
 * be on a trail; step 3: D is not on the Rocky Trail "she has no glasses";
 * step 5: H "with a cap" must be on the Windy Trail), and every empty row
 * held a bear (step 4). The steps block every field of the summit that is not
 * beside a boulder for everyone (step 2 relies on it), so the rule "everyone
 * on the summit was beside a boulder" is reconstructed too. Nobody can stand
 * in the lake: step 6 leaves only two fields for F and the victim while the
 * lake still has free ones, so its water is drawn as a pond.
 *
 * Invented: the names but Joe (placeholders with the initials of the pawns),
 * the pronouns the steps do not give (only D, F, I as women and H, J as men
 * are given), who wears a cap or glasses beyond what the steps say (H a cap;
 * J, F and Valerie glasses), the German area names and the story.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and distances straight off the printed page. */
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
import type { Context, Level, Suspect } from "../engine/types";

/** The area keys of the two trails. */
const TRAILS: readonly string[] = ["W", "R"];

/** How many rows north of a bear in her column Grace was at least. */
const ROWS_NORTH_OF_BEAR = 5;

/** Whether a bear stands in the suspect's column, far enough south of her. */
function farNorthOfABear(c: Context): boolean {
  return Array.from({ length: c.rows }, (_, row) => row).some(
    (row) =>
      row - c.cell.row >= ROWS_NORTH_OF_BEAR &&
      c.is({ row, col: c.cell.col }, "bear"),
  );
}

/** Whether a man stood on a trail exactly one row south of the suspect. */
function manOnATrailBelow(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      there !== undefined &&
      c.has(id, "man") &&
      there.row === c.cell.row + 1 &&
      TRAILS.includes(c.areaOf(there) ?? "")
    );
  });
}

/** Whether no man stood in the suspect's area. */
function noManWithHer(c: Context): boolean {
  return c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .every((id) => id === c.self || !c.has(id, "man"));
}

/** Whether the suspect wears a thing, as the portrait shows. */
function wears(suspect: Suspect, trait: string): boolean {
  return (suspect.traits ?? []).includes(trait);
}

/** Whether every row nobody stands in holds a bear. */
function emptyRowsHaveBears(c: Context): boolean {
  const taken = new Set(c.people().map((id) => c.cellOf(id)?.row));
  return Array.from({ length: c.rows }, (_, row) => row)
    .filter((row) => !taken.has(row))
    .every((row) =>
      Array.from({ length: c.cols }, (_, col) => col).some((col) =>
        c.is({ row, col }, "bear"),
      ),
    );
}

/** The case. */
export const THE_MOUNTAIN_HIKE: Level = {
  id: "the-mountain-hike",
  name: "Die Wanderung",
  series: { book: "worldTravel", number: 47 },
  story:
    "Auf dem Weg zum Gipfel blieb eine Wanderin zurück - und nicht wegen der Bären.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Gipfel",
      at: "auf dem Gipfel",
      ground: "stone",
      tint: "#e2e6ee",
      label: { row: 1, col: 7 },
    },
    {
      key: "P",
      name: "Kiefernwald",
      at: "im Kiefernwald",
      ground: "grass",
      tint: "#86b89c",
      label: { row: 4, col: 1 },
    },
    {
      key: "W",
      name: "Windiger Pfad",
      at: "auf dem Windigen Pfad",
      ground: "path",
      tint: "#e6d6b8",
      label: { row: 14, col: 0 },
      labelOverhang: true,
    },
    {
      key: "R",
      name: "Felsiger Pfad",
      at: "auf dem Felsigen Pfad",
      ground: "stone",
      tint: "#a3aac2",
      label: { row: 13, col: 8 },
      labelOverhang: true,
    },
    {
      key: "H",
      name: "Rangerhütte",
      at: "in der Rangerhütte",
      ground: "floor",
      tint: "#b49cb4",
      label: { row: 3, col: 9 },
      labelOverhang: true,
    },
    {
      key: "G",
      name: "Hain",
      at: "im Hain",
      ground: "grass",
      tint: "#86b89c",
      label: { row: 6, col: 10 },
    },
    {
      key: "B",
      name: "Bärenwald",
      at: "im Bärenwald",
      ground: "grass",
      tint: "#8cbfa4",
      label: { row: 11, col: 4 },
    },
    {
      key: "K",
      name: "Kiosk",
      at: "im Kiosk",
      ground: "floor",
      tint: "#e8dccb",
      label: { row: 14, col: 4 },
    },
    {
      key: "L",
      name: "See",
      at: "im See",
      ground: "pond",
      tint: "#c8dcf2",
      label: { row: 14, col: 10 },
    },
  ],
  areaMap: [
    "...SSSSSS...",
    "..SSSSSSSS..",
    ".PPSSWWRRHH.",
    "PPPPWWBRRHH.",
    "PPPPWBBBRRGG",
    "PPPWWBBBBRGG",
    "PPPWBBBBBRGG",
    "PPPWBBBBBRRR",
    "PPWWBBBBBBBR",
    "PPWBBBBBBBBR",
    "PPWBBBBBBBRR",
    "PWWBBBBBBRRL",
    "PWKKKKKBRRLL",
    "PWKKKKKRRRLL",
    "WWKKKKKRLLLL",
  ],
  thingMap: [
    "...o.o......",
    "...o........",
    "....o.....t.",
    ".b..........",
    "..b..x.....s",
    ".bs....sb.s.",
    ".x....b.s...",
    "s...s..b.o..",
    "b....b.x....",
    "...s....bs.x",
    "b.obx.bb.b..",
    "...s.s......",
    "....c....o..",
    "..tt........",
    "......c.....",
  ],
  things: {
    b: "tree",
    c: "chair",
    o: "boulder",
    s: "shrub",
    t: "table",
    x: "bear",
  },
  pieces: [{ at: { row: 13, col: 2 }, rows: 1, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Aaron",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Reihe südlich von Dakota.",
        ...about(["D"], (c) => c.cell.row === (c.cellOf("D")?.row ?? -2) + 1),
      },
      colour: "#9a3412",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Brooke",
      pronoun: "sie",
      clue: {
        text: "Sie war genau zwei Reihen südlich von Aaron.",
        ...about(["A"], (c) => c.cell.row === (c.cellOf("A")?.row ?? -3) + 2),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Cody",
      pronoun: "er",
      clue: { text: "Er war neben einem Bären.", ...beside("bear") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Dakota",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Bären.", ...beside("bear") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Emma",
      pronoun: "sie",
      clue: { text: "Sie war im Hain.", ...inArea("G") },
      colour: "#a16207",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      traits: ["glasses"],
      clue: {
        text: "Sie war nicht im selben Bereich wie ein Mann.",
        ...counting(noManWithHer),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "G",
      name: "Grace",
      pronoun: "sie",
      clue: {
        text: "Sie war in derselben Spalte wie ein Bär, mindestens fünf Reihen nördlich von ihm.",
        ...own(farNorthOfABear),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hunter",
      pronoun: "er",
      traits: ["cap"],
      clue: {
        text: "Er war auf einem Pfad. Ein Mann war auf einem Pfad, genau eine Reihe südlich von ihm.",
        ...all(inArea(...TRAILS), counting(manOnATrailBelow)),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Isabel",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#6b21a8",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "J",
      name: "Joe",
      pronoun: "er",
      traits: ["glasses"],
      clue: {
        text: "Er war östlich von Isabel und westlich von Dakota.",
        ...about(["I", "D"], (c) => {
          const isabel = c.cellOf("I");
          const dakota = c.cellOf("D");
          return (
            isabel !== undefined &&
            dakota !== undefined &&
            c.cell.col > isabel.col &&
            c.cell.col < dakota.col
          );
        }),
      },
      colour: "#be185d",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B2}",
    },
    {
      id: "K",
      name: "Kyle",
      pronoun: "er",
      clue: { text: "Er war neben einem Felsen.", ...beside("boulder") },
      colour: "#57534e",
      face: "\u{1F471}\u{1F3FB}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "V",
      name: "Valerie",
      pronoun: "sie",
      traits: ["glasses"],
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FB}",
    },
  ],
  rules: [
    {
      text: "Wer auf dem Windigen Pfad war, trug eine Mütze.",
      unary: (suspect, c) => c.areaOf(c.cell) !== "W" || wears(suspect, "cap"),
    },
    {
      text: "Wer auf dem Felsigen Pfad war, trug eine Brille.",
      unary: (suspect, c) =>
        c.areaOf(c.cell) !== "R" || wears(suspect, "glasses"),
    },
    {
      text: "Wer auf dem Gipfel war, stand neben einem Felsen.",
      unary: (_suspect, c) =>
        c.areaOf(c.cell) !== "S" || c.beside(c.cell, "boulder"),
    },
    {
      text: "In jeder leeren Reihe war ein Bär.",
      check: emptyRowsHaveBears,
    },
  ],
  hints: [
    {
      text: "Kyle trägt weder Mütze noch Brille, also kann er laut den allgemeinen Hinweisen auf keinem Pfad sein. Damit ist er auf dem Gipfel, dem einzigen anderen Bereich mit Felsen. Sperre die Felder auf dem Gipfel, die nicht neben einem Felsen liegen.",
    },
    {
      text: "Grace ist mindestens fünf Reihen nördlich eines Bären in ihrer Spalte und (ohne Mütze oder Brille) nicht auf einem Pfad. Die Bären in C2, C6 und C12 stehen zu weit nördlich, und die einzigen freien Felder nördlich des Bären in C8 liegen auf dem Felsigen Pfad. Damit ist Grace in C5 auf dem Gipfel - sperre den Rest von C5. Das isoliert Isabel auf dem letzten Stuhl, R15 C7.",
      place: { I: { row: 14, col: 6 } },
    },
    {
      text: "Joe ist östlich von Isabel und westlich von Dakota, also ist Dakota in C9 bis C12. Dakota ist neben einem Bären, aber nicht auf dem Felsigen Pfad (sie trägt keine Brille). Das isoliert sie in R9 C9, ihrem einzigen freien Feld neben einem Bären. Damit ist Joe in C8.",
      place: { D: { row: 8, col: 8 } },
    },
    {
      text: "Aaron ist eine Reihe südlich von Dakota, also in R10, und Brooke zwei Reihen südlich von Aaron, also in R12. Aaron und Dakota stehen beide in der Reihe eines Bären. Laut den allgemeinen Hinweisen müssen die Reihen der drei übrigen Bären leer sein - sperre R5, R7 und R11. Das isoliert Emma auf dem letzten Feld im Hain, und das Cody in R8 C2, dem letzten Feld außerhalb von C8 neben einem Bären.",
      place: { E: { row: 5, col: 11 }, C: { row: 7, col: 1 } },
    },
    {
      text: "Hunter trägt eine Mütze und ist auf einem Pfad, also auf dem Windigen Pfad in R3 C6 oder R4 C6 (die anderen freien Felder dieses Pfads liegen in den Reihen von Aaron und Brooke). Ein Mann ist eine Reihe südlich von ihm auf einem Pfad, und R5 ist leer - also ist Hunter in R3 C6, und R4 C8 ist besetzt (von Joe). Das isoliert Kyle in R2 C3, dann Grace in R1 C5.",
      place: {
        H: { row: 2, col: 5 },
        J: { row: 3, col: 7 },
        K: { row: 1, col: 2 },
        G: { row: 0, col: 4 },
      },
    },
    {
      text: "Das isoliert Brooke (ohne Brille) auf dem letzten Feld in R12, das nicht auf dem Felsigen Pfad liegt, und damit Aaron auf dem letzten Feld in R10. Es bleiben zwei Felder: R13 C4 im Kiosk mit Isabel und R14 C10 auf dem Felsigen Pfad mit Joe. Fiona ist nicht mit einem Mann zusammen, also ist sie im Kiosk. Das isoliert Valerie - allein mit Joe auf dem Felsigen Pfad. Joe ist der Mörder!",
      place: {
        B: { row: 11, col: 0 },
        A: { row: 9, col: 10 },
        F: { row: 12, col: 3 },
        V: { row: 13, col: 9 },
      },
    },
  ],
  solution: {
    A: { row: 9, col: 10 },
    B: { row: 11, col: 0 },
    C: { row: 7, col: 1 },
    D: { row: 8, col: 8 },
    E: { row: 5, col: 11 },
    F: { row: 12, col: 3 },
    G: { row: 0, col: 4 },
    H: { row: 2, col: 5 },
    I: { row: 14, col: 6 },
    J: { row: 3, col: 7 },
    K: { row: 1, col: 2 },
    V: { row: 13, col: 9 },
  },
};
