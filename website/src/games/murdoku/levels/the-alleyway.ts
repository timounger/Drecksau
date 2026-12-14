/**
 * Die Gasse: three small flats - Annie's, Ben's and Carl's, each with a
 * bedroom and a living room - a pizzeria and the alleyway between them, and
 * a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 43-44.png`,
 * the lower case, English edition - the solver proves the solution is the
 * only one). The puzzle page itself is missing, so the case is rebuilt from
 * the solution sheet. Vince is the victim; he is alone in Carl's bedroom
 * with Carl, who killed him.
 *
 * **Read from the book**: the map (nine by nine, the eight areas, every
 * thing on it), the solution, the names Annie, Ben and Carl (from the area
 * signs and "Carl is the murderer"), the pronouns of Annie, Ben, Carl,
 * Eddie, Fiona and Hazel (from the steps), and the steps of the hints.
 *
 * **Reconstructed from the solution steps**: Annie was alone in her living
 * room; Ben was one column east of Fiona ("B is one column east of F", "per
 * B's clue"); Carl was on a bed ("isolates C on his bed"); Dennis was alone
 * with Ben; Eddie was on a field bordering the pizzeria ("in a square
 * bordering the Pizzeria", "the last square adjacent to the Pizzeria");
 * Fiona was in no bedroom; Gloria was in a bedroom ("G in Carl's Bedroom"
 * as her only other choice), but not on the bed; Hazel was northwest of
 * Gloria. The first general rule puts Annie, Ben and Carl in their own
 * flats ("B and C are in their apartments, per the first general clue"),
 * the second lets exactly one person sit on a chair ("the last chair, per
 * the second general clue"). The wording of all of them is ours.
 *
 * **Invented**: the third rule, that one person was alone in Annie's
 * bedroom - the first step asks "Who can be alone in Annie's Bedroom?"
 * without saying which clue demands it. The names Dennis, Eddie, Fiona,
 * Gloria, Hazel and Vince (placeholders with the right initial; the
 * pronouns of Dennis, Gloria and Vince are guessed), the German title and
 * the story.
 *
 * The beds (Ben's and Carl's over two fields side by side, Annie's over two
 * fields one above the other) and the chairs can be stood on. The dark
 * boxes on legs are tables, as in the other cases of the book; the long
 * blue table in Annie's living room and the one on legs in Carl's living
 * room (each over two fields), the till of the pizzeria, the plants and
 * the bin cannot be stood on - the steps need Annie's long table and
 * Carl's nightstand in C9 to be blocked.
 */
import {
  about,
  all,
  alone,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level, Suspect } from "../engine/types";

/** The keys of the three bedrooms. */
const BEDROOMS: readonly string[] = ["S", "A", "C"];

/** The flat of each resident: the keys of its two rooms. */
const FLATS: Readonly<Record<string, readonly string[]>> = {
  A: ["A", "L"],
  B: ["S", "W"],
  C: ["C", "K"],
};

/** Whether the suspect stood one column east of Fiona. */
function eastOfFiona(c: Context): boolean {
  const fiona = c.cellOf("F");
  return fiona !== undefined && c.cell.col === fiona.col + 1;
}

/** Whether the suspect was in Ben's area with nobody else but him. */
function aloneWithBen(c: Context): boolean {
  const ben = c.cellOf("B");
  const area = c.areaOf(c.cell) ?? "";
  return (
    ben !== undefined && c.areaOf(ben) === area && c.peopleIn(area).length === 2
  );
}

/** Whether the suspect's field, outside the pizzeria, touches it on a side. */
function borderingThePizzeria(c: Context): boolean {
  const sides: readonly Cell[] = [
    { row: c.cell.row - 1, col: c.cell.col },
    { row: c.cell.row + 1, col: c.cell.col },
    { row: c.cell.row, col: c.cell.col - 1 },
    { row: c.cell.row, col: c.cell.col + 1 },
  ];
  return (
    c.areaOf(c.cell) !== "P" &&
    sides.some((side) => c.inside(side) && c.areaOf(side) === "P")
  );
}

/** Whether the suspect stood north and west of Gloria. */
function northwestOfGloria(c: Context): boolean {
  const gloria = c.cellOf("G");
  return (
    gloria !== undefined && c.cell.row < gloria.row && c.cell.col < gloria.col
  );
}

/** The case. */
export const THE_ALLEYWAY: Level = {
  id: "the-alleyway",
  name: "Die Gasse",
  series: { book: "worldTravel", number: 44 },
  story:
    "Zwischen Pizzeria und Mülleimer kennt jeder jeden - und keiner hat etwas gesehen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Bens Schlafzimmer",
      at: "in Bens Schlafzimmer",
      ground: "floor",
      tint: "#dfe3ef",
      label: { row: 1, col: 0 },
    },
    {
      key: "W",
      name: "Bens Wohnzimmer",
      at: "in Bens Wohnzimmer",
      ground: "floor",
      tint: "#e3d6ea",
      label: { row: 4, col: 1 },
    },
    {
      key: "G",
      name: "Gasse",
      at: "in der Gasse",
      ground: "stone",
      tint: "#7d7886",
      label: { row: 5, col: 2 },
    },
    {
      key: "A",
      name: "Annies Schlafzimmer",
      at: "in Annies Schlafzimmer",
      ground: "floor",
      tint: "#d9c2bd",
      label: { row: 0, col: 7 },
      labelOverhang: true,
    },
    {
      key: "L",
      name: "Annies Wohnzimmer",
      at: "in Annies Wohnzimmer",
      ground: "floor",
      tint: "#d8c6c0",
      label: { row: 3, col: 6 },
    },
    {
      key: "C",
      name: "Carls Schlafzimmer",
      at: "in Carls Schlafzimmer",
      ground: "floor",
      tint: "#dfe6f0",
      label: { row: 6, col: 7 },
    },
    {
      key: "K",
      name: "Carls Wohnzimmer",
      at: "in Carls Wohnzimmer",
      ground: "floor",
      tint: "#dcd8e8",
      label: { row: 8, col: 5 },
    },
    {
      key: "P",
      name: "Pizzeria",
      at: "in der Pizzeria",
      ground: "floor",
      tint: "#f0d9b0",
      label: { row: 8, col: 1 },
    },
  ],
  areaMap: [
    "SSSGGLLAA",
    "SSSGGLLAA",
    "WWWWGLLLL",
    "WWWWGLLLL",
    "WWWWGGGGG",
    "WGGGGCCCC",
    "PPPPKKCCC",
    "PPPPKKKKK",
    "PPPPKKKKK",
  ],
  thingMap: [
    "t.p.m...b",
    "bb...c..b",
    "p..c.lc..",
    ".....l..p",
    ".c.t.....",
    "......t.p",
    "c.trp.bbt",
    "tc...cuuc",
    "...tp....",
  ],
  things: {
    b: "bed",
    c: "chair",
    l: "table",
    m: "trashCan",
    p: "plant",
    r: "cashRegister",
    t: "table",
    u: "table",
  },
  extraThings: {
    trashCan: {
      name: "Mülleimer",
      emoji: "\u{1F5D1}\u{FE0F}",
      standable: false,
    },
    cashRegister: { name: "Kasse", emoji: "\u{1F4B5}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 8 }, rows: 2, cols: 1 },
    { at: { row: 2, col: 5 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 6 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Annie",
      pronoun: "sie",
      clue: {
        text: "Sie war allein in ihrem Wohnzimmer.",
        ...all(inArea("L"), alone()),
      },
      colour: "#b4472f",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Ben",
      pronoun: "er",
      clue: {
        text: "Er war eine Spalte östlich von Fiona.",
        ...about(["F"], eastOfFiona),
      },
      colour: "#2e7d32",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Carl",
      pronoun: "er",
      clue: { text: "Er lag auf einem Bett.", ...on("bed") },
      colour: "#3aa99f",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dennis",
      pronoun: "er",
      clue: {
        text: "Er war allein mit Ben.",
        ...counting(aloneWithBen),
      },
      colour: "#4f6bc7",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Eddie",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Feld, das an die Pizzeria grenzt.",
        ...own(borderingThePizzeria),
      },
      colour: "#5b3a8c",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: {
        text: "Sie war in keinem Schlafzimmer.",
        ...not(inArea(...BEDROOMS)),
      },
      colour: "#7a2a3a",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "G",
      name: "Gloria",
      pronoun: "sie",
      clue: {
        text: "Sie war in einem Schlafzimmer, aber nicht auf dem Bett.",
        ...all(inArea(...BEDROOMS), not(on("bed"))),
      },
      colour: "#e0663a",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hazel",
      pronoun: "sie",
      clue: {
        text: "Sie war nordwestlich von Gloria.",
        ...about(["G"], northwestOfGloria),
      },
      colour: "#2f3f9a",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "V",
      name: "Vince",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#a3213e",
      face: "\u{1F468}\u{1F3FC}",
    },
  ],
  rules: [
    {
      text: "Annie, Ben und Carl waren jeweils in ihrer eigenen Wohnung.",
      unary: (suspect: Suspect, c: Context): boolean => {
        const flat = FLATS[suspect.id];
        return flat === undefined || flat.includes(c.areaOf(c.cell) ?? "");
      },
    },
    {
      text: "Genau eine Person saß auf einem Stuhl.",
      check: (c: Context): boolean =>
        c.people().filter((id) => c.is(c.cellOf(id) as Cell, "chair"))
          .length === 1,
    },
    {
      text: "In Annies Schlafzimmer war jemand allein.",
      check: (c: Context): boolean => c.peopleIn("A").length === 1,
    },
  ],
  hints: [
    {
      text: "Wer kann allein in Annies Schlafzimmer sein? Ben und Carl sind laut der ersten Regel in ihren Wohnungen. Dennis ist allein mit Ben, Eddie ist auf einem Feld an der Pizzeria, Fiona ist in keinem Schlafzimmer - und wäre Hazel dort, müsste sie in C8 sein, mit Gloria südöstlich von ihr in Carls Schlafzimmer; aber Carls Schlafzimmer ist in C9 blockiert. Damit bleibt nur Gloria. Gloria ist nicht auf dem Bett, und Hazel ist nordwestlich von ihr - das isoliert Gloria in R2 C8. Annie ist allein in ihrem Wohnzimmer; das setzt Hazel entweder in R1 C2 oder in R1 C4. Für Ben bleibt in seinem Schlafzimmer kein Platz, also ist er mit Dennis in seinem Wohnzimmer.",
      place: { G: { row: 1, col: 7 } },
    },
    {
      text: "Ben ist eine Spalte östlich von Fiona, also belegen Ben, Dennis, Fiona und Hazel zusammen C1 bis C4. Für Eddie bleibt zwischen C1 und C4 kein Platz; das isoliert ihn in R8 C5, dem letzten Feld an der Pizzeria. Das isoliert Carl auf seinem Bett.",
      place: { E: { row: 7, col: 4 }, C: { row: 6, col: 6 } },
    },
    {
      text: "Das isoliert Annie auf dem letzten Feld in ihrem Wohnzimmer, und laut der zweiten Regel sitzt Ben oder Dennis auf dem letzten Stuhl.",
      place: { A: { row: 2, col: 8 } },
    },
    {
      text: "Das isoliert Hazel. Laut Bens Hinweis kann Fiona damit nicht in C3 sein - das isoliert sie in R9 C1. (In Bens Wohnzimmer ist sie nicht, denn Ben und Dennis sind dort allein zu zweit.) Damit ist Ben die Person auf dem Stuhl in R5 C2, und Dennis steht auf dem letzten Feld in Bens Wohnzimmer.",
      place: {
        H: { row: 0, col: 3 },
        F: { row: 8, col: 0 },
        B: { row: 4, col: 1 },
        D: { row: 3, col: 2 },
      },
    },
    {
      text: "Das isoliert Vince in Carls Schlafzimmer, allein mit Carl. Carl ist der Mörder!",
      place: { V: { row: 5, col: 5 } },
    },
  ],
  solution: {
    A: { row: 2, col: 8 },
    B: { row: 4, col: 1 },
    C: { row: 6, col: 6 },
    D: { row: 3, col: 2 },
    E: { row: 7, col: 4 },
    F: { row: 8, col: 0 },
    G: { row: 1, col: 7 },
    H: { row: 0, col: 3 },
    V: { row: 5, col: 5 },
  },
};
