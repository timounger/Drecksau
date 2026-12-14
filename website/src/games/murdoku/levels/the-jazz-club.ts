/**
 * Der Jazzclub: the VIP lounge, the main room, the bar, the stage, the
 * backstage corridor and the entrance - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 47-48.png`
 * (English edition, "48. The Jazz Club"). The puzzle page itself is not in
 * the book folder, so the case is rebuilt from that sheet alone; the solver
 * proves the solution is the only one. Vernon is the victim; whoever was alone
 * with him in the main room killed him.
 *
 * Read from the book: the map (eight by eight), the chairs, the tables, the
 * two plants, the piano, the bar counter round the corner and the long piece
 * of furniture in the entrance (two fields, drawn as a cloakroom counter), the
 * solution, the culprit's name (Delilah) and the steps of the solution. Only
 * the chairs can be stood on; step 2 isolates E in R8 C6, so the piece in the
 * entrance cannot be stood on either. The field under C (R5 C7) is hidden by
 * the pawn; it belongs to the entrance, or V would not be alone with D. The field under B is a chair (step
 * 1: "the VIP area only contains chairs").
 *
 * Reconstructed from the steps: every clue. A was alone and north of B, B was
 * the only person sitting on a chair ("per B's clue" neither D nor A is in a
 * chair), C three columns east of F, D beside a plant, E in the entrance and
 * west of C, F beside the piano, G backstage.
 *
 * Invented: the names but Delilah (placeholders with the initials of the
 * pawns), the pronouns the steps do not give (only D is "she"), the German
 * area names and the story.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and distances straight off the printed page. */
import {
  about,
  all,
  alone,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many columns east of Ferdinand Clarence was. */
const COLUMNS_EAST_OF_F = 3;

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

/** The case. */
export const THE_JAZZ_CLUB: Level = {
  id: "the-jazz-club",
  name: "Der Jazzclub",
  series: { book: "worldTravel", number: 48 },
  story: "Das letzte Stück des Abends endete mit einem Misston.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "I",
      name: "VIP-Bereich",
      at: "im VIP-Bereich",
      ground: "floor",
      tint: "#c9a6b4",
      label: { row: 1, col: 1 },
    },
    {
      key: "M",
      name: "Hauptraum",
      at: "im Hauptraum",
      ground: "floor",
      tint: "#b98a7a",
      label: { row: 4, col: 4 },
      labelOverhang: true,
    },
    {
      key: "B",
      name: "Bar",
      at: "an der Bar",
      ground: "floor",
      tint: "#a8786a",
      label: { row: 3, col: 7 },
      labelOverhang: true,
    },
    {
      key: "S",
      name: "Bühne",
      at: "auf der Bühne",
      ground: "floor",
      tint: "#e8c9a8",
      label: { row: 6, col: 2 },
    },
    {
      key: "K",
      name: "Backstage",
      at: "im Backstage-Bereich",
      ground: "floor",
      tint: "#b08876",
      label: { row: 7, col: 2 },
    },
    {
      key: "E",
      name: "Eingang",
      at: "im Eingang",
      ground: "stone",
      tint: "#b8b8b8",
      label: { row: 7, col: 6 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "IIIMMBBB",
    "IIIMMMBB",
    "MMMMMMBB",
    "MMMMMMBB",
    "MMMMMMEE",
    "KSSSSEEE",
    "KSSSSEEE",
    "KKKKKEEE",
  ],
  thingMap: [
    "ccp.c...",
    "ttcctcx.",
    "..t...x.",
    "c..c.pxx",
    "tcct....",
    "...k.b..",
    "t....b..",
    "c.......",
  ],
  things: {
    b: "cloakroom",
    c: "chair",
    k: "piano",
    p: "plant",
    t: "table",
    x: "counter",
  },
  extraThings: {
    piano: { name: "Klavier", emoji: "\u{1F3B9}", standable: false },
    counter: { name: "Theke", emoji: "\u{1F378}", standable: false },
    cloakroom: { name: "Garderobe", emoji: "\u{1F9E5}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 5 }, rows: 2, cols: 1 },
  ],
  // The bar counter round the corner.
  shapes: [
    [
      { row: 1, col: 6 },
      { row: 2, col: 6 },
      { row: 3, col: 6 },
      { row: 3, col: 7 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Augustin",
      pronoun: "er",
      clue: {
        text: "Er war allein. Er war nördlich von Billie.",
        ...all(
          alone(),
          about(["B"], (c) => c.cell.row < (c.cellOf("B")?.row ?? -1)),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "B",
      name: "Billie",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Clarence",
      pronoun: "er",
      clue: {
        text: "Er war genau drei Spalten östlich von Ferdinand.",
        ...about(
          ["F"],
          (c) => c.cell.col === (c.cellOf("F")?.col ?? -9) + COLUMNS_EAST_OF_F,
        ),
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "D",
      name: "Delilah",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Pflanze.", ...beside("plant") },
      colour: "#4f6fd8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "E",
      name: "Etta",
      pronoun: "sie",
      clue: {
        text: "Sie war im Eingang. Sie war westlich von Clarence.",
        ...all(
          inArea("E"),
          about(["C"], (c) => c.cell.col < (c.cellOf("C")?.col ?? -1)),
        ),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Ferdinand",
      pronoun: "er",
      clue: { text: "Er war neben dem Klavier.", ...beside("piano") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gerald",
      pronoun: "er",
      clue: { text: "Er war im Backstage-Bereich.", ...inArea("K") },
      colour: "#ea580c",
      face: "\u{1F9D4}\u{1F3FD}",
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
      face: "\u{1F474}\u{1F3FC}",
    },
  ],
  hints: [
    {
      text: "Delilah ist neben einer Pflanze und sitzt laut Billie nicht auf einem Stuhl - damit ist sie neben der Pflanze im Hauptraum. Ferdinand ist neben dem Klavier, also auf der Bühne; Gerald ist im Backstage-Bereich; Etta im Eingang; und im VIP-Bereich gibt es nur Stühle. Der einzige Bereich, in dem Augustin (der laut Billie auch nicht auf einem Stuhl sitzt) allein sein kann, ist also die Bar. Damit stehen Etta (im Eingang), Clarence (laut Etta östlich von ihr) und Augustin in irgendeiner Reihenfolge in C6, C7 und C8. Sonst passt niemand in diese drei Spalten - das isoliert Delilah in R4 C5.",
      place: { D: { row: 3, col: 4 } },
    },
    {
      text: "Etta ist westlich von Clarence, also ist Clarence nicht in C6. Clarence ist drei Spalten östlich von Ferdinand, also nicht in C8, denn Delilah ist in C5. Damit ist Clarence in C7 und Ferdinand in C4. Das isoliert Ferdinand neben dem Klavier und Etta, westlich von Clarence im Eingang, in R8 C6 (und setzt Augustin in C8).",
      place: { F: { row: 6, col: 3 }, E: { row: 7, col: 5 } },
    },
    {
      text: "Das isoliert Gerald auf dem letzten Feld im Backstage-Bereich, und damit Clarence in R5 C7.",
      place: { G: { row: 5, col: 0 }, C: { row: 4, col: 6 } },
    },
    {
      text: "Jemand muss in R2 C3 sein, dem letzten freien Feld in C3 - sperre den Rest von R2.",
    },
    {
      text: "Augustin ist nördlich von Billie, kann also nicht in R3 sein und muss in R1 C8 stehen. Die Person in R2 C3 ist allein im VIP-Bereich, also kann es nicht Vernon sein - es muss Billie sein. Das isoliert Vernon - allein mit Delilah im Hauptraum. Delilah ist die Mörderin!",
      place: {
        A: { row: 0, col: 7 },
        B: { row: 1, col: 2 },
        V: { row: 2, col: 1 },
      },
    },
  ],
  solution: {
    A: { row: 0, col: 7 },
    B: { row: 1, col: 2 },
    C: { row: 4, col: 6 },
    D: { row: 3, col: 4 },
    E: { row: 7, col: 5 },
    F: { row: 6, col: 3 },
    G: { row: 5, col: 0 },
    V: { row: 2, col: 1 },
  },
};
