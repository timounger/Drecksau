/**
 * Die Gondelfahrt: an alley, a piazza, a glass workshop, two canals with
 * their gondolas, two bridges, the walkway along the water, an apartment and
 * a restaurant in Venice - and a murdered woman on the piazza.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 71.png`
 * (English edition, "Gondola Ride"). No page of the puzzle itself is at
 * hand, so the case is rebuilt from the solution sheet - the solver proves
 * the book's solution is the only one.
 *
 * Read from the book: the map (ten rows by twelve columns), every object on
 * it, the solution, the culprit's name, Antonella, and who is a man (B, D, F,
 * H, I - "B as the only man who can possibly be on a carpet") or a woman (A,
 * C, E, G, V).
 *
 * Reconstructed from the solution steps: Davide and Helmut on gondolas,
 * Davide west and Helmut east of the victim; Fabio on Bridge A or Bridge B
 * with a woman; Chiara alone with a man on a carpet; Bruno's clue that Chiara
 * was the only woman on a chair; Giulia on the walkway, east of Antonella;
 * Antonella between the two empty columns; Elena beside flowers; Ivo beside
 * a shelf. The letter printed in step 7 ("isolates B in the last square
 * beside flowers, then F") must be E: B is placed in step 4 already, and E
 * beside flowers is named in step 6 - the hints follow that reading.
 *
 * Invented: every name but Antonella (Italian placeholders with the right
 * initial and gender; Helmut is a tourist, since Italian names with H are
 * rare), the German wording of all clues, the title's translation and the
 * story. The gondolas lie over three fields each and can be stood on, as can
 * the canals' water around them, the chairs and the carpets (a ground; the
 * restaurant's carpet is read as an L over R8 C11, R8 C12 and R9 C11, with
 * the chair at R10 C11 below it, as the steps require; the Piazza's carpet
 * runs along R4 C2-C4 and turns up round the corner to R3 C2, under
 * Antonella); the shelves,
 * the tables, the flowers and the statue under the flower pot at R2-R3 C3
 * cannot.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** Whether nobody stood in this column, counted from nought. */
function emptyColumn(c: Context, col: number): boolean {
  return (
    col >= 0 &&
    col < c.cols &&
    c.people().every((id) => (c.cellOf(id) as Cell).col !== col)
  );
}

/** Whether the columns on both sides of the suspect were empty. */
function betweenEmptyColumns(c: Context): boolean {
  return emptyColumn(c, c.cell.col - 1) && emptyColumn(c, c.cell.col + 1);
}

/** Whether Chiara sat on a chair and no other woman did. */
function chiaraOnlyWomanOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => c.has(id, "woman"))
    .every((id) => c.is(c.cellOf(id) as Cell, "chair") === (id === "C"));
}

/** Whether the suspect was alone in the area with a man on a carpet. */
function aloneWithAManOnACarpet(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return (
    others.length === 1 &&
    others.every(
      (id) => c.has(id, "man") && c.groundAt(c.cellOf(id) as Cell) === "carpet",
    )
  );
}

/** Whether another woman stood in the suspect's area. */
function withAWoman(c: Context): boolean {
  return c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .some((id) => id !== c.self && c.has(id, "woman"));
}

/** Whether the suspect stood west of the victim. */
function westOfValentina(c: Context): boolean {
  const valentina = c.cellOf("V");
  return valentina !== undefined && c.cell.col < valentina.col;
}

/** Whether the suspect stood east of the victim. */
function eastOfValentina(c: Context): boolean {
  const valentina = c.cellOf("V");
  return valentina !== undefined && c.cell.col > valentina.col;
}

/** Whether the suspect stood east of Antonella. */
function eastOfAntonella(c: Context): boolean {
  const antonella = c.cellOf("A");
  return antonella !== undefined && c.cell.col > antonella.col;
}

/**
 * For the solver only: whether the people placed so far can still fit the
 * clues that need everybody - no woman but Chiara on a chair and Chiara on
 * one, at most one other in Chiara's area and only a man on a carpet, the
 * columns beside Antonella empty, and at most one other with Valentina.
 */
function stillPossible(c: Context): boolean {
  const placed = c.people();
  const at = (id: string): Cell => c.cellOf(id) as Cell;
  const chiara = c.cellOf("C");
  const antonella = c.cellOf("A");
  const valentina = c.cellOf("V");
  const others = (cell: Cell, self: string): readonly string[] =>
    c.peopleIn(c.areaOf(cell) ?? "").filter((id) => id !== self);
  const chairsRight = placed
    .filter((id) => c.has(id, "woman"))
    .every((id) => c.is(at(id), "chair") === (id === "C"));
  const chiaraRight =
    chiara === undefined ||
    (others(chiara, "C").length <= 1 &&
      others(chiara, "C").every(
        (id) => c.has(id, "man") && c.groundAt(at(id)) === "carpet",
      ));
  const antonellaRight =
    antonella === undefined ||
    (antonella.col > 0 &&
      antonella.col < c.cols - 1 &&
      placed.every((id) => Math.abs(at(id).col - antonella.col) !== 1));
  const valentinaRight =
    valentina === undefined || others(valentina, "V").length <= 1;
  return (
    chairsRight &&
    chiaraRight &&
    antonellaRight &&
    valentinaRight &&
    everyRowStillFilled(c)
  );
}

/**
 * For the solver only: whether a field could still suit Antonella, Chiara or
 * Valentina, given who already stands in its area - Antonella between two
 * free columns, Chiara with at most one other there, a man on a carpet, and
 * Valentina with at most one other. Once only Chiara and Valentina are left,
 * neither can join the other, so each needs exactly that one other already.
 */
function ownCheck(
  c: Context,
  id: string,
  cell: Cell,
  company: readonly string[],
  lastTwo: boolean,
): boolean {
  const columnFree = (col: number): boolean =>
    col >= 0 &&
    col < c.cols &&
    c.people().every((other) => (c.cellOf(other) as Cell).col !== col);
  const west = (other: string): boolean => {
    const there = c.cellOf(other);
    return there === undefined || cell.col < there.col;
  };
  const east = (other: string): boolean => {
    const there = c.cellOf(other);
    return there === undefined || cell.col > there.col;
  };
  const manLeft = (): boolean =>
    c.level.suspects.some(
      (one) => one.pronoun === "er" && c.cellOf(one.id) === undefined,
    );
  const carpetLeft = (): boolean =>
    c.cellsOf(c.areaOf(cell) ?? "").some(
      (there) =>
        there.row !== cell.row &&
        there.col !== cell.col &&
        c.groundAt(there) === "carpet" &&
        c.standable(there) &&
        c.people().every((other) => {
          const at = c.cellOf(other) as Cell;
          return at.row !== there.row && at.col !== there.col;
        }),
    );
  const chiaraFits = (): boolean =>
    company.length <= 1 &&
    (company.length === 1 || (!lastTwo && manLeft() && carpetLeft())) &&
    company.every(
      (other) =>
        c.has(other, "man") && c.groundAt(c.cellOf(other) as Cell) === "carpet",
    );
  const valentinaFits = (): boolean =>
    company.length <= 1 &&
    (!lastTwo || company.length === 1) &&
    east("D") &&
    west("H");
  const checks: Readonly<Record<string, () => boolean>> = {
    A: () => columnFree(cell.col - 1) && columnFree(cell.col + 1) && west("G"),
    C: chiaraFits,
    V: valentinaFits,
  };
  return checks[id]?.() ?? true;
}

/**
 * For the solver only: whether every free row can still be filled, and
 * everybody not yet placed still has a field - standable, in a free row and
 * column, fitting their own field's clue, on a chair for Chiara and off the
 * chairs for every other woman (Bruno's clue), and not beside Antonella.
 */
function everyRowStillFilled(c: Context): boolean {
  const taken = c.people().map((id) => c.cellOf(id) as Cell);
  const antonella = c.cellOf("A");
  const fields = Array.from({ length: c.rows * c.cols }, (_, at) => ({
    row: Math.floor(at / c.cols),
    col: at % c.cols,
  })).filter(
    (cell) =>
      c.inside(cell) &&
      c.standable(cell) &&
      taken.every(
        (there) => there.row !== cell.row && there.col !== cell.col,
      ) &&
      (antonella === undefined || Math.abs(cell.col - antonella.col) !== 1),
  );
  const unplaced = c.level.suspects.filter(
    (one) => c.cellOf(one.id) === undefined,
  );
  const lastTwo = unplaced.every((one) => one.id === "C" || one.id === "V");
  const company = (cell: Cell): readonly string[] =>
    c.peopleIn(c.areaOf(cell) ?? "");
  const fitting = unplaced.map((one) =>
    fields.filter((cell) => {
      const unary = one.clue.unary;
      const chair = c.is(cell, "chair");
      return (
        (unary === undefined || unary({ ...c, self: one.id, cell })) &&
        (one.id === "C" ? chair : one.pronoun === "er" || !chair) &&
        ownCheck(c, one.id, cell, company(cell), lastTwo)
      );
    }),
  );
  const freeRows = Array.from({ length: c.rows }, (_, row) => row).filter(
    (row) => taken.every((there) => there.row !== row),
  );
  return (
    fitting.every((cells) => cells.length > 0) &&
    freeRows.every((row) =>
      fitting.some((cells) => cells.some((cell) => cell.row === row)),
    )
  );
}

/** The case. */
export const GONDOLA_RIDE: Level = {
  id: "gondola-ride",
  name: "Die Gondelfahrt",
  series: { book: "worldTravel", number: 71 },
  story:
    "Zwischen Kanälen und Brücken bleibt in Venedig kaum ein Geheimnis verborgen - fast keins.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "Y",
      name: "Gasse",
      at: "in der Gasse",
      ground: "stone",
      tint: "#f0dcc4",
      label: { row: 0, col: 5 },
    },
    {
      key: "P",
      name: "Piazza",
      at: "auf der Piazza",
      ground: "stone",
      tint: "#f3e6ea",
      label: { row: 3, col: 1 },
    },
    {
      key: "O",
      name: "Glasbläserei",
      at: "in der Glasbläserei",
      ground: "floor",
      tint: "#f1dfe3",
      label: { row: 2, col: 8 },
      labelOverhang: true,
    },
    {
      key: "A",
      name: "Brücke A",
      at: "auf Brücke A",
      ground: "stone",
      tint: "#dcbcc0",
      label: { row: 6, col: 0 },
    },
    {
      key: "B",
      name: "Brücke B",
      at: "auf Brücke B",
      ground: "stone",
      tint: "#dcbcc0",
      label: { row: 5, col: 6 },
    },
    {
      key: "K",
      name: "Kanal A",
      at: "im Kanal A",
      ground: "water",
      tint: "#9fb2dc",
      label: { row: 6, col: 4 },
    },
    {
      key: "L",
      name: "Kanal B",
      at: "im Kanal B",
      ground: "water",
      tint: "#9fb2dc",
      label: { row: 5, col: 10 },
    },
    {
      key: "W",
      name: "Uferweg",
      at: "auf dem Uferweg",
      ground: "stone",
      tint: "#f0dcc4",
      label: { row: 8, col: 5 },
    },
    {
      key: "T",
      name: "Wohnung",
      at: "in der Wohnung",
      ground: "floor",
      tint: "#d9c0c6",
      label: { row: 9, col: 0 },
    },
    {
      key: "R",
      name: "Restaurant",
      at: "im Restaurant",
      ground: "floor",
      tint: "#d8bcc6",
      label: { row: 9, col: 8 },
    },
  ],
  areaMap: [
    "YYYYYYYYYOOO",
    "YPPPPPPPOOOO",
    "YPPPPPPPOOOO",
    "YPPPPKBBLLLL",
    "AAKKKKBBLLLL",
    "AAKKKKBBLLLL",
    "AAKKKKWWRRRR",
    "WWWWWWWRRRRR",
    "WWWTTWWRRRRR",
    "TTTTTTRRRRRR",
  ],
  groundMap: [
    "sssssssssfff",
    "sssssssscfff",
    "sscsssssccff",
    "scccswsswwww",
    "sswwwwsswwww",
    "sswwwwsswwww",
    "sswwwwssffff",
    "sssccssfffcc",
    "sssffssfffcf",
    "fccfffffffff",
  ],
  grounds: { c: "carpet", f: "floor", s: "stone", w: "water" },
  thingMap: [
    "..........s.",
    ".cfc.....bb.",
    "..u..f.....s",
    "....f....ggg",
    "...ggg......",
    ".......fggg.",
    "..ggg....bcf",
    ".........c..",
    "fc.fc..cb..c",
    "...cb.....cb",
  ],
  things: {
    b: "table",
    c: "chair",
    f: "flowers",
    g: "gondola",
    s: "shelf",
    u: "statue",
  },
  extraThings: {
    gondola: {
      name: "Gondel",
      emoji: "\u{1F6F6}",
      standable: true,
      kinds: ["boat"],
    },
  },
  pieces: [
    { at: { row: 1, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 9 }, rows: 1, cols: 3 },
    { at: { row: 4, col: 3 }, rows: 1, cols: 3 },
    { at: { row: 5, col: 8 }, rows: 1, cols: 3 },
    { at: { row: 6, col: 2 }, rows: 1, cols: 3 },
  ],
  carpets: [
    [
      { row: 1, col: 8 },
      { row: 2, col: 8 },
      { row: 2, col: 9 },
    ],
    [
      { row: 2, col: 1 },
      { row: 3, col: 1 },
      { row: 3, col: 2 },
      { row: 3, col: 3 },
    ],
    [
      { row: 7, col: 3 },
      { row: 7, col: 4 },
    ],
    [
      { row: 9, col: 1 },
      { row: 9, col: 2 },
    ],
    [
      { row: 7, col: 10 },
      { row: 7, col: 11 },
      { row: 8, col: 10 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Antonella",
      pronoun: "sie",
      clue: {
        text: "Die Spalten direkt links und rechts von ihr waren beide leer.",
        ...counting(betweenEmptyColumns),
      },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bruno",
      pronoun: "er",
      clue: {
        text: "Chiara war die einzige Frau, die auf einem Stuhl saß.",
        ...counting(chiaraOnlyWomanOnAChair),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chiara",
      pronoun: "sie",
      clue: {
        text: "Sie war allein mit einem Mann, der auf einem Teppich stand.",
        ...counting(aloneWithAManOnACarpet),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Davide",
      pronoun: "er",
      clue: {
        text: "Er war auf einer Gondel, westlich von Valentina.",
        ...all(on("gondola"), about(["V"], westOfValentina)),
      },
      colour: "#4f6bd8",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Elena",
      pronoun: "sie",
      clue: { text: "Sie war neben Blumen.", ...beside("flowers") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Fabio",
      pronoun: "er",
      clue: {
        text: "Er war mit einer Frau auf Brücke A oder auf Brücke B.",
        ...all(inArea("A", "B"), counting(withAWoman)),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Giulia",
      pronoun: "sie",
      clue: {
        text: "Sie war auf dem Uferweg, östlich von Antonella.",
        ...all(inArea("W"), about(["A"], eastOfAntonella)),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Helmut",
      pronoun: "er",
      clue: {
        text: "Er war auf einer Gondel, östlich von Valentina.",
        ...all(on("gondola"), about(["V"], eastOfValentina)),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "I",
      name: "Ivo",
      pronoun: "er",
      clue: { text: "Er war neben einem Regal.", ...beside("shelf") },
      colour: "#7c8a5a",
      face: "\u{1F474}\u{1F3FB}",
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
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
  ],
  prune: stillPossible,
  hints: [
    {
      text: "Davide und Helmut sind auf Gondeln; Fabio und die Frau bei ihm sind auf Brücke A oder Brücke B. Die Gondeln und die beiden Brücken liegen alle in R4 bis R7, also sind diese vier Personen alle, die in diesen Reihen stehen. Sperre alle Felder in R4 bis R7, die nicht zu Brücke A, Brücke B oder einer Gondel gehören.",
    },
    {
      text: "Chiara ist mit einem Mann zusammen, der auf einem Teppich steht - wer kann das sein? Nicht Davide, Fabio oder Helmut, denn auf den Brücken und in den Kanälen gibt es keine Teppiche. Auch nicht Ivo, denn neben keinem Teppichfeld steht ein Regal. Bleibt nur Bruno als einziger Mann, der auf einem Teppich sein kann - Bruno und Chiara sind also zusammen. Laut Bruno sitzt Chiara auf einem Stuhl (und keine andere Frau).",
    },
    {
      text: "Giulia ist auf dem Uferweg, also passen Bruno und Chiara nicht in diesen Bereich. Können sie auf der Piazza oder in der Wohnung sein? Dazu überlegen wir zuerst, wo Antonella sein kann. Giulia ist auf dem Uferweg, also kann sie nicht weiter östlich als C7 sein (die Felder des Uferwegs in R7 sind gesperrt), und sie ist östlich von Antonella. Antonella liegt neben beiden leeren Spalten, kann also nicht weiter westlich als C2 sein. Damit muss Antonella in C2 bis C5 sein und Giulia in C4 bis C7.",
    },
    {
      text: "Wo können Bruno und Chiara sein? Auf der Piazza wäre Bruno in C2 und Chiara in C4; in der Wohnung wäre Bruno in C2 oder C3 und Chiara in C5. In beiden Fällen nähmen sie Antonella jeden Platz: Ist C2 oder C3 besetzt, kann Antonella weder in C2 noch in C3 sein (nicht in der besetzten Spalte und nicht direkt daneben); ebenso bei C4 oder C5. Antonella muss aber in C2 bis C5 sein, also sind Bruno und Chiara weder auf der Piazza noch in der Wohnung, sondern im einzigen anderen Bereich mit Stühlen und einem Teppich: im Restaurant. R8 und R9 können sie nicht beide belegen, sonst wäre Giulia auf dem Uferweg blockiert - einer von ihnen ist in R10. Das isoliert Chiara in R10 C11, dann Bruno auf dem Teppich in R8.",
      place: { C: { row: 9, col: 10 }, B: { row: 7, col: 11 } },
    },
    {
      text: "Das isoliert Ivo auf dem letzten Feld neben einem Regal. Damit bleiben in R4 nur zwei freie Felder, beide auf Brücke B - Fabio und die Frau bei ihm sind also auf Brücke B. Sperre Brücke A und die Felder in C7 und C8, die nicht zur Brücke gehören. Das isoliert Giulia in R9 C6 (laut Schritt 3 kann sie nur in C4 bis C7 sein).",
      place: { I: { row: 0, col: 9 }, G: { row: 8, col: 5 } },
    },
    {
      text: "Die letzten freien Felder in C1 liegen in der Gasse, und dort kann keiner der Übrigen sein (Antonella liegt zwischen zwei leeren Spalten; Davide und Helmut sind in den Kanälen; Elena ist neben Blumen; Fabio ist auf Brücke B; Valentina kann nicht in der Gasse sein, denn dort wäre sie allein, aber sie ist mit dem Mörder zusammen). C1 ist also leer, damit ist Antonella in C2 direkt neben dieser leeren Spalte, und C3 ist ebenfalls leer. Laut Bruno sitzt Antonella nicht auf einem Stuhl - das isoliert sie in R3 C2.",
      place: { A: { row: 2, col: 1 } },
    },
    {
      text: "Davide und Helmut können nicht beide im Kanal A sein, wo sie C4 und C5 belegen müssten, denn Valentina ist zwischen ihnen. Das isoliert Helmut (östlich von Valentina) auf dem letzten Feld im Kanal B, R6 C9. Das isoliert Elena auf dem letzten Feld neben Blumen, dann Fabio. Das isoliert Davide (westlich von Valentina) in R7 C4 und Valentina in R2 C5, allein auf der Piazza mit Antonella. Antonella ist die Mörderin!",
      place: {
        H: { row: 5, col: 8 },
        E: { row: 4, col: 7 },
        F: { row: 3, col: 6 },
        D: { row: 6, col: 3 },
        V: { row: 1, col: 4 },
      },
    },
  ],
  solution: {
    A: { row: 2, col: 1 },
    B: { row: 7, col: 11 },
    C: { row: 9, col: 10 },
    D: { row: 6, col: 3 },
    E: { row: 4, col: 7 },
    F: { row: 3, col: 6 },
    G: { row: 8, col: 5 },
    H: { row: 5, col: 8 },
    I: { row: 0, col: 9 },
    V: { row: 1, col: 4 },
  },
};
