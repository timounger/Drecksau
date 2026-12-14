/**
 * Die Auffangstation: a sloth enclosure, a pond, a clinic, an aviary and the
 * rehabilitation grounds of an animal sanctuary in Costa Rica - and a
 * murdered keeper.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 27-28.png`
 * (bottom case) - the solver proves the solution is the only one. There is
 * no puzzle page of this case; the victim was alone with the culprit.
 *
 * Read from the book: the map (areas, objects, the path), the solved grid,
 * the culprit Fernanda, the pronouns of E and G ("he") and the solution
 * steps.
 *
 * Reconstructed from the solution steps: the general clue "no area was
 * empty" (step 1); Alejandra is on a carpet (step 2); Esteban is beside a
 * shelf and Carolina in the Aviary (steps 4 and 5); Benicio is on the path
 * (steps 5 and 6); Daniel is beside a tree (step 6). The victim's clue is
 * the book's usual one.
 *
 * Invented: Fernanda's clue ("in the third column" - step 1 only says she
 * is the only suspect who can be in the Pond, and isolates her in R4 C3)
 * and Gerardo's clue ("in a corner" - step 5 only says that Benicio taking
 * R8 sets him in the top row; R8 C1 holds a shelf, so with R8 taken only
 * the corner R1 C1 is left). Both are true for the solution and keep it
 * unique. Also
 * invented: the names other than Fernanda (placeholders with the right
 * initials), the German title and the story line. Object types: the long
 * block in the clinic is one table over three fields, the flowering bushes
 * are shrubs, the palms are trees - none of them, nor the shelves, can be
 * stood on. The two pale mats (each over two fields) are rugs, the carpets
 * of the steps. The fence of the sloth enclosure is its area border.
 *
 * The map is eight by eight.
 */
import {
  beside,
  column,
  inArea,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The third column, counted from 1 as printed. */
const THIRD_COLUMN = 3;

/** Whether the suspect stood in a corner of the map. */
function inACorner(c: Context): boolean {
  const atEdgeRow = c.cell.row === 0 || c.cell.row === c.rows - 1;
  const atEdgeCol = c.cell.col === 0 || c.cell.col === c.cols - 1;
  return atEdgeRow && atEdgeCol;
}

/** The case. */
export const THE_ANIMAL_SANCTUARY: Level = {
  id: "the-animal-sanctuary",
  name: "Die Auffangstation",
  series: { book: "worldTravel", number: 28 },
  story:
    "Die Faultiere haben alles gesehen - aber sie erzählen es sehr, sehr langsam.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Faultiergehege",
      at: "im Faultiergehege",
      ground: "grass",
      tint: "#5f9e4f",
      label: { row: 2, col: 2 },
    },
    {
      key: "P",
      name: "Teich",
      at: "im Teich",
      ground: "water",
      tint: "#5ec4c4",
      label: { row: 4, col: 3 },
    },
    {
      key: "K",
      name: "Klinik",
      at: "in der Klinik",
      ground: "floor",
      tint: "#cfe3d8",
      label: { row: 3, col: 6 },
    },
    {
      key: "A",
      name: "Voliere",
      at: "in der Voliere",
      ground: "floor",
      tint: "#dbe8d2",
      label: { row: 7, col: 1 },
    },
    {
      key: "R",
      name: "Rehabilitation",
      at: "in der Rehabilitation",
      ground: "grass",
      tint: "#7cbf5c",
      label: { row: 7, col: 5 },
    },
  ],
  areaMap: [
    "SSSSKKKK",
    "SSSSKKKK",
    "SSSSPPKK",
    "SSPPPPKK",
    "SRRPPRRR",
    "RRRRRRRR",
    "AAARRRRR",
    "AAAARRRR",
  ],
  groundMap: [
    "ggggffff",
    "ggggffff",
    "ggggwwff",
    "ggwwwwff",
    "gggwwgpp",
    "gggggggp",
    "fffggggp",
    "ffffpppp",
  ],
  grounds: { f: "floor", g: "grass", p: "path", w: "water" },
  thingMap: [
    ".p.pttt.",
    "........",
    ".p....sc",
    "p......c",
    ".u...u..",
    "..u.....",
    "..c.p.u.",
    "s.c.....",
  ],
  things: {
    c: "rug",
    p: "palm",
    s: "shelf",
    t: "table",
    u: "shrub",
  },
  pieces: [
    { at: { row: 0, col: 4 }, rows: 1, cols: 3 },
    { at: { row: 2, col: 7 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 2 }, rows: 2, cols: 1 },
  ],
  rules: [
    {
      text: "Kein Bereich war leer.",
      check: (c) =>
        c.level.areas.every((area) => c.peopleIn(area.key).length > 0),
    },
  ],
  suspects: [
    {
      id: "A",
      name: "Alejandra",
      pronoun: "sie",
      clue: { text: "Sie stand auf einem Teppich.", ...on("rug") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Benicio",
      pronoun: "er",
      clue: { text: "Er war auf dem Weg.", ...onGround("path") },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Carolina",
      pronoun: "sie",
      clue: { text: "Sie war in der Voliere.", ...inArea("A") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Daniel",
      pronoun: "er",
      clue: { text: "Er war neben einem Baum.", ...beside("tree") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Esteban",
      pronoun: "er",
      clue: { text: "Er war neben einem Regal.", ...beside("shelf") },
      colour: "#6b21a8",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Fernanda",
      pronoun: "sie",
      clue: {
        text: "Sie war in der dritten Spalte.",
        ...column(THIRD_COLUMN),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gerardo",
      pronoun: "er",
      clue: {
        text: "Er war in einer Ecke.",
        ...own(inACorner),
      },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Victoria",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
  ],
  hints: [
    {
      text: "Laut der allgemeinen Regel war kein Bereich leer, also ist in jedem Bereich eine verdächtige Person (ist das Opfer in einem Bereich, muss auch eine verdächtige Person dort sein). Wer von den Verdächtigen kann im Teich sein? Nur Fernanda. Das isoliert Fernanda in R4 C3.",
      place: { F: { row: 3, col: 2 } },
    },
    {
      text: "Das isoliert Alejandra auf dem letzten Teppichfeld.",
      place: { A: { row: 2, col: 7 } },
    },
    {
      text: "In R1 ist jetzt nur noch ein Feld frei: R1 C1. Dort muss jemand sein - schließe den Rest von C1 aus.",
    },
    {
      text: "Stünde Esteban in R8 C2 neben dem Regal, könnte Carolina nirgends mehr in der Voliere stehen - also steht er dort nicht. Das isoliert Esteban auf dem einzigen anderen freien Feld neben einem Regal, R2 C7.",
      place: { E: { row: 1, col: 6 } },
    },
    {
      text: "Damit steht Benicio auf dem Weg in R8 - schließe den Rest von R8 aus. Das isoliert Carolina auf dem letzten Feld der Voliere. Damit steht Gerardo in seiner Ecke in der obersten Zeile, er ist also die Person in R1 C1.",
      place: { C: { row: 6, col: 1 }, G: { row: 0, col: 0 } },
    },
    {
      text: "Das isoliert Daniel auf dem letzten Feld neben einem Baum, und damit Benicio auf dem letzten Wegfeld.",
      place: { D: { row: 5, col: 4 }, B: { row: 7, col: 5 } },
    },
    {
      text: "Damit bleibt für Victoria nur das letzte Feld: allein im Teich mit Fernanda. Fernanda ist die Mörderin!",
      place: { V: { row: 4, col: 3 } },
    },
  ],
  solution: {
    A: { row: 2, col: 7 },
    B: { row: 7, col: 5 },
    C: { row: 6, col: 1 },
    D: { row: 5, col: 4 },
    E: { row: 1, col: 6 },
    F: { row: 3, col: 2 },
    G: { row: 0, col: 0 },
    V: { row: 4, col: 3 },
  },
};
