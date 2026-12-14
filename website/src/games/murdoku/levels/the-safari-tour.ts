/**
 * Die Safari-Tour: a safari in Botswana with the savannah, a kopje, a water
 * hole, a hill and an outpost - and a murdered tourist.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/18. Die Safari-Tour.jpg`,
 * the English edition's page, solution sheet `Lösungen 1-80/Lösungen 17-18.png` in the
 * same folder - the solver proves the solution is the only one). Vidar is the victim; whoever was alone with him
 * killed him.
 *
 * The map is nine by nine. The zebras, the lions, the elephant (over two by
 * two fields), the shrubs, the rocks and the shelves cannot be stood on, as
 * the empty grid on the page greys them out; the trucks and the water can.
 * Both trucks face east: the west field is the back seat, the east field the
 * front seat. The path is the ground of its fields; the fields under the
 * trucks count as truck, not as path.
 */
import { about, beside, on, onGround, own, victim } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the field two rows north of the suspect holds a lion. */
function lionTwoNorth(c: Context): boolean {
  const north = { row: c.cell.row - 2, col: c.cell.col };
  return c.inside(north) && c.is(north, "lion");
}

/** Whether a zebra stood somewhere in the suspect's column. */
function zebraInColumn(c: Context): boolean {
  let found = false;
  for (let row = 0; row < c.rows; row += 1) {
    const cell = { row, col: c.cell.col };
    found = found || (c.inside(cell) && c.is(cell, "zebra"));
  }
  return found;
}

/** The case. */
export const THE_SAFARI_TOUR: Level = {
  id: "the-safari-tour",
  name: "Die Safari-Tour",
  series: { book: "worldTravel", number: 18 },
  story:
    "Nur ein weiterer Grund, warum hier jeder einen Haftungsausschluss unterschreiben muss.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Savanne",
      at: "in der Savanne",
      ground: "sand",
      tint: "#eedb9c",
      label: { row: 8, col: 7 },
    },
    {
      key: "K",
      name: "Kopje",
      at: "auf der Kopje",
      ground: "stone",
      tint: "#d9ccb4",
      label: { row: 3, col: 6 },
    },
    {
      key: "W",
      name: "Wasser",
      at: "im Wasser",
      ground: "water",
      label: { row: 5, col: 7 },
    },
    {
      key: "H",
      name: "Hügel",
      at: "auf dem Hügel",
      ground: "sand",
      tint: "#e3c99a",
      label: { row: 6, col: 1 },
    },
    {
      key: "O",
      name: "Außenposten",
      at: "im Außenposten",
      ground: "floor",
      tint: "#b8a596",
      label: { row: 8, col: 0 },
    },
  ],
  areaMap: [
    "SSSSKKKKK",
    "SSSSKKKKK",
    "SSSSSKKKK",
    "SSSSSKKKW",
    "HSSSWWWWW",
    "HHSSSSWWW",
    "OHHSSSSSS",
    "OOOOSSSSS",
    "OOOOSSSSS",
  ],
  groundMap: [
    "sspskkkkk",
    "sspskkkkk",
    "ssssskkkk",
    "ssspskkkw",
    "ssspwwwww",
    "ssssspwww",
    "fsssspsss",
    "ffffspsss",
    "ffffsppss",
  ],
  grounds: { f: "floor", k: "stone", p: "path", s: "sand", w: "water" },
  thingMap: [
    "z......l.",
    "h..h.l..r",
    "..bf..r..",
    "hz.......",
    ".........",
    "...bf....",
    "......eeh",
    "......ee.",
    ".ss......",
  ],
  things: {
    b: "truckBack",
    e: "elephant",
    f: "truckFront",
    h: "shrub",
    l: "lion",
    r: "boulder",
    s: "shelf",
    z: "zebra",
  },
  extraThings: {
    truckFront: {
      name: "Geländewagen (vorn)",
      emoji: "\u{1F699}",
      standable: true,
      kinds: ["car"],
    },
    truckBack: {
      name: "Geländewagen (hinten)",
      emoji: "\u{1F699}",
      standable: true,
      kinds: ["car"],
    },
    zebra: {
      name: "Zebra",
      emoji: "\u{1F993}",
      standable: false,
      kinds: ["animal"],
    },
  },
  pieces: [
    { at: { row: 2, col: 2 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 3 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 6, col: 6 }, rows: 2, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Astrid",
      pronoun: "sie",
      clue: { text: "Sie war auf dem Pfad.", ...onGround("path") },
      colour: "#ca8a04",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "B",
      name: "Bruce",
      pronoun: "er",
      clue: {
        text: "Er saß vorn in einem Geländewagen.",
        ...on("truckFront"),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Casey",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#c2410c",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B3}",
    },
    {
      id: "D",
      name: "Davu",
      pronoun: "er",
      clue: {
        text: "In seiner Spalte war ein Löwe, genau zwei Zeilen nördlich von ihm.",
        ...own(lionTwoNorth),
      },
      colour: "#a16207",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Emilie",
      pronoun: "sie",
      clue: {
        text: "In ihrer Spalte war ein Zebra.",
        ...own(zebraInColumn),
      },
      colour: "#57534e",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "F",
      name: "Forrester",
      pronoun: "er",
      clue: {
        text: "Er war genau zwei Spalten östlich von Astrid.",
        ...about(["A"], (c) => {
          const astrid = c.cellOf("A");
          return astrid !== undefined && c.cell.col === astrid.col + 2;
        }),
      },
      colour: "#1d4ed8",
      face: "\u{1F575}\u{1F3FE}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "G",
      name: "Gosego",
      pronoun: "er",
      clue: {
        text: "Er saß hinten in einem Geländewagen.",
        ...on("truckBack"),
      },
      colour: "#047857",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Hildah",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Strauch.", ...beside("shrub") },
      colour: "#7e22ce",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Vidar",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F60E}",
    },
  ],
  hints: [
    {
      text: "Bruce sitzt vorn (R3 C4 oder R6 C5), Gosego hinten (R3 C3 oder R6 C4) - in verschiedenen Geländewagen, sonst teilten sie eine Zeile. R3 C4 und R6 C4 liegen in derselben Spalte. Also sitzt Bruce in R6 C5 und Gosego in R3 C3.",
      place: { B: { row: 5, col: 4 }, G: { row: 2, col: 2 } },
    },
    {
      text: "Zwei Zeilen südlich eines Löwen liegen nur R3 C8 und R4 C6. Zeile 3 gehört Gosego, also steht Davu in R4 C6.",
      place: { D: { row: 3, col: 5 } },
    },
    {
      text: "Astrid war auf dem Pfad. Spalte 3, Spalte 6 und die Zeilen 4 und 6 sind vergeben - es bleiben R5 C4 und R9 C7. Forrester steht zwei Spalten östlich von ihr; von R5 C4 aus wäre das Davus Spalte 6. Astrid steht also in R9 C7, Forrester in Spalte 9.",
      place: { A: { row: 8, col: 6 } },
    },
    {
      text: "Neben einem Regal bleibt für Casey nur R8 C2 (R8 C3 ist Gosegos Spalte, Zeile 9 gehört Astrid). Hildah war neben einem Strauch: In freien Zeilen und Spalten geht das nur in R1 C4, neben dem Strauch in R2 C4.",
      place: { C: { row: 7, col: 1 }, H: { row: 0, col: 3 } },
    },
    {
      text: "Frei sind die Zeilen 2, 5 und 7 und die Spalten 1, 8 und 9. Forrester in Spalte 9: R2 C9 ist ein Felsen, R7 C9 ein Strauch - er steht in R5 C9 im Wasser. Emilie braucht ein Zebra in ihrer Spalte, also Spalte 1: R2 C1 ist ein Strauch, sie steht in R7 C1.",
      place: { F: { row: 4, col: 8 }, E: { row: 6, col: 0 } },
    },
    {
      text: "Für Vidar bleibt R2 C8 auf der Kopje - allein mit Davu. Davu ist der Mörder!",
      place: { V: { row: 1, col: 7 } },
    },
  ],
  solution: {
    A: { row: 8, col: 6 },
    B: { row: 5, col: 4 },
    C: { row: 7, col: 1 },
    D: { row: 3, col: 5 },
    E: { row: 6, col: 0 },
    F: { row: 4, col: 8 },
    G: { row: 2, col: 2 },
    H: { row: 0, col: 3 },
    V: { row: 1, col: 7 },
  },
};
