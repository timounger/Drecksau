/**
 * Der Basar: a books stall, a clothes stall, an electronics stall, a spices
 * stall and the main area of a market between them - and a murdered
 * customer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 35-36.png`
 * (top case, English edition - the solver proves the solution is the only
 * one). The puzzle page itself is missing, so the case is rebuilt from the
 * solution sheet.
 *
 * Read from the book: the nine by nine map with its five areas and the
 * things on it, the solution, the murderer's name (Amani) and the step by
 * step solution that the hints follow.
 *
 * The map: every stall has an L-shaped counter, drawn as a table, that cannot
 * be stood on (the books on it, the clothes rail, the phones, the spices); so
 * can the shelves and the baskets. The orange rugs can be stood on - the
 * steps put Driss "on the carpet in R2 C3". The rug in the books stall is
 * modelled as one L-shaped rug over R1 C3, R2 C2 and R2 C3.
 *
 * Reconstructed from the solution steps:
 * - the general clue "Keine Frau war im Hauptbereich." ("C is in C1, but not
 *   in the Main Area, per the general clue"; the women are A, B, C, E and H);
 * - Amani: beside a basket; Basma: alone with a man ("In which stall can B
 *   be alone with a man?"); Chadia: in C1; Driss: on a rug ("isolates D on
 *   the carpet") and north of Farid ("since D is north of him"); Esra:
 *   north of Basma; Farid: not on a rug ("F is on a non-carpet square");
 *   Ghali: neither beside a table nor beside a basket ("the last square not
 *   beside a table or a basket"); Hanane: in the clothes stall.
 *
 * Invented: every name except Amani (placeholders with the book's initials,
 * pronouns as the steps give them; Ghali and the victim Nour have none in
 * the steps), the story, the German names of the areas and things, and that
 * the book's "north of" is any row further north. The country of the bazaar
 * is not on the sheet.
 * - Esra is a woman: step 2 takes the people in R1-R3 to be "E, B, and the
 *   man in the Books Stall with B", so E cannot be that man; as a man she
 *   would leave two more solutions.
 * - Farid's second sentence ("Er war nördlich von Ghali.") is an extra clue,
 *   not in the steps: without it Farid could also stand in R9 C7 at the
 *   spices stall, with Nour alone with Chadia in R5 C4. Step 4 of the book
 *   ("This isolates F in R5 C4") rules that square out without saying why,
 *   so something on the missing page must - a hidden rug under the victim's
 *   pawn in R9 C7 would do it as well.
 */
import {
  about,
  all,
  beside,
  column,
  counting,
  inArea,
  not,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The key of the main area. */
const MAIN_AREA = "m";

/** Whether the suspect stood north of a person - in any row further up. */
function northOf(id: string): (c: Context) => boolean {
  return (c) => {
    const other = c.cellOf(id);
    return other !== undefined && c.cell.row < other.row;
  };
}

/** Whether Basma was alone in her area with exactly one man. */
function aloneWithAMan(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && c.has(others[0], "man");
}

/** Whether the suspect stood beside neither a table nor a basket. */
function besideNoTableNorBasket(c: Context): boolean {
  return !c.beside(c.cell, "table") && !c.beside(c.cell, "basket");
}

/** The case. */
export const THE_BAZAAR: Level = {
  id: "the-bazaar",
  name: "Der Basar",
  series: { book: "worldTravel", number: 35 },
  story:
    "Zwischen Gewürzen, Büchern und Stoffen wird gefeilscht - bis einer nicht mehr mitbietet.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "b",
      name: "Bücherstand",
      at: "am Bücherstand",
      ground: "floor",
      tint: "#8fb5a8",
      label: { row: 2, col: 1 },
    },
    {
      key: "k",
      name: "Kleiderstand",
      at: "am Kleiderstand",
      ground: "floor",
      tint: "#8ea2c4",
      label: { row: 3, col: 6 },
    },
    {
      key: "m",
      name: "Hauptbereich",
      at: "im Hauptbereich",
      ground: "stone",
      tint: "#ead9bb",
      label: { row: 6, col: 4 },
    },
    {
      key: "e",
      name: "Elektronikstand",
      at: "am Elektronikstand",
      ground: "floor",
      tint: "#dfbf88",
      label: { row: 8, col: 0 },
    },
    {
      key: "s",
      name: "Gewürzstand",
      at: "am Gewürzstand",
      ground: "floor",
      tint: "#d99a9e",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "bbbbkkkkk",
    "bbbbmmkkk",
    "mbbbmmkkk",
    "mmmmmmkkk",
    "eeeemmmss",
    "eeeemmmss",
    "eeemmmmss",
    "eeemmssss",
    "eeemmssss",
  ],
  thingMap: [
    "s.rt..s.s",
    "srrt..trr",
    "..tt..trr",
    "......tt.",
    "srr..kr..",
    "..tt..r.k",
    "..tk..k..",
    "..tr.tt.k",
    "s..rkt...",
  ],
  things: {
    k: "basket",
    r: "rug",
    s: "shelf",
    t: "table",
  },
  // The L-shaped counters of the four stalls and the rug of the books stall.
  shapes: [
    [
      { row: 0, col: 3 },
      { row: 1, col: 3 },
      { row: 2, col: 3 },
      { row: 2, col: 2 },
    ],
    [
      { row: 1, col: 6 },
      { row: 2, col: 6 },
      { row: 3, col: 6 },
      { row: 3, col: 7 },
    ],
    [
      { row: 5, col: 2 },
      { row: 5, col: 3 },
      { row: 6, col: 2 },
      { row: 7, col: 2 },
    ],
    [
      { row: 7, col: 5 },
      { row: 7, col: 6 },
      { row: 8, col: 5 },
    ],
    [
      { row: 0, col: 2 },
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ],
  ],
  pieces: [
    { at: { row: 1, col: 7 }, rows: 2, cols: 2 },
    { at: { row: 4, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 6 }, rows: 2, cols: 1 },
    { at: { row: 7, col: 3 }, rows: 2, cols: 1 },
  ],
  suspects: [
    {
      id: "A",
      name: "Amani",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Korb.", ...beside("basket") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Basma",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit einem Mann.",
        ...counting(aloneWithAMan),
      },
      colour: "#15803d",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chadia",
      pronoun: "sie",
      clue: { text: "Sie war in Spalte 1.", ...column(1) },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Driss",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Teppich, nördlich von Farid.",
        ...all(on("rug"), about(["F"], northOf("F"))),
      },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Esra",
      pronoun: "sie",
      clue: {
        text: "Sie war nördlich von Basma.",
        ...about(["B"], northOf("B")),
      },
      colour: "#6b21a8",
      face: "\u{1F9D5}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Farid",
      pronoun: "er",
      clue: {
        text: "Er war nicht auf einem Teppich. Er war nördlich von Ghali.",
        ...all(not(on("rug")), about(["G"], northOf("G"))),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Ghali",
      pronoun: "er",
      clue: {
        text: "Er war weder neben einem Tisch noch neben einem Korb.",
        unary: besideNoTableNorBasket,
      },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hanane",
      pronoun: "sie",
      clue: { text: "Sie war am Kleiderstand.", ...inArea("k") },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Nour",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F467}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Keine Frau war im Hauptbereich.",
      unary: (suspect, c) =>
        suspect.pronoun !== "sie" || c.areaOf(c.cell) !== MAIN_AREA,
    },
  ],
  hints: [
    {
      text: "An welchem Stand kann Basma allein mit einem Mann sein? Sehen wir uns die anderen Frauen an: Hanane ist am Kleiderstand. Chadia ist in C1, laut der allgemeinen Regel aber nicht im Hauptbereich - sie muss am Elektronikstand sein. Amani ist neben einem Korb, aber ebenfalls nicht im Hauptbereich - sie muss am Gewürzstand sein. Basma kann also nur am Bücherstand sein. Sie und der Mann, mit dem sie allein ist, belegen C2 und C3 in irgendeiner Reihenfolge; der Rest von C2 und C3 ist gesperrt.",
    },
    {
      text: "Esra ist nördlich von Basma. Die drei Personen in R1, R2 und R3 müssen also Esra, Basma und der Mann am Bücherstand sein. Keiner von ihnen ist im Hauptbereich, also sind alle Felder des Hauptbereichs in diesen Reihen gesperrt. Hanane am Kleiderstand kann nur in R4 C9 sein.",
      place: { H: { row: 3, col: 8 } },
    },
    {
      text: "Amani, neben einem Korb, muss jetzt in C8 sein (in R6 oder R8). Das setzt Esra in R1 am Kleiderstand und isoliert Ghali auf dem letzten Feld, das weder neben einem Tisch noch neben einem Korb liegt: R6 C5. Das isoliert Esra und Amani, dann Chadia, und setzt das Paar am Bücherstand auf R2 C3 und R3 C2.",
      place: {
        G: { row: 5, col: 4 },
        E: { row: 0, col: 5 },
        A: { row: 7, col: 7 },
        C: { row: 6, col: 0 },
      },
    },
    {
      text: "Farid steht auf keinem Teppich, kann aber nicht in R3 C2 sein: Driss ist nördlich von ihm, und dann bliebe kein Platz für Basma. In R9 C7 kann er auch nicht sein, denn er ist nördlich von Ghali. Das isoliert Farid in R5 C4, was Driss auf dem Teppich in R2 C3 und Basma in R3 C2 isoliert.",
      place: {
        F: { row: 4, col: 3 },
        D: { row: 1, col: 2 },
        B: { row: 2, col: 1 },
      },
    },
    {
      text: "Damit bleibt für Nour nur das letzte freie Feld: allein am Gewürzstand mit Amani. Amani ist die Mörderin!",
      place: { V: { row: 8, col: 6 } },
    },
  ],
  solution: {
    A: { row: 7, col: 7 },
    B: { row: 2, col: 1 },
    C: { row: 6, col: 0 },
    D: { row: 1, col: 2 },
    E: { row: 0, col: 5 },
    F: { row: 4, col: 3 },
    G: { row: 5, col: 4 },
    H: { row: 3, col: 8 },
    V: { row: 8, col: 6 },
  },
};
