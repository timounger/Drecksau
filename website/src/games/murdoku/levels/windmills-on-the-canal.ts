/**
 * Windmühlen am Kanal: a clog workshop, the windmill dike with its path, the
 * canal, a bridge and a tulip field in the Netherlands - and a murder in the
 * canal.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 73.png`,
 * English solution sheet "73. Windmills on the Canal"; there is no photo of
 * the puzzle page - the solver proves the solution is the only one). The
 * victim is alone in the canal with Femke, who killed him.
 *
 * Read from the book (solution sheet):
 * - The map, nine by nine: the clog workshop (a cabinet and an L-shaped
 *   workbench nobody can stand on), the windmill dike (yellow field with a
 *   cobbled path, three barrels and a sheaf of grain), the canal, the bridge
 *   over three fields of C9 and the tulip field with a sheaf of grain. The four
 *   windmills each stand on a block of two by two fields and cannot be stood
 *   on; one of them stands in the tulip field and reaches up into R6.
 * - The solution, the culprit (Femke) and the numbered solution steps.
 *
 * Reconstructed from the solution steps:
 * - Arjen was the only person on the path ("E cannot be on the path (per A's
 *   clue)", "she is not on the path, per A's clue", "leaving A with no
 *   possible place to be").
 * - Bente was in the tulip field, not beside a windmill ("B is in the Tulip
 *   Field", "the last square not beside a windmill ... in the Tulip Field").
 * - Carlijn was alone with a man ("C is alone with a man in the remaining
 *   area"); Bente, Eva and Femke are women ("there is a woman somewhere in
 *   each of those areas"), Gijs is a man ("he").
 * - Daan was two rows south and two columns east of Arjen (steps 3 and 5).
 * - Eva was beside a barrel (steps 1 and 2).
 * - Femke was one row directly north of a windmill (step 2).
 * - Gijs was west of Hendrik (step 7).
 *
 * Invented:
 * - Hendrik's clue "in der untersten Reihe": the steps only say "This sets H
 *   in R9" and "the last available square in R9"; his printed clue is not
 *   known.
 * - All names but Femke (Arjen, Bente, Carlijn, Daan, Eva, Gijs, Hendrik and
 *   the victim Vincent, with the initials and pronouns of the steps; the
 *   genders of Arjen, Daan, Hendrik and Vincent are not given), the faces, the
 *   story line, the German area names. The cabinet is taken as a shelf, the
 *   workbench as a table, the yellow field as meadow and the bridge planks as
 *   floor that is not path.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and offsets straight off the printed page. */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  not,
  own,
  row,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stood on the path and nobody else did. */
function onlyOneOnThePath(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || c.groundAt(there) !== "path";
    });
}

/** Whether the suspect was alone in the area with exactly one man. */
function aloneWithAMan(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && c.has(others[0] as string, "man");
}

/** Whether a windmill stands on the field right south of the suspect. */
function northOfAWindmill(c: Context): boolean {
  const below = { row: c.cell.row + 1, col: c.cell.col };
  return c.inside(below) && c.is(below, "windmill");
}

/** Whether the suspect stood two rows south and two columns east of Arjen. */
function southEastOfArjen(c: Context): boolean {
  const arjen = c.cellOf("A");
  return (
    arjen !== undefined &&
    c.cell.row === arjen.row + 2 &&
    c.cell.col === arjen.col + 2
  );
}

/** Whether the suspect stood west of Hendrik. */
function westOfHendrik(c: Context): boolean {
  const hendrik = c.cellOf("H");
  return hendrik !== undefined && c.cell.col < hendrik.col;
}

/** The case. */
export const WINDMILLS_ON_THE_CANAL: Level = {
  id: "windmills-on-the-canal",
  name: "Windmühlen am Kanal",
  series: { book: "worldTravel", number: 73 },
  story:
    "Die Mühlen drehen sich still im Wind - und im Kanal treibt ein Holzschuh.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Holzschuhwerkstatt",
      at: "in der Holzschuhwerkstatt",
      ground: "floor",
      tint: "#c9b8a0",
      label: { row: 2, col: 0 },
    },
    {
      key: "D",
      name: "Mühlendeich",
      at: "auf dem Mühlendeich",
      ground: "grass",
      tint: "#f2d64b",
      label: { row: 5, col: 0 },
    },
    {
      key: "K",
      name: "Kanal",
      at: "im Kanal",
      ground: "water",
      label: { row: 6, col: 0 },
    },
    {
      key: "B",
      name: "Brücke",
      at: "auf der Brücke",
      ground: "floor",
      tint: "#d9c3a0",
      label: { row: 5, col: 8 },
      labelEnd: true,
    },
    {
      key: "T",
      name: "Tulpenfeld",
      at: "im Tulpenfeld",
      ground: "grass",
      tint: "#f4bfd8",
      label: { row: 8, col: 5 },
    },
  ],
  areaMap: [
    "WWWDDDDDD",
    "WWWDDDDDD",
    "WWDDDDDDD",
    "DDDDDDDDB",
    "DDDDDKKKB",
    "DDDDKKTTB",
    "KKKKKTTTT",
    "TTTTTTTTT",
    "TTTTTTTTT",
  ],
  groundMap: [
    "fffgggggg",
    "fffppppgg",
    "ffppgpppp",
    "pppgggggf",
    "gggggwwwf",
    "ggggwwggf",
    "wwwwwgggg",
    "ggggggggg",
    "ggggggggg",
  ],
  grounds: { f: "floor", g: "grass", p: "path", w: "water" },
  thingMap: [
    "st.....mm",
    ".tt....mm",
    "....b....",
    "......b..",
    "mm.h.....",
    "mm.b..mm.",
    "......mm.",
    "..mm....h",
    "..mm.....",
  ],
  things: {
    b: "barrel",
    h: "grain",
    m: "windmill",
    s: "shelf",
    t: "table",
  },
  extraThings: {
    grain: { name: "Getreide", emoji: "\u{1F33E}", standable: false },
    windmill: {
      name: "Windmühle",
      emoji: "\u{1F3ED}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 7 }, rows: 2, cols: 2 },
    { at: { row: 4, col: 0 }, rows: 2, cols: 2 },
    { at: { row: 5, col: 6 }, rows: 2, cols: 2 },
    { at: { row: 7, col: 2 }, rows: 2, cols: 2 },
  ],
  shapes: [
    [
      { row: 0, col: 1 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Arjen",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf dem Weg.",
        ...all(
          own((c) => c.groundAt(c.cell) === "path"),
          counting(onlyOneOnThePath),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bente",
      pronoun: "sie",
      clue: {
        text: "Sie war im Tulpenfeld, aber nicht neben einer Windmühle.",
        ...all(inArea("T"), not(beside("windmill"))),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B0}",
    },
    {
      id: "C",
      name: "Carlijn",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit einem Mann.",
        ...counting(aloneWithAMan),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Daan",
      pronoun: "er",
      clue: {
        text: "Er war zwei Reihen südlich und zwei Spalten östlich von Arjen.",
        ...about(["A"], southEastOfArjen),
      },
      colour: "#3b5bdb",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Eva",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fass.", ...beside("barrel") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Femke",
      pronoun: "sie",
      clue: {
        text: "Sie war genau eine Reihe nördlich einer Windmühle.",
        ...own(northOfAWindmill),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gijs",
      pronoun: "er",
      clue: {
        text: "Er war westlich von Hendrik.",
        ...about(["H"], westOfHendrik),
      },
      colour: "#ea580c",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "H",
      name: "Hendrik",
      pronoun: "er",
      clue: { text: "Er war in der untersten Reihe.", ...row(9) },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vincent",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9d174d",
      face: "\u{1F468}\u{1F3FD}",
    },
  ],
  hints: [
    {
      text: "Laut Arjen ist Eva nicht auf dem Weg. Alle Felder neben einem Fass, die nicht auf dem Weg liegen, sind in R4 oder C3 - das Feld R4 C3 ist damit gesperrt.",
    },
    {
      text: "Bente ist im Tulpenfeld. Femke ist genau eine Reihe nördlich einer Windmühle. Über den Mühlen auf dem Mühlendeich kann sie nicht stehen (über der Mühle im Nordosten gibt es keine Reihe, über der anderen läge der Weg) - sie ist im Kanal. Eva ist auf dem Mühlendeich neben einem Fass. In jedem dieser Gebiete ist also eine Frau, und auf die Brücke passt nur eine Person: Carlijn ist allein mit einem Mann in der Holzschuhwerkstatt. Stünden die beiden in R2 und R3, wären alle übrigen Wegfelder gesperrt und Arjen hätte keinen Platz. Einer von ihnen steht also auf dem einzigen Feld der Werkstatt außerhalb von R2 und R3: R1 C3.",
    },
    {
      text: "Damit ist Hendrik in R9 und Eva neben einem Fass in R4 (C5, C6 oder C8); der Rest von R4 ist gesperrt. Daan ist zwei Reihen südlich von Arjen, also ist Arjen nicht in R2, sondern in R3, und Daan in R5. Das isoliert Femke auf dem letzten Feld genau eine Reihe nördlich einer Windmühle (nicht in R5) und die zweite Person der Werkstatt in R2 C1.",
      place: { F: { row: 6, col: 3 } },
    },
    {
      text: "Das isoliert Bente auf dem letzten Feld im Tulpenfeld, das nicht neben einer Windmühle liegt (und nicht in R9).",
      place: { B: { row: 7, col: 5 } },
    },
    {
      text: "Daan ist zwei Spalten östlich von Arjen - das geht nur noch mit Arjen in R3 C7 und Daan in R5 C9.",
      place: { A: { row: 2, col: 6 }, D: { row: 4, col: 8 } },
    },
    {
      text: "Das isoliert eine noch unbekannte Person in R6 C5, dem letzten Feld in R6; der Rest von C5 ist gesperrt. Das isoliert Eva auf dem letzten Feld neben einem Fass und damit Hendrik auf dem letzten freien Feld in R9.",
      place: { E: { row: 3, col: 7 }, H: { row: 8, col: 1 } },
    },
    {
      text: "Gijs ist westlich von Hendrik, er muss also in R2 C1 stehen. Damit ist Carlijn in R1 C3 und Vincent in R6 C5 - allein im Kanal mit Femke. Femke ist die Mörderin!",
      place: {
        G: { row: 1, col: 0 },
        C: { row: 0, col: 2 },
        V: { row: 5, col: 4 },
      },
    },
  ],
  solution: {
    A: { row: 2, col: 6 },
    B: { row: 7, col: 5 },
    C: { row: 0, col: 2 },
    D: { row: 4, col: 8 },
    E: { row: 3, col: 7 },
    F: { row: 6, col: 3 },
    G: { row: 1, col: 0 },
    H: { row: 8, col: 1 },
    V: { row: 5, col: 4 },
  },
};
