/**
 * Das volle Gasthaus: a village on Christmas Eve, and the child who saw the
 * Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 33 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/33. Das volle Gasthaus.pdf`,
 * solution grid in `33. Das volle Gasthaus - Lösung.pdf`). Title, story,
 * map, figures and clues are the book's; the solution sheet shows only the
 * solved grid, so the hints are written here. The Weihnachtsmann sits on a
 * chair in the inn, alone with Tom: Tom saw him.
 *
 * Read from the page: the snow firs, street lamps, tables, the oven, the
 * bread basket and the rocking horses are hatched - nobody stands there.
 * The red chairs are seats, the straw bales are not hatched and can be
 * stood on. "Eine Ecke der Straße" is a field where the street ends above
 * or below and left or right of it; "die Ecken des Plans" are the four
 * corner fields of the whole map.
 */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  figure,
  inAreaCorner,
  inMapCorner,
  santa,
  santaWithAKid,
  together,
  withSomebodySitting,
} from "../engine/christmas";
import { about, all, alone, beside, inArea, own } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many figures stood in the corners of the map, as the general clue says. */
const IN_CORNERS = 2;

/** Whether the suspect stands south-east of Jojo - further down and further right. */
function southEastOfJojo(c: Context): boolean {
  const jojo = c.cellOf("J");
  return jojo !== undefined && c.cell.row > jojo.row && c.cell.col > jojo.col;
}

/** Whether exactly two figures stood in the corners of the map. */
function twoInCorners(c: Context): boolean {
  const there = c.people().filter((id) => {
    const cell = c.cellOf(id);
    return cell !== undefined && inMapCorner(c, cell);
  });
  return there.length === IN_CORNERS;
}

/** The case. */
export const CHRISTMAS_FULL_INN: Level = {
  id: "christmas-full-inn",
  name: "Das volle Gasthaus",
  series: { book: "christmas", number: 33 },
  story:
    "Heute Nacht bringt der Weihnachtsmann Geschenke ins Dorf. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "G",
      name: "Gasthaus",
      at: "im Gasthaus",
      ground: "floor",
      tint: "#b88a64",
      label: { row: 4, col: 0 },
    },
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 8, col: 4 },
    },
    {
      key: "T",
      name: "Stall",
      at: "im Stall",
      ground: "floor",
      tint: "#dcc08e",
      label: { row: 4, col: 7 },
    },
    {
      key: "B",
      name: "Bäckerei",
      at: "in der Bäckerei",
      ground: "floor",
      tint: "#eab08f",
      label: { row: 5, col: 6 },
    },
    {
      key: "Z",
      name: "Spielzeugladen",
      at: "im Spielzeugladen",
      ground: "floor",
      tint: "#d5e3c4",
      label: { row: 7, col: 6 },
    },
    {
      key: "D",
      name: "Dorfplatz",
      at: "auf dem Dorfplatz",
      ground: "stone",
      tint: "#d4d4d8",
      label: { row: 8, col: 2 },
    },
  ],
  areaMap: [
    "GGGGGSSTT",
    "GGGGGSSTT",
    "GGGGGSSTT",
    "GGGSSSSTT",
    "GGGSSBBTT",
    "DDDSSBBBB",
    "DDDDSSZZZ",
    "DDDDSSZZZ",
    "DDDDSSZZZ",
  ],
  thingMap: [
    ".....f.h.",
    ".....ff..",
    "ctctc.fh.",
    "........h",
    "...l..o.h",
    ".l...k...",
    "f...l.r..",
    "l..l.....",
    ".l.....r.",
  ],
  things: {
    c: "chair",
    f: "snowFir",
    h: "hay",
    k: "breadBasket",
    l: "streetLamp",
    o: "brickOven",
    r: "rockingHorse",
    t: "table",
  },
  extraThings: CHRISTMAS_THINGS,
  suspects: [
    figure("A", {
      text: "Ich war in einer Ecke der Straße.",
      ...all(
        inArea("S"),
        own((c) => inAreaCorner(c, c.cell)),
      ),
    }),
    figure("F", {
      text: "Ich war südöstlich von Jojo.",
      ...about(["J"], southEastOfJojo),
    }),
    figure("G", {
      text: "Ich war allein und neben einer Schneetanne.",
      ...all(alone(), beside("snowFir")),
    }),
    figure("H", {
      text: "Ich war neben einer Schneetanne oder einem Schaukelpferd.",
      ...own(
        (c) => c.beside(c.cell, "snowFir") || c.beside(c.cell, "rockingHorse"),
      ),
    }),
    figure("I", {
      text: "Ich war neben einem Strohballen oder dem Brotkorb.",
      ...own((c) => c.beside(c.cell, "hay") || c.beside(c.cell, "breadBasket")),
    }),
    figure("J", { text: "Ich war in der Bäckerei.", ...inArea("B") }),
    figure("N", { text: "Ich war mit Hugo zusammen.", ...together("H") }),
    figure("T", {
      text: "Ich war in einer ungeraden Zeile und mit jemandem zusammen, der saß.",
      ...all(
        own((c) => c.cell.row % 2 === 0),
        withSomebodySitting(),
      ),
    }),
    santa(),
  ],
  rules: [
    {
      text: "Genau zwei Figuren waren in den Ecken des Plans.",
      check: twoInCorners,
    },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Gesessen werden kann nur auf den drei Stühlen im Gasthaus, alle in Zeile 3. Tom war mit jemandem zusammen, der saß: Tom war im Gasthaus, in einer ungeraden Zeile außer 3 - also in Zeile 1 oder 5 -, und jemand saß in Zeile 3 auf einem Stuhl.",
    },
    {
      text: "Jojo war in der Bäckerei (Zeile 5 oder 6) und Fritz südöstlich von ihm, also weiter unten und weiter rechts. Gus war allein neben einer Schneetanne - auf der Straße oder neben der Tanne in R7 C1 auf dem Dorfplatz.",
    },
    {
      text: "Hugo war neben einer Schneetanne oder einem Schaukelpferd, Nora mit ihm im selben Bereich. Iris war neben einem Strohballen im Stall oder neben dem Brotkorb. Astro war in einer Ecke der Straße.",
    },
    {
      text: "Genau zwei Figuren standen in den Ecken des Plans. Probiere aus, wer dafür in Frage kommt: Tom in R1 C1 und Fritz in R9 C9. Damit ist Tom in Zeile 1, und auf einem Stuhl in Zeile 3 saß jemand bei ihm im Gasthaus.",
      place: { T: { row: 0, col: 0 }, F: { row: 8, col: 8 } },
    },
    {
      text: "Iris steht neben dem Strohballen in R2 C8, Hugo neben der Tanne in R4 C7, Jojo in R5 C6 in der Bäckerei, Astro in der Straßenecke R6 C4, Gus allein auf dem Dorfplatz in R7 C2 und Nora mit Hugo auf der Straße in R8 C5.",
      place: {
        I: { row: 1, col: 7 },
        H: { row: 3, col: 6 },
        J: { row: 4, col: 5 },
        A: { row: 5, col: 3 },
        G: { row: 6, col: 1 },
        N: { row: 7, col: 4 },
      },
    },
    {
      text: "Übrig bleibt R3 C3 - ein Stuhl im Gasthaus. Dort sitzt der Weihnachtsmann, allein mit Tom. Tom hat den Weihnachtsmann gesehen!",
      place: { W: { row: 2, col: 2 } },
    },
  ],
  solution: {
    T: { row: 0, col: 0 },
    I: { row: 1, col: 7 },
    W: { row: 2, col: 2 },
    H: { row: 3, col: 6 },
    J: { row: 4, col: 5 },
    A: { row: 5, col: 3 },
    G: { row: 6, col: 1 },
    N: { row: 7, col: 4 },
    F: { row: 8, col: 8 },
  },
};
