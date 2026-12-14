/**
 * Die Reisterrassen: a storage shed and seven rice terraces stepping down a
 * hillside in Banaue in the Philippines - and a murdered farmer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, book "Murdoku 3 - Auf
 * Weltreise", case 60. Only the solution sheet is there
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 59-60.png`,
 * bottom, English edition); the puzzle page is missing. The solver proves
 * the solution is the only one. Virgilio is the victim, alone on terrace 7
 * with Bayani, who killed him.
 *
 * Read from the book (the solution sheet):
 * - The map, nine by nine: the storage (R1-R2 C1-C3) and the terraces 7
 *   (R1-R2 C4-C9, R3 C8-C9), 6 (R3 C1-C5, R4 C1-C3), 5 (R3 C6-C7, R4 C4-C9,
 *   R5 C8-C9), 4 (R5 C1-C7, R6 C1-C3), 3 (R6 C4-C9, R7 C8-C9), 2 (R7 C1-C7,
 *   R8 C1) and 1 (R8 C2-C9, R9). The stacks of rice are drawn on it.
 * - The solution, the culprit's name Bayani and the solution steps (the
 *   hints).
 *
 * Reconstructed from the solution steps:
 * - Amihan was in the storage ("A, in the Storage area").
 * - Bayani: the terrace one number lower than his was empty.
 * - Carmela was south of Florencia and beside a stack of rice.
 * - Dakila was not in a corner ("since it's a corner, D can't be there"); a
 *   corner is taken as a field with the edge of its area both above or below
 *   it and left or right of it.
 * - Estrella was in the same area as Florencia, southwest of her.
 * - Florencia was in column 5 ("F is in C5").
 * - Gabriel was alone on terrace 3.
 * - Hernando was one row south of Bayani, but not in the same area.
 * Which of Bayani and Hernando said the sentence about the row is not
 * known; it is given to Hernando.
 *
 * Invented:
 * - The names Amihan, Carmela, Dakila, Estrella, Florencia, Gabriel,
 *   Hernando and Virgilio (only Bayani is named in the book), the pronouns
 *   where the steps give none, the German title and the story line.
 * - The exact wording of every clue; the book's own sentences are unknown.
 */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  own,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The column Florencia stood in, as printed. */
const FLORENCIA_COLUMN = 5;

/** The area key of the terrace whose emptiness Bayani speaks of, one lower than his. */
function terraceBelow(key: string | null): string | null {
  const number = Number(key);
  return Number.isInteger(number) && number > 1 ? String(number - 1) : null;
}

/** Whether the terrace one number lower than the suspect's was empty. */
function terraceBelowEmpty(c: Context): boolean {
  const below = terraceBelow(c.areaOf(c.cell));
  return below !== null && c.peopleIn(below).length === 0;
}

/** Whether the suspect stood south of Florencia. */
function southOfFlorencia(c: Context): boolean {
  const florencia = c.cellOf("F");
  return florencia !== undefined && c.cell.row > florencia.row;
}

/** Whether the suspect stood southwest of Florencia, in her area. */
function southwestOfFlorencia(c: Context): boolean {
  const florencia = c.cellOf("F");
  return (
    florencia !== undefined &&
    c.areaOf(florencia) === c.areaOf(c.cell) &&
    c.cell.row > florencia.row &&
    c.cell.col < florencia.col
  );
}

/** Whether the suspect stood exactly one row south of Bayani, in another area. */
function rowBelowBayani(c: Context): boolean {
  const bayani = c.cellOf("B");
  return (
    bayani !== undefined &&
    c.cell.row === bayani.row + 1 &&
    c.areaOf(bayani) !== c.areaOf(c.cell)
  );
}

/** Whether a field next to this one lies outside its area or off the map. */
function edgeAt(c: Context, cell: Cell): boolean {
  return !c.inside(cell) || c.areaOf(cell) !== c.areaOf(c.cell);
}

/** Whether the suspect's field is a corner of its area. */
function inACorner(c: Context): boolean {
  const { row, col } = c.cell;
  const upOrDown =
    edgeAt(c, { row: row - 1, col }) || edgeAt(c, { row: row + 1, col });
  const leftOrRight =
    edgeAt(c, { row, col: col - 1 }) || edgeAt(c, { row, col: col + 1 });
  return upOrDown && leftOrRight;
}

/** Whether nobody but the suspect stood on terrace 3. */
function aloneOnTerraceThree(c: Context): boolean {
  return c.peopleIn("3").length === 1;
}

/**
 * For the solver: whether a partial placement can still be finished - only
 * Gabriel on terrace 3, nobody on the terrace below Bayani's, and the row
 * south of Bayani free for Hernando.
 */
function stillPossible(c: Context): boolean {
  const bayani = c.cellOf("B");
  const below = bayani === undefined ? null : terraceBelow(c.areaOf(bayani));
  const rowTaken =
    bayani !== undefined &&
    c.people().some((id) => id !== "H" && c.cellOf(id)?.row === bayani.row + 1);
  return (
    c.peopleIn("3").every((id) => id === "G") &&
    (below === null || c.peopleIn(below).length === 0) &&
    !rowTaken
  );
}

/** The case. */
export const THE_RICE_TERRACE: Level = {
  id: "the-rice-terrace",
  name: "Die Reisterrassen",
  series: { book: "worldTravel", number: 60 },
  story: "Zweitausend Jahre alte Stufen - und eine davon führte in den Tod.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Lager",
      at: "im Lager",
      ground: "floor",
      tint: "#c9cbd1",
      label: { row: 1, col: 1 },
    },
    {
      key: "7",
      name: "Terrasse 7",
      at: "auf Terrasse 7",
      ground: "grass",
      tint: "#7cc65a",
      label: { row: 1, col: 5 },
    },
    {
      key: "6",
      name: "Terrasse 6",
      at: "auf Terrasse 6",
      ground: "grass",
      tint: "#6fbd52",
      label: { row: 3, col: 0 },
    },
    {
      key: "5",
      name: "Terrasse 5",
      at: "auf Terrasse 5",
      ground: "grass",
      tint: "#7cc65a",
      label: { row: 3, col: 6 },
    },
    {
      key: "4",
      name: "Terrasse 4",
      at: "auf Terrasse 4",
      ground: "grass",
      tint: "#6fbd52",
      label: { row: 5, col: 0 },
    },
    {
      key: "3",
      name: "Terrasse 3",
      at: "auf Terrasse 3",
      ground: "grass",
      tint: "#7cc65a",
      label: { row: 5, col: 5 },
    },
    {
      key: "2",
      name: "Terrasse 2",
      at: "auf Terrasse 2",
      ground: "grass",
      tint: "#6fbd52",
      label: { row: 6, col: 3 },
    },
    {
      key: "1",
      name: "Terrasse 1",
      at: "auf Terrasse 1",
      ground: "grass",
      tint: "#7cc65a",
      label: { row: 8, col: 4 },
    },
  ],
  areaMap: [
    "SSS777777",
    "SSS777777",
    "666665577",
    "666555555",
    "444444455",
    "444333333",
    "222222233",
    "211111111",
    "111111111",
  ],
  thingMap: [
    "r.r......",
    "..r......",
    "......r.r",
    "...r.....",
    ".........",
    "r.r....r.",
    "....r....",
    "........r",
    ".......r.",
  ],
  things: { r: "riceStack" },
  extraThings: {
    riceStack: {
      name: "Reisstapel",
      emoji: "\u{1F33E}",
      standable: false,
      kinds: ["plant"],
    },
  },
  suspects: [
    {
      id: "A",
      name: "Amihan",
      pronoun: "sie",
      clue: { text: "Sie war im Lager.", ...inArea("S") },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bayani",
      pronoun: "er",
      clue: {
        text: "Die Terrasse mit der um eins niedrigeren Nummer als seine war leer.",
        ...all(
          own((c) => terraceBelow(c.areaOf(c.cell)) !== null),
          counting(terraceBelowEmpty),
        ),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Carmela",
      pronoun: "sie",
      clue: {
        text: "Sie war südlich von Florencia, neben einem Reisstapel.",
        ...all(beside("riceStack"), about(["F"], southOfFlorencia)),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dakila",
      pronoun: "er",
      clue: {
        text: "Er war nicht in einer Ecke.",
        ...own((c) => !inACorner(c)),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Estrella",
      pronoun: "sie",
      clue: {
        text: "Sie war im selben Bereich wie Florencia, südwestlich von ihr.",
        ...about(["F"], southwestOfFlorencia),
      },
      colour: "#6b21a8",
      face: "\u{1F467}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Florencia",
      pronoun: "sie",
      clue: { text: "Sie war in Spalte 5.", ...column(FLORENCIA_COLUMN) },
      colour: "#7f1d1d",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Gabriel",
      pronoun: "er",
      clue: {
        text: "Er war allein auf Terrasse 3.",
        ...all(inArea("3"), counting(aloneOnTerraceThree)),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hernando",
      pronoun: "er",
      clue: {
        text: "Er war genau eine Zeile südlich von Bayani, aber nicht im selben Bereich.",
        ...about(["B"], rowBelowBayani),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Virgilio",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FB}",
    },
  ],
  hints: [
    {
      text: "Die Terrasse mit der um eins niedrigeren Nummer als Bayanis ist leer, und Hernando ist eine Zeile südlich von Bayani (aber nicht im selben Bereich). Hernandos Terrasse hat also eine um zwei niedrigere Nummer als Bayanis, und die Terrasse dazwischen ist leer. Diese drei aufeinanderfolgenden Terrassen können nicht ganz zwischen Terrasse 1 und Terrasse 5 liegen, denn Gabriel ist allein auf Terrasse 3 - sie kann nicht leer sein, und Bayani und Hernando können nicht auf ihr sein. Bayani kann also nur auf Terrasse 6 oder 7 sein (mit Hernando auf Terrasse 4 oder 5), und Terrasse 6 ist entweder leer, oder Bayani ist auf ihr.",
    },
    {
      text: "Florencia ist in C5, im selben Bereich wie Estrella, die südwestlich von ihr ist. Florencia und Estrella können nicht auf Terrasse 7 in R1-R2 sein, denn Amihan im Lager braucht ebenfalls R1 oder R2. Beide passen auch nicht auf Terrasse 6 (die ist laut Schritt 1 leer, oder Bayani ist dort). Auf Terrasse 5 kann Estrella nicht südwestlich von Florencia sein, ebenso auf Terrasse 3 (wo außerdem Gabriel ist). Auf Terrasse 2 ist C5 versperrt, also kann Florencia nicht dort sein. Carmela ist südlich von Florencia, also können Estrella und Florencia nicht auf Terrasse 1 sein, sonst bliebe für Carmela kein Feld. Das isoliert Florencia in C5 im einzig möglichen Bereich, Terrasse 4, und damit Estrella. Das isoliert Amihan im Lager.",
      place: {
        F: { row: 4, col: 4 },
        E: { row: 5, col: 1 },
        A: { row: 1, col: 0 },
      },
    },
    {
      text: "Da Terrasse 4 voll ist, muss Bayani auf Terrasse 7 sein, aber nicht in R1 (denn Hernando, eine Zeile südlich von Bayani, ist in einem anderen Bereich). Das isoliert Bayani in R3 C8 und setzt Hernando in R4 auf Terrasse 5. Terrasse 6 ist leer.",
      place: { B: { row: 2, col: 7 } },
    },
    {
      text: "Das isoliert Gabriel auf dem letzten Feld von Terrasse 3, das Carmela auf dem letzten freien Feld neben einem Reisstapel isoliert, und das wiederum Hernando in R4. Jemand muss auf dem letzten Feld in R1 sein, R1 C4 - weil das eine Ecke ist, kann Dakila nicht dort sein und muss auf dem letzten freien Feld sein, R8 C3. Das isoliert Virgilio, allein auf Terrasse 7 mit Bayani. Bayani ist der Mörder!",
      place: {
        G: { row: 6, col: 8 },
        C: { row: 8, col: 6 },
        H: { row: 3, col: 5 },
        D: { row: 7, col: 2 },
        V: { row: 0, col: 3 },
      },
    },
  ],
  prune: stillPossible,
  solution: {
    A: { row: 1, col: 0 },
    B: { row: 2, col: 7 },
    C: { row: 8, col: 6 },
    D: { row: 7, col: 2 },
    E: { row: 5, col: 1 },
    F: { row: 4, col: 4 },
    G: { row: 6, col: 8 },
    H: { row: 3, col: 5 },
    V: { row: 0, col: 3 },
  },
};
