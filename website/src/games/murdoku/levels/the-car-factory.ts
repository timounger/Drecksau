/**
 * Die Autofabrik: logistics, the staff room, the testing area, the assembly
 * hall, delivery, audit and the paint shop of a German car factory - and a
 * murdered worker.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 67-68.png`
 * (bottom). The puzzle page itself is not in the folder, so the case is
 * rebuilt from the solution sheet; the solver proves the solution is the
 * only one. Volker is the victim; whoever was alone with him killed him.
 *
 * Read from the book (solution sheet): the map (areas, cars and their
 * colours, robotic arms, shelves, tables, chairs), the solution, the
 * murderer's name Hedwig, and the pronouns used in the steps.
 *
 * Reconstructed from the solution steps:
 * - Anton: the only person beside a robotic arm (steps 1 and 7).
 * - Berta: one column east and two rows south of Emil (step 4).
 * - Carla "beside a car" (step 8).
 * - Dieter: in C9 (steps 1, 2 and 6).
 * - Emil: one row north of Günter (step 3).
 * - Frieda "beside a shelf" (step 6).
 * - Günter "in the Paint area" (step 1).
 * - Hedwig "in a white car" (step 2).
 * - The general clue: exactly three people were inside a car (step 5).
 *
 * Invented: the names other than Hedwig (German, with the initials of the
 * pawns), the German title and the story line, and the German names of the
 * areas. The light blue racks are the shelves (step 6 puts Frieda beside
 * one). The dark
 * blue blocks on legs are tables; the dark desks with a screen showing a
 * note are TVs (Fernseher), as the user read them - two tables never stand
 * side by side on the page. No step names either. Nobody can stand on
 * them, nor on the robotic arms. The grey
 * squares with a cross in the logistics (R1 C1, R2 C2, R3 C2, R3 C3) are
 * read as a floor pattern one can stand on; the solution stays the only
 * one. Every car covers two fields and can be sat in.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many people sat in a car, as the general clue says. */
const PEOPLE_IN_CARS = 3;

/** Whether nobody but the suspect stood beside a robotic arm. */
function onlyOneBesideAnArm(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.beside(there, "robotArm");
    });
}

/** Whether the suspect stood one column east and two rows south of Emil. */
function eastAndSouthOfEmil(c: Context): boolean {
  const emil = c.cellOf("E");
  return (
    emil !== undefined &&
    c.cell.col === emil.col + 1 &&
    c.cell.row === emil.row + 2
  );
}

/** Whether the suspect stood exactly one row north of Günter. */
function rowNorthOfGuenter(c: Context): boolean {
  const guenter = c.cellOf("G");
  return guenter !== undefined && c.cell.row === guenter.row - 1;
}

/** Whether exactly three people sat in a car. */
function threeInCars(c: Context): boolean {
  const seated = c.people().filter((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "car");
  });
  return seated.length === PEOPLE_IN_CARS;
}

/** The case. */
export const THE_CAR_FACTORY: Level = {
  id: "the-car-factory",
  name: "Die Autofabrik",
  series: { book: "worldTravel", number: 68 },
  story: "Am Fließband läuft alles nach Plan - fast alles.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "L",
      name: "Logistik",
      at: "in der Logistik",
      ground: "floor",
      tint: "#b9c1cc",
      label: { row: 2, col: 0 },
    },
    {
      key: "S",
      name: "Pausenraum",
      at: "im Pausenraum",
      ground: "floor",
      tint: "#cfe0f0",
      label: { row: 2, col: 3 },
    },
    {
      key: "T",
      name: "Testbereich",
      at: "im Testbereich",
      ground: "floor",
      tint: "#b7c3dc",
      label: { row: 2, col: 6 },
    },
    {
      key: "A",
      name: "Montage",
      at: "in der Montage",
      ground: "floor",
      tint: "#9fb0c8",
      label: { row: 5, col: 4 },
    },
    {
      key: "D",
      name: "Auslieferung",
      at: "in der Auslieferung",
      ground: "floor",
      tint: "#bcd3e6",
      label: { row: 8, col: 0 },
    },
    {
      key: "U",
      name: "Abnahme",
      at: "in der Abnahme",
      ground: "floor",
      tint: "#c3c7d0",
      label: { row: 8, col: 3 },
    },
    {
      key: "P",
      name: "Lackiererei",
      at: "in der Lackiererei",
      ground: "floor",
      tint: "#8ea2bd",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "LLSSTTTTT",
    "LLSSSTTTT",
    "LLLSSTTTT",
    "AAAAAAAAA",
    "AAAAAAAAA",
    "AAAAAAPPP",
    "DDDUUUPPP",
    "DDDUUUPPP",
    "DDDUUUPPP",
  ],
  thingMap: [
    ".t.f.ccww",
    "..t...ccf",
    "s..hh.t..",
    "..r...f.f",
    "ww.ww.ww.",
    "..rf.r.ww",
    "..s.ftr..",
    "cc.cc.cc.",
    ".ccft.tfs",
  ],
  things: {
    c: "blueCar",
    f: "tv",
    h: "chair",
    r: "robotArm",
    s: "shelf",
    t: "table",
    w: "whiteCar",
  },
  extraThings: {
    blueCar: {
      name: "Blaues Auto",
      emoji: "\u{1F699}",
      standable: true,
      kinds: ["car"],
    },
    whiteCar: {
      name: "Weißes Auto",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car"],
    },
    robotArm: { name: "Roboterarm", emoji: "\u{1F9BE}", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 1 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Anton",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person neben einem Roboterarm.",
        ...all(beside("robotArm"), counting(onlyOneBesideAnArm)),
      },
      colour: "#c2410c",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Berta",
      pronoun: "sie",
      clue: {
        text: "Sie war eine Spalte östlich und zwei Reihen südlich von Emil.",
        ...about(["E"], eastAndSouthOfEmil),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Carla",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Auto.", ...beside("car") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Dieter",
      pronoun: "er",
      clue: { text: "Er war in Spalte 9.", ...column(9) },
      colour: "#4f46e5",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Emil",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Reihe nördlich von Günter.",
        ...about(["G"], rowNorthOfGuenter),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Frieda",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#7f1d1d",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Günter",
      pronoun: "er",
      clue: { text: "Er war in der Lackiererei.", ...inArea("P") },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hedwig",
      pronoun: "sie",
      clue: { text: "Sie saß in einem weißen Auto.", ...on("whiteCar") },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Volker",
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
      text: "Genau drei Personen saßen in einem Auto.",
      check: threeInCars,
    },
  ],
  hints: [
    {
      text: "Günter ist in der Lackiererei, laut Anton nicht neben dem Roboterarm und laut Dieter nicht in C9. Damit sitzt er in einem Auto in C8 (in R6 oder R8). Der Rest von C8 ist gesperrt.",
    },
    {
      text: "Hedwig sitzt in einem weißen Auto, aber laut Dieter nicht in C9 - also in R5.",
    },
    {
      text: "Damit kann Günter nicht in R6 sein (Emil muss genau eine Reihe nördlich von Günter sein, aber Hedwig ist in R5). Das isoliert Günter in R8 C8, und Emil ist in R7.",
      place: { G: { row: 7, col: 7 } },
    },
    {
      text: "Berta ist eine Spalte östlich und zwei Reihen südlich von Emil. Von Emils freien Feldern sind die passenden Felder in R9 gesperrt, außer an zwei Stellen: Emil in R7 C1 oder R7 C2. Damit sitzt Berta im Auto in R9 (in C2 oder C3). Der Rest von R7 und R9 ist gesperrt.",
    },
    {
      text: "Die drei Personen in Autos stehen fest: Berta, Günter und Hedwig. Laut der allgemeinen Regel sitzt niemand sonst in einem Auto - alle Autos im Testbereich und in R6 sind gesperrt.",
    },
    {
      text: "Das isoliert Dieter auf dem letzten Feld in C9, und das isoliert Frieda auf dem letzten freien Feld neben einem Regal. Das isoliert Emil und dann Berta.",
      place: {
        D: { row: 2, col: 8 },
        F: { row: 1, col: 0 },
        E: { row: 6, col: 1 },
        B: { row: 8, col: 2 },
      },
    },
    {
      text: "In R1 muss jemand in C5 stehen, dem letzten Feld in R1 - der Rest von C5 ist gesperrt. Das isoliert jemanden in R6 C7, dem letzten Feld in R6. Dieses Feld ist neben einem Roboterarm, also kann es nur Anton sein.",
      place: { A: { row: 5, col: 6 } },
    },
    {
      text: "Das isoliert Hedwig in R5 C4, und Carla ist die Person in R1 C5 (das letzte freie Feld neben einem Auto). Das isoliert Volker - allein in der Montage mit Hedwig. Hedwig ist die Mörderin!",
      place: {
        H: { row: 4, col: 3 },
        C: { row: 0, col: 4 },
        V: { row: 3, col: 5 },
      },
    },
  ],
  solution: {
    A: { row: 5, col: 6 },
    B: { row: 8, col: 2 },
    C: { row: 0, col: 4 },
    D: { row: 2, col: 8 },
    E: { row: 6, col: 1 },
    F: { row: 1, col: 0 },
    G: { row: 7, col: 7 },
    H: { row: 4, col: 3 },
    V: { row: 3, col: 5 },
  },
};
