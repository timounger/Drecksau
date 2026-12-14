/**
 * Die Shisha-Lounge: the service counter, the main lounge, the terrace, the
 * VIP area and the washroom of a shisha lounge in Dubai - and a murdered
 * guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, built from its solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 37-38.png`,
 * the lower case, English edition - the solver proves the solution is the
 * only one). There is no puzzle page of this case in the book folder.
 * Vahid is the victim; he is alone in the washroom with Dhikrullah, who
 * killed him.
 *
 * Read from the solution sheet:
 * - The map: nine by nine without the four corner fields, its five areas,
 *   the chairs, tables, plants, the counter (four fields in the top row) and
 *   the carpets - the cross in the main lounge (C5 from R3 to R7 and R5 C3-C4),
 *   two fields on the terrace (R3-R4 C9; the upper one is hidden under E,
 *   the steps call it "the only carpet available for E, in C9"), two in the
 *   washroom and two by two in the VIP area. Chairs and carpets can be stood
 *   on, the tables, the counter and the plants cannot.
 * - The solution, the murderer's name (Dhikrullah) and who is a woman (B, G,
 *   H - "she" in the steps) and who has no beard (D and E, "beardless").
 *
 * Reconstructed from the solution steps (the clue cards are not on the sheet):
 * - A: everyone in the main lounge had a beard ("per A's clue"). That he did
 *   not sit on a chair and stood north of C follows step 7 ("all squares
 *   without chairs ... only two. This isolates C in R6 C4, and A north of him
 *   in R4 C1"); without it A and C could swap.
 * - B: alone in the VIP area. D: beside a plant. E: the only person on a
 *   carpet. G: in a column with a plant. H: sitting on a chair, beside a
 *   table.
 * - C: in the main lounge, not on a chair (step 7, see A).
 * - F: beside a table and in one room with a woman ("no woman can be with
 *   him in the Main Lounge", "at the Service Counter with G"). His only field
 *   beside a table is next to the counter, so the counter counts as a table.
 *
 * Invented: every name but Dhikrullah (Arabic names with the right initials
 * and genders), who of A, C and F wears a beard (they are bearded, as A and
 * C must be in the main lounge), the story and the German area names.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether everybody standing in the main lounge wore a beard. */
function onlyBeardsInTheLounge(c: Context): boolean {
  return c.peopleIn("L").every((id) => c.has(id, "beard"));
}

/** Whether the suspect stood north of Chalid. */
function northOfChalid(c: Context): boolean {
  const chalid = c.cellOf("C");
  return chalid !== undefined && c.cell.row < chalid.row;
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

/** Whether a woman stood in the suspect's room. */
function withAWoman(c: Context): boolean {
  return c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .some((id) => id !== c.self && c.has(id, "woman"));
}

/** Whether a plant stands somewhere in the suspect's column. */
function plantInColumn(c: Context): boolean {
  return Array.from({ length: c.rows }, (_, row) => row).some((row) => {
    const cell = { row, col: c.cell.col };
    return c.inside(cell) && c.is(cell, "plant");
  });
}

/**
 * For the solver only: at most one person on a carpet, at most one in the
 * VIP area once Basma is there, and nobody without a beard in the main
 * lounge once Amir stands.
 */
function stillPossible(c: Context): boolean {
  const onCarpets = c
    .people()
    .filter((id) => c.is(c.cellOf(id) ?? c.cell, "rug"));
  const vip = c.peopleIn("V");
  const basma = c.cellOf("B");
  return (
    onCarpets.length <= 1 &&
    (basma === undefined || vip.length <= 1) &&
    (c.cellOf("A") === undefined || onlyBeardsInTheLounge(c))
  );
}

/** The case. */
export const THE_SHISHA_LOUNGE: Level = {
  id: "the-shisha-lounge",
  name: "Die Shisha-Lounge",
  series: { book: "worldTravel", number: 38 },
  story: "Wo viel Rauch ist, ist auch ein Mörder nicht weit.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Theke",
      at: "an der Theke",
      ground: "floor",
      tint: "#c9a477",
      label: { row: 1, col: 3 },
    },
    {
      key: "L",
      name: "Hauptlounge",
      at: "in der Hauptlounge",
      ground: "floor",
      tint: "#f1e4c3",
      label: { row: 5, col: 1 },
    },
    {
      key: "T",
      name: "Terrasse",
      at: "auf der Terrasse",
      ground: "stone",
      tint: "#e2c48c",
      label: { row: 5, col: 7 },
    },
    {
      key: "V",
      name: "VIP-Bereich",
      at: "im VIP-Bereich",
      ground: "floor",
      tint: "#c79d6e",
      label: { row: 8, col: 2 },
    },
    {
      key: "W",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#f4efe6",
      label: { row: 8, col: 5 },
    },
  ],
  areaMap: [
    ".SSSSSTT.",
    "SSSSSSTTT",
    "SLLLLLTTT",
    "LLLLLLLTT",
    "LLLLLLLTT",
    "LLLLLLLTT",
    "VVVVLLWWW",
    "VVVVVWWWW",
    ".VVVVWWW.",
  ],
  thingMap: [
    "..kkkkp..",
    "....p..p.",
    "c.ccrcccr",
    "..ctrtctr",
    "ctrrr.pc.",
    "cc..rtc.p",
    "ccp.rc.ct",
    "crr...rrc",
    ".rrcp.pc.",
  ],
  things: {
    c: "chair",
    k: "counter",
    p: "plant",
    r: "rug",
    t: "table",
  },
  extraThings: {
    counter: {
      name: "Theke",
      emoji: "\u{1F37D}\u{FE0F}",
      standable: false,
      kinds: ["table"],
    },
  },
  pieces: [
    { at: { row: 0, col: 2 }, rows: 1, cols: 4 },
    { at: { row: 2, col: 8 }, rows: 2, cols: 1 },
    { at: { row: 7, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 1 }, rows: 2, cols: 2 },
  ],
  shapes: [
    [
      { row: 2, col: 4 },
      { row: 3, col: 4 },
      { row: 4, col: 2 },
      { row: 4, col: 3 },
      { row: 4, col: 4 },
      { row: 5, col: 4 },
      { row: 6, col: 4 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Amir",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Alle Personen in der Hauptlounge hatten einen Bart. Er saß nicht auf einem Stuhl und war nördlich von Chalid.",
        ...all(
          not(on("chair")),
          about(["C"], northOfChalid),
          counting(onlyBeardsInTheLounge),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Basma",
      pronoun: "sie",
      clue: {
        text: "Sie war allein im VIP-Bereich.",
        ...all(
          inArea("V"),
          counting((c) => c.peopleIn("V").length === 1),
        ),
      },
      colour: "#15803d",
      face: "\u{1F9D5}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Chalid",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Er war in der Hauptlounge. Er saß nicht auf einem Stuhl.",
        ...all(inArea("L"), not(on("chair"))),
      },
      colour: "#0e7490",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Dhikrullah",
      pronoun: "er",
      clue: { text: "Er war neben einer Pflanze.", ...beside("plant") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Emad",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Teppich.",
        ...all(on("rug"), counting(onlyOneOnACarpet)),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Faisal",
      pronoun: "er",
      traits: ["beard"],
      clue: {
        text: "Er war neben einem Tisch. Eine Frau war mit ihm im selben Raum.",
        ...all(beside("table"), counting(withAWoman)),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Ghada",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Spalte mit einer Pflanze.",
        ...own(plantInColumn),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hala",
      pronoun: "sie",
      clue: {
        text: "Sie saß auf einem Stuhl neben einem Tisch.",
        ...all(on("chair"), beside("table")),
      },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vahid",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FE}",
    },
  ],
  rules: [
    {
      text: "Bärte: Amir, Chalid und Faisal haben einen Bart, Dhikrullah, Emad und Vahid nicht.",
      note: true,
    },
  ],
  prune: stillPossible,
  hints: [
    {
      text: "Laut Amir hatten alle in der Hauptlounge einen Bart. Emad ist die einzige Person auf einem Teppich und hat keinen Bart, also kann er nicht in der Hauptlounge sein - sperre alle Teppichfelder der Hauptlounge. In C5 ist jetzt nur noch R8 C5 frei. Basma ist allein im VIP-Bereich, also kann nur sie dort sein. Das isoliert Basma; sperre alle anderen Felder im VIP-Bereich.",
      place: { B: { row: 7, col: 4 } },
    },
    {
      text: "Für Emad ist jetzt nur noch ein Teppich frei, in C9. Sperre den Rest von C9.",
    },
    {
      text: "Hala sitzt auf einem Stuhl neben einem Tisch, kann laut Amir aber nicht in der Hauptlounge sein. Die einzigen Felder, die Hala bleiben, liegen alle in C8 (R3, R5 oder R7). Sperre den Rest der Spalte.",
    },
    {
      text: "Damit bleiben zwei noch unbekannten Personen nur die letzten freien Felder in R1 und R9: R1 C2 und R9 C6.",
    },
    {
      text: "Wo ist Faisal? Auf der Terrasse und im Waschraum passt er nicht neben einen Tisch (alle diese Felder liegen in Emads oder Halas Spalte), und in der Hauptlounge kann keine Frau bei ihm sein. Faisal kann also nur an der Theke mit Ghada sein, und sie muss als Person in einer Spalte mit einer Pflanze in R2 C3 sein. Das isoliert Faisal in R1 C2.",
      place: { F: { row: 0, col: 1 }, G: { row: 1, col: 2 } },
    },
    {
      text: "Das isoliert den bartlosen Dhikrullah in R9 C6, neben der Pflanze.",
      place: { D: { row: 8, col: 5 } },
    },
    {
      text: "Alle Felder ohne Stuhl liegen in der Hauptlounge, und es sind nur zwei. Das isoliert Chalid in R6 C4 und Amir nördlich von ihm in R4 C1.",
      place: { C: { row: 5, col: 3 }, A: { row: 3, col: 0 } },
    },
    {
      text: "Das isoliert Emad. Die letzten zwei Personen müssen in R5 C8 und R7 C7 sein, und da Hala in C8 ist, steht sie fest. Damit bleibt Vahid nur der Waschraum - allein mit Dhikrullah. Dhikrullah ist der Mörder!",
      place: {
        E: { row: 2, col: 8 },
        H: { row: 4, col: 7 },
        V: { row: 6, col: 6 },
      },
    },
  ],
  solution: {
    A: { row: 3, col: 0 },
    B: { row: 7, col: 4 },
    C: { row: 5, col: 3 },
    D: { row: 8, col: 5 },
    E: { row: 2, col: 8 },
    F: { row: 0, col: 1 },
    G: { row: 1, col: 2 },
    H: { row: 4, col: 7 },
    V: { row: 6, col: 6 },
  },
};
