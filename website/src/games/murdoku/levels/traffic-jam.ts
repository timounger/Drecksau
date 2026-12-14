/**
 * Der Stau: the roadside, the westbound road, the median, the eastbound road
 * and a construction site on a jammed highway - and a murdered driver.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, built from its solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 41-42.png`,
 * the lower case, English edition "Traffic Jam" - the solver proves the
 * solution is the only one). There is no puzzle page of this case in the
 * book folder. Vince is the victim; he is alone on the median with Floyd,
 * who killed him.
 *
 * Read from the solution sheet:
 * - The map: nine rows by twelve columns, its five areas, the trees and
 *   shrubs, the traffic cones and the rubble (none of which can be stood
 *   on), the mud puddles, the cars (each over two fields) and the buses
 *   (each over three fields), which can.
 * - The solution and the murderer's name (Floyd).
 *
 * Reconstructed from the solution steps (the clue cards are not on the sheet):
 * - The rule: there are three empty columns.
 * - C: the two columns directly west of her were empty ("two empty columns
 *   are adjacent (per C's clue)", "C is in the next column beyond that").
 * - H: in a vehicle ("who's inside a vehicle"), between two empty columns -
 *   the columns directly west and east of him were empty ("the pair can't
 *   be to his west (or he and C would be in the same column)").
 * - E: in the first or last column, next to an empty column ("only the
 *   westernmost empty column has space available next to it, so E can't be
 *   in C12 and must be in C1").
 * - A: in a bus. B: on the back seat of a car. D: on a mud puddle. F: beside
 *   a traffic cone. G: on the construction site.
 *
 * Invented: every name but Floyd (with the initials; the steps only call H
 * "he"), the story, the German title and area names, and which field of a car
 * is its back seat: the cars on the westbound road face west, those on the
 * eastbound road east, so the back seat is the eastern field on the
 * westbound and the western field on the eastbound road - this agrees with
 * "the last available back seat of a car, R2 C8".
 */
import { all, beside, counting, inArea, on, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** How many columns nobody stood in. */
const EMPTY_COLUMNS = 3;

/** The columns nobody stands in, counted from nought. */
function emptyColumns(c: Context): readonly number[] {
  const taken = new Set(c.people().map((id) => (c.cellOf(id) as Cell).col));
  return Array.from({ length: c.cols }, (_, col) => col).filter(
    (col) => !taken.has(col),
  );
}

/** Whether the two columns directly west of the suspect were empty. */
function twoEmptyToTheWest(c: Context): boolean {
  const empty = emptyColumns(c);
  return empty.includes(c.cell.col - 1) && empty.includes(c.cell.col - 2);
}

/** Whether the columns directly west and east of the suspect were empty. */
function betweenEmptyColumns(c: Context): boolean {
  const empty = emptyColumns(c);
  return empty.includes(c.cell.col - 1) && empty.includes(c.cell.col + 1);
}

/** Whether the suspect stood in the first or last column, next to an empty one. */
function onTheEdgeBesideEmpty(c: Context): boolean {
  const empty = emptyColumns(c);
  const first = c.cell.col === 0 && empty.includes(1);
  const last = c.cell.col === c.cols - 1 && empty.includes(c.cols - 2);
  return first || last;
}

/**
 * For the solver only: no one placed so far stands in a column that Hank's,
 * Carla's or Ethan's clue needs empty.
 */
function stillPossible(c: Context): boolean {
  const needed: number[] = [];
  const hank = c.cellOf("H");
  const carla = c.cellOf("C");
  const ethan = c.cellOf("E");
  if (hank !== undefined) {
    needed.push(hank.col - 1, hank.col + 1);
  }
  if (carla !== undefined) {
    needed.push(carla.col - 1, carla.col - 2);
  }
  if (ethan !== undefined) {
    needed.push(ethan.col === 0 ? 1 : ethan.col - 1);
  }
  const taken = c.people().map((id) => (c.cellOf(id) as Cell).col);
  const edge =
    ethan === undefined || ethan.col === 0 || ethan.col === c.cols - 1;
  return (
    edge &&
    needed.every((col) => col >= 0 && col < c.cols && !taken.includes(col))
  );
}

/** The case. */
export const TRAFFIC_JAM: Level = {
  id: "traffic-jam",
  name: "Der Stau",
  series: { book: "worldTravel", number: 42 },
  story: "Stoßstange an Stoßstange - und einer kommt nie mehr an.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "R",
      name: "Straßenrand",
      at: "am Straßenrand",
      ground: "grass",
      tint: "#d8cf8f",
      label: { row: 0, col: 3 },
    },
    {
      key: "W",
      name: "Fahrbahn West",
      at: "auf der Fahrbahn West",
      ground: "stone",
      tint: "#9ca3af",
      label: { row: 2, col: 7 },
    },
    {
      key: "M",
      name: "Mittelstreifen",
      at: "auf dem Mittelstreifen",
      ground: "grass",
      tint: "#d8cf8f",
      label: { row: 4, col: 1 },
    },
    {
      key: "E",
      name: "Fahrbahn Ost",
      at: "auf der Fahrbahn Ost",
      ground: "stone",
      tint: "#9ca3af",
      label: { row: 7, col: 3 },
    },
    {
      key: "K",
      name: "Baustelle",
      at: "auf der Baustelle",
      ground: "path",
      tint: "#a07c5a",
      label: { row: 8, col: 9 },
    },
  ],
  areaMap: [
    "RRRRRRRRRRRR",
    "WWWWWWWWWWWW",
    "WWWWWWWWWWWW",
    "MMMMMMMMMMMM",
    "MMMMMMMMMMMM",
    "EEEEEEEEEEEE",
    "EEEEEEEEKKKK",
    "EEEEEEKKKKKK",
    "KKKKKKKKKKKK",
  ],
  thingMap: [
    "t.t...s..t..",
    ".fb...fb.m..",
    "..mfb.......",
    "s.s.......s.",
    "...s..s.oo..",
    "..bf.bfuuubf",
    ".uuubf.oxm.o",
    "bf.o.o..m.x.",
    "...m..x.....",
  ],
  things: {
    b: "carBack",
    f: "carFront",
    m: "mud",
    o: "cone",
    s: "shrub",
    t: "tree",
    u: "bus",
    x: "rubble",
  },
  extraThings: {
    carFront: {
      name: "Auto (Vordersitz)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car", "vehicle"],
    },
    carBack: {
      name: "Auto (Rücksitz)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car", "vehicle"],
    },
    bus: {
      name: "Bus",
      emoji: "\u{1F68C}",
      standable: true,
      kinds: ["vehicle"],
    },
    cone: { name: "Leitkegel", emoji: "\u{1F6A7}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 1 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 1, col: 6 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 2, col: 3 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 2 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 5 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 7 }, rows: 1, cols: 3 },
    { at: { row: 5, col: 10 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 6, col: 1 }, rows: 1, cols: 3 },
    { at: { row: 6, col: 4 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 7, col: 0 }, rows: 1, cols: 2, thing: "car" },
  ],
  suspects: [
    {
      id: "A",
      name: "Arthur",
      pronoun: "er",
      clue: { text: "Er war in einem Bus.", ...on("bus") },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Brenda",
      pronoun: "sie",
      clue: {
        text: "Sie saß auf dem Rücksitz eines Autos.",
        ...on("carBack"),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Carla",
      pronoun: "sie",
      clue: {
        text: "Die beiden Spalten direkt westlich von ihr waren leer.",
        ...counting(twoEmptyToTheWest),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Dwayne",
      pronoun: "er",
      clue: { text: "Er stand in einer Schlammpfütze.", ...on("mud") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Ethan",
      pronoun: "er",
      clue: {
        text: "Er war in der ersten oder letzten Spalte, direkt neben einer leeren Spalte.",
        ...counting(onTheEdgeBesideEmpty),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Floyd",
      pronoun: "er",
      clue: { text: "Er war neben einem Leitkegel.", ...beside("cone") },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gloria",
      pronoun: "sie",
      clue: { text: "Sie war auf der Baustelle.", ...inArea("K") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hank",
      pronoun: "er",
      clue: {
        text: "Er war in einem Fahrzeug, zwischen zwei leeren Spalten.",
        ...all(on("vehicle"), counting(betweenEmptyColumns)),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vince",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Es gibt drei leere Spalten.",
      check: (c: Context): boolean => emptyColumns(c).length === EMPTY_COLUMNS,
    },
  ],
  prune: stillPossible,
  hints: [
    {
      text: "Es gibt drei leere Spalten. Hank ist zwischen zwei leeren Spalten, und laut Carla liegen zwei leere Spalten nebeneinander. Hank hat also auf einer Seite ein Paar leerer Spalten und auf der anderen eine. Das Paar kann nicht westlich von ihm liegen (sonst wären er und Carla in derselben Spalte), also liegen die beiden leeren Spalten östlich von ihm, und Carla ist in der Spalte gleich dahinter. Von West nach Ost: eine leere Spalte, Hank, zwei leere Spalten, Carla. Nur neben der westlichsten leeren Spalte ist noch Platz, also kann Ethan nicht in C12 sein - er ist in C1, C2 ist leer, Hank in C3, C4 und C5 sind leer, Carla in C6.",
    },
    {
      text: "Damit sitzt Arthur im Bus in R6 - sperre den Rest von R6.",
    },
    {
      text: "Das isoliert Brenda auf dem letzten freien Rücksitz eines Autos, R2 C8.",
      place: { B: { row: 1, col: 7 } },
    },
    {
      text: "Hank ist in einem Fahrzeug und in C3, also kann er nur im Bus in R7 C3 sein.",
      place: { H: { row: 6, col: 2 } },
    },
    {
      text: "Das isoliert Dwayne auf der letzten Schlammpfütze, das isoliert Arthur im Bus in R6, dann Floyd auf dem letzten Feld neben einem Leitkegel.",
      place: {
        D: { row: 7, col: 8 },
        A: { row: 5, col: 9 },
        F: { row: 4, col: 10 },
      },
    },
    {
      text: "Das isoliert Gloria auf dem letzten freien Feld der Baustelle, dann Ethan.",
      place: { G: { row: 8, col: 11 }, E: { row: 2, col: 0 } },
    },
    {
      text: "In R1 ist nur noch R1 C6 frei; dort muss Carla sein. Damit bleibt Vince nur der Mittelstreifen - allein mit Floyd. Floyd ist der Mörder!",
      place: { C: { row: 0, col: 5 }, V: { row: 3, col: 6 } },
    },
  ],
  solution: {
    A: { row: 5, col: 9 },
    B: { row: 1, col: 7 },
    C: { row: 0, col: 5 },
    D: { row: 7, col: 8 },
    E: { row: 2, col: 0 },
    F: { row: 4, col: 10 },
    G: { row: 8, col: 11 },
    H: { row: 6, col: 2 },
    V: { row: 3, col: 6 },
  },
};
