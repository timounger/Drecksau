/**
 * Der Panamakanal: the control station, the north and south banks, the two
 * mule tracks, the canal, a cargo ship, a tugboat and the toll station at the
 * Miraflores locks in Panama - and a murder on the tugboat.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 29-30.png`,
 * English solution sheet, and the cut-off photo of the German page
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/30. Der Panamakanal.png` -
 * the solver proves the solution is the only one - see the book error below). The victim is alone on
 * the tugboat with Ignacio, who killed him.
 *
 * Read from the book:
 * - The map, twelve columns by ten rows, from the solved map on the solution
 *   sheet: the areas, the chairs, the screens, the palms, the red and the
 *   blue containers (each over two fields) and the four mules - the electric
 *   locomotives that tow the ships, "Treidelbahn" on the German page - each
 *   over two fields of a track. Somebody can stand on a mule (Gustavo does)
 *   and in the water.
 * - The solution (but for Alfonso, see below), the culprit (Ignacio) and the
 *   numbered solution steps.
 * - From the German page: the names Alfonso, Begoña, Diego, Estrella, Hugo and
 *   Ignacio, the clues of Alfonso ("östlich von Diego"), Begoña ("neben
 *   einem Fernseher"), Diego ("neben einer Treidelbahn"), Estrella ("im
 *   Leitstand, mit einer weiteren Frau"), Hugo ("die einzige Person, die auf
 *   einem Stuhl saß") and Ignacio ("neben einem roten Container"), and the
 *   rule "Es gibt zwei leere Spalten."
 *
 * Reconstructed from the solution steps:
 * - Carmen was beside a tree ("C (who's beside a tree)"), Fernanda was in the
 *   toll station ("F in the last square in the Toll Station"), Gustavo was on
 *   a mule ("G in the last mule square"). Carmen and Fernanda are women ("That
 *   woman can't be C or F").
 * - The second rule, cut off on the page after "Eine Tr... / ...bahn d...",
 *   as "Eine Treidelbahn deckt die beiden leeren Spalten ab." - step 3: "the
 *   only mule that can occupy two empty columns (per the general clue) is the
 *   one in C7 and C8. Block those columns."
 *
 * Suspected book error - the solution differs from the solved map: the sheet
 * (map and step 7, "A in the last square east of D, R5 C8") puts Alfonso in
 * R5 C8, a column step 3 has just blocked; with him there the empty columns
 * would be C7 and C9, which no mule covers, and the steps would not lead
 * anywhere (Ignacio could then stand in R5 C8 beside the red container on
 * the cargo ship, step 4 fails). Step 7's own reasoning leaves only R5 C9
 * east of Diego, and with Alfonso there every step of the sheet holds and the
 * solution is the only one. So `solution` has Alfonso in R5 C9; everybody
 * else stands where the sheet has them, and the culprit is the same.
 *
 * Invented: the names Carmen, Fernanda (only "Fe..." is legible), Gustavo and
 * the victim's name Víctor with their faces; the story line (the page's
 * subtitle is cut off after "Treidelbahnen führen Schiffe ..."); the German
 * area names; the grey boxes in the control station, on the tugboat and on
 * the cargo ship (taken as crates nobody can stand on) and the yellow desks in
 * the control station and the toll station (taken as control panels nobody
 * can stand on). The water left of the cargo ship has no label of its own and
 * is taken as part of the canal.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import { about, all, beside, inArea, on, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The mules, as their columns (from nought), west first. */
const MULE_COLUMNS: readonly (readonly [number, number])[] = [
  [0, 1],
  [5, 6],
  [6, 7],
  [10, 11],
];

/** The columns nobody stands in. */
function emptyColumns(c: Context): readonly number[] {
  const taken = new Set(c.people().map((id) => (c.cellOf(id) as Cell).col));
  return Array.from({ length: c.cols }, (_, col) => col).filter(
    (col) => !taken.has(col),
  );
}

/** Whether one mule covers both empty columns. */
function muleAtTheEmptyColumns(c: Context): boolean {
  const empty = emptyColumns(c);
  return MULE_COLUMNS.some(
    ([west, east]) => empty.includes(west) && empty.includes(east),
  );
}

/** Whether the suspect stood east of Diego. */
function eastOfDiego(c: Context): boolean {
  const diego = c.cellOf("D");
  return diego !== undefined && c.cell.col > diego.col;
}

/** Whether another woman was in the control station too. */
function withAnotherWoman(c: Context): boolean {
  return c.peopleIn("L").some((id) => id !== c.self && c.has(id, "woman"));
}

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => !c.is(c.cellOf(id) as Cell, "chair"));
}

/** The case. */
export const THE_PANAMA_CANAL: Level = {
  id: "the-panama-canal",
  name: "Der Panamakanal",
  series: { book: "worldTravel", number: 30 },
  story:
    "Treidelbahnen führen die Schiffe durch die Schleusen von Miraflores - heute an einem Toten vorbei.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "L",
      name: "Leitstand",
      at: "im Leitstand",
      ground: "floor",
      tint: "#e6cf98",
      label: { row: 1, col: 1 },
    },
    {
      key: "N",
      name: "Ufer (Nord)",
      at: "am Nordufer",
      ground: "grass",
      label: { row: 1, col: 7 },
    },
    {
      key: "T",
      name: "Treidelgleis (Nord)",
      at: "am nördlichen Treidelgleis",
      ground: "stone",
      label: { row: 2, col: 0 },
    },
    {
      key: "K",
      name: "Kanal",
      at: "im Kanal",
      ground: "water",
      label: { row: 6, col: 8 },
    },
    {
      key: "F",
      name: "Frachtschiff",
      at: "auf dem Frachtschiff",
      ground: "floor",
      tint: "#b9c2cc",
      label: { row: 5, col: 5 },
    },
    {
      key: "S",
      name: "Schlepper",
      at: "auf dem Schlepper",
      ground: "floor",
      tint: "#b9c2cc",
      label: { row: 6, col: 2 },
    },
    {
      key: "U",
      name: "Treidelgleis (Süd)",
      at: "am südlichen Treidelgleis",
      ground: "stone",
      label: { row: 7, col: 5 },
    },
    {
      key: "M",
      name: "Mautstation",
      at: "in der Mautstation",
      ground: "floor",
      tint: "#d8b06a",
      label: { row: 9, col: 10 },
      labelEnd: true,
    },
    {
      key: "B",
      name: "Ufer (Süd)",
      at: "am Südufer",
      ground: "grass",
      label: { row: 9, col: 3 },
    },
  ],
  areaMap: [
    "LLLLLLLNNNNN",
    "LLLLLLLNNNNN",
    "TTTTTTTTTTTT",
    "KKKKKFFFFFFF",
    "KKKKKFFFFFFF",
    "SSSSSFFFFFFF",
    "SSSSSKKKKKKK",
    "UUUUUUUUUUMM",
    "BBBBBBBBBMMM",
    "BBBBBBBBBBMM",
  ],
  thingMap: [
    "k.cxctx...p.",
    "......c.....",
    "......mm..mm",
    ".......bb..c",
    ".....rr...t.",
    "rrx.....bbx.",
    "............",
    "mm...mm.....",
    "......p.....",
    ".p......p.kt",
  ],
  things: {
    b: "blueContainer",
    c: "chair",
    k: "controlPanel",
    m: "mule",
    p: "palm",
    r: "redContainer",
    t: "tv",
    x: "crate",
  },
  extraThings: {
    mule: {
      name: "Treidelbahn",
      emoji: "\u{1F682}",
      standable: true,
    },
    redContainer: {
      name: "Roter Container",
      emoji: "\u{1F7E5}",
      standable: false,
      kinds: ["container"],
    },
    blueContainer: {
      name: "Blauer Container",
      emoji: "\u{1F7E6}",
      standable: false,
      kinds: ["container"],
    },
    controlPanel: {
      name: "Schaltpult",
      emoji: "\u{1F39B}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 2, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 10 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 8 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Alfonso",
      pronoun: "er",
      clue: { text: "Er war östlich von Diego.", ...about(["D"], eastOfDiego) },
      colour: "#9a3412",
      face: "\u{1F477}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Begoña",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fernseher.", ...beside("tv") },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Carmen",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Diego",
      pronoun: "er",
      clue: { text: "Er war neben einer Treidelbahn.", ...beside("mule") },
      colour: "#4338ca",
      face: "\u{1F477}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Estrella",
      pronoun: "sie",
      clue: {
        text: "Sie war im Leitstand, mit einer weiteren Frau.",
        ...all(inArea("L"), { global: true, check: withAnotherWoman }),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
    {
      id: "F",
      name: "Fernanda",
      pronoun: "sie",
      clue: { text: "Sie war in der Mautstation.", ...inArea("M") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gustavo",
      pronoun: "er",
      clue: { text: "Er war auf einer Treidelbahn.", ...on("mule") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hugo",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), { global: true, check: onlyOneOnAChair }),
      },
      colour: "#1e3a8a",
      face: "\u{1F477}\u{1F3FE}",
    },
    {
      id: "I",
      name: "Ignacio",
      pronoun: "er",
      clue: {
        text: "Er war neben einem roten Container.",
        ...beside("redContainer"),
      },
      colour: "#57534e",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Víctor",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  rules: [
    { text: "Es gibt zwei leere Spalten.", note: true },
    {
      text: "Eine Treidelbahn deckt die beiden leeren Spalten ab.",
      check: muleAtTheEmptyColumns,
    },
  ],
  hints: [
    {
      text: "Estrella war im Leitstand mit einer weiteren Frau. Das kann weder Carmen (neben einem Baum) noch Fernanda (in einem anderen Bereich) sein, also ist es Begoña. Laut Hugos Hinweis sitzt keine der beiden auf einem Stuhl - das isoliert Begoña neben dem Fernseher in R2 C6, dann Estrella in R1 C2.",
      place: { B: { row: 1, col: 5 }, E: { row: 0, col: 1 } },
    },
    {
      text: "Das isoliert Hugo auf dem letzten Stuhl.",
      place: { H: { row: 3, col: 11 } },
    },
    {
      text: "Estrella ist in C2, Begoña in C6 und Hugo in C12. Die einzige Treidelbahn, die laut der allgemeinen Regel zwei leere Spalten abdecken kann, ist also die in C7 und C8. Sperre diese beiden Spalten.",
    },
    {
      text: "Das isoliert Ignacio auf dem letzten Feld neben einem roten Container.",
      place: { I: { row: 6, col: 0 } },
    },
    {
      text: "Das isoliert Gustavo auf dem letzten Feld einer Treidelbahn, dann Fernanda auf dem letzten Feld der Mautstation.",
      place: { G: { row: 2, col: 10 }, F: { row: 8, col: 9 } },
    },
    {
      text: "Das isoliert Carmen auf dem letzten Feld neben einem Baum, und das isoliert Diego auf dem letzten Feld neben einer Treidelbahn.",
      place: { C: { row: 9, col: 2 }, D: { row: 7, col: 4 } },
    },
    {
      text: "Das isoliert Alfonso auf dem letzten Feld östlich von Diego, R5 C9.",
      place: { A: { row: 4, col: 8 } },
    },
    {
      text: "Das isoliert Víctor auf dem letzten Feld, allein mit Ignacio auf dem Schlepper. Ignacio ist der Mörder!",
      place: { V: { row: 5, col: 3 } },
    },
  ],
  solution: {
    A: { row: 4, col: 8 },
    B: { row: 1, col: 5 },
    C: { row: 9, col: 2 },
    D: { row: 7, col: 4 },
    E: { row: 0, col: 1 },
    F: { row: 8, col: 9 },
    G: { row: 2, col: 10 },
    H: { row: 3, col: 11 },
    I: { row: 6, col: 0 },
    V: { row: 5, col: 3 },
  },
};
