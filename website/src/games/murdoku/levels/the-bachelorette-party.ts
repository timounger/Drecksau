/**
 * Der Junggesellinnenabschied: a villa in Nassau, Bahamas, with deck, pool,
 * garden, kitchen, living room and dining room - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/29. Der Junggesellinnenabschied.png`,
 * solution sheet `Lösungen 1-80/Lösungen 29-30.png` in the same book folder -
 * the solver proves the solution is the only one). The victim was alone with
 * the culprit.
 *
 * Read from the book: the map, the solution, the culprit Greta, the names
 * Amy, Brianna, Deena, Ellie, Greta and Huda and their clues (German page),
 * Cheryl's name (from Ellie's clue) and the solution steps.
 *
 * Reconstructed: the photo of the page cuts off the third column of
 * suspects. Fiona's clue is taken from step 1 ("F is in the same area as A
 * and in front of a window"). Cheryl's clue is cut off after the first word
 * of each of its four lines ("In ih... / es ei... / aber ... / im ..."); step
 * 3 gives its first half ("C must be in C4 or C6, the two columns containing
 * presents").
 *
 * Invented: the end of Cheryl's clue ("..., aber sie war nicht im selben
 * Bereich wie dieses.") - an invented completion that fits the visible line
 * starts and is true for the solution; the solution stays unique. The names
 * "Fiona" (F) and "Valerie" (victim) are placeholders, as is the story line.
 * The victim's clue is the book's usual one.
 *
 * The map is nine by nine, without the top corners. Chairs and the pool can
 * be stood on; the palms, tables, shelves, presents, the TV (the dark set
 * with a note in R9 C7) and the L-shaped kitchen table cannot - the empty
 * grid on the page greys them out. The kitchen table is one L-shaped piece
 * (C1 R7-R9 and R9 C2), the tables in the dining room (C8 R5-R6) and in the
 * living room (C6 R7-R8) one piece over two fields each. The two windows are the white bars between the deck
 * and the living room and between the garden and the dining room.
 */
import {
  about,
  all,
  alone,
  beforeWindow,
  beside,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/**
 * Whether the suspect's column holds a present, but none of them in the
 * suspect's own area.
 */
function presentInColumnElsewhere(c: Context): boolean {
  let found = false;
  let sameArea = false;
  for (let row = 0; row < c.rows; row++) {
    const cell = { row, col: c.cell.col };
    if (c.inside(cell) && c.is(cell, "present")) {
      found = true;
      sameArea = sameArea || c.areaOf(cell) === c.areaOf(c.cell);
    }
  }
  return found && !sameArea;
}

/** Whether the suspect stood exactly two rows south of Cheryl, in her area. */
function twoSouthOfCheryl(c: Context): boolean {
  const cheryl = c.cellOf("C");
  return (
    cheryl !== undefined &&
    c.cell.row === cheryl.row + 2 &&
    c.areaOf(c.cell) === c.areaOf(cheryl)
  );
}

/** Whether the suspect stood in Amy's area. */
function withAmy(c: Context): boolean {
  const amy = c.cellOf("A");
  return amy !== undefined && c.areaOf(c.cell) === c.areaOf(amy);
}

/** The case. */
export const THE_BACHELORETTE_PARTY: Level = {
  id: "the-bachelorette-party",
  name: "Der Junggesellinnenabschied",
  series: { book: "worldTravel", number: 29 },
  story:
    "Den Gastauftritt bei Mord unter Palmen hatten sie sich anders vorgestellt.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "T",
      name: "Terrasse",
      at: "auf der Terrasse",
      ground: "stone",
      tint: "#e9e4ea",
      label: { row: 4, col: 3 },
    },
    {
      key: "P",
      name: "Pool",
      at: "im Pool",
      ground: "water",
      tint: "#7fb8e6",
      label: { row: 3, col: 4 },
    },
    {
      key: "G",
      name: "Garten",
      at: "im Garten",
      ground: "grass",
      tint: "#a9c99a",
      label: { row: 3, col: 7 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#d6c6e2",
      label: { row: 8, col: 1 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c9d8",
      label: { row: 8, col: 4 },
    },
    {
      key: "E",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#e0c3d6",
      label: { row: 8, col: 8 },
    },
  ],
  areaMap: [
    ".TTPPPGG.",
    ".TTPPPGG.",
    ".TTPPPGG.",
    ".TTTPTGG.",
    "KKTTTTEEE",
    "KKWWWWEEE",
    "KKWWWWWEE",
    "KKWWWWWEE",
    "KKWWWWWEE",
  ],
  thingMap: [
    "..a....c.",
    ".c.......",
    ".c.....t.",
    "...c.c.a.",
    "s......tc",
    ".....c.t.",
    "t..g.tc..",
    "t.c..t..s",
    "ttct.gr.c",
  ],
  things: {
    a: "palm",
    c: "chair",
    g: "present",
    r: "tv",
    s: "shelf",
    t: "table",
  },
  extraThings: {
    present: { name: "Geschenk", emoji: "\u{1F381}", standable: false },
  },
  // The L-shaped kitchen table.
  shapes: [
    [
      { row: 6, col: 0 },
      { row: 7, col: 0 },
      { row: 8, col: 0 },
      { row: 8, col: 1 },
    ],
  ],
  pieces: [
    { at: { row: 4, col: 7 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 5 }, rows: 2, cols: 1 },
  ],
  windows: [
    { at: { row: 4, col: 2 }, side: "bottom" },
    { at: { row: 3, col: 6 }, side: "bottom" },
  ],
  suspects: [
    {
      id: "A",
      name: "Amy",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Brianna",
      pronoun: "sie",
      clue: {
        text: "Sie war allein im Garten.",
        ...all(inArea("G"), alone()),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Cheryl",
      pronoun: "sie",
      clue: {
        text: "In ihrer Spalte gab es ein Geschenk, aber sie war nicht im selben Bereich wie dieses.",
        ...own(presentInColumnElsewhere),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Deena",
      pronoun: "sie",
      clue: { text: "Sie war in der Küche.", ...inArea("K") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Ellie",
      pronoun: "sie",
      clue: {
        text: "Sie war zwei Zeilen südlich von Cheryl und im selben Bereich.",
        ...about(["C"], twoSouthOfCheryl),
      },
      colour: "#6b21a8",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: {
        text: "Sie war vor einem Fenster im selben Bereich wie Amy.",
        ...all(beforeWindow(), about(["A"], withAmy)),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Greta",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Huda",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Geschenk.", ...beside("present") },
      colour: "#1e3a8a",
      face: "\u{1F471}\u{1F3FD}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "V",
      name: "Valerie",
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
      text: "Brianna ist allein im Garten, also kann Amy nicht dort sein und muss auf der Terrasse neben der Palme stehen, in R1 C2 oder R2 C3. Fiona ist im selben Bereich wie Amy und vor einem Fenster, also in R5 C3. Das isoliert Amy in R1 C2.",
      place: { F: { row: 4, col: 2 }, A: { row: 0, col: 1 } },
    },
    {
      text: "Das isoliert Deena auf dem letzten Feld in der Küche.",
      place: { D: { row: 5, col: 0 } },
    },
    {
      text: "Cheryl muss in C4 oder C6 sein (den beiden Spalten mit einem Geschenk), und Ellie muss zwei Zeilen südlich von Cheryl im selben Bereich sein. Im Wohnzimmer und auf der Terrasse gibt es dafür kein Feld für Cheryl; es geht nur, wenn Cheryl im Pool in R2 ist und Ellie damit in R4 C5. Schließe den Rest von R2 aus.",
      place: { E: { row: 3, col: 4 } },
    },
    {
      text: "Das isoliert Brianna auf dem letzten Feld im Garten und Huda auf dem letzten Feld neben einem Geschenk.",
      place: { B: { row: 2, col: 6 }, H: { row: 7, col: 3 } },
    },
    {
      text: "Das isoliert Cheryl in R2 C6 und Greta auf dem letzten Stuhl.",
      place: { C: { row: 1, col: 5 }, G: { row: 8, col: 8 } },
    },
    {
      text: "Damit bleibt für Valerie nur das letzte Feld: allein im Esszimmer mit Greta. Greta ist die Mörderin!",
      place: { V: { row: 6, col: 7 } },
    },
  ],
  solution: {
    A: { row: 0, col: 1 },
    B: { row: 2, col: 6 },
    C: { row: 1, col: 5 },
    D: { row: 5, col: 0 },
    E: { row: 3, col: 4 },
    F: { row: 4, col: 2 },
    G: { row: 8, col: 8 },
    H: { row: 7, col: 3 },
    V: { row: 6, col: 7 },
  },
};
