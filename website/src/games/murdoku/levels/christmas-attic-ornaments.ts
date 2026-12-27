/**
 * Baumschmuck vom Dachboden: a house with an attic on Christmas Eve, and the
 * child who saw the Weihnachtsmann.
 *
 * @module
 * @remarks
 * After case 11 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/11. Baumschmuck vom Dachboden.png`,
 * solution with steps in `11. Baumschmuck vom Dachboden - Lösung.png`; the
 * files were named "Dackboden" and are renamed). Title, story, map, figures,
 * clues and the hints after the solution's six steps are the book's. The
 * Weihnachtsmann stands on the field that stays free, R2 C5 in the attic,
 * alone with Ana: Ana saw him.
 *
 * Read from the page: "Hier darf man sein" lists Bett, Stuhl and Sessel;
 * every other thing (shelf, trunks, grandfather clock, oven, tables, doll's
 * house, toy chest) is nobody's. The suitcase and the box of baubles are
 * drawn and named as trunks ("Truhe"), the sink as a table - no clue names
 * them; Eva's "Spielzeugtruhe" stays as the clue says. The bed
 * covers two fields and is one piece. Fields behind a wall do not count as
 * "neben", as the solution says.
 */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  houseKid,
  inAreaCorner,
  santa,
} from "../engine/christmas";
import { all, beside, inArea, on, own } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** Whether the suspect stands in a corner of this area. */
function cornerOf(area: string): (c: Context) => boolean {
  return (c) => c.areaOf(c.cell) === area && inAreaCorner(c, c.cell);
}

/** The case. */
export const CHRISTMAS_ATTIC_ORNAMENTS: Level = {
  id: "christmas-attic-ornaments",
  name: "Baumschmuck vom Dachboden",
  series: { book: "christmas", number: 11 },
  story:
    "Heute Nacht verteilt der Weihnachtsmann Geschenke im Haus. Das Kind, das ihn sieht, bekommt sein Geschenk. Wer sieht den Weihnachtsmann?",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "S",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#b9c3a5",
      label: { row: 1, col: 1 },
    },
    {
      key: "D",
      name: "Dachboden",
      at: "auf dem Dachboden",
      ground: "floor",
      tint: "#c9c2bb",
      label: { row: 1, col: 3 },
    },
    {
      key: "F",
      name: "Flur",
      at: "im Flur",
      ground: "floor",
      tint: "#b98a6e",
      label: { row: 2, col: 1 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#ecd0cf",
      label: { row: 3, col: 5 },
    },
    {
      key: "P",
      name: "Spielzimmer",
      at: "im Spielzimmer",
      ground: "floor",
      tint: "#ead7c4",
      label: { row: 4, col: 0 },
    },
    {
      key: "W",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#e8c79a",
      label: { row: 5, col: 2 },
    },
  ],
  areaMap: ["SSSDDD", "SSSDDD", "FFFKKK", "PPFKKK", "PPWWWW", "PPWWWW"],
  thingMap: ["br..x.", "b..x.x", "u..t.f", "d..ct.", "..s...", ".z...."],
  things: {
    b: "quiltBed",
    c: "chair",
    d: "dollhouse",
    f: "brickOven",
    r: "shelf",
    s: "armchair",
    t: "table",
    u: "grandfatherClock",
    x: "chest",
    z: "toyChest",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [{ at: { row: 0, col: 0 }, rows: 2, cols: 1 }],
  suspects: [
    houseKid("A", {
      text: "Ich war in einer Ecke des Dachbodens.",
      ...all(inArea("D"), own(cornerOf("D"))),
    }),
    houseKid("B", { text: "Ich saß auf dem Stuhl.", ...on("chair") }),
    houseKid("C", { text: "Ich war im Flur.", ...inArea("F") }),
    houseKid("D", {
      text: "Ich war in einer Ecke des Spielzimmers.",
      ...all(inArea("P"), own(cornerOf("P"))),
    }),
    houseKid("E", {
      text: "Ich war neben der Spielzeugtruhe.",
      ...beside("toyChest"),
    }),
    santa("Ich bin auf dem Feld, das frei bleibt."),
  ],
  hints: [
    {
      text: "Bruno sagt: „Ich saß auf dem Stuhl.“ Das passt nur auf ein Feld. Bruno war in Zeile 4, Spalte 4, in der Küche.",
      place: { B: { row: 3, col: 3 } },
    },
    {
      text: "Dani sagt: „Ich war in einer Ecke des Spielzimmers.“ Das passt auf 2 Felder. Streiche die Zeile und die Spalte von Bruno: Ein Feld bleibt übrig. Dani war in Zeile 6, Spalte 1, im Spielzimmer.",
      place: { D: { row: 5, col: 0 } },
    },
    {
      text: "Ana sagt: „Ich war in einer Ecke des Dachbodens.“ Das passt auf 2 Felder. Streiche die Zeile und die Spalte von Bruno: Ein Feld bleibt übrig. Ana war in Zeile 1, Spalte 6, auf dem Dachboden.",
      place: { A: { row: 0, col: 5 } },
    },
    {
      text: "Eva sagt: „Ich war neben der Spielzeugtruhe.“ Das passt auf 2 Felder (Felder hinter einer Wand zählen nicht). Streiche die Zeile und die Spalte von Dani: Ein Feld bleibt übrig. Eva war in Zeile 5, Spalte 2, im Spielzimmer.",
      place: { E: { row: 4, col: 1 } },
    },
    {
      text: "Clara sagt: „Ich war im Flur.“ Das passt auf 3 Felder. Streiche die Zeilen und Spalten von Bruno und Eva: Ein Feld bleibt übrig. Clara war in Zeile 3, Spalte 3, im Flur.",
      place: { C: { row: 2, col: 2 } },
    },
    {
      text: "Jetzt fehlt nur noch der Weihnachtsmann. Streiche die Zeilen und Spalten von Bruno, Dani, Ana, Eva und Clara. Ein Feld bleibt frei: Zeile 2, Spalte 5, auf dem Dachboden. Im selben Bereich ist Ana. Ana sieht den Weihnachtsmann!",
      place: { W: { row: 1, col: 4 } },
    },
  ],
  solution: {
    A: { row: 0, col: 5 },
    W: { row: 1, col: 4 },
    C: { row: 2, col: 2 },
    B: { row: 3, col: 3 },
    E: { row: 4, col: 1 },
    D: { row: 5, col: 0 },
  },
};
