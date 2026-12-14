/**
 * Haialarm: a lounge, the pool, the bar, the massage parlour, the promenade,
 * the beach, the lifeguard tower and the sea at Myrtle Beach, South Carolina -
 * and a murdered bather.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/41. Haialarm.png`,
 * solution sheet `Lösungen 1-80/Lösungen 41-42.png` in the book folder, English edition -
 * the solver proves the solution is the only one). The victim is alone in
 * the sea with Hollie, who killed her.
 *
 * The map is nine rows by eleven columns. The tables (the one in the bar over
 * two fields), the plants, the sharks and the rocks cannot be stood on, as
 * the empty grid on the page greys them out; the chairs and the towels (each
 * over two fields) can. The empty pool and the sea can be walked in.
 *
 * The photo of the page cuts off the third column of suspects. Their names
 * are not legible beyond the first letters, so Chloe, Frank and Octavia are
 * placeholders with the right initial and pronoun. Their clues and the end of
 * the second rule are reconstructed from the English solution steps, not read
 * off the page: Chloe was on the beach ("C, who is on the Beach"), Frank was
 * the only person sitting on a chair ("per F's clue ... not in a chair", "the
 * only remaining chairs for F"), the victim's clue is the usual one, and each
 * empty column holds a shark ("each empty column contains a shark") - the
 * visible fragments ("Er war d... Person ... einem S...", "In beiden leeren
 * ... ist jeweils ...") agree. The last word of the subtitle is cut off as
 * well; "Rettungsschwimmer" fits its first letters.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the columns of the sharks */
import {
  all,
  beside,
  column,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Cell, Context, Level } from "../engine/types";

/** The columns with a shark in them, counted from nought. */
const SHARK_COLUMNS: readonly number[] = [0, 3, 5, 10];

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

/** The columns nobody stands in, counted from nought. */
function emptyColumns(c: Context): readonly number[] {
  const taken = new Set(c.people().map((id) => (c.cellOf(id) as Cell).col));
  return Array.from({ length: c.cols }, (_, col) => col).filter(
    (col) => !taken.has(col),
  );
}

/** The case. */
export const SHARK_ALARM: Level = {
  id: "shark-alarm",
  name: "Haialarm",
  series: { book: "worldTravel", number: 41 },
  story:
    "Es gibt Situationen, die selbst ein Rettungsschwimmer nicht verhindern kann.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "L",
      name: "Lounge",
      at: "in der Lounge",
      ground: "floor",
      tint: "#c9b3d9",
      label: { row: 3, col: 0 },
    },
    {
      key: "P",
      name: "Pool",
      at: "im Pool",
      ground: "water",
      tint: "#a9dbe6",
      label: { row: 0, col: 4 },
    },
    {
      key: "B",
      name: "Bar",
      at: "in der Bar",
      ground: "floor",
      tint: "#e3d3e3",
      label: { row: 2, col: 5 },
    },
    {
      key: "M",
      name: "Massagesalon",
      at: "im Massagesalon",
      ground: "floor",
      tint: "#e6c3d6",
      label: { row: 2, col: 9 },
      labelOverhang: true,
    },
    {
      key: "S",
      name: "Strandpromenade",
      at: "auf der Strandpromenade",
      ground: "stone",
      tint: "#efe3c6",
      label: { row: 3, col: 4 },
    },
    {
      key: "T",
      name: "Strand",
      at: "am Strand",
      ground: "sand",
      tint: "#f2db8c",
      label: { row: 5, col: 5 },
    },
    {
      key: "R",
      name: "Rettungsturm",
      at: "im Rettungsturm",
      ground: "floor",
      tint: "#f0c9b0",
      label: { row: 7, col: 7 },
      labelOverhang: true,
    },
    {
      key: "W",
      name: "Meer",
      at: "im Meer",
      ground: "water",
      tint: "#5b9bd5",
      label: { row: 8, col: 5 },
    },
  ],
  areaMap: [
    "LLPPPPPPPMM",
    "LLPBBBBPPMM",
    "LLPBBBBPPMM",
    "LLLSSSSSSSM",
    "SSSSTTTTTSS",
    "TTTTTTTTTTT",
    "TTWWWWWRRRT",
    "WWWWWWWRRRW",
    "WWWWWWWWWWW",
  ],
  thingMap: [
    "..........c",
    ".t.pt.p..th",
    ".c..t.c...h",
    "...........",
    "....cc..c..",
    "hcchh.hh.hh",
    "ht...s.....",
    "s...r...t..",
    "...s.....rs",
  ],
  things: {
    c: "chair",
    h: "towel",
    p: "plant",
    r: "boulder",
    s: "shark",
    t: "table",
  },
  extraThings: {
    towel: { name: "Handtuch", emoji: "\u{1F7E9}", standable: true },
  },
  pieces: [
    { at: { row: 1, col: 4 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 10 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 5, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 6 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 9 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Aaron",
      pronoun: "er",
      clue: { text: "Er war in der Bar.", ...inArea("B") },
      colour: "#9a3412",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Briggs",
      pronoun: "er",
      clue: { text: "Er war neben einem Stuhl.", ...beside("chair") },
      colour: "#15803d",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "C",
      name: "Chloe",
      pronoun: "sie",
      clue: { text: "Sie war am Strand.", ...inArea("T") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Devin",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FC}\u{200D}\u{1F9B2}",
    },
    {
      id: "E",
      name: "Emilia",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Handtuch.", ...on("towel") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "F",
      name: "Frank",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gina",
      pronoun: "sie",
      clue: { text: "Sie war im Massagesalon.", ...inArea("M") },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Hollie",
      pronoun: "sie",
      clue: { text: "Sie war in der ersten Spalte.", ...column(1) },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Octavia",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FD}",
    },
  ],
  rules: [
    { text: "Es gibt zwei leere Spalten.", note: true },
    {
      text: "In beiden leeren Spalten ist jeweils ein Hai.",
      check: (c: Context): boolean =>
        emptyColumns(c).every((col) => SHARK_COLUMNS.includes(col)),
    },
  ],
  hints: [
    {
      text: "Es gibt zwei leere Spalten, und in jeder ist ein Hai. Hollie ist in C1, also ist diese Spalte nicht leer. Von C4, C6 und C11 sind zwei leer.",
    },
    {
      text: "Aaron war in der Bar, aber laut Frank nicht auf einem Stuhl. Er war also in C4 oder C6, damit können C4 und C6 nicht beide leer sein. C11 muss eine der beiden leeren Spalten sein - sperre C11.",
    },
    {
      text: "Emilia kann nicht in C1 sein, dort ist Hollie. Alle anderen Handtücher liegen in R6, also ist Emilia in dieser Reihe: Sperre R6 C1 und jedes Feld in R6 ohne Handtuch. Chloe ist am Strand und kann jetzt nur noch in R5 sein, in C7 oder C8 (laut Frank sitzt sie nicht auf einem Stuhl). Sperre den Rest von R5.",
    },
    {
      text: "Die einzigen Stühle, die Frank noch bleiben, sind beide in R3 (C2 und C7) - sperre den Rest von R3. Damit stehen Aaron in der Bar und Gina im Massagesalon fest (und C4 ist die andere leere Spalte).",
      place: { A: { row: 1, col: 5 }, G: { row: 0, col: 9 } },
    },
    {
      text: "Damit bleibt Briggs nur das letzte freie Feld neben einem Stuhl, dann stehen Frank, Chloe und Emilia fest.",
      place: {
        B: { row: 3, col: 1 },
        F: { row: 2, col: 6 },
        C: { row: 4, col: 7 },
        E: { row: 5, col: 4 },
      },
    },
    {
      text: "Damit bleibt Devin nur das letzte freie Feld neben einem Tisch. Das lässt Hollie nur das letzte Feld in C1, dann Octavia - allein im Meer mit Hollie. Hollie ist die Mörderin!",
      place: {
        D: { row: 6, col: 8 },
        H: { row: 8, col: 0 },
        V: { row: 7, col: 2 },
      },
    },
  ],
  solution: {
    A: { row: 1, col: 5 },
    B: { row: 3, col: 1 },
    C: { row: 4, col: 7 },
    D: { row: 6, col: 8 },
    E: { row: 5, col: 4 },
    F: { row: 2, col: 6 },
    G: { row: 0, col: 9 },
    H: { row: 8, col: 0 },
    V: { row: 7, col: 2 },
  },
};
