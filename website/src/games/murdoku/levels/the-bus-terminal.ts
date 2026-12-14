/**
 * Der Busbahnhof: the west and the east terminal of a bus station in
 * Tanzania - a bus depot, two docks, a snack shop, a ticket office and two
 * streets - and a murdered traveller.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/17. Der Busbahnhof.png`,
 * solution sheet `Lösungen 1-80/Lösungen 17-18.png` in the book folder, English edition -
 * the solver proves the solution is the only one). Omari is the victim;
 * whoever was alone with him killed him.
 *
 * **Every terminal is a grid of its own**: five by five, one person per row
 * and column of the terminal, five people in each. The engine knows one grid
 * only, so the terminals are laid out corner to corner along the diagonal of
 * a ten by ten map: the west terminal in rows and columns 1-5, the east
 * terminal in 6-10. Then one person per row and column of the map is the same
 * as one per row and column of each terminal. "The same position on the other
 * grid" is five rows and five columns away. The hints name the fields as the
 * book does, counted within each terminal.
 *
 * The buses (each over three fields), the cars (each over two fields) and the
 * chairs can be stood on. The snack fridges, the counter of the snack shop
 * and the tall locker at the ticket office cannot - the empty grid on the
 * page greys them out. They are not in the legend; their names follow the
 * pictures.
 *
 * The photo of the page is cut off at the left edge and at the fold, so some
 * of it is reconstructed from the (English) solution steps and not read off
 * the page:
 * - Amina's clue ("Sie saß auf einem Stuhl.") - step 2 isolates her "on the
 *   last available chair"; the visible end of the card reads "...ß auf ...
 *   Stuhl.".
 * - Faraji's clue ("Er war im selben Raster wie Baraka.") - step 9: "F is in
 *   the same grid as B".
 * - Issa's clue ("Er und Amina waren in verschiedenen Rastern an derselben
 *   Position.") - step 4: "I and A are in the same position on different
 *   grids"; the blurred card shows "... in verschiedenen Rastern auf
 *   der-selben Position".
 * - The names Amina (the card ends in "...NA"), Faraji and Issa are
 *   placeholders with the right initials; the real names are not legible.
 */
import { about, all, inArea, not, on, victim } from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The size of one terminal. */
const GRID = 5;

/** Whether a field lies in the east terminal. */
function inEast(cell: Cell): boolean {
  return cell.row >= GRID;
}

/** Whether Faraji stood in the same terminal as Baraka. */
function sameGridAsBaraka(c: Context): boolean {
  const baraka = c.cellOf("B");
  return baraka !== undefined && inEast(baraka) === inEast(c.cell);
}

/** Whether Issa stood at Amina's position in the other terminal. */
function twinOfAmina(c: Context): boolean {
  const amina = c.cellOf("A");
  const step = inEast(c.cell) ? -GRID : GRID;
  return (
    amina !== undefined &&
    amina.row === c.cell.row + step &&
    amina.col === c.cell.col + step
  );
}

/** The case. */
export const THE_BUS_TERMINAL: Level = {
  id: "the-bus-terminal",
  name: "Der Busbahnhof",
  series: { book: "worldTravel", number: 17 },
  story: "Eine verfrühte Abfahrt kann einem sämtliche Pläne verderben.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "b",
      name: "Busbahnhof",
      at: "im Busbahnhof",
      ground: "stone",
      tint: "#b8b4c8",
      label: { row: 2, col: 1 },
    },
    {
      key: "w",
      name: "Bussteig (West)",
      at: "am Bussteig (West)",
      ground: "stone",
      tint: "#d6d3d1",
      label: { row: 2, col: 4 },
    },
    {
      key: "s",
      name: "Straße (West)",
      at: "auf der Straße (West)",
      ground: "stone",
      tint: "#9d9bb5",
      label: { row: 4, col: 1 },
    },
    {
      key: "o",
      name: "Bussteig (Ost)",
      at: "am Bussteig (Ost)",
      ground: "stone",
      tint: "#d6d3d1",
      label: { row: 7, col: 5 },
    },
    {
      key: "k",
      name: "Snackladen",
      at: "im Snackladen",
      ground: "floor",
      tint: "#9fb8c9",
      label: { row: 6, col: 6 },
    },
    {
      key: "f",
      name: "Fahrkartenschalter",
      at: "am Fahrkartenschalter",
      ground: "floor",
      tint: "#c9c4d8",
      label: { row: 7, col: 7 },
    },
    {
      key: "t",
      name: "Straße (Ost)",
      at: "auf der Straße (Ost)",
      ground: "stone",
      tint: "#9d9bb5",
      label: { row: 9, col: 8 },
    },
  ],
  areaMap: [
    "bbbbw.....",
    "bbbbw.....",
    "bbbww.....",
    "sssss.....",
    "sssss.....",
    ".....okkff",
    ".....okkff",
    ".....oofff",
    ".....ttttt",
    ".....ttttt",
  ],
  thingMap: [
    ".uuu......",
    "uuu.......",
    "uuu.......",
    "...aa.....",
    "..uuu.....",
    ".....hnnl.",
    ".....hx.lh",
    ".........n",
    "......uuu.",
    ".....aa...",
  ],
  things: {
    a: "car",
    h: "chair",
    l: "locker",
    n: "fridge",
    u: "bus",
    x: "counter",
  },
  extraThings: {
    bus: { name: "Bus", emoji: "\u{1F68C}", standable: true },
    fridge: { name: "Snack-Kühlschrank", emoji: "\u{1F36B}", standable: false },
    counter: { name: "Theke", emoji: "\u{1F9FE}", standable: false },
    locker: {
      name: "Schließfach",
      emoji: "\u{1F5C4}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 1 }, rows: 1, cols: 3 },
    { at: { row: 1, col: 0 }, rows: 1, cols: 3 },
    { at: { row: 2, col: 0 }, rows: 1, cols: 3 },
    { at: { row: 3, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 2 }, rows: 1, cols: 3 },
    { at: { row: 5, col: 8 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 6 }, rows: 1, cols: 3 },
    { at: { row: 9, col: 5 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Amina",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "B",
      name: "Baraka",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FF}\u{200D}\u{1F9B1}",
    },
    {
      id: "C",
      name: "Chausiku",
      pronoun: "sie",
      clue: {
        text: "Sie war im Busbahnhof. Sie war nicht in einem Bus.",
        ...all(inArea("b"), not(on("bus"))),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Dativa",
      pronoun: "sie",
      clue: { text: "Sie war in einem Bus.", ...on("bus") },
      colour: "#4338ca",
      face: "\u{1F9D5}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Editha",
      pronoun: "sie",
      clue: {
        text: "Sie war auf einem der Bussteige (West oder Ost).",
        ...inArea("w", "o"),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Faraji",
      pronoun: "er",
      clue: {
        text: "Er war im selben Raster wie Baraka.",
        ...about(["B"], sameGridAsBaraka),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Ghalib",
      pronoun: "er",
      clue: { text: "Er war im Snackladen.", ...inArea("k") },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Hamisi",
      pronoun: "er",
      clue: { text: "Er war am Fahrkartenschalter.", ...inArea("f") },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "I",
      name: "Issa",
      pronoun: "er",
      clue: {
        text: "Er und Amina waren in verschiedenen Rastern an derselben Position.",
        ...about(["A"], twinOfAmina),
      },
      colour: "#65a30d",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "V",
      name: "Omari",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F466}\u{1F3FF}",
    },
  ],
  hints: [
    {
      text: "Im Snackladen ist für Ghalib nur ein Feld frei; das isoliert Ghalib.",
      place: { G: { row: 6, col: 7 } },
    },
    {
      text: "Das isoliert Amina auf dem letzten freien Stuhl.",
      place: { A: { row: 5, col: 5 } },
    },
    {
      text: "Das isoliert Hamisi auf dem letzten Feld am Fahrkartenschalter.",
      place: { H: { row: 7, col: 8 } },
    },
    {
      text: "Issa und Amina sind an derselben Position in verschiedenen Rastern. Amina ist im Ost-Raster in R1 C1, also muss Issa im West-Raster in R1 C1 sein.",
      place: { I: { row: 0, col: 0 } },
    },
    {
      text: "Das isoliert Chausiku auf dem letzten Feld im Busbahnhof, das nicht in einem Bus liegt.",
      place: { C: { row: 1, col: 3 } },
    },
    {
      text: "Das isoliert Editha auf dem letzten Feld eines Bussteigs (im West-Raster).",
      place: { E: { row: 2, col: 4 } },
    },
    {
      text: "Das isoliert Baraka auf dem letzten Feld in einem Auto.",
      place: { B: { row: 9, col: 6 } },
    },
    {
      text: "Das isoliert Dativa auf dem letzten Feld in einem Bus.",
      place: { D: { row: 4, col: 2 } },
    },
    {
      text: "Faraji ist im selben Raster wie Baraka; das isoliert ihn auf dem letzten freien Feld im Ost-Raster. Damit bleibt für Omari nur das letzte freie Feld beider Raster: allein auf der Straße (West) mit Dativa. Dativa ist die Mörderin!",
      place: { F: { row: 8, col: 9 }, V: { row: 3, col: 1 } },
    },
  ],
  solution: {
    A: { row: 5, col: 5 },
    B: { row: 9, col: 6 },
    C: { row: 1, col: 3 },
    D: { row: 4, col: 2 },
    E: { row: 2, col: 4 },
    F: { row: 8, col: 9 },
    G: { row: 6, col: 7 },
    H: { row: 7, col: 8 },
    I: { row: 0, col: 0 },
    V: { row: 3, col: 1 },
  },
};
