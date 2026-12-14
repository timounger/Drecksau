/**
 * Die Villa des Emirs: a courtyard with a lawn and a swimming pool, a garage,
 * a guest bedroom, a kitchen, a dining room, a majlis, a bathroom and the
 * main bedroom of a villa in Jeddah, Saudi Arabia - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/37. Die Villa des Emirs.png`,
 * German edition, cut off; solution sheet `Lösungen 1-80/Lösungen 37-38.png`
 * in the book folder, top case, English edition - the solver proves the
 * solution is the only one).
 *
 * Read from the book:
 * - the eleven by eleven map with its nine areas and the things on it, the
 *   solution and the step by step solution that the hints follow (solution
 *   sheet); the stamp "Dschidda, Saudi-Arabien" (puzzle page);
 * - the names Amira, Bandar, Dounia, Esma, Fariha (the murderer, from the
 *   sheet), Hamza and Inas, and the clues of Amira, Dounia, Esma, Hamza and
 *   Inas, word for word (puzzle page);
 * - Bandar's clue, of which "Er war im Innenhof, n... westlich von allen
 *   anderen in diesem Bereich" is legible - "nordwestlich", as the steps
 *   have it ("J is south of B", "B is northwest of A");
 * - the rule "Es waren genau fünf Personen im Innenhof." (its start is on
 *   the page, the rest is in the steps: "exactly five people are in the
 *   Courtyard").
 *
 * The map: the lawn is the green part of the courtyard. Chairs, beds, cars
 * and the rugs (the light mats: in the bathroom, beside the bed in the main
 * bedroom, in the majlis, in the dining room and in the kitchen) can be stood
 * on; tables, counters, the bathtub, shelves, palms and plants cannot. The
 * border between the garage and the courtyard below R3 C7-C8 is hidden under
 * a pawn and a palm; the cars are in the garage and Inas in R4 C7 is in the
 * courtyard, as the steps say.
 *
 * Reconstructed from the solution steps (the cards are cut off):
 * - Chalid: the only person on a chair ("E isn't in a chair, per C's clue",
 *   "Block all chairs in the Courtyard, per C's clue");
 * - Fariha: on a bed ("isolates F on the last bed square");
 * - Ghazi: in a car ("isolates G in the last car square");
 * - Jamal: six columns west of Hamza ("H ... is six columns east of J";
 *   the card shows "Er w... sech... westl... Ham...").
 *
 * Invented: the names Chalid, Ghazi, Jamal and the victim Yusuf
 * (placeholders with the book's initials; the card of J starts with "Er"),
 * their and the victim's pronouns, the story (the subtitle is cut off after
 * "Der oder die Täter*in ist be... / Auf dem Weg zum Opfer hat..."), and the
 * German names of the areas and things not legible on the page. "The area
 * directly north of him" is read as the first other area straight north of
 * Hamza's field.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  onGround,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The key of the courtyard. */
const COURTYARD = "I";

/** How many people were in the courtyard. */
const IN_COURTYARD = 5;

/** How many columns Jamal stood west of Hamza. */
const COLUMNS_WEST = 6;

/**
 * Whether the suspect stood in the courtyard with everybody else there
 * strictly to one side: north-west (sign -1) or south-east (sign 1).
 */
function cornerOfCourtyard(sign: number): (c: Context) => boolean {
  return (c) =>
    c.areaOf(c.cell) === COURTYARD &&
    c
      .peopleIn(COURTYARD)
      .filter((id) => id !== c.self)
      .every((id) => {
        const other = c.cellOf(id);
        return (
          other !== undefined &&
          sign * (c.cell.row - other.row) > 0 &&
          sign * (c.cell.col - other.col) > 0
        );
      });
}

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "chair");
    });
}

/** Whether the suspect was alone in the area. */
function alone(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** The first other area straight north of the suspect's field, or null. */
function areaNorthOf(c: Context): string | null {
  const own = c.areaOf(c.cell);
  let row = c.cell.row - 1;
  while (row >= 0 && c.areaOf({ row, col: c.cell.col }) === own) {
    row -= 1;
  }
  return row >= 0 ? c.areaOf({ row, col: c.cell.col }) : null;
}

/** Whether the area directly north of Hamza was empty. */
function emptyNorth(c: Context): boolean {
  const north = areaNorthOf(c);
  return north !== null && c.peopleIn(north).length === 0;
}

/** Whether Jamal stood six columns west of Hamza. */
function westOfHamza(c: Context): boolean {
  const hamza = c.cellOf("H");
  return hamza !== undefined && hamza.col - c.cell.col === COLUMNS_WEST;
}

/**
 * For the solver: whether a partial placement can still be finished - at
 * most five in the courtyard, at most one on a chair, nobody with Esma or
 * north of Hamza, and Bandar and Dounia in their corners of the courtyard.
 */
function canFinish(c: Context): boolean {
  const seated = c
    .people()
    .filter((id) => c.is(c.cellOf(id) ?? c.cell, "chair")).length;
  const esma = c.cellOf("E");
  const hamza = c.cellOf("H");
  const corners = (["B", "D"] as const).every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined ||
      cornerOfCourtyard(id === "B" ? -1 : 1)({ ...c, self: id, cell: there })
    );
  });
  return (
    c.peopleIn(COURTYARD).length <= IN_COURTYARD &&
    seated <= 1 &&
    (esma === undefined || alone({ ...c, self: "E", cell: esma })) &&
    (hamza === undefined || emptyNorth({ ...c, self: "H", cell: hamza })) &&
    corners
  );
}

/** The case. */
export const THE_EMIRS_VILLA: Level = {
  id: "the-emirs-villa",
  name: "Die Villa des Emirs",
  series: { book: "worldTravel", number: 37 },
  story:
    "Im Innenhof plätschert der Pool, im Majlis wird Tee serviert - und im Schlafzimmer liegt ein Toter.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "I",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "stone",
      tint: "#e9ecee",
      label: { row: 6, col: 4 },
    },
    {
      key: "P",
      name: "Schwimmbecken",
      at: "im Schwimmbecken",
      ground: "water",
      tint: "#a9cde8",
      label: { row: 3, col: 1 },
    },
    {
      key: "G",
      name: "Garage",
      at: "in der Garage",
      ground: "stone",
      tint: "#e4e6ea",
      label: { row: 1, col: 9 },
    },
    {
      key: "Q",
      name: "Gästezimmer",
      at: "im Gästezimmer",
      ground: "floor",
      tint: "#eceae4",
      label: { row: 4, col: 8 },
    },
    {
      key: "B",
      name: "Badezimmer",
      at: "im Badezimmer",
      ground: "floor",
      tint: "#e5e5e0",
      label: { row: 7, col: 0 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#ecebe6",
      label: { row: 7, col: 9 },
    },
    {
      key: "H",
      name: "Hauptschlafzimmer",
      at: "im Hauptschlafzimmer",
      ground: "floor",
      tint: "#e8e6e1",
      label: { row: 10, col: 0 },
    },
    {
      key: "M",
      name: "Majlis",
      at: "im Majlis",
      ground: "floor",
      tint: "#eeece8",
      label: { row: 10, col: 3 },
    },
    {
      key: "E",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#e6e4df",
      label: { row: 10, col: 8 },
    },
  ],
  areaMap: [
    "IIIIIIGGGGG",
    "IPIIIIGGGGG",
    "IPPIIIGGQQQ",
    "IPPPIIIIQQQ",
    "IIIIIIIIQQQ",
    "BBBIIIIIKKK",
    "BBBIIIIIKKK",
    "BBHMMMMKKKK",
    "HHHMMMMEEEE",
    "HHHMMMMEEEE",
    "HHHMMMMEEEE",
  ],
  groundMap: [
    "sssgggsssss",
    "swsgggsssss",
    "swwgggssfff",
    "swwwggggfff",
    "sssssssgfff",
    "fffgsssgfff",
    "fffgssssfff",
    "fffffffffff",
    "fffffffffff",
    "fffffffffff",
    "fffffffffff",
  ],
  grounds: { f: "floor", g: "grass", s: "stone", w: "water" },
  thingMap: [
    "........aa.",
    "..c.tp.aa..",
    "....c.aa.b.",
    "....c..ptbs",
    ".f.........",
    "tww.....ttr",
    "cwtp..fct.r",
    "rr..c......",
    ".br...crrc.",
    "sbrc.rrcttf",
    "....ccfscc.",
  ],
  things: {
    a: "car",
    b: "bed",
    c: "chair",
    f: "plant",
    p: "palm",
    r: "rug",
    s: "shelf",
    t: "table",
    w: "bathtub",
  },
  extraThings: {
    bathtub: { name: "Badewanne", emoji: "\u{1F6C1}", standable: false },
  },
  // The L-shaped bathtub and the L-shaped kitchen counter.
  shapes: [
    [
      { row: 5, col: 1 },
      { row: 5, col: 2 },
      { row: 6, col: 1 },
    ],
    [
      { row: 5, col: 8 },
      { row: 5, col: 9 },
      { row: 6, col: 8 },
    ],
  ],
  pieces: [
    { at: { row: 0, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 9 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 10 }, rows: 2, cols: 1 },
    { at: { row: 7, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 2 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 8 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Amira",
      pronoun: "sie",
      clue: { text: "Sie war auf dem Rasen.", ...onGround("grass") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bandar",
      pronoun: "er",
      clue: {
        text: "Er war im Innenhof, nordwestlich von allen anderen in diesem Bereich.",
        ...all(inArea(COURTYARD), counting(cornerOfCourtyard(-1))),
      },
      colour: "#15803d",
      face: "\u{1F473}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chalid",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#0e7490",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dounia",
      pronoun: "sie",
      clue: {
        text: "Sie war im Innenhof, südöstlich von allen anderen in diesem Bereich.",
        ...all(inArea(COURTYARD), counting(cornerOfCourtyard(1))),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Esma",
      pronoun: "sie",
      clue: {
        text: "Sie war allein im Esszimmer.",
        ...all(inArea("E"), counting(alone)),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Fariha",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Bett.", ...on("bed") },
      colour: "#7f1d1d",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Ghazi",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hamza",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Teppich. Der Bereich direkt nördlich von ihm war leer.",
        ...all(on("rug"), counting(emptyNorth)),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "I",
      name: "Inas",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Baum oder einer Topfpflanze.",
        ...beside("plant"),
      },
      colour: "#65a30d",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "J",
      name: "Jamal",
      pronoun: "er",
      clue: {
        text: "Er war sechs Spalten westlich von Hamza.",
        ...about(["H"], westOfHamza),
      },
      colour: "#a16207",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Yusuf",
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
      text: "Es waren genau fünf Personen im Innenhof.",
      check: (c: Context): boolean =>
        c.peopleIn(COURTYARD).length === IN_COURTYARD,
      prune: canFinish,
    },
  ],
  hints: [
    {
      text: "Hamza steht auf einem Teppich und ist sechs Spalten östlich von Jamal, also kann er weder im Badezimmer noch im Hauptschlafzimmer sein. Der Bereich direkt nördlich von ihm ist leer, also ist er nicht im Majlis, denn der Innenhof ist nicht leer. Esma ist allein im Esszimmer, also ist Hamza auch dort nicht. Er kann nur auf dem Teppich in der Küche sein. Der Rest von C11 und alle Felder im Gästezimmer sind gesperrt.",
    },
    {
      text: "Das setzt Jamal sechs Spalten westlich von Hamza, in C5.",
    },
    {
      text: "Laut Chalid sitzt Esma nicht auf einem Stuhl; das setzt sie auf den Teppich in R9, was Fariha auf dem letzten Bettfeld isoliert. Der Rest des Esszimmers ist gesperrt.",
      place: { F: { row: 9, col: 1 } },
    },
    {
      text: "Laut Chalid sitzen auch Inas und Jamal nicht auf einem Stuhl; das setzt beide in den Innenhof. (Das einzige andere Feld neben einer Pflanze und die anderen Felder in C5 haben alle Stühle.) Laut der allgemeinen Regel sind genau fünf Personen im Innenhof, und jetzt wissen wir, wer: Amira, Bandar, Dounia, Inas und Jamal. Alle anderen müssen in einem anderen Bereich sein. Laut Chalid sind alle Stühle im Innenhof gesperrt.",
    },
    {
      text: "Chalid muss in R7 C1 oder R11 C6 sein; die Kreuzungsfelder R7 C6 und R11 C1 sind gesperrt. Laut ihren Hinweisen ist Jamal südlich von Bandar und nördlich von Dounia; das isoliert Jamal in R5 C5. Das setzt Dounia südlich von Jamal in R6, was Hamza auf dem Küchenteppich isoliert, dann Chalid auf dem letzten Stuhl. Das isoliert Inas in R4 C7 (das letzte Feld, auf dem sie neben einem Baum oder einer Pflanze sein kann), dann Dounia in R6, dann Esma.",
      place: {
        J: { row: 4, col: 4 },
        H: { row: 6, col: 10 },
        C: { row: 10, col: 5 },
        I: { row: 3, col: 6 },
        D: { row: 5, col: 7 },
        E: { row: 8, col: 8 },
      },
    },
    {
      text: "Das isoliert Ghazi auf dem letzten Autofeld, was Amira und Bandar im Innenhof isoliert, so dass Bandar nordwestlich von Amira ist.",
      place: {
        G: { row: 0, col: 9 },
        A: { row: 2, col: 3 },
        B: { row: 1, col: 0 },
      },
    },
    {
      text: "Damit bleibt für Yusuf nur das letzte freie Feld: allein im Hauptschlafzimmer mit Fariha. Fariha ist die Mörderin!",
      place: { V: { row: 7, col: 2 } },
    },
  ],
  solution: {
    A: { row: 2, col: 3 },
    B: { row: 1, col: 0 },
    C: { row: 10, col: 5 },
    D: { row: 5, col: 7 },
    E: { row: 8, col: 8 },
    F: { row: 9, col: 1 },
    G: { row: 0, col: 9 },
    H: { row: 6, col: 10 },
    I: { row: 3, col: 6 },
    J: { row: 4, col: 4 },
    V: { row: 7, col: 2 },
  },
};
