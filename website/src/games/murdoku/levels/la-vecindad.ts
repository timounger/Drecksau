/**
 * La Vecindad: four flats round a balcony, the stairs and the patio of a
 * tenement in Mexico City - and a murdered neighbour.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/31. La Vecindad.png`,
 * solution sheet `Lösungen 1-80/Lösungen 31-32.png` in the book folder - the solver proves
 * the solution is the only one). The victim was alone with the culprit.
 *
 * The photo of the page cuts off the third column of suspects. Federico's
 * name comes from the solution sheet ("Federico is the murderer"); the
 * victim's name and sex appear nowhere, so "Valentina" is a placeholder.
 * Two clue texts are not read off the page but taken from the solution
 * steps: Camilo's ("He was alone, so block the rest of Camilo's Unit") and
 * Federico's ("isolates F in the last square beside a plant"). The victim's
 * clue is the book's usual one.
 *
 * The map is nine by nine. Beds, rugs and chairs can be stood on; shelves,
 * tables (the L-shaped one in Camilo's flat and the long one over three
 * fields in Dora's included) and plants cannot - the empty grid on the page
 * greys them out. The pale pink piece in Dora's flat (C8, R6-R7) has no
 * pillow and is drawn like the rugs of Bea and Camilo, so it is a rug, not a
 * bed - as step 2 implies ("nor is he in C8"). The stairs and
 * the patio are areas of their own inside the ring of the balcony.
 */
import { about, alone, beside, on, own, victim } from "../engine/clues";
import type { Cell, Context, Level, Suspect } from "../engine/types";

/** Whose flat each of the four tenants is in, by suspect id. */
const OWN_FLAT: Readonly<Record<string, string>> = {
  A: "A",
  B: "B",
  C: "C",
  D: "D",
};

/** Whether a field lies in a corner of its area. */
function inCorner(c: Context): boolean {
  const area = c.areaOf(c.cell);
  const outside = (row: number, col: number): boolean =>
    c.areaOf({ row, col }) !== area;
  const vertical =
    outside(c.cell.row - 1, c.cell.col) || outside(c.cell.row + 1, c.cell.col);
  const horizontal =
    outside(c.cell.row, c.cell.col - 1) || outside(c.cell.row, c.cell.col + 1);
  return vertical && horizontal;
}

/** Whether the suspect stood south of Ana. */
function southOfAna(c: Context): boolean {
  const ana: Cell | undefined = c.cellOf("A");
  return ana !== undefined && c.cell.row > ana.row;
}

/** Whether nobody but the suspect was on a bed. */
function onlyOneOnABed(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return id === c.self || there === undefined || !c.is(there, "bed");
  });
}

/** Whether a tenant stands in their own flat; anybody else anywhere. */
function inOwnFlat(suspect: Suspect, c: Context): boolean {
  const flat = OWN_FLAT[suspect.id];
  return flat === undefined || c.areaOf(c.cell) === flat;
}

/** The case. */
export const LA_VECINDAD: Level = {
  id: "la-vecindad",
  name: "La Vecindad",
  series: { book: "worldTravel", number: 31 },
  story: "Soeben ist eine Wohneinheit frei geworden.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "A",
      name: "Anas Wohnung",
      at: "in Anas Wohnung",
      ground: "floor",
      tint: "#e0b48a",
      label: { row: 4, col: 0 },
    },
    {
      key: "B",
      name: "Beas Wohnung",
      at: "in Beas Wohnung",
      ground: "floor",
      tint: "#e3cf6f",
      label: { row: 1, col: 4 },
    },
    {
      key: "L",
      name: "Balkon",
      at: "auf dem Balkon",
      ground: "stone",
      tint: "#e29a82",
      label: { row: 6, col: 3 },
    },
    {
      key: "T",
      name: "Treppe",
      at: "auf der Treppe",
      ground: "floor",
      tint: "#b9a77a",
      label: { row: 4, col: 3 },
    },
    {
      key: "P",
      name: "Patio",
      at: "im Patio",
      ground: "stone",
      tint: "#c8c7a2",
      label: { row: 5, col: 4 },
    },
    {
      key: "C",
      name: "Camilos Wohnung",
      at: "in Camilos Wohnung",
      ground: "floor",
      tint: "#9cbf7a",
      label: { row: 8, col: 2 },
    },
    {
      key: "D",
      name: "Doras Wohnung",
      at: "in Doras Wohnung",
      ground: "floor",
      tint: "#c9a9cf",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "AAABBBBBB",
    "AAABBBBBB",
    "AALLLLLBB",
    "AALTTPLDD",
    "AALTPPLDD",
    "CCLPPPLDD",
    "CCLLLLLDD",
    "CCCCCCDDD",
    "CCCCCCDDD",
  ],
  thingMap: [
    "sc.tbb.tc",
    "...s..uuu",
    "t.....p..",
    "p......sb",
    "bbp..p..b",
    ".....c.ut",
    "cupc...ut",
    "tuu.....t",
    "tts.bb.cp",
  ],
  things: {
    b: "bed",
    c: "chair",
    p: "plant",
    s: "shelf",
    t: "table",
    u: "rug",
  },
  // The L-shaped rug and kitchen counter in Camilo's flat.
  shapes: [
    [
      { row: 6, col: 1 },
      { row: 7, col: 1 },
      { row: 7, col: 2 },
    ],
    [
      { row: 7, col: 0 },
      { row: 8, col: 0 },
      { row: 8, col: 1 },
    ],
  ],
  pieces: [
    { at: { row: 0, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 6 }, rows: 1, cols: 3 },
    { at: { row: 3, col: 8 }, rows: 2, cols: 1 },
    { at: { row: 4, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 7 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 8 }, rows: 3, cols: 1 },
    { at: { row: 8, col: 4 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Ana",
      pronoun: "sie",
      clue: {
        text: "Sie war in keiner Ecke ihres Bereichs.",
        ...own((c) => !inCorner(c)),
      },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bea",
      pronoun: "sie",
      clue: {
        text: "Sie war südlich von Ana.",
        ...about(["A"], southOfAna),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "C",
      name: "Camilo",
      pronoun: "er",
      clue: { text: "Er war allein.", ...alone() },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "D",
      name: "Dora",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Regal oder einem Tisch.",
        ...own((c) => c.beside(c.cell, "shelf") || c.beside(c.cell, "table")),
      },
      colour: "#4338ca",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Esperanza",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Bett.",
        ...on("bed"),
        global: true,
        check: onlyOneOnABed,
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Federico",
      pronoun: "er",
      clue: { text: "Er war neben einer Pflanze.", ...beside("plant") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gloria",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#ea580c",
      face: "\u{1F467}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Horacio",
      pronoun: "er",
      clue: { text: "Er war auf einem Teppich.", ...on("rug") },
      colour: "#1e3a8a",
      face: "\u{1F466}\u{1F3FD}",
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
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
  ],
  rules: [
    {
      text: "Ana, Bea, Camilo und Dora waren jeweils in ihrer eigenen Wohnung.",
      unary: inOwnFlat,
    },
  ],
  hints: [
    {
      text: "Laut der allgemeinen Regel ist Dora in ihrer Wohnung. Sie ist neben einem Regal oder Tisch, kann laut Esperanza aber nicht auf einem Bett sein - also ist sie in C8. Schließe den Rest von C8 aus.",
    },
    {
      text: "Camilo ist allein in seiner Wohnung (laut der allgemeinen Regel), also ist Horacio nicht auf dem Teppich dort und auch nicht in C8. Damit bleiben für Horacio nur die zwei Teppichfelder in Beas Wohnung. Schließe den Rest von R2 aus.",
    },
    {
      text: "Bea ist in ihrer Wohnung und südlich von Ana, kann also nicht in R1 sein. Das isoliert Bea in R3 C9, und das isoliert Horacio in R2 C7.",
      place: { B: { row: 2, col: 8 }, H: { row: 1, col: 6 } },
    },
    {
      text: "Ana ist in ihrer Wohnung und nördlich von Bea. Damit ist sie in R1, und da sie in keiner Ecke ist, in R1 C2.",
      place: { A: { row: 0, col: 1 } },
    },
    {
      text: "Esperanza ist nicht in Camilos Wohnung, denn Camilo ist dort allein. Das isoliert sie auf dem letzten Bettfeld außerhalb von Camilos Wohnung, R5 C1. Sie war die einzige Person auf einem Bett, also schließe alle anderen Bettfelder aus.",
      place: { E: { row: 4, col: 0 } },
    },
    {
      text: "Jemand muss in R9 C4 sein, dem letzten freien Feld in R9. Das kann nur Camilo sein. Er war allein, also schließe den Rest seiner Wohnung aus.",
      place: { C: { row: 8, col: 3 } },
    },
    {
      text: "Das isoliert Gloria auf dem letzten Stuhl, und das isoliert Federico auf dem letzten Feld neben einer Pflanze. Außerdem muss jemand in R8 C8 sein, dem letzten freien Feld in R8 - das muss Dora sein.",
      place: {
        G: { row: 5, col: 5 },
        F: { row: 3, col: 2 },
        D: { row: 7, col: 7 },
      },
    },
    {
      text: "Damit bleibt für Valentina nur das letzte Feld: allein auf dem Balkon mit Federico. Federico ist der Mörder!",
      place: { V: { row: 6, col: 4 } },
    },
  ],
  solution: {
    A: { row: 0, col: 1 },
    B: { row: 2, col: 8 },
    C: { row: 8, col: 3 },
    D: { row: 7, col: 7 },
    E: { row: 4, col: 0 },
    F: { row: 3, col: 2 },
    G: { row: 5, col: 5 },
    H: { row: 1, col: 6 },
    V: { row: 6, col: 4 },
  },
};
