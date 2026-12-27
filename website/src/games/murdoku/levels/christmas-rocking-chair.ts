/**
 * Opas Schaukelstuhl: a house round a snowy courtyard on Christmas Eve, and
 * the child who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 32 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/32. Opas Schaukelstuhl.png`, a
 * small, blurry photo of the page without a solution sheet - the solver
 * proves the solution is the only one). Title, story, map, figures and clues
 * are the book's; the hints are written here.
 *
 * Read from the page: the chairs are the rocking chairs of the title (the
 * same picture as in case 4) - somebody can sit in them, and so in the
 * double bed. The poinsettias, nutcrackers, snow firs, the bread oven and
 * the globe are hatched; the dining table, the fireplace, the well in the
 * courtyard and the desk are furniture nobody stands on. Dining table,
 * fireplace, desk and bed are one piece each.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  cornerOf,
  directionOf,
  figure,
  rowsNorthOf,
  santa,
  santaWithAKid,
  teamInRow,
  withSomebodyOn,
  withSomebodySitting,
} from "../engine/christmas";
import {
  alone,
  all,
  beside,
  column,
  counting,
  inArea,
  own,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The last row and column of the map, counted from 0. */
const LAST = 9;

/** Whether another figure in the suspect's area stood beside the bed. */
function withSomebodyBesideTheBed(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").some((id) => {
    const there = c.cellOf(id);
    return id !== c.self && there !== undefined && c.beside(there, "bed");
  });
}

/**
 * Whether the suspect's area holds a thing of this id or kind - nobody can be
 * with somebody who lay or sat, or beside the bed, in a room without one.
 *
 * @param what - the thing's id or kind
 * @returns the check of the suspect's own field
 */
function areaHas(what: string): (c: Context) => boolean {
  return (c) =>
    c.cellsOf(c.areaOf(c.cell) ?? "").some((cell) => c.is(cell, what));
}

/**
 * Solver aid: Gus was alone, so nobody placed so far may share his area.
 *
 * @param c - the placement so far
 * @returns whether Gus can still be alone
 */
function gusStillAlone(c: Context): boolean {
  const gus = c.cellOf("G");
  return gus === undefined || c.peopleIn(c.areaOf(gus) ?? "").length === 1;
}

/** Whether the suspect's field is off the edge of the map. */
function offTheEdge(c: Context): boolean {
  const { row, col } = c.cell;
  return row > 0 && row < LAST && col > 0 && col < LAST;
}

/** The case. */
export const CHRISTMAS_ROCKING_CHAIR: Level = {
  id: "christmas-rocking-chair",
  name: "Opas Schaukelstuhl",
  series: { book: "christmas", number: 32 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Haus. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "S",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#a08474",
      label: { row: 2, col: 0 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 2, col: 8 },
    },
    {
      key: "R",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#b9826b",
      label: { row: 6, col: 2 },
    },
    {
      key: "I",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "snow",
      tint: "#f1f5f9",
      label: { row: 5, col: 5 },
    },
    {
      key: "E",
      name: "Eingangsbereich",
      at: "im Eingangsbereich",
      ground: "floor",
      tint: "#f1e7da",
      label: { row: 6, col: 0 },
    },
    {
      key: "V",
      name: "Veranda",
      at: "auf der Veranda",
      ground: "floor",
      tint: "#c9c5c0",
      label: { row: 6, col: 9 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#d9b8b0",
      label: { row: 9, col: 1 },
    },
    {
      key: "B",
      name: "Elternschlafzimmer",
      at: "im Elternschlafzimmer",
      ground: "floor",
      tint: "#f5ecd9",
      label: { row: 7, col: 4 },
    },
    {
      key: "A",
      name: "Arbeitszimmer",
      at: "im Arbeitszimmer",
      ground: "floor",
      tint: "#9c8270",
      label: { row: 9, col: 8 },
    },
  ],
  areaMap: [
    "SSSSWWWWWW",
    "SSSSWWWWWW",
    "SSRRRRRWWW",
    "EERIIIRWWW",
    "EERIIIRVVV",
    "EERIIIRVVV",
    "EERRRRRVVV",
    "KKKBBBBAAA",
    "KKKBBBBAAA",
    "KKKBBBBAAA",
  ],
  thingMap: [
    "pttt.kk...",
    ".....c....",
    "....p.....",
    ".n..f.pc.c",
    "....w...c.",
    "n..f...c..",
    "....pp.c..",
    "o......dd.",
    "....bb....",
    "p.p.bb...g",
  ],
  things: {
    b: "bed",
    c: "rockingChair",
    d: "desk",
    f: "snowFir",
    g: "globe",
    k: "fireplace",
    n: "nutcracker",
    o: "brickOven",
    p: "poinsettia",
    t: "table",
    w: "well",
  },
  extraThings: {
    ...CHRISTMAS_THINGS,
    bed: { name: "Doppelbett", emoji: "\u{1F6CF}\u{FE0F}", standable: true },
    well: { name: "Brunnen", emoji: "\u{26F2}", standable: false },
    globe: { name: "Globus", emoji: "\u{1F310}", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 1 }, rows: 1, cols: 3 },
    { at: { row: 0, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 4 }, rows: 2, cols: 2 },
  ],
  suspects: [
    figure("A", {
      text: "Ich war in der vierten Spalte und mit jemandem zusammen, der neben dem Doppelbett war.",
      ...all(
        column(4),
        own(areaHas("bed")),
        counting(withSomebodyBesideTheBed),
      ),
    }),
    figure("E", {
      text: "Ich war in einer Ecke der Veranda. Ich war nicht am Rand des Plans.",
      ...all(cornerOf("V"), own(offTheEdge)),
    }),
    figure("F", {
      text: "Ich war im Bereich mit den Nussknackern.",
      ...inArea("E"),
    }),
    figure("G", {
      text: "Ich war allein und genau eine Zeile südlich von Emma.",
      ...all(alone(), rowsNorthOf("E", -1)),
    }),
    figure("I", { text: "Ich war im Flur.", ...inArea("R") }),
    figure("J", {
      text: "Ich war mit jemandem zusammen, der lag.",
      ...all(own(areaHas("bed")), withSomebodyOn("bed")),
    }),
    figure("N", {
      text: "Ich war westlich von Gus.",
      ...directionOf("G", "west"),
    }),
    figure("O", {
      text: "Ich war mit jemandem zusammen, der saß.",
      ...all(own(areaHas("seat")), withSomebodySitting()),
    }),
    figure("V", {
      text: "Ich war neben einem Weihnachtsstern.",
      ...beside("poinsettia"),
    }),
    santa(),
  ],
  rules: [
    {
      text: "In der untersten Zeile war jemand vom Weihnachtsteam.",
      check: teamInRow(10),
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  prune: gusStillAlone,
  hints: [
    {
      text: "Astro war in Spalte 4 mit jemandem zusammen, der neben dem Doppelbett war - das Bett steht im Elternschlafzimmer, also war Astro dort. Jojo war mit jemandem zusammen, der lag: auch Jojo war im Schlafzimmer, und jemand lag im Bett. Das Schlafzimmer hat drei Zeilen - es ist mit diesen dreien voll.",
    },
    {
      text: "Gus war allein, genau eine Zeile südlich von Emma. Emma war in einer Ecke der Veranda, nicht am Rand: R5 C8 oder R7 C8. Zeile 8 ist im Schlafzimmer besetzt - also Emma in R5 C8 und Gus in Zeile 6. Allein sein kann er dort nur im Innenhof: R6 C5 oder R6 C6.",
      place: { E: { row: 4, col: 7 } },
    },
    {
      text: "Wer im Bett lag, steht in Spalte 5 oder 6 - wie Gus. Neben dem Bett (nicht im Bett) war jemand außer Astro: Das ist Jojo, und die Spalten 4 bis 6 sind vergeben - Jojo war in Spalte 7, R9 C7 oder R10 C7. Astro bleibt R8 C4.",
      place: { A: { row: 7, col: 3 } },
    },
    {
      text: "Óscar war mit jemandem zusammen, der saß. Die Stühle der Veranda liegen in Emmas Zeile, Gus' Zeile oder Emmas Spalte, R2 C6 in Spalte 5 oder 6. Es bleibt der Stuhl in R4 C10 im Wohnzimmer - dort saß jemand, und Óscar war in Spalte 9 dabei.",
    },
    {
      text: "Fritz war im Eingangsbereich, Zeile 4 ist besetzt: R7 C1 oder R7 C2. Iris war im Flur - frei ist dort nur noch Spalte 3, und Zeile 4 und 7 sind besetzt: Iris war in R3 C3.",
      place: { I: { row: 2, col: 2 } },
    },
    {
      text: "Im Bett lag Nora oder Vega - alle anderen haben schon ihren Platz, und der Weihnachtsmann wäre im vollen Schlafzimmer nicht allein mit einem Kind. Die oder der andere, Óscar und wer in R4 C10 saß, teilen sich die Zeilen 1, 2 und 4. Frei sind noch die Spalten 9, 10 und eine der Spalten 1 und 2: Diese Person ist im Esszimmer in R2 C1 oder R2 C2, Óscar also in R1 C9. Wer im Esszimmer ist, ist dort allein - das kann nicht der Weihnachtsmann sein. Er saß also selbst in R4 C10, allein mit Óscar.",
      place: { O: { row: 0, col: 8 }, W: { row: 3, col: 9 } },
    },
    {
      text: "Vega war neben einem Weihnachtsstern - im Bett geht das nicht, also war Vega im Esszimmer in R2 C1 und Nora lag im Bett. Fritz war damit in R7 C2.",
      place: { V: { row: 1, col: 0 }, F: { row: 6, col: 1 } },
    },
    {
      text: "Nora war westlich von Gus: Nora in Spalte 5, Gus in R6 C6. In der untersten Zeile war jemand vom Weihnachtsteam - das ist Jojo in R10 C7, Nora lag in R9 C5. Óscar war allein mit dem Weihnachtsmann - Óscar hat ihn gesehen!",
      place: {
        G: { row: 5, col: 5 },
        J: { row: 9, col: 6 },
        N: { row: 8, col: 4 },
      },
    },
  ],
  solution: {
    O: { row: 0, col: 8 },
    V: { row: 1, col: 0 },
    I: { row: 2, col: 2 },
    W: { row: 3, col: 9 },
    E: { row: 4, col: 7 },
    G: { row: 5, col: 5 },
    F: { row: 6, col: 1 },
    A: { row: 7, col: 3 },
    N: { row: 8, col: 4 },
    J: { row: 9, col: 6 },
  },
};
