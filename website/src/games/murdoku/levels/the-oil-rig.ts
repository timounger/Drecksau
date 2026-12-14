/**
 * Die Bohrinsel: the control room, the living quarters, the drilling floor,
 * the processing plant, the walkway, the helipad and the sea round an oil
 * rig - and a murder at the derrick.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 33-34.png`,
 * English solution sheet - the solver proves the solution is the only one).
 * There is no photo of the puzzle page. The victim is alone in the drilling
 * area with Charif, who killed him.
 *
 * Read from the book:
 * - The map, nine by nine, from the solved map on the solution sheet: the
 *   areas, the screens (taken as TVs, step 3: "two squares beside a TV"),
 *   the chairs, the oil puddles, the tanks, the crates and the derrick over
 *   four fields. The sea and the oil puddles can be stood on.
 * - The solution, the culprit (Charif) and the numbered solution steps.
 *
 * Reconstructed from the solution steps (the wording is invented, the
 * content is the book's):
 * - Adil was in the first column ("D can't be in C1, per A's clue", "A in the
 *   last C1 square").
 * - Bilal was north of the victim ("B is north of V").
 * - Charif was the only person on an oil puddle ("C is the only person on an
 *   oil puddle").
 * - Dounia was beside a TV ("Only two squares beside a TV remain ... this
 *   isolates D in R1 C4").
 * - Elias was beside a crate ("E in the last square beside a crate").
 * - Farida was beside a tank ("F in the last square beside a tank").
 * - Ghita was with somebody sitting on a chair ("G is with someone sitting in
 *   a chair").
 * - Hamza was on the walkway, south of Charif ("H is on the Walkway and south
 *   of C").
 *
 * Invented: every name but Charif (the murderer's name on the sheet), with
 * the right initial and a pronoun the steps do not contradict, and the faces;
 * the German title, area names and story; what some things are: the white
 * piece in the living quarters is taken as a bed and the grey one beside it as
 * a locker - nobody can stand on either.
 */
import {
  about,
  all,
  beside,
  column,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** Whether the suspect stood north of the victim. */
function northOfTheVictim(c: Context): boolean {
  const victimCell = c.cellOf("V");
  return victimCell !== undefined && c.cell.row < victimCell.row;
}

/** Whether the suspect stood south of Charif. */
function southOfCharif(c: Context): boolean {
  const charif = c.cellOf("C");
  return charif !== undefined && c.cell.row > charif.row;
}

/** Whether nobody but the suspect stood on an oil puddle. */
function onlyOneOnAPuddle(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => !c.is(c.cellOf(id) as Cell, "oilSlick"));
}

/** Whether somebody else in the suspect's area sat on a chair. */
function withSomebodyOnAChair(c: Context): boolean {
  return c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .some((id) => id !== c.self && c.is(c.cellOf(id) as Cell, "chair"));
}

/** The case. */
export const THE_OIL_RIG: Level = {
  id: "the-oil-rig",
  name: "Die Bohrinsel",
  series: { book: "worldTravel", number: 34 },
  story:
    "Mitten im Meer, weit weg vom Festland - und trotzdem ist einer nicht mehr wieder aufgetaucht.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "K",
      name: "Kontrollraum",
      at: "im Kontrollraum",
      ground: "floor",
      tint: "#d9b88f",
      label: { row: 1, col: 0 },
    },
    {
      key: "L",
      name: "Wohnquartier",
      at: "im Wohnquartier",
      ground: "floor",
      tint: "#e6ddd3",
      label: { row: 4, col: 0 },
    },
    {
      key: "D",
      name: "Bohrbereich",
      at: "im Bohrbereich",
      ground: "stone",
      label: { row: 5, col: 7 },
    },
    {
      key: "P",
      name: "Verarbeitung",
      at: "in der Verarbeitung",
      ground: "stone",
      tint: "#c9c3bb",
      label: { row: 6, col: 3 },
    },
    {
      key: "W",
      name: "Laufsteg",
      at: "auf dem Laufsteg",
      ground: "floor",
      tint: "#bfae96",
      label: { row: 7, col: 3 },
    },
    {
      key: "H",
      name: "Hubschrauberlandeplatz",
      at: "auf dem Hubschrauberlandeplatz",
      ground: "grass",
      tint: "#cfe3b8",
      label: { row: 8, col: 7 },
    },
    {
      key: "M",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      label: { row: 8, col: 2 },
    },
  ],
  areaMap: [
    "KKKKDDDDD",
    "KKKDDDDDD",
    "LLLDDDDDD",
    "LLLDDDDDD",
    "LLPPPPDDD",
    "MWPPPWDDD",
    "MWPPPWHHH",
    "MWWWWWHHH",
    "MMMMMMHHH",
  ],
  thingMap: [
    ".tt..dd..",
    "t.c.odd.o",
    "sb.....x.",
    ".c..x....",
    "t........",
    "..k.....x",
    "..ok.....",
    ".....o...",
    "........x",
  ],
  things: {
    b: "bunk",
    c: "chair",
    d: "derrick",
    k: "tank",
    o: "oilSlick",
    s: "locker",
    t: "tv",
    x: "crate",
  },
  extraThings: {
    derrick: { name: "Bohrturm", emoji: "\u{1F5FC}", standable: false },
    tank: { name: "Tank", emoji: "\u{1F6E2}\u{FE0F}", standable: false },
    locker: { name: "Spind", emoji: "\u{1F5C4}\u{FE0F}", standable: false },
    bunk: { name: "Koje", emoji: "\u{1F6CF}\u{FE0F}", standable: false },
  },
  pieces: [{ at: { row: 0, col: 5 }, rows: 2, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Adil",
      pronoun: "er",
      clue: { text: "Er war in der ersten Spalte.", ...column(1) },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bilal",
      pronoun: "er",
      clue: {
        text: "Er war nördlich des Opfers.",
        ...about(["V"], northOfTheVictim),
      },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Charif",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Ölfleck.",
        ...all(on("oilSlick"), { global: true, check: onlyOneOnAPuddle }),
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dounia",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Fernseher.", ...beside("tv") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Elias",
      pronoun: "er",
      clue: { text: "Er war neben einer Kiste.", ...beside("crate") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Farida",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Tank.", ...beside("tank") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Ghita",
      pronoun: "sie",
      clue: {
        text: "Sie war mit jemandem zusammen, der auf einem Stuhl saß.",
        global: true,
        check: withSomebodyOnAChair,
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hamza",
      pronoun: "er",
      clue: {
        text: "Er war auf dem Laufsteg, südlich von Charif.",
        ...all(inArea("W"), about(["C"], southOfCharif)),
      },
      colour: "#1e3a8a",
      face: "\u{1F477}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Walid",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  hints: [
    {
      text: "Hamza ist auf dem Laufsteg und südlich von Charif, also kann Charif nicht auf dem Ölfleck in R8 C6 sein. Charif ist demnach entweder auf dem Ölfleck in R7 C3 oder auf einem der Ölflecken in R2. Sperre das Kreuzungsfeld R2 C3. Sperre auch R8 C6: Charif ist die einzige Person auf einem Ölfleck - wenn er nicht dort sein kann, kann es niemand.",
    },
    {
      text: "Ghita ist mit jemandem zusammen, der auf einem Stuhl sitzt. Das isoliert eine noch unbekannte Person in R4 C2 auf dem letzten Stuhl, was Ghita auf dem letzten Feld im Wohnquartier isoliert.",
      place: { G: { row: 2, col: 2 } },
    },
    {
      text: "Nur zwei Felder neben einem Fernseher bleiben: R1 C1 und R1 C4. Laut Adils Hinweis kann Dounia aber nicht in C1 sein. Das isoliert Dounia in R1 C4, was Farida auf dem letzten Feld neben einem Tank isoliert.",
      place: { D: { row: 0, col: 3 }, F: { row: 6, col: 4 } },
    },
    {
      text: "Das isoliert Hamza auf dem letzten Feld des Laufstegs und Charif auf dem letzten Ölfleck.",
      place: { H: { row: 5, col: 5 }, C: { row: 1, col: 8 } },
    },
    {
      text: "Das isoliert Elias auf dem letzten Feld neben einer Kiste, was Adil auf dem letzten Feld in C1 isoliert.",
      place: { E: { row: 8, col: 7 }, A: { row: 7, col: 0 } },
    },
    {
      text: "Jemand steht auf dem letzten Feld, R5 C7. Bilal ist nördlich des Opfers, also ist Bilal die Person auf dem Stuhl. Das isoliert Walid in R5 C7, allein mit Charif im Bohrbereich. Charif ist der Mörder!",
      place: { B: { row: 3, col: 1 }, V: { row: 4, col: 6 } },
    },
  ],
  solution: {
    A: { row: 7, col: 0 },
    B: { row: 3, col: 1 },
    C: { row: 1, col: 8 },
    D: { row: 0, col: 3 },
    E: { row: 8, col: 7 },
    F: { row: 6, col: 4 },
    G: { row: 2, col: 2 },
    H: { row: 5, col: 5 },
    V: { row: 4, col: 6 },
  },
};
