/**
 * Area 51: the research room, two hangars, the secret hangar, the hallway,
 * the perimeter and the desert of the secret air base in Nevada - and a
 * murdered visitor.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 51-52.png`,
 * top, English edition - the solver proves the solution is the only one).
 * There is no photo of the puzzle page, so the case is rebuilt from the
 * solution sheet. Vernon is the victim; he is alone on the perimeter with
 * Forrester, who killed him.
 *
 * **The prototypes.** In the book the layout of the secret hangar is open:
 * the page shows four prototypes, and the solver has to find out which one
 * is built there (steps 2-4). The engine knows one map only, so the map is
 * the one of the solved sheet, with prototype 2 in the secret hangar; a note
 * says so. The steps that rule out prototypes 1, 3 and 4 are kept as hints.
 *
 * Read from the book (the solved map and the steps):
 * - The map, ten by ten. Research R1-R4 C1-C3; Hangar B R1-R3 C4-C7 and,
 *   round the secret hangar, R4-R5 C7-C10 and R6 C8-C10; the secret hangar
 *   R1-R3 C8-C10; Hangar A R5-R7 C1-C5; the hallway R4 C4-C6, R5 C6, R6-R7
 *   C6-C7 and R8 C3-C6; the perimeter R7 C8-C10, R8 C1-C2, R8 C7-C8 and R9
 *   C2-C8; the desert the rest. The three jets lie over R1-R3 C5, R6 C1-C3
 *   and R6 C8-C10 ("all jets align on one square: R6 C5").
 * - The solution, the culprit Forrester and the pronouns of Arthur, Bonnie,
 *   Cassidy, Dwight, Forrester and Gordon ("D is with a woman, so he's not
 *   alone with A or F and must be with C").
 *
 * Reconstructed from the solution steps (the clues are not printed on the
 * sheet): Arthur was in a jet, Bonnie directly north of a TV, Isaac sat on
 * a chair and besides him only Gordon did ("Since B is not in a chair, per
 * I's clue", "G ... and I are both in a chair"), Gordon was in the secret
 * hangar, Hazel beside a shrub, Elena in the research room, Cassidy on the
 * same diagonal as Bonnie, Forrester beside a crate, Dwight with a woman.
 *
 * Invented: the names but Forrester, the pronouns of Elena, Hazel, Isaac
 * and Vernon, the subtitle, and what the objects are called - the grey
 * boxes are crates, the laptops are TVs, the blue cabinets, the blueprint
 * boards, the books and the long workbench in Hangar A are named after
 * their look. Only the chairs and the jets' cockpits can be stood on.
 *
 * **The jets.** Each jet covers three fields; somebody "in a jet" sits in
 * its cockpit, the field behind the nose (R3 C5, R6 C3, R6 C8), where
 * Arthur's pawn stands. The fuselage and the tail cannot be stood on. This
 * is read from the steps, not printed: only so do the jets "align" on
 * R6 C5 and is Arthur "isolated in the last jet" before Elena is placed -
 * with every jet field open he could also sit in R6 C2, and Elena in R2 C3.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the field directly south of the suspect holds a TV. */
function northOfATv(c: Context): boolean {
  const below = { row: c.cell.row + 1, col: c.cell.col };
  return c.inside(below) && c.is(below, "tv");
}

/** Whether exactly Isaac and Gordon sat on chairs - true while people are missing. */
function onlyIsaacAndGordonOnChairs(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    const seated = there !== undefined && c.is(there, "chair");
    return seated === (id === "I" || id === "G");
  });
}

/** Whether the suspect stood on the same diagonal as Bonnie. */
function diagonalToBonnie(c: Context): boolean {
  const bonnie = c.cellOf("B");
  return (
    bonnie !== undefined &&
    Math.abs(c.cell.row - bonnie.row) === Math.abs(c.cell.col - bonnie.col)
  );
}

/** Whether a woman stood in the suspect's area. */
function withAWoman(c: Context): boolean {
  return c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .some((id) => id !== c.self && c.has(id, "woman"));
}

/** The case. */
export const AREA_51: Level = {
  id: "area-51",
  name: "Area 51",
  series: { book: "worldTravel", number: 51 },
  story: "Was in Area 51 passiert, bleibt in Area 51.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "R",
      name: "Forschung",
      at: "in der Forschung",
      ground: "floor",
      tint: "#b9cbe0",
      label: { row: 3, col: 0 },
    },
    {
      key: "B",
      name: "Hangar B",
      at: "im Hangar B",
      ground: "floor",
      tint: "#b3c6dc",
      label: { row: 2, col: 5 },
    },
    {
      key: "S",
      name: "Geheimer Hangar",
      at: "im geheimen Hangar",
      ground: "floor",
      tint: "#a9bdd6",
      label: { row: 2, col: 7 },
    },
    {
      key: "A",
      name: "Hangar A",
      at: "im Hangar A",
      ground: "floor",
      tint: "#b3c6dc",
      label: { row: 6, col: 2 },
    },
    {
      key: "H",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#dfe7ef",
      label: { row: 7, col: 3 },
    },
    {
      key: "P",
      name: "Gelände",
      at: "auf dem Gelände",
      ground: "stone",
      tint: "#8fa3b5",
      label: { row: 8, col: 4 },
    },
    {
      key: "D",
      name: "Wüste",
      at: "in der Wüste",
      ground: "sand",
      tint: "#f3e9c6",
      label: { row: 9, col: 3 },
    },
  ],
  areaMap: [
    "RRRBBBBSSS",
    "RRRBBBBSSS",
    "RRRBBBBSSS",
    "RRRHHHBBBB",
    "AAAAAHBBBB",
    "AAAAAHHBBB",
    "AAAAAHHPPP",
    "PPHHHHPPDD",
    "DPPPPPPPDD",
    "DDDDDDDDDD",
  ],
  thingMap: [
    "v.s.jp..h.",
    "o...j..vsv",
    "ph.hc..hhh",
    ".v.....k.p",
    "....s....h",
    "jjc....cjj",
    "tt..v.....",
    "k......k..",
    "b.......b.",
    ".b........",
  ],
  things: {
    b: "shrub",
    h: "chair",
    c: "cockpit",
    j: "jet",
    k: "crate",
    o: "books",
    p: "blueprint",
    s: "cabinet",
    t: "workbench",
    v: "tv",
  },
  extraThings: {
    jet: {
      name: "Jet",
      emoji: "\u{2708}\u{FE0F}",
      standable: false,
      kinds: ["jet"],
    },
    cockpit: {
      name: "Jet (Cockpit)",
      emoji: "\u{2708}\u{FE0F}",
      standable: true,
      kinds: ["jet"],
    },
    books: { name: "Bücher", emoji: "\u{1F4D6}", standable: false },
    blueprint: {
      name: "Bauplan",
      emoji: "\u{1F5FA}\u{FE0F}",
      standable: false,
    },
    cabinet: { name: "Schrank", emoji: "\u{1F5C4}\u{FE0F}", standable: false },
    workbench: {
      name: "Werkbank",
      emoji: "\u{1F6E0}\u{FE0F}",
      standable: false,
      kinds: ["furniture"],
    },
  },
  pieces: [
    { at: { row: 0, col: 4 }, rows: 3, cols: 1, thing: "jet" },
    { at: { row: 5, col: 0 }, rows: 1, cols: 3, thing: "jet" },
    { at: { row: 5, col: 7 }, rows: 1, cols: 3, thing: "jet" },
    { at: { row: 6, col: 0 }, rows: 1, cols: 2 },
  ],
  turned: [
    { row: 0, col: 4 },
    { row: 1, col: 4 },
    { row: 2, col: 4 },
  ],
  suspects: [
    {
      id: "A",
      name: "Arthur",
      pronoun: "er",
      clue: { text: "Er saß in einem Jet.", ...on("jet") },
      colour: "#b45309",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bonnie",
      pronoun: "sie",
      clue: {
        text: "Sie war direkt nördlich von einem Fernseher.",
        ...own(northOfATv),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Cassidy",
      pronoun: "sie",
      clue: {
        text: "Sie war auf derselben Diagonale wie Bonnie.",
        ...about(["B"], diagonalToBonnie),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dwight",
      pronoun: "er",
      clue: {
        text: "Er war mit einer Frau zusammen.",
        ...counting(withAWoman),
      },
      colour: "#4338ca",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Elena",
      pronoun: "sie",
      clue: { text: "Sie war in der Forschung.", ...inArea("R") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Forrester",
      pronoun: "er",
      clue: { text: "Er war neben einer Kiste.", ...beside("crate") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gordon",
      pronoun: "er",
      clue: { text: "Er war im geheimen Hangar.", ...inArea("S") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Hazel",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Strauch.", ...beside("shrub") },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B0}",
    },
    {
      id: "I",
      name: "Isaac",
      pronoun: "er",
      clue: {
        text: "Er saß auf einem Stuhl. Außer ihm saß nur Gordon auf einem Stuhl.",
        ...all(on("chair"), counting(onlyIsaacAndGordonOnChairs)),
      },
      colour: "#6b7d4f",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vernon",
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
      text: "Im geheimen Hangar steht Prototyp 2 - so zeigt ihn die Lösung des Buchs.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Arthur sitzt in einem Jet, und alle Jets liegen auf Linien durch ein Feld: R6 C5. Sperre dieses Feld.",
      cross: [{ row: 5, col: 4 }],
    },
    {
      text: "Laut Isaac sitzt Bonnie nicht auf einem Stuhl, also gibt es außerhalb des geheimen Hangars kein Feld, auf dem sie direkt nördlich von einem Fernseher sein kann. Sie muss im geheimen Hangar sein. (Im Buch schließt das Prototyp 1 aus: dort liegt kein Feld nördlich eines Fernsehers.)",
    },
    {
      text: "Gordon (im geheimen Hangar) und Isaac sitzen beide auf einem Stuhl. (Im Buch schließt das Prototyp 4 aus: säße Gordon auf dessen einzigem Stuhl, blockierte er alle Stühle für Isaac.)",
    },
    {
      text: "(Im Buch: Wäre Prototyp 3 im geheimen Hangar, läge das einzige Feld direkt nördlich eines Fernsehers in R1, und alle Stühle wären auch in R1. Bonnie und Gordon können nicht beide in R1 sein, also bleibt nur Prototyp 2 - der Grundriss dieser Karte.)",
    },
    {
      text: "Bonnie muss in R1 sein und Gordon in R3 (beide im geheimen Hangar) - sperre den Rest von R1 und R3. Das isoliert Isaac auf dem Stuhl in R5 C10, dann Bonnie, dann Gordon.",
      place: {
        I: { row: 4, col: 9 },
        B: { row: 0, col: 7 },
        G: { row: 2, col: 8 },
      },
    },
    {
      text: "Das isoliert Arthur im letzten Jet, dann Hazel auf dem letzten Feld neben einem Strauch, dann Elena in der Forschung. Das isoliert Cassidy auf dem letzten Feld auf derselben Diagonale wie Bonnie, dann Forrester auf dem letzten Feld neben einer Kiste.",
      place: {
        A: { row: 5, col: 2 },
        H: { row: 9, col: 0 },
        E: { row: 1, col: 1 },
        C: { row: 3, col: 4 },
        F: { row: 7, col: 6 },
      },
    },
    {
      text: "Dwight ist mit einer Frau zusammen, also nicht allein mit Arthur oder Forrester - er muss bei Cassidy sein, in R7 C6. Das isoliert Vernon, allein auf dem Gelände mit Forrester. Forrester ist der Mörder!",
      place: { D: { row: 6, col: 5 }, V: { row: 8, col: 3 } },
    },
  ],
  solution: {
    A: { row: 5, col: 2 },
    B: { row: 0, col: 7 },
    C: { row: 3, col: 4 },
    D: { row: 6, col: 5 },
    E: { row: 1, col: 1 },
    F: { row: 7, col: 6 },
    G: { row: 2, col: 8 },
    H: { row: 9, col: 0 },
    I: { row: 4, col: 9 },
    V: { row: 8, col: 3 },
  },
};
