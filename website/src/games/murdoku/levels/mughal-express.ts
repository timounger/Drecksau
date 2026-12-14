/**
 * Der Mogul-Express: two cars of a luxury train in India - a restroom, two
 * seating areas and a hallway in the first, two sleeping compartments and a
 * hallway in the second - and a murdered passenger.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 55-56.png`
 * (bottom, English edition). There is no photo of the puzzle page: the map,
 * the solution and the murderer's name are read off the solution sheet, the
 * clues are rebuilt from its seven steps - the solver proves the solution is
 * the only one. Vikram is the victim; whoever was alone with him killed him.
 *
 * **Every car is a grid of its own**: five rows by ten columns, one person per
 * row and column of the car, five people in each. The engine knows one grid
 * only, so the cars are laid out corner to corner along the diagonal of a ten
 * by twenty map: car 1 in rows 1-5 and columns 1-10, car 2 in rows 6-10 and
 * columns 11-20. Then one person per row and column of the map is the same
 * as one per row and column of each car. The hints name the fields as the
 * book does, counted within each car.
 *
 * Read off the sheet: the map (shape of both cars, the seven areas, chairs,
 * tables - one of them in the restroom (R2 C1) -, suitcases, screens, two
 * beds in each sleeper (over C3-C4 and C7-C8, floor behind them), rugs - in
 * sleeper 2 one over R1-R2 C6 -, a shelf in sleeper 2 (R4 C8)), the solved
 * grid and the murderer, Diya.
 *
 * Reconstructed from the solution steps (wording ours):
 * - The general rule: nobody was in adjacent columns of the same car - steps
 *   3 and 4 ("per the general clue, no two people were in adjacent columns").
 * - Isha stood on a rug south of Gauri, Gauri was beside a screen - step 1
 *   ("I (on a carpet) was south of G (beside a TV)"). South is within the
 *   same car, as the step reads it.
 * - Harini lay on a bed in sleeper 1, alone there with a man - step 1 and
 *   step 3 ("H is on a bed in Sleeper 1").
 * - Esha was beside a suitcase - step 2.
 * - Farhan: no woman sat on a chair - step 2 and 6 ("she isn't in a chair,
 *   per F's clue").
 * - Arjun was alone - step 5 and 6 ("A, who's alone").
 * - Chitra was in another car than Arjun - step 5 ("If A isn't in this car,
 *   then C is").
 * - Diya was in the same column as Isha - step 6 ("D is in C6 since I is in
 *   C6").
 *
 * Invented, to make the solution the only one along the book's steps:
 * - Farhan's "Er war im Sitzbereich 2." - step 6 only looks at C2-C4 for
 *   him ("in C4 (in R4 or R5)"), never at the free R1 C8 of seating 1;
 *   without it Farhan and Arjun could swap.
 * - Bhavesh's clue "Er stand neben einem Koffer." - step 3 only says he can be
 *   in C2 or C3 of either car; standing beside a suitcase gives just that
 *   once the columns of Esha and Harini are known.
 * - The names Arjun, Bhavesh, Chitra, Esha, Farhan, Gauri, Harini, Isha and
 *   Vikram (placeholders with the right initial; the pronouns of Arjun,
 *   Bhavesh, Esha and Diya follow the steps, the others are guessed - Gauri
 *   and Isha are women, which the steps allow), the German title and the
 *   story.
 *
 * Every field under a pawn is plain floor, but Diya's (the hallway rug of car
 * 1), Harini's (bed) and Isha's (the hallway rug of car 2). Chairs,
 * beds and rugs can be stood on; tables, suitcases, screens and the shelf
 * cannot.
 */
import {
  about,
  all,
  alone,
  beside,
  inArea,
  not,
  on,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** How many rows one car has. */
const CAR_ROWS = 5;

/** How many columns one car has. */
const CAR_COLS = 10;

/** Whether a field lies in car 2. */
function inSecondCar(cell: Cell): boolean {
  return cell.row >= CAR_ROWS;
}

/** A field's column within its car, counted from nought. */
function carCol(cell: Cell): number {
  return inSecondCar(cell) ? cell.col - CAR_COLS : cell.col;
}

/** Whether no two people placed so far stand in adjacent columns of one car. */
function noNeighbourColumns(c: Context): boolean {
  const cells = c.people().flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined ? [] : [there];
  });
  return cells.every((one) =>
    cells.every(
      (other) =>
        inSecondCar(one) !== inSecondCar(other) ||
        Math.abs(one.col - other.col) !== 1,
    ),
  );
}

/** Whether no woman sat on a chair. */
function noWomanOnAChair(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return there === undefined || !c.has(id, "woman") || !c.is(there, "chair");
  });
}

/** Whether exactly one other person, a man, was in the suspect's area. */
function aloneWithAMan(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && others.every((id) => c.has(id, "man"));
}

/** Whether the suspect stood in the other car than Arjun. */
function otherCarThanArjun(c: Context): boolean {
  const arjun = c.cellOf("A");
  return arjun !== undefined && inSecondCar(arjun) !== inSecondCar(c.cell);
}

/** Whether the suspect stood in Isha's column of the other car. */
function columnOfIsha(c: Context): boolean {
  const isha = c.cellOf("I");
  return isha !== undefined && carCol(isha) === carCol(c.cell);
}

/** Whether the suspect stood south of Gauri, in the same car. */
function southOfGauri(c: Context): boolean {
  const gauri = c.cellOf("G");
  return (
    gauri !== undefined &&
    inSecondCar(gauri) === inSecondCar(c.cell) &&
    c.cell.row > gauri.row
  );
}

/** The case. */
export const MUGHAL_EXPRESS: Level = {
  id: "mughal-express",
  name: "Der Mogul-Express",
  series: { book: "worldTravel", number: 56 },
  story: "Nicht jeder Fahrgast erreicht sein Ziel.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "R",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#d8cfb8",
      label: { row: 1, col: 0 },
    },
    {
      key: "S",
      name: "Sitzbereich 1",
      at: "im Sitzbereich 1",
      ground: "floor",
      tint: "#e2d3a8",
      label: { row: 1, col: 6 },
    },
    {
      key: "H",
      name: "Gang 1",
      at: "im Gang 1",
      ground: "floor",
      tint: "#d99aa8",
      label: { row: 2, col: 6 },
    },
    {
      key: "Q",
      name: "Sitzbereich 2",
      at: "im Sitzbereich 2",
      ground: "floor",
      tint: "#e2d3a8",
      label: { row: 4, col: 6 },
    },
    {
      key: "X",
      name: "Schlafabteil 1",
      at: "im Schlafabteil 1",
      ground: "floor",
      tint: "#e3a7b0",
      label: { row: 8, col: 13 },
    },
    {
      key: "Y",
      name: "Schlafabteil 2",
      at: "im Schlafabteil 2",
      ground: "floor",
      tint: "#e3a7b0",
      label: { row: 8, col: 16 },
    },
    {
      key: "W",
      name: "Gang 2",
      at: "im Gang 2",
      ground: "floor",
      tint: "#d6c27a",
      label: { row: 9, col: 13 },
    },
  ],
  areaMap: [
    ".RRSSSSSS...........",
    "RRRSSSSSSH..........",
    "HHHHHHHHHH..........",
    "QQQQQQQQQH..........",
    ".QQQQQQQQ...........",
    "...........XXXXYYYY.",
    "..........WXXXXYYYYW",
    "..........WXXXXYYYYW",
    "..........WWXXXYYYWW",
    "...........WWWWWWWW.",
  ],
  thingMap: [
    ".k...hd.h...........",
    "d.h.hkh.h...........",
    "....rrrrr...........",
    ".h.hdhrrt...........",
    ".hd..h.d............",
    "............k.trbb..",
    "............bbrrbb..",
    "...........dbbr...t.",
    "............hrr..s..",
    "............krrrrrr.",
  ],
  things: {
    b: "bed",
    d: "table",
    h: "chair",
    k: "suitcase",
    r: "rug",
    t: "tv",
    s: "shelf",
  },
  extraThings: {
    suitcase: { name: "Koffer", emoji: "\u{1F9F3}", standable: false },
  },
  pieces: [
    { at: { row: 2, col: 4 }, rows: 1, cols: 5 },
    { at: { row: 3, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 15 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 16 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 16 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 12 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 12 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 13 }, rows: 1, cols: 6 },
  ],
  shapes: [
    [
      { row: 6, col: 14 },
      { row: 7, col: 14 },
      { row: 8, col: 14 },
      { row: 8, col: 13 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Arjun",
      pronoun: "er",
      clue: { text: "Er war allein.", ...alone() },
      colour: "#b45309",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bhavesh",
      pronoun: "er",
      clue: {
        text: "Er stand neben einem Koffer.",
        ...all(beside("suitcase"), not(on("chair"))),
      },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chitra",
      pronoun: "sie",
      clue: {
        text: "Sie war in einem anderen Wagen als Arjun.",
        ...about(["A"], otherCarThanArjun),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Diya",
      pronoun: "sie",
      clue: {
        text: "Sie war in derselben Spalte wie Isha.",
        ...about(["I"], columnOfIsha),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Esha",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Koffer.", ...beside("suitcase") },
      colour: "#6b21a8",
      face: "\u{1F467}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Farhan",
      pronoun: "er",
      clue: {
        text: "Er war im Sitzbereich 2. Keine Frau saß auf einem Stuhl.",
        ...all(inArea("Q"), { global: true, check: noWomanOnAChair }),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gauri",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fernseher.", ...beside("tv") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Harini",
      pronoun: "sie",
      clue: {
        text: "Sie lag im Schlafabteil 1 auf einem Bett und war dort allein mit einem Mann.",
        ...all(on("bed"), inArea("X"), { global: true, check: aloneWithAMan }),
      },
      colour: "#1e3a8a",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Isha",
      pronoun: "sie",
      clue: {
        text: "Sie stand auf einem Teppich, südlich von Gauri (im selben Wagen).",
        ...all(on("rug"), about(["G"], southOfGauri)),
      },
      colour: "#65a30d",
      face: "\u{1F467}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Vikram",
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
    {
      text: "Keine zwei Personen waren in benachbarten Spalten desselben Wagens.",
      check: noNeighbourColumns,
      prune: noNeighbourColumns,
    },
  ],
  hints: [
    {
      text: "Isha (auf einem Teppich) war südlich von Gauri (neben einem Fernseher). Harini war im Schlafabteil 1 allein mit einem Mann, also ist weder Gauri noch Isha dort. Südlich des Fernsehers in Wagen 1 gibt es keinen Teppich, also muss Gauri neben dem Fernseher im Schlafabteil 2 sein und Isha auf dem Teppich in R5 desselben Wagens.",
    },
    {
      text: "Esha kann nicht neben dem Koffer im Sitzbereich 1 sein (laut Farhans Hinweis sitzt sie nicht auf einem Stuhl), laut Harinis Hinweis nicht im Schlafabteil 1, und auch nicht neben dem Koffer in R5 von Wagen 2 (das ist Ishas Reihe). Sie muss im Waschraum in C2 oder C3 sein.",
    },
    {
      text: "Bhavesh kann nicht in C2 oder C3 von Wagen 1 sein, denn das würde Esha völlig blockieren (laut der allgemeinen Regel war niemand in benachbarten Spalten). Das setzt Bhavesh in Wagen 2 in C2. (Harini liegt auf einem Bett im Schlafabteil 1, also kann niemand sonst in C3 oder C4 sein.)",
    },
    {
      text: "Da niemand in benachbarten Spalten war und Bhavesh in Wagen 2 in C2 ist, passen die anderen vier Personen dieses Wagens nur in C4, C6, C8 und C10. Sperre die übrigen Spalten.",
    },
    {
      text: "Das isoliert Gauri in R3 C8, dann Harini in R2 C4 und Isha in R5 C6, dann Bhavesh (der Mann, der mit Harini allein sein muss) in R1 C2. Schließlich muss jemand in R4 C10 sein (das letzte freie Feld dieses Wagens). Diese Person ist nicht allein, also ist es nicht Arjun. Ist Arjun nicht in diesem Wagen, dann ist es Chitra - also ist Chitra die Person in R4 C10.",
      place: {
        G: { row: 7, col: 17 },
        H: { row: 6, col: 13 },
        I: { row: 9, col: 15 },
        B: { row: 5, col: 11 },
        C: { row: 8, col: 19 },
      },
    },
    {
      text: "Diya ist in C6, weil Isha in C6 ist; sperre C5 und C7. Laut Farhans Hinweis sitzt sie nicht auf einem Stuhl; das isoliert sie in R3. Laut der allgemeinen Regel müssen C8 und C10 besetzt sein; sperre C9. Da Esha in C2 oder C3 ist, kann Farhan nicht in C2 oder C3 sein, sonst wären Esha und Farhan in benachbarten Spalten. Farhan muss also in C4 sein (in R4 oder R5). Das isoliert Esha in R2 C2. Arjun, der allein ist, muss in R1 C8 sein (dem letzten Feld des einzigen unbesetzten Bereichs).",
      place: {
        D: { row: 2, col: 5 },
        E: { row: 1, col: 1 },
        A: { row: 0, col: 7 },
      },
    },
    {
      text: "Das isoliert Vikram als die Person in der letzten Spalte (in R4 C10), dann Farhan in R5. Vikram ist allein im Gang 1 mit Diya. Diya ist die Mörderin!",
      place: { V: { row: 3, col: 9 }, F: { row: 4, col: 3 } },
    },
  ],
  solution: {
    A: { row: 0, col: 7 },
    B: { row: 5, col: 11 },
    C: { row: 8, col: 19 },
    D: { row: 2, col: 5 },
    E: { row: 1, col: 1 },
    F: { row: 4, col: 3 },
    G: { row: 7, col: 17 },
    H: { row: 6, col: 13 },
    I: { row: 9, col: 15 },
    V: { row: 3, col: 9 },
  },
};
