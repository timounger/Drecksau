/**
 * Hausmusik an Heiligabend: a family house on Christmas Eve, and the child
 * who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 26 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/26. Hausmusik an Heiligabend.pdf`,
 * solution grid in `26. Hausmusik an Heiligabend - Lösung.pdf`). Title,
 * story, map, figures and clues are the book's; the solution sheet shows
 * only the solved grid, so the hints are written here. The Weihnachtsmann
 * sits on the bench in the entrance, alone with Hugo: Hugo saw him.
 *
 * Read from the page: the nutcrackers, the poinsettias, the candelabras,
 * the light star, the piano and the dining table are hatched - nobody
 * stands there. The two benches are not hatched; they are seats. No clue
 * names them - Hugo's "mit jemandem zusammen, der saß" only asks for a
 * seat - but the page draws two snowy wooden benches over two fields each,
 * so they are one piece each, called "Bank" and drawn as a bench.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  figure,
  inAreaCorner,
  kidInColumn,
  santa,
  santaWithAKid,
  together,
  withSomebodySitting,
} from "../engine/christmas";
import { about, all, beside, column, inArea, own, row } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stands west of Gus - in a column further left. */
function westOfGus(c: Context): boolean {
  const gus = c.cellOf("G");
  return gus !== undefined && c.cell.col < gus.col;
}

/** Whether the suspect stands north-west of Astro - further up and further left. */
function northWestOfAstro(c: Context): boolean {
  const astro = c.cellOf("A");
  return (
    astro !== undefined && c.cell.row < astro.row && c.cell.col < astro.col
  );
}

/** Whether a nutcracker stands in the suspect's area. */
function nutcrackerInArea(c: Context): boolean {
  return c
    .cellsOf(c.areaOf(c.cell) ?? "")
    .some((cell) => c.is(cell, "nutcracker"));
}

/** Whether the suspect is not in Duna's area. */
function notWithDuna(c: Context): boolean {
  const duna = c.cellOf("D");
  return duna !== undefined && c.areaOf(duna) !== c.areaOf(c.cell);
}

/** The case. */
export const CHRISTMAS_HOUSE_MUSIC: Level = {
  id: "christmas-house-music",
  name: "Hausmusik an Heiligabend",
  series: { book: "christmas", number: 26 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Haus. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "E",
      name: "Eingang",
      at: "im Eingang",
      ground: "snow",
      tint: "#e2e8f0",
      label: { row: 1, col: 1 },
    },
    {
      key: "B",
      name: "Eingangsbereich",
      at: "im Eingangsbereich",
      ground: "floor",
      tint: "#f1e7da",
      label: { row: 2, col: 6 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 6, col: 0 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#ecd0cf",
      label: { row: 7, col: 2 },
    },
    {
      key: "S",
      name: "Esszimmer",
      at: "im Esszimmer",
      ground: "floor",
      tint: "#b99a85",
      label: { row: 7, col: 6 },
    },
  ],
  areaMap: [
    "EEEEEBBB",
    "EEEEEBBB",
    "EEWWWWBB",
    "EWWWWWWS",
    "WWWWWWSS",
    "WWWKKSSS",
    "WWKKKSSS",
    "WWKKKSSS",
  ],
  thingMap: [
    ".s...nn.",
    "b..bb...",
    "b.n..p..",
    "...kk...",
    "..p...c.",
    "..c.p...",
    "..p..ttt",
    "n...p...",
  ],
  things: {
    b: "woodBench",
    c: "candelabra",
    k: "uprightPiano",
    n: "nutcracker",
    p: "poinsettia",
    s: "lightStar",
    t: "table",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [
    { at: { row: 1, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 5 }, rows: 1, cols: 3 },
  ],
  suspects: [
    figure("A", {
      text: "Ich war in einer Ecke des Wohnzimmers und westlich von Gus.",
      ...all(
        inArea("W"),
        own((c) => inAreaCorner(c, c.cell)),
        about(["G"], westOfGus),
      ),
    }),
    figure("D", {
      text: "Ich war mit Jojo zusammen und nordwestlich von Astro.",
      ...all(together("J"), about(["A"], northWestOfAstro)),
    }),
    figure("G", { text: "Ich war im Eingangsbereich.", ...inArea("B") }),
    figure("H", {
      text: "Ich war neben dem Lichterstern und mit jemandem zusammen, der saß.",
      ...all(beside("lightStar"), withSomebodySitting()),
    }),
    figure("I", { text: "Ich war in der untersten Zeile.", ...row(8) }),
    figure("J", {
      text: "Ich war in der zweiten Spalte und in einem Bereich mit mindestens einem Nussknacker.",
      ...all(column(2), own(nutcrackerInArea)),
    }),
    figure("T", {
      text: "Ich war in einer ungeraden Spalte. Ich war nicht mit Duna zusammen.",
      ...all(
        own((c) => c.cell.col % 2 === 0),
        about(["D"], notWithDuna),
      ),
    }),
    santa(),
  ],
  rules: [
    { text: "In der letzten Spalte war ein Kind.", check: kidInColumn(8) },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "In der letzten Spalte war ein Kind. Hugo steht neben dem Lichterstern, also weit links, und Tom in einer ungeraden Spalte - Spalte 8 ist gerade. Es bleibt Iris, und sie war in der untersten Zeile: R8 C8.",
      place: { I: { row: 7, col: 7 } },
    },
    {
      text: "Hugo war neben dem Lichterstern im Eingang (R1 C1, R1 C3 oder R2 C2) und mit jemandem zusammen, der saß - auf einer der beiden Bänke im Eingang. Gus war im Eingangsbereich, also ebenfalls in den Zeilen 1 bis 3. Die Zeilen 1 bis 3 gehören damit Hugo, Gus und der Figur auf der Bank.",
    },
    {
      text: "Jojo war in Spalte 2 im Wohnzimmer (nur dort steht ein Nussknacker), Duna mit ihm im Wohnzimmer und Astro in einer Ecke des Wohnzimmers. Auf der Bank im Eingang kann also nur Tom oder der Weihnachtsmann sitzen.",
    },
    {
      text: "Säße Tom auf der Bank, müssten der Weihnachtsmann, Duna, Astro und Jojo in die Zeilen 4 bis 7 - probiere es aus: Dort findet sich keine Verteilung, die alle Hinweise erfüllt. Der Weihnachtsmann sitzt also auf einer Bank im Eingang, allein mit Hugo.",
    },
    {
      text: "Astro steht in einer Ecke des Wohnzimmers westlich von Gus, Duna nordwestlich von Astro und mit Jojo im Wohnzimmer. Tom steht in einer ungeraden Spalte, aber nicht bei Duna: in der Küche.",
      place: {
        A: { row: 4, col: 5 },
        D: { row: 3, col: 2 },
        J: { row: 5, col: 1 },
        T: { row: 6, col: 4 },
      },
    },
    {
      text: "Gus steht im Eingangsbereich in R3 C7. Es bleiben Hugo in R1 C1 und der Weihnachtsmann auf der Bank in R2 C4 - allein mit Hugo im Eingang. Hugo hat den Weihnachtsmann gesehen!",
      place: {
        G: { row: 2, col: 6 },
        H: { row: 0, col: 0 },
        W: { row: 1, col: 3 },
      },
    },
  ],
  solution: {
    H: { row: 0, col: 0 },
    W: { row: 1, col: 3 },
    G: { row: 2, col: 6 },
    D: { row: 3, col: 2 },
    A: { row: 4, col: 5 },
    J: { row: 5, col: 1 },
    T: { row: 6, col: 4 },
    I: { row: 7, col: 7 },
  },
};
