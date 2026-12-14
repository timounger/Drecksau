/**
 * Der Burj Khalifa: four floors of the tallest building in the world in
 * Dubai - penthouse and bathroom on the 79th, executive suite and office on
 * the 78th, kitchen and dining room on the 77th, security and lobby on the
 * 76th - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, built from its solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 39-40.png`,
 * the upper case, English edition - the solver proves the solution is the
 * only one). There is no puzzle page of this case in the book folder.
 * Valentina is the victim; she is alone in the penthouse with Aisha, who
 * killed her.
 *
 * **Every floor is a grid of its own**: three by three, one person per row
 * and column of the floor, three people on each. The engine knows one grid
 * only, so the floors are laid out corner to corner along the diagonal of a
 * twelve by twelve map, the top floor first: the 79th floor in map rows and
 * columns 1-3, the 78th in 4-6, the 77th in 7-9, the 76th in 10-12. "The same
 * position on another floor" is a multiple of three rows and columns away.
 * The hints name the fields as the book does, counted within each floor.
 *
 * Read from the solution sheet:
 * - The four floors, their rooms, the windows in their outer walls, the
 *   TVs, shelves, desks and tables (which cannot be stood on), the chairs and
 *   the two carpets (one field on the 79th floor, two on the 76th), which can.
 * - The solution and the murderer's name (Aisha).
 *
 * Reconstructed from the solution steps (the clue cards are not on the sheet):
 * - A: on a centre square ("on which centre square can A be?").
 * - B: in front of a window. K: at B's position on a lower floor.
 * - C: beside a shelf. G: alone. H: on a chair. I: beside a TV.
 * - E: the only person on a carpet, on a lower floor than B.
 * - D and F were together in the dining room: F was in the dining room, D in
 *   the same room as F.
 * - J: at F's position on another floor ("J and F can only be in R3 C2, with
 *   J in the Office and F in the Dining Room").
 *
 * Invented: every name but Aisha (Emirati and Arabic names with the right
 * initials; the steps give no pronouns but Aisha's), the story and the German
 * room names. The desks are modelled as tables.
 */
import {
  about,
  alone,
  all,
  beforeWindow,
  beside,
  counting,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The size of one floor. */
const FLOOR = 3;

/** The floor of a field, from nought for the 79th floor at the top. */
function floorOf(cell: Cell): number {
  return Math.floor(cell.row / FLOOR);
}

/** Whether two fields lie at the same position on different floors. */
function samePosition(one: Cell, other: Cell): boolean {
  return (
    floorOf(one) !== floorOf(other) &&
    one.row % FLOOR === other.row % FLOOR &&
    one.col % FLOOR === other.col % FLOOR
  );
}

/** Whether the suspect stood on the centre field of a floor. */
function onACentre(c: Context): boolean {
  return c.cell.row % FLOOR === 1 && c.cell.col % FLOOR === 1;
}

/** Whether nobody but the suspect stood on a carpet. */
function onlyOneOnACarpet(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "rug");
    });
}

/** Whether the suspect stood on a lower floor than Bilal. */
function belowBilal(c: Context): boolean {
  const bilal = c.cellOf("B");
  return bilal !== undefined && floorOf(c.cell) > floorOf(bilal);
}

/** Whether the suspect stood at Bilal's position on a lower floor. */
function underBilal(c: Context): boolean {
  const bilal = c.cellOf("B");
  return (
    bilal !== undefined &&
    samePosition(c.cell, bilal) &&
    floorOf(c.cell) > floorOf(bilal)
  );
}

/** Whether the suspect stood at Fahad's position on another floor. */
function likeFahad(c: Context): boolean {
  const fahad = c.cellOf("F");
  return fahad !== undefined && samePosition(c.cell, fahad);
}

/** Whether the suspect stood in the same room as Fahad. */
function withFahad(c: Context): boolean {
  const fahad = c.cellOf("F");
  return fahad !== undefined && c.areaOf(fahad) === c.areaOf(c.cell);
}

/** The case. */
export const THE_BURJ_KHALIFA: Level = {
  id: "the-burj-khalifa",
  name: "Der Burj Khalifa",
  series: { book: "worldTravel", number: 39 },
  story: "Ganz oben ist die Luft dünn - und das Alibi manchmal auch.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "P",
      name: "Penthouse (79. Etage)",
      at: "im Penthouse",
      ground: "floor",
      tint: "#f3e6b8",
      label: { row: 0, col: 1 },
    },
    {
      key: "W",
      name: "Bad (79. Etage)",
      at: "im Bad",
      ground: "floor",
      tint: "#c9b38f",
      label: { row: 2, col: 0 },
      labelOverhang: true,
    },
    {
      key: "X",
      name: "Chefetage (78. Etage)",
      at: "in der Chefetage",
      ground: "floor",
      tint: "#ece9e4",
      label: { row: 3, col: 3 },
    },
    {
      key: "O",
      name: "Büro (78. Etage)",
      at: "im Büro",
      ground: "floor",
      tint: "#c8a57c",
      label: { row: 5, col: 4 },
    },
    {
      key: "K",
      name: "Küche (77. Etage)",
      at: "in der Küche",
      ground: "floor",
      tint: "#d6d3d1",
      label: { row: 6, col: 7 },
    },
    {
      key: "D",
      name: "Speisezimmer (77. Etage)",
      at: "im Speisezimmer",
      ground: "floor",
      tint: "#b9c0c9",
      label: { row: 8, col: 6 },
    },
    {
      key: "S",
      name: "Sicherheitsdienst (76. Etage)",
      at: "beim Sicherheitsdienst",
      ground: "floor",
      tint: "#b9cde3",
      label: { row: 11, col: 9 },
      labelOverhang: true,
    },
    {
      key: "L",
      name: "Lobby (76. Etage)",
      at: "in der Lobby",
      ground: "floor",
      tint: "#a9b4cf",
      label: { row: 11, col: 11 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "PPP.........",
    "PPP.........",
    "WPP.........",
    "...XXX......",
    "...OOO......",
    "...OOO......",
    "......KKK...",
    "......DDD...",
    "......DDD...",
    ".........SSL",
    ".........SLL",
    ".........SLL",
  ],
  thingMap: [
    "r...........",
    "v.c.........",
    "..s.........",
    "....t.......",
    "...c.c......",
    "...t.t......",
    ".......s....",
    "......tcc...",
    "......c.t...",
    ".........v..",
    "..........rt",
    "..........rc",
  ],
  things: {
    c: "chair",
    r: "rug",
    s: "shelf",
    t: "table",
    v: "tv",
  },
  pieces: [{ at: { row: 10, col: 10 }, rows: 2, cols: 1 }],
  windows: [
    { at: { row: 0, col: 0 }, side: "top" },
    { at: { row: 0, col: 1 }, side: "top" },
    { at: { row: 2, col: 1 }, side: "bottom" },
    { at: { row: 3, col: 3 }, side: "top" },
    { at: { row: 3, col: 5 }, side: "top" },
    { at: { row: 5, col: 4 }, side: "bottom" },
    { at: { row: 6, col: 6 }, side: "top" },
    { at: { row: 6, col: 8 }, side: "top" },
    { at: { row: 7, col: 8 }, side: "right" },
    { at: { row: 8, col: 7 }, side: "bottom" },
    { at: { row: 9, col: 11 }, side: "top" },
    { at: { row: 11, col: 10 }, side: "bottom" },
  ],
  suspects: [
    {
      id: "A",
      name: "Aisha",
      pronoun: "sie",
      clue: {
        text: "Sie war auf dem mittleren Feld einer Etage.",
        ...own(onACentre),
      },
      colour: "#b91c1c",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bilal",
      pronoun: "er",
      clue: { text: "Er war an einem Fenster.", ...beforeWindow() },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chadija",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dawud",
      pronoun: "er",
      clue: {
        text: "Er war im selben Raum wie Fahad.",
        ...about(["F"], withFahad),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Essa",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Teppich. Er war auf einer tieferen Etage als Bilal.",
        ...all(on("rug"), counting(onlyOneOnACarpet), about(["B"], belowBilal)),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Fahad",
      pronoun: "er",
      clue: { text: "Er war im Speisezimmer.", ...inArea("D") },
      colour: "#7f1d1d",
      face: "\u{1F473}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Ghalia",
      pronoun: "sie",
      clue: { text: "Sie war allein.", ...alone() },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hamdan",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "I",
      name: "Imran",
      pronoun: "er",
      clue: { text: "Er war neben einem Fernseher.", ...beside("tv") },
      colour: "#65a30d",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "J",
      name: "Jamal",
      pronoun: "er",
      clue: {
        text: "Er war an derselben Position wie Fahad, aber auf einer anderen Etage.",
        ...about(["F"], likeFahad),
      },
      colour: "#78716c",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "K",
      name: "Karima",
      pronoun: "sie",
      clue: {
        text: "Sie war an derselben Position wie Bilal, aber auf einer tieferen Etage.",
        ...about(["B"], underBilal),
      },
      colour: "#57534e",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Valentina",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FC}",
    },
  ],
  rules: [
    {
      text: "Jede Etage ist ein eigenes Raster: Auf jeder Etage war in jeder Reihe und jeder Spalte genau eine Person.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Auf der 78. Etage muss jemand auf dem einzigen freien Feld in R3 sein (R3 C2). Sperre R2 C2. Essa ist auf einem Teppich und muss auf einer tieferen Etage als Bilal sein, also kann Essa nur auf dem Teppich der 76. Etage in C2 sein. Essa ist die einzige Person auf einem Teppich, also sperre den Teppich der 79. Etage.",
    },
    {
      text: "Auf welchem mittleren Feld kann Aisha sein? Auf der 76. Etage besetzt Essa C2. Auf der 77. Etage besetzen Dawud und Fahad, die zusammen im Speisezimmer sind, R2 und R3. Auf der 78. Etage ist R2 C2 gesperrt. Aisha kann nur in R2 C2 der 79. Etage sein. Die beiden anderen Personen dieser Etage sind in R1 C3 und R3 C1.",
      place: { A: { row: 1, col: 1 } },
    },
    {
      text: "Das isoliert Imran auf dem letzten Feld neben einem Fernseher, dann Essa. Chadija ist neben einem Regal und muss in R1 der 77. Etage sein. Bilal ist an einem Fenster, und Karima ist an derselben Position auf einer tieferen Etage. Die 77. Etage ist mit Chadija, Dawud und Fahad voll, und alle Fenster der 79. Etage sind gesperrt, also muss Bilal auf der 78. Etage in R1 C1 oder R1 C3 sein, mit Karima auf der 76. Etage. Dort ist nur R1 C3 frei - das isoliert Bilal und Karima auf diesem Feld ihrer jeweiligen Etage.",
      place: {
        I: { row: 10, col: 9 },
        E: { row: 11, col: 10 },
        B: { row: 3, col: 5 },
        K: { row: 9, col: 11 },
      },
    },
    {
      text: "Ghalia war allein, also muss sie die noch unbekannte Person im Bad sein. Das isoliert Hamdan auf dem letzten freien Stuhl, in R2 C1 im Büro. Jamal und Fahad können nur in R3 C2 sein, Jamal im Büro und Fahad im Speisezimmer. Das isoliert Dawud, dann Chadija, dann Valentina auf dem letzten Feld - allein mit Aisha im Penthouse. Aisha ist die Mörderin!",
      place: {
        G: { row: 2, col: 0 },
        H: { row: 4, col: 3 },
        J: { row: 5, col: 4 },
        F: { row: 8, col: 7 },
        D: { row: 7, col: 8 },
        C: { row: 6, col: 6 },
        V: { row: 0, col: 2 },
      },
    },
  ],
  solution: {
    A: { row: 1, col: 1 },
    B: { row: 3, col: 5 },
    C: { row: 6, col: 6 },
    D: { row: 7, col: 8 },
    E: { row: 11, col: 10 },
    F: { row: 8, col: 7 },
    G: { row: 2, col: 0 },
    H: { row: 4, col: 3 },
    I: { row: 10, col: 9 },
    J: { row: 5, col: 4 },
    K: { row: 9, col: 11 },
    V: { row: 0, col: 2 },
  },
};
