/**
 * Der Frachter: a container ship in the Pacific with a bridge, the deck, the
 * side deck and the bow - and a murdered sailor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/5. Der Frachter.png`,
 * solution sheet `Lösungen 1-80/Lösungen 4-6.png` in the same folder - the solver
 * proves the solution is the only one).
 * Oskar is the victim; whoever was alone with him killed him.
 *
 * The map is six rows by twelve columns in the shape of a ship: the stern is
 * square, the bow comes to a point, and the fields outside the hull are off
 * the map. Six people on twelve columns leave six columns empty, as the note
 * on the page says. The containers (each over two fields), the crates, the
 * consoles and the tables on the bridge cannot be stood on, as the empty grid
 * on the page greys them out; the chairs and the puddles can. The windows are
 * the five white bars in the hull of the bridge.
 */
import {
  all,
  beforeWindow,
  beside,
  counting,
  inArea,
  not,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "chair");
    });
}

/** The case. */
export const THE_FREIGHTER: Level = {
  id: "the-freighter",
  name: "Der Frachter",
  series: { book: "worldTravel", number: 5 },
  story: "Demnächst wird hier jemand ins Kittchen verfrachtet.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "B",
      name: "Brücke",
      at: "auf der Brücke",
      ground: "floor",
      tint: "#c4bde0",
      label: { row: 4, col: 1 },
    },
    {
      key: "D",
      name: "Deck",
      at: "auf dem Deck",
      ground: "floor",
      tint: "#cfdcec",
      label: { row: 4, col: 5 },
    },
    {
      key: "S",
      name: "Seitendeck",
      at: "auf dem Seitendeck",
      ground: "floor",
      tint: "#dccbd9",
      label: { row: 5, col: 5 },
    },
    {
      key: "U",
      name: "Bug",
      at: "im Bug",
      ground: "floor",
      tint: "#d3cbe3",
      label: { row: 3, col: 11 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "BBDDDDDDDU..",
    "BBBDDDDDDUU.",
    "BBBDDDDDDDUU",
    "BBBDDDDDDDUU",
    "BBBDDDDDDSU.",
    "BBSSSSSSSS..",
  ],
  thingMap: [
    "c.rr..bbp...",
    "..sbbkbb.p..",
    ".csrr...bb.p",
    ".ctbb.bb..k.",
    "..sbb..rr.p.",
    "t..p........",
  ],
  things: {
    b: "blueContainer",
    c: "chair",
    k: "woodCrate",
    p: "puddle",
    r: "redContainer",
    s: "console",
    t: "table",
  },
  extraThings: {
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
    console: {
      name: "Steuerpult",
      emoji: "\u{1F5A5}\u{FE0F}",
      standable: false,
    },
    puddle: { name: "Wasserpfütze", emoji: "\u{1F4A7}", standable: true },
  },
  pieces: [
    { at: { row: 0, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 7 }, rows: 1, cols: 2 },
  ],
  windows: [
    { at: { row: 0, col: 0 }, side: "top" },
    { at: { row: 0, col: 1 }, side: "top" },
    { at: { row: 2, col: 0 }, side: "left" },
    { at: { row: 3, col: 0 }, side: "left" },
    { at: { row: 5, col: 1 }, side: "bottom" },
  ],
  suspects: [
    {
      id: "A",
      name: "Alexei",
      pronoun: "er",
      clue: { text: "Er war in einer Wasserpfütze.", ...on("puddle") },
      colour: "#b45309",
      face: "\u{1F9D4}\u{1F3FC}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "B",
      name: "Boris",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Corey",
      pronoun: "er",
      clue: {
        text: "Er war neben einem roten Container.",
        ...beside("redContainer"),
      },
      colour: "#78350f",
      face: "\u{1F477}\u{1F3FE}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "D",
      name: "Donovan",
      pronoun: "er",
      clue: {
        text: "Er war vor einem Fenster. Er war nicht neben einem Stuhl.",
        ...all(beforeWindow(), not(beside("chair"))),
      },
      colour: "#2563eb",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Eleanor",
      pronoun: "sie",
      clue: { text: "Sie war auf dem Seitendeck.", ...inArea("S") },
      colour: "#6d28d9",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "O",
      name: "Oskar",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2642}\u{FE0F}",
    },
  ],
  rules: [{ text: "Es gibt sechs leere Spalten.", note: true }],
  hints: [
    {
      text: "Boris sitzt als Einziger auf einem Stuhl - Donovan also nicht. Vor einem Fenster liegen R1 C1 (ein Stuhl), R1 C2, R3 C1, R4 C1 und R6 C2. Nur R6 C2 ist nicht neben einem Stuhl: Dort steht Donovan.",
      place: { D: { row: 5, col: 1 } },
    },
    {
      text: "Die Stühle in R3 C2 und R4 C2 stehen in Donovans Spalte. Boris sitzt also in R1 C1.",
      place: { B: { row: 0, col: 0 } },
    },
    {
      text: "Eleanor war auf dem Seitendeck. Zeile 6 gehört Donovan, also bleibt ihr nur R5 C10.",
      place: { E: { row: 4, col: 9 } },
    },
    {
      text: "Alexei war in einer Wasserpfütze. R1 C9, R5 C11 und R6 C4 liegen in vergebenen Zeilen, R2 C10 in Eleanors Spalte. Er steht in R3 C12.",
      place: { A: { row: 2, col: 11 } },
    },
    {
      text: "Frei sind noch die Zeilen 2 und 4. Neben einem roten Container ist dort nur R4 C9 frei, über dem Container in R5 C8/C9: Dort steht Corey.",
      place: { C: { row: 3, col: 8 } },
    },
    {
      text: "In Zeile 2 ist zwischen Pult, Containern und Kiste nur R2 C11 frei. Dort war Oskar - im Bug, allein mit Alexei. Alexei ist der Mörder!",
      place: { O: { row: 1, col: 10 } },
    },
  ],
  solution: {
    A: { row: 2, col: 11 },
    B: { row: 0, col: 0 },
    C: { row: 3, col: 8 },
    D: { row: 5, col: 1 },
    E: { row: 4, col: 9 },
    O: { row: 1, col: 10 },
  },
};
