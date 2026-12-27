/**
 * Der Schlitten parkt ein: a house with garage and street on Christmas Eve,
 * and the child who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 54 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/54. Der Schlitten parkt ein.png`,
 * a small, blurry photo of the page without a solution sheet - the solver
 * proves the solution is the only one). Title, story, map, figures and clues
 * are the book's; the hints are written here.
 *
 * Read from the page: the cars, the sleigh of the Weihnachtsmann, the double
 * bed, the chairs and the two carpets are not hatched - somebody can stand,
 * sit or lie there. The snow firs, the pictures, the crates in the pantry,
 * the Christmas tree, the oven and the festive table are hatched or
 * furniture nobody stands on. Cars, sleigh, bed, Christmas tree, festive
 * table and carpets are one piece each.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  apart,
  besideCount,
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  cornerOf,
  figure,
  onCount,
  rowsNorthOf,
  santa,
  santaWithAKid,
  together,
} from "../engine/christmas";
import { about, all, beside, counting, inArea, on, own } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many columns east of Zoe the person on a carpet was. */
const ZOE_GAP = 3;

/** Whether exactly one of Jojo and Zoe stood on the Straße with Tom. */
function withJojoOrZoe(c: Context): boolean {
  const there = ["J", "Z"].filter((id) => {
    const cell = c.cellOf(id);
    return cell !== undefined && c.areaOf(cell) === c.areaOf(c.cell);
  });
  return there.length === 1;
}

/** Whether somebody stood on a carpet three columns east of the suspect. */
function carpetThreeEast(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      there !== undefined &&
      there.col === c.cell.col + ZOE_GAP &&
      c.is(there, "rug")
    );
  });
}

/** Whether any field three columns east of the suspect holds a carpet. */
function carpetColumnThreeEast(c: Context): boolean {
  const col = c.cell.col + ZOE_GAP;
  return Array.from({ length: c.rows }, (_, row) => row).some((row) =>
    c.is({ row, col }, "rug"),
  );
}

/** The case. */
export const CHRISTMAS_SLEIGH_PARKS: Level = {
  id: "christmas-sleigh-parks",
  name: "Der Schlitten parkt ein",
  series: { book: "christmas", number: 54 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Haus. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "snow",
      tint: "#e2e8f0",
      label: { row: 5, col: 0 },
    },
    {
      key: "G",
      name: "Garage",
      at: "in der Garage",
      ground: "stone",
      tint: "#d4d4d8",
      label: { row: 3, col: 4 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 3, col: 8 },
    },
    {
      key: "E",
      name: "Eingangsbereich",
      at: "im Eingangsbereich",
      ground: "floor",
      tint: "#f1e7da",
      label: { row: 5, col: 4 },
    },
    {
      key: "F",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#b9826b",
      label: { row: 5, col: 9 },
    },
    {
      key: "N",
      name: "Eingang",
      at: "im Eingang",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 6, col: 0 },
    },
    {
      key: "P",
      name: "Speisekammer",
      at: "in der Speisekammer",
      ground: "floor",
      tint: "#d29b7f",
      label: { row: 7, col: 4 },
    },
    {
      key: "Z",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#9c8270",
      label: { row: 8, col: 9 },
    },
    {
      key: "B",
      name: "Elternschlafzimmer",
      at: "im Elternschlafzimmer",
      ground: "floor",
      tint: "#f5ecd9",
      label: { row: 11, col: 3 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#d9b8b0",
      label: { row: 11, col: 10 },
    },
  ],
  areaMap: [
    "SSSGGGGWWWWW",
    "SSSGGGGWWWWW",
    "SSSGGGGWWWWW",
    "SSSGGGGWWWWW",
    "SSSEEEEFFFFF",
    "SSSEEEEFFFFF",
    "NNNNPPPFFZZZ",
    "NNNNPPPFFZZZ",
    "NNNNPPPFFZZZ",
    "BBBBBBBFFKKK",
    "BBBBBBBFFKKK",
    "BBBBBBBFFKKK",
  ],
  thingMap: [
    "f.f.cc..b.xx",
    "..........xx",
    ".a..sss.h...",
    ".a..........",
    "f..b..b.b..b",
    "..f.........",
    "...fk.....t.",
    ".......r..t.",
    "f.f...kr..t.",
    ".....h.r.b..",
    "dd.rr..r....",
    "dd.........o",
  ],
  things: {
    a: "car",
    b: "framedPicture",
    c: "car",
    d: "bed",
    f: "snowFir",
    h: "chair",
    k: "crate",
    o: "brickOven",
    r: "rug",
    s: "sleigh",
    t: "table",
    x: "christmasTree",
  },
  extraThings: {
    ...CHRISTMAS_THINGS,
    sleigh: {
      ...CHRISTMAS_THINGS.sleigh,
      name: "Schlitten des Weihnachtsmanns",
    },
    framedPicture: {
      name: "Bild",
      emoji: "\u{1F5BC}\u{FE0F}",
      standable: false,
    },
    table: {
      name: "Festtisch",
      emoji: "\u{1F7EB}",
      standable: false,
      kinds: ["furniture"],
    },
    christmasTree: {
      name: "Weihnachtsbaum",
      emoji: "\u{1F384}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 10 }, rows: 2, cols: 2 },
    { at: { row: 2, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 2, col: 4 }, rows: 1, cols: 3 },
    { at: { row: 6, col: 10 }, rows: 3, cols: 1 },
    { at: { row: 7, col: 7 }, rows: 4, cols: 1 },
    { at: { row: 10, col: 0 }, rows: 2, cols: 2 },
    { at: { row: 10, col: 3 }, rows: 1, cols: 2 },
  ],
  suspects: [
    figure("A", {
      text: "Ich war in einer Ecke des Eingangs.",
      ...cornerOf("N"),
    }),
    figure("E", {
      text: "Ich war neben dem Schlitten des Weihnachtsmanns oder dem Festtisch.",
      ...own((c) => c.beside(c.cell, "sleigh") || c.beside(c.cell, "table")),
    }),
    figure("F", {
      text: "Ich war in einer Ecke des Wohnzimmers.",
      ...cornerOf("W"),
    }),
    figure("G", {
      text: "Ich war mit Nora und mit Leo zusammen.",
      ...all(together("N"), together("L")),
    }),
    figure("J", {
      text: "Ich war in der dritten oder vierten Spalte.",
      ...own((c) => c.cell.col === 2 || c.cell.col === 3),
    }),
    figure("L", { text: "Ich war auf einem Teppich.", ...on("rug") }),
    figure("N", {
      text: "Ich war in einer ungeraden Spalte.",
      ...own((c) => c.cell.col % 2 === 0),
    }),
    figure("O", {
      text: "Ich war genau eine Zeile südlich von Astro. Ich war nicht mit Zoe zusammen.",
      ...all(rowsNorthOf("A", -1), apart("Z")),
    }),
    figure("T", {
      text: "Ich war neben einem Auto. Ich war mit Jojo oder Zoe auf der Straße, aber nicht mit beiden.",
      ...all(beside("car"), inArea("S"), about(["J", "Z"], withJojoOrZoe)),
    }),
    figure("V", { text: "Ich war auf der Straße.", ...inArea("S") }),
    figure("Z", {
      text: "Drei Spalten östlich von mir war jemand auf einem Teppich.",
      ...all(own(carpetColumnThreeEast), counting(carpetThreeEast)),
    }),
    santa(),
  ],
  rules: [
    {
      text: "Genau eine Person war neben einem Auto.",
      check: besideCount("car", 1),
    },
    {
      text: "Genau zwei Personen waren auf Teppichen.",
      check: onCount("rug", 2),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Tom und Vega waren auf der Straße, dazu Jojo oder Zoe - also drei Personen auf der Straße, und die hat nur die Spalten 1 bis 3. Diese drei Spalten gehören also den dreien auf der Straße.",
    },
    {
      text: "Astro war in einer Ecke des Eingangs: R7 C1, R9 C4 oder die Tannen. Spalte 1 gehört der Straße - Astro war in R9 C4. Óscar war genau eine Zeile südlich von ihr: in Zeile 10.",
      place: { A: { row: 8, col: 3 } },
    },
    {
      text: "Jojo war in Spalte 3 oder 4. Spalte 4 gehört Astro, also Spalte 3 - und die gehört der Straße: Jojo war auf der Straße, Zoe nicht. Drei Spalten östlich von Zoe war jemand auf einem Teppich; die Spalten 1 bis 3 sind vergeben, also war Zoe in Spalte 5 und jemand auf dem Teppich im Flur (Spalte 8).",
    },
    {
      text: "Leo war auf einem Teppich. Spalte 4 und 5 sind vergeben, also lag Leo auf dem Teppich im Flur in Spalte 8. Genau zwei Personen waren auf Teppichen: Die zweite kann nur auf dem Teppich im Schlafzimmer in R11 C5 sein - das ist Zoe. Leo war dann in R8 C8, denn die Zeilen 9 bis 11 sind vergeben.",
      place: { Z: { row: 10, col: 4 }, L: { row: 7, col: 7 } },
    },
    {
      text: "Fritz war in einer Ecke des Wohnzimmers. Spalte 8 gehört Leo, R1 C12 ist der Weihnachtsbaum - Fritz war in R4 C12.",
      place: { F: { row: 3, col: 11 } },
    },
    {
      text: "Genau eine Person war neben einem Auto - das ist Tom; niemand sonst darf neben einem Auto stehen. Wer kann in die oberste Zeile? R1 C1 und R1 C3 sind Tannen, in der Garage wäre man neben dem Auto, R1 C8 ist Leos Spalte, und im Wohnzimmer wäre der Weihnachtsmann nur mit Fritz, keinem Kind. Es bleibt Vega in R1 C2. Tom war in Spalte 1 neben dem Auto: R3 C1 (Zeile 4 gehört Fritz).",
      place: { V: { row: 0, col: 1 }, T: { row: 2, col: 0 } },
    },
    {
      text: "Emma war neben dem Schlitten oder dem Festtisch: R2 C6 liegt neben dem Auto, also R2 C7 oder R7 C10. Wäre sie in R7 C10, blieben Gus und Nora im Flur die Spalten 9 und 11 und Óscar und dem Weihnachtsmann die Spalten 6 und 7 - Óscar käme zu Zoe ins Schlafzimmer, und der Weihnachtsmann fände kein Kind mehr für sich allein. Emma war in R2 C7, Jojo blieb nur R5 C3.",
      place: { E: { row: 1, col: 6 }, J: { row: 4, col: 2 } },
    },
    {
      text: "Frei sind noch die Zeilen 6, 7 und 12 und die Spalten 6, 9, 10 und 11. Der Weihnachtsmann war allein mit einem Kind: Im Flur sind Leo, Gus und Nora, R6 C6 und R7 C10 bleiben leer, und in der Küche bei Óscar müsste Gus oder Nora in Spalte 6 außerhalb des Flurs stehen. Er war also in R12 C6 bei Zoe - und Óscar nicht im Schlafzimmer: R10 C9 ließe Gus und Nora keine Spalte für Zeile 7, also R10 C11.",
      place: { W: { row: 11, col: 5 }, O: { row: 9, col: 10 } },
    },
    {
      text: "Gus war mit Nora und Leo im Flur. Für die beiden bleiben die Spalten 9 und 10 und die Zeilen 6 und 7. In Zeile 7 gehört zum Flur nur noch R7 C9, und Nora braucht eine ungerade Spalte: Nora war in R7 C9, Gus in R6 C10. Zoe war allein mit dem Weihnachtsmann - Zoe hat ihn gesehen!",
      place: { N: { row: 6, col: 8 }, G: { row: 5, col: 9 } },
    },
  ],
  solution: {
    V: { row: 0, col: 1 },
    E: { row: 1, col: 6 },
    T: { row: 2, col: 0 },
    F: { row: 3, col: 11 },
    J: { row: 4, col: 2 },
    G: { row: 5, col: 9 },
    N: { row: 6, col: 8 },
    L: { row: 7, col: 7 },
    A: { row: 8, col: 3 },
    O: { row: 9, col: 10 },
    Z: { row: 10, col: 4 },
    W: { row: 11, col: 5 },
  },
};
