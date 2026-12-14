/**
 * Tata Somba: the granary, the bedroom, the courtyard, the chicken coop, the
 * gate and the forest of a fortified clay house in the north of Benin - and a
 * murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 13-14.png`,
 * top half, English edition) - there is no puzzle page of this case in the
 * book folder. The solver proves the solution is the only one. The victim is
 * alone in the forest with Célestine, who killed her.
 *
 * Read from the book: the eight by eight map with its six areas, the things
 * on it, the solved grid, the title and Célestine as the murderer. The bed in
 * the bedroom stands over two fields in C4 (R1 and R2), the bed under the
 * window over two fields in R1 (C7 and C8). The beds can be lain on; the
 * grain baskets, the jerrycans, the tables, the campfire, the chickens and
 * the trees cannot.
 *
 * Reconstructed from the solution steps (the clue texts are not printed on
 * the sheet): G was in the top row (step 1, step 5), B on a bed (step 1), E
 * beside the campfire (step 2), D beside a table (step 3), F in the chicken
 * coop (step 4), A beside a jerrycan (step 6), C beside a tree (step 7); the
 * victim's clue is the usual one.
 *
 * Invented: every name but Célestine (placeholders with the right initial,
 * French names as in Benin), all pronouns but Célestine's, the story line and
 * the German area names. The border between the chicken coop and the gate is
 * not drawn on the sheet under C7 and C8; as the area signs of this book sit
 * on the last row of their area, the coop ends with R5 and R6 C7-C8 belong to
 * the gate. The thing in R1 C6 is taken for a table, as step 3 speaks of "a
 * table that isn't in R1".
 */
import { beside, inArea, on, row, victim } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const TATA_SOMBA: Level = {
  id: "tata-somba",
  name: "Tata Somba",
  series: { book: "worldTravel", number: 13 },
  story:
    "Hinter den Lehmmauern einer Festung der Betammaribé ist kein Gast mehr sicher.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "G",
      name: "Kornspeicher",
      at: "im Kornspeicher",
      ground: "floor",
      tint: "#b9826b",
      label: { row: 4, col: 0 },
    },
    {
      key: "B",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#c08a74",
      label: { row: 2, col: 3 },
    },
    {
      key: "Y",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "floor",
      tint: "#e3c3a8",
      label: { row: 5, col: 2 },
    },
    {
      key: "K",
      name: "Hühnerstall",
      at: "im Hühnerstall",
      ground: "floor",
      tint: "#b5786a",
      label: { row: 4, col: 6 },
    },
    {
      key: "T",
      name: "Tor",
      at: "am Tor",
      ground: "floor",
      tint: "#a86f5e",
      label: { row: 6, col: 4 },
    },
    {
      key: "F",
      name: "Wald",
      at: "im Wald",
      ground: "grass",
      tint: "#d9d98a",
      label: { row: 7, col: 6 },
    },
  ],
  areaMap: [
    "GGGBBBBB",
    "GGGBBBBB",
    "GGYBBKKK",
    "GGYYYKKK",
    "GYYYYYKK",
    "TTYYYYTT",
    "FTTTTTTF",
    "FFFFFFFF",
  ],
  thingMap: [
    "k..bjtbb",
    "...b....",
    "k....h..",
    ".k.....h",
    "...fj.t.",
    "........",
    ".j.....r",
    "r.jr....",
  ],
  things: {
    b: "bed",
    f: "campfire",
    h: "chicken",
    j: "jerrycan",
    k: "basket",
    r: "tree",
    t: "table",
  },
  extraThings: {
    jerrycan: {
      name: "Kanister",
      emoji: "\u{26FD}",
      standable: false,
    },
    chicken: {
      name: "Huhn",
      emoji: "\u{1F414}",
      standable: false,
      kinds: ["animal"],
    },
  },
  pieces: [
    { at: { row: 0, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 0, col: 6 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Aurélien",
      pronoun: "er",
      clue: { text: "Er war neben einem Kanister.", ...beside("jerrycan") },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "B",
      name: "Bénédicte",
      pronoun: "sie",
      clue: { text: "Sie lag auf einem Bett.", ...on("bed") },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "C",
      name: "Célestine",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dossou",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Edwige",
      pronoun: "sie",
      clue: { text: "Sie war neben dem Lagerfeuer.", ...beside("campfire") },
      colour: "#6b21a8",
      face: "\u{1F475}\u{1F3FF}",
    },
    {
      id: "F",
      name: "Fifamè",
      pronoun: "sie",
      clue: { text: "Sie war im Hühnerstall.", ...inArea("K") },
      colour: "#7f1d1d",
      face: "\u{1F467}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gildas",
      pronoun: "er",
      clue: { text: "Er war in der obersten Zeile.", ...row(1) },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Viviane",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FD}",
    },
  ],
  hints: [
    {
      text: "Weil Gildas in der obersten Zeile ist, bleibt für Bénédicte nur ein Bettfeld: R2 C4.",
      place: { B: { row: 1, col: 3 } },
    },
    {
      text: "Das isoliert Edwige auf dem letzten Feld neben dem Lagerfeuer.",
      place: { E: { row: 4, col: 2 } },
    },
    {
      text: "Das isoliert Dossou auf dem letzten Feld neben einem Tisch, der nicht in R1 steht.",
      place: { D: { row: 3, col: 6 } },
    },
    {
      text: "Das isoliert Fifamè auf dem letzten Feld im Hühnerstall.",
      place: { F: { row: 2, col: 7 } },
    },
    {
      text: "Das isoliert Gildas auf dem letzten freien Feld in R1.",
      place: { G: { row: 0, col: 1 } },
    },
    {
      text: "Das isoliert Aurélien auf dem letzten Feld neben einem Kanister.",
      place: { A: { row: 5, col: 4 } },
    },
    {
      text: "Das isoliert Célestine auf dem letzten Feld neben einem Baum, dann Viviane auf dem letzten freien Feld - allein mit Célestine im Wald. Célestine ist die Mörderin!",
      place: { C: { row: 6, col: 0 }, V: { row: 7, col: 5 } },
    },
  ],
  solution: {
    A: { row: 5, col: 4 },
    B: { row: 1, col: 3 },
    C: { row: 6, col: 0 },
    D: { row: 3, col: 6 },
    E: { row: 4, col: 2 },
    F: { row: 2, col: 7 },
    G: { row: 0, col: 1 },
    V: { row: 7, col: 5 },
  },
};
