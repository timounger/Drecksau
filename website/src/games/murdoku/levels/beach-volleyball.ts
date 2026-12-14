/**
 * Beachvolleyball: a beach volleyball tournament in the South Pacific - the
 * stands, the north and the south court, the kiosk and the boardwalk - and a
 * murdered spectator.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 9-10.png`
 * (top case, English edition "Beach Volleyball"). The puzzle page itself is
 * not in the folder - the solver proves the solution below is the only one.
 *
 * Read from the book (the solved map on the solution sheet):
 * - The map, seven by seven, and its five areas; the stands take column 1
 *   and 2 and R7 C3, the boardwalk column 6, column 7 below the kiosk and
 *   R7 C4-C5.
 * - The things: the chairs (in the stands, one on the boardwalk in R7 C4),
 *   the two tables of the stands, the coolers, the palm, the volleyball
 *   (R5 C5, it can be stood on) and the purple block in the kiosk (R3 C7),
 *   taken to be its counter. The net drawn at the edge of the courts is left
 *   out - it is no field of its own.
 * - The solution, the culprit and the name Finau.
 *
 * Reconstructed from the solution steps:
 * - Elias "is on the volleyball's square" - on the volleyball.
 * - Benji "is on the Boardwalk" and in "the last square beside the cooler on
 *   the Boardwalk" - on the boardwalk, beside a cooler.
 * - Cara "is in the North Court" - in the north court.
 * - Finau "is in the Stands" and in "the last square beside a table" - in
 *   the stands, beside a table.
 * - Dalia: "only one area where D can be alone" - alone in her area.
 * - Ana: "the last chair" - sat on a chair.
 *
 * Invented: all names but Finau (placeholders with the book's initials, the
 * pronouns are guesses), the German title, the story line, and that the block
 * in the kiosk is a counter rather than a table.
 */
import { all, alone, beside, inArea, on, victim } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const BEACH_VOLLEYBALL: Level = {
  id: "beach-volleyball",
  name: "Beachvolleyball",
  series: { book: "worldTravel", number: 9 },
  story:
    "Ein Turnier unter Palmen, ein harter Schmetterball - und ein Zuschauer, der nicht mehr aufsteht.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "T",
      name: "Tribüne",
      at: "auf der Tribüne",
      ground: "stone",
      tint: "#efe4d6",
      label: { row: 6, col: 0 },
    },
    {
      key: "N",
      name: "Nordfeld",
      at: "im Nordfeld",
      ground: "sand",
      tint: "#f6e7a8",
      label: { row: 2, col: 2 },
    },
    {
      key: "S",
      name: "Südfeld",
      at: "im Südfeld",
      ground: "sand",
      tint: "#f6e7a8",
      label: { row: 5, col: 2 },
    },
    {
      key: "K",
      name: "Kiosk",
      at: "im Kiosk",
      ground: "floor",
      tint: "#e9bfd2",
      label: { row: 2, col: 6 },
    },
    {
      key: "W",
      name: "Strandpromenade",
      at: "auf der Strandpromenade",
      ground: "floor",
      tint: "#e8c977",
      label: { row: 6, col: 5 },
    },
  ],
  areaMap: [
    "TTNNNWK",
    "TTNNNWK",
    "TTNNNWK",
    "TTSSSWW",
    "TTSSSWW",
    "TTSSSWW",
    "TTTWWWW",
  ],
  thingMap: [
    ".to...o",
    "oc.....",
    "c.....x",
    "c......",
    "cc..v..",
    ".t....o",
    "cp.c...",
  ],
  things: {
    c: "chair",
    o: "cooler",
    p: "palm",
    t: "table",
    v: "volleyball",
    x: "counter",
  },
  extraThings: {
    cooler: { name: "Kühlbox", emoji: "\u{1F9CA}", standable: false },
    volleyball: { name: "Volleyball", emoji: "\u{1F3D0}", standable: true },
    counter: { name: "Theke", emoji: "\u{1F9FE}", standable: false },
  },
  suspects: [
    {
      id: "A",
      name: "Ana",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Benji",
      pronoun: "er",
      clue: {
        text: "Er war auf der Strandpromenade, neben einer Kühlbox.",
        ...all(inArea("W"), beside("cooler")),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Cara",
      pronoun: "sie",
      clue: { text: "Sie war im Nordfeld.", ...inArea("N") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "D",
      name: "Dalia",
      pronoun: "sie",
      clue: { text: "Sie war allein in ihrem Bereich.", ...alone() },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Elias",
      pronoun: "er",
      clue: {
        text: "Er war auf dem Feld mit dem Volleyball.",
        ...on("volleyball"),
      },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Finau",
      pronoun: "er",
      clue: {
        text: "Er war auf der Tribüne, neben einem Tisch.",
        ...all(inArea("T"), beside("table")),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Viliami",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FE}",
    },
  ],
  hints: [
    {
      text: "Elias ist auf dem Feld mit dem Volleyball. Sperre R5 und C5.",
      place: { E: { row: 4, col: 4 } },
    },
    {
      text: "Benji ist auf der Strandpromenade, Cara im Nordfeld, Finau auf der Tribüne, und Elias steht im Südfeld. Damit bleibt nur ein Bereich, in dem Dalia allein sein kann: der Kiosk. Das isoliert Dalia in R2 C7. Sperre den Rest ihrer Reihe und Spalte.",
      place: { D: { row: 1, col: 6 } },
    },
    {
      text: "Das isoliert Benji auf dem letzten Feld neben der Kühlbox auf der Strandpromenade.",
      place: { B: { row: 5, col: 5 } },
    },
    {
      text: "Das isoliert Finau auf dem letzten Feld neben einem Tisch.",
      place: { F: { row: 0, col: 0 } },
    },
    {
      text: "Das isoliert Ana auf dem letzten Stuhl.",
      place: { A: { row: 6, col: 3 } },
    },
    {
      text: "Das isoliert Cara auf dem letzten Feld im Nordfeld.",
      place: { C: { row: 2, col: 2 } },
    },
    {
      text: "Das isoliert Viliami auf dem letzten freien Feld: R4 C2, allein mit Finau auf der Tribüne. Finau ist der Mörder!",
      place: { V: { row: 3, col: 1 } },
    },
  ],
  solution: {
    A: { row: 6, col: 3 },
    B: { row: 5, col: 5 },
    C: { row: 2, col: 2 },
    D: { row: 1, col: 6 },
    E: { row: 4, col: 4 },
    F: { row: 0, col: 0 },
    V: { row: 3, col: 1 },
  },
};
