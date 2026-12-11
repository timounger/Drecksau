/**
 * Karneval!: carnival in Rio de Janeiro with a flat (living room, balcony,
 * bedroom), the boulevard with two floats, the promenade, two stalls and the
 * beach - and a murdered reveller.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/22. Karneval!.jpg`,
 * the English edition's page, no solution sheet - the solver proves the
 * solution is the only one). Vânia is the victim; whoever was alone with her
 * killed her.
 *
 * The map is eleven by eleven. Each float covers two by four fields, and only
 * its rear half can be stood on, as the legend says: both floats face east,
 * so the west half is the rear ({@link FLOAT_REAR}). The tables, the counters,
 * the shelves, the trash cans and the palms cannot be stood on, as the empty
 * grid on the page greys them out; the chairs, the bed and the confetti can.
 */
import {
  about,
  all,
  alone,
  beside,
  column,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many columns the map has - Ivo was in the last. */
const SIZE = 11;

/** The id of the half of a float that can be stood on. */
const FLOAT_REAR = "floatRear";

/** Whether nobody but the suspect stood on confetti. */
function onlyOneOnConfetti(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "confetti");
    });
}

/** The case. */
export const CARNIVAL: Level = {
  id: "carnival",
  name: "Karneval!",
  series: { book: "worldTravel", number: 22 },
  story: "Die Party ist vorbei - jetzt finden wir den Schuldigen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "L",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#ecd98f",
      label: { row: 1, col: 3 },
    },
    {
      key: "A",
      name: "Balkon",
      at: "auf dem Balkon",
      ground: "floor",
      tint: "#f6efcf",
      label: { row: 2, col: 4 },
    },
    {
      key: "Z",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#e8d48a",
      label: { row: 2, col: 6 },
    },
    {
      key: "B",
      name: "Boulevard",
      at: "auf dem Boulevard",
      ground: "stone",
      tint: "#b8b6d8",
      label: { row: 5, col: 5 },
    },
    {
      key: "P",
      name: "Promenade",
      at: "auf der Promenade",
      ground: "stone",
      tint: "#d9d8ea",
      label: { row: 7, col: 5 },
    },
    {
      key: "F",
      name: "Imbissstand",
      at: "am Imbissstand",
      ground: "floor",
      tint: "#b9d9c0",
      label: { row: 9, col: 0 },
    },
    {
      key: "T",
      name: "Souvenirstand",
      at: "am Souvenirstand",
      ground: "floor",
      tint: "#a9d6a4",
      label: { row: 9, col: 8 },
    },
    {
      key: "S",
      name: "Strand",
      at: "am Strand",
      ground: "sand",
      tint: "#f6e58a",
      label: { row: 10, col: 4 },
    },
  ],
  areaMap: [
    "LLLLLLLLZZZ",
    "ALLLLLZZZZZ",
    "AAAAAAZZZZZ",
    "BBAABBBBBBB",
    "BBBBBBBBBBB",
    "BBBBBBBBBBB",
    "PPPPPPPPPPP",
    "FPPPPPPPPPP",
    "FFFSSSSTTTT",
    "FFFSSSSSTTT",
    "SSSSSSSSSSS",
  ],
  thingMap: [
    "..ttsc..bb.",
    ".kc...tc.ts",
    "ct.kc.tt...",
    "..k..mxxyy.",
    "kxxyy.xxyy.",
    ".xxyy..k..k",
    "..k........",
    "..m.k...mk.",
    ".ttpc...tt.",
    "ctc..kp....",
    "m..........",
  ],
  things: {
    b: "bed",
    c: "chair",
    k: "confetti",
    m: "trashCan",
    p: "palm",
    s: "shelf",
    t: "table",
    x: FLOAT_REAR,
    y: "floatFront",
  },
  extraThings: {
    confetti: { name: "Konfetti", emoji: "\u{1F38A}", standable: true },
    trashCan: {
      name: "Mülleimer",
      emoji: "\u{1F5D1}\u{FE0F}",
      standable: false,
    },
    [FLOAT_REAR]: {
      name: "Festwagen (hinten)",
      emoji: "\u{1F3AD}",
      standable: true,
      kinds: ["float"],
    },
    floatFront: {
      name: "Festwagen (vorn)",
      emoji: "\u{1F3AD}",
      standable: false,
      kinds: ["float"],
    },
  },
  pieces: [
    { at: { row: 0, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 6 }, rows: 2, cols: 4, thing: "float" },
    { at: { row: 4, col: 1 }, rows: 2, cols: 4, thing: "float" },
  ],
  shapes: [
    [
      { row: 1, col: 6 },
      { row: 2, col: 6 },
      { row: 2, col: 7 },
    ],
    [
      { row: 8, col: 1 },
      { row: 8, col: 2 },
      { row: 9, col: 1 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Ariana",
      pronoun: "sie",
      clue: {
        text: "Sie war allein am Imbissstand.",
        ...all(inArea("F"), alone()),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bernardo",
      pronoun: "er",
      clue: { text: "Er war neben einem Regal.", ...beside("shelf") },
      colour: "#dc2626",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Cláudio",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Dalva",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf Konfetti.",
        ...all(on("confetti"), counting(onlyOneOnConfetti)),
      },
      colour: "#0284c7",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Estevão",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Mülleimer.",
        ...beside("trashCan"),
      },
      colour: "#65a30d",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "F",
      name: "Florinda",
      pronoun: "sie",
      clue: {
        text: "Sie war nordwestlich von Judite.",
        ...about(["J"], (c) => {
          const judite = c.cellOf("J");
          return (
            judite !== undefined &&
            c.cell.row < judite.row &&
            c.cell.col < judite.col
          );
        }),
      },
      colour: "#9333ea",
      face: "\u{1F469}\u{1F3FF}\u{200D}\u{1F9B1}",
    },
    {
      id: "G",
      name: "Gabriel",
      pronoun: "er",
      clue: { text: "Er war auf dem Bett.", ...on("bed") },
      colour: "#a16207",
      face: "\u{1F9D4}\u{1F3FF}",
    },
    {
      id: "H",
      name: "Helena",
      pronoun: "sie",
      clue: { text: "Sie war am Souvenirstand.", ...inArea("T") },
      colour: "#16a34a",
      face: "\u{1F9D1}\u{1F3FB}",
    },
    {
      id: "I",
      name: "Ivo",
      pronoun: "er",
      clue: { text: "Er war in der letzten Spalte.", ...column(SIZE) },
      colour: "#2563eb",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "J",
      name: "Judite",
      pronoun: "sie",
      clue: {
        text: "Sie war auf einem Festwagen. Nur die hintere Hälfte eines Festwagens kann betreten werden.",
        ...on(FLOAT_REAR),
      },
      colour: "#db2777",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "V",
      name: "Vânia",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
  ],
  hints: [
    {
      text: "Gabriel liegt auf dem Bett in Zeile 1. Neben einem Regal bleiben Bernardo damit R2 C5 und R3 C11. In R3 C11 nähme er Ivo die letzte Spalte - Bernardo steht in R2 C5.",
      place: { B: { row: 1, col: 4 } },
    },
    {
      text: "Cláudio saß auf einem Stuhl. In freien Zeilen und Spalten bleiben R3 C1, R10 C1 und R10 C3. Die beiden letzten liegen am Imbissstand, wo Ariana allein war - Cláudio sitzt in R3 C1. Für Ariana bleibt R10 C3.",
      place: { C: { row: 2, col: 0 }, A: { row: 9, col: 2 } },
    },
    {
      text: "Helena war am Souvenirstand: Zeile 10 ist vergeben, R9 C11 ist Ivos Spalte - sie steht in R9 C8. Judite steht auf einer hinteren Festwagenhälfte, Florinda nordwestlich von ihr. Das geht nur mit Judite in R5 C7 und Florinda in Zeile 4.",
      place: { H: { row: 8, col: 7 }, J: { row: 4, col: 6 } },
    },
    {
      text: "Dalva war auf Konfetti. Frei sind nur noch R6 C11 und R8 C10 - R6 C11 ist Ivos Spalte. Dalva steht in R8 C10, Gabriel damit in R1 C9.",
      place: { D: { row: 7, col: 9 }, G: { row: 0, col: 8 } },
    },
    {
      text: "Estevão war neben einem Mülleimer. In freien Zeilen und Spalten bleibt nur R11 C2. Florinda steht damit in R4 C4.",
      place: { E: { row: 10, col: 1 }, F: { row: 3, col: 3 } },
    },
    {
      text: "Frei sind die Zeilen 6 und 7 und die Spalten 6 und 11. R6 C11 ist Konfetti und gehört Dalva allein, also steht Ivo in R7 C11. Für Vânia bleibt R6 C6 auf dem Boulevard - allein mit Judite. Judite ist die Mörderin!",
      place: { I: { row: 6, col: 10 }, V: { row: 5, col: 5 } },
    },
  ],
  solution: {
    A: { row: 9, col: 2 },
    B: { row: 1, col: 4 },
    C: { row: 2, col: 0 },
    D: { row: 7, col: 9 },
    E: { row: 10, col: 1 },
    F: { row: 3, col: 3 },
    G: { row: 0, col: 8 },
    H: { row: 8, col: 7 },
    I: { row: 6, col: 10 },
    J: { row: 4, col: 6 },
    V: { row: 5, col: 5 },
  },
};
