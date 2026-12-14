/**
 * Die Zuckerhütte: a sugar shack near Mont-Tremblant in Québec with the
 * maple wood, the boiling room, a kitchen, the dining hall, the yard and a
 * taffy stand - and a murdered cook.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/46. Die Zuckerhütte.jpg`,
 * the English edition's page, solution sheet `Lösungen 1-80/Lösungen 45-46.png` in the
 * same folder - the solver proves the solution is the only one). Vivianne is the victim; whoever was alone with
 * her killed her.
 *
 * The map is ten by ten. The trees, the woodpiles, the evaporator (over two
 * fields), the tables, the shelves and the kitchen counter cannot be stood
 * on, as the empty grid on the page greys them out; the chairs, the horses,
 * the carpets and the mud puddles can. The two dark boxes on legs in the
 * boiling room are tables, as in the other cases of the book, and so is the
 * long table on legs at the taffy stand (over three fields), with snow and
 * maple taffy on it. The kitchen counter with the pan is no table; the
 * solution is the same either way.
 */
import { all, beside, counting, inArea, on, victim } from "../engine/clues";
import type { Context, Level } from "../engine/types";

/**
 * Whether nobody but the suspect stood on a thing.
 *
 * @param what - the thing's id
 * @returns the check
 */
function onlyOneOn(what: string): (c: Context) => boolean {
  return (c) =>
    c
      .people()
      .filter((id) => id !== c.self)
      .every((id) => {
        const there = c.cellOf(id);
        return there === undefined || !c.is(there, what);
      });
}

/** The case. */
export const THE_SUGAR_SHACK: Level = {
  id: "the-sugar-shack",
  name: "Die Zuckerhütte",
  series: { book: "worldTravel", number: 46 },
  story: "Wer auf ein falsches Alibi hereinfällt, hat nur Sirup im Kopf.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Ahornwald",
      at: "im Ahornwald",
      ground: "snow",
      label: { row: 3, col: 3 },
    },
    {
      key: "G",
      name: "Siederaum",
      at: "im Siederaum",
      ground: "stone",
      tint: "#c99a90",
      label: { row: 1, col: 7 },
    },
    {
      key: "K",
      name: "Küche",
      at: "in der Küche",
      ground: "floor",
      tint: "#b9d3e6",
      label: { row: 3, col: 0 },
    },
    {
      key: "S",
      name: "Speisesaal",
      at: "im Speisesaal",
      ground: "floor",
      tint: "#a89186",
      label: { row: 8, col: 1 },
    },
    {
      key: "H",
      name: "Hof",
      at: "im Hof",
      ground: "sand",
      tint: "#e8d9b5",
      label: { row: 9, col: 4 },
    },
    {
      key: "T",
      name: "Toffeestand",
      at: "am Toffeestand",
      ground: "stone",
      tint: "#d3d8e0",
      label: { row: 9, col: 8 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "WWWWWWWGGG",
    "WWWWWWWGGG",
    "KKKWWWWWWW",
    "KKKWWWWWWW",
    "SSSSWWWWWW",
    "SSSSWWWWWW",
    "SSSSSSHHTT",
    "SSSSSSHHTT",
    "SSSSSSHHTT",
    "HHHHHHHHTT",
  ],
  thingMap: [
    ".e.e..evv.",
    "e.m.c.ht.t",
    "nns.cch...",
    "n........w",
    ".cc..m.e.e",
    "ttt.me.wh.",
    "cc..cc..fr",
    "...ttt..fr",
    ".rrcc..mf.",
    "wm.....w.s",
  ],
  things: {
    c: "chair",
    e: "tree",
    f: "table",
    h: "horse",
    m: "mud",
    n: "counter",
    r: "rug",
    s: "shelf",
    t: "table",
    v: "evaporator",
    w: "woodpile",
  },
  extraThings: {
    counter: { name: "Küchentheke", emoji: "\u{1F373}", standable: false },
    evaporator: {
      name: "Verdampfer",
      emoji: "\u{2668}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 0 }, rows: 1, cols: 3 },
    { at: { row: 7, col: 3 }, rows: 1, cols: 3 },
    { at: { row: 6, col: 8 }, rows: 3, cols: 1 },
    { at: { row: 6, col: 9 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 1 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 2, col: 0 },
      { row: 2, col: 1 },
      { row: 3, col: 0 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Amélie",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#6d28d9",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Benoît",
      pronoun: "er",
      clue: { text: "Er war neben einem Tisch.", ...beside("table") },
      colour: "#1d4ed8",
      face: "\u{1F471}\u{1F3FC}\u{200D}\u{2642}\u{FE0F}",
    },
    {
      id: "C",
      name: "Charles",
      pronoun: "er",
      clue: { text: "Er war neben einem Holzstapel.", ...beside("woodpile") },
      colour: "#0f766e",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "D",
      name: "Dany",
      pronoun: "er",
      clue: { text: "Er war auf einem Teppich.", ...on("rug") },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Élodie",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person in einer Schlammpfütze.",
        ...all(on("mud"), counting(onlyOneOn("mud"))),
      },
      colour: "#db2777",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fabrice",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person, die auf einem Pferd saß.",
        ...all(on("horse"), counting(onlyOneOn("horse"))),
      },
      colour: "#a16207",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Ginette",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#64748b",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hélène",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "I",
      name: "Ian",
      pronoun: "er",
      clue: { text: "Er war im Siederaum.", ...inArea("G") },
      colour: "#4d7c0f",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vivianne",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F373}",
    },
  ],
  hints: [
    {
      text: "Dany ist auf einem Teppich. Die einzigen zwei Teppiche liegen in R9 und in C10 - sperre das Kreuzungsfeld R9 C10.",
    },
    {
      text: "Amélie ist neben einem Regal: Sie kann nur in R4 C3 oder R10 C9 sein. Sperre die Kreuzungsfelder R4 C9 und R10 C3.",
    },
    {
      text: "Charles ist neben einem Holzstapel, aber laut Élodie nicht in einer Schlammpfütze und laut Fabrice nicht auf einem Pferd. Es bleiben drei Felder: R3 C10, R6 C7 und R10 C7. Sperre das Kreuzungsfeld R3 C7.",
    },
    {
      text: "Für Fabrice bleiben zwei Pferde: R2 C7 und R6 C9. Sperre die Kreuzungsfelder R2 C9 und R6 C7.",
    },
    {
      text: "Das isoliert Ian auf dem letzten Feld im Siederaum.",
      place: { I: { row: 0, col: 9 } },
    },
    {
      text: "Das isoliert Charles auf dem letzten freien Feld neben einem Holzstapel. Damit bleibt Fabrice nur das letzte Pferd und Amélie das letzte Feld neben einem Regal.",
      place: {
        C: { row: 9, col: 6 },
        F: { row: 5, col: 8 },
        A: { row: 3, col: 2 },
      },
    },
    {
      text: "Das isoliert Dany auf dem letzten Teppichfeld, dann Élodie auf der letzten Schlammpfütze, dann Hélène auf dem letzten Feld neben einem Baum.",
      place: {
        D: { row: 8, col: 1 },
        E: { row: 4, col: 5 },
        H: { row: 1, col: 3 },
      },
    },
    {
      text: "Benoît ist neben einem Tisch und muss in R7 sein (in C1 oder C5). Das isoliert Ginette auf dem letzten anderen Stuhl, dann Benoît, dann Vivianne - allein im Hof mit Charles. Charles ist der Mörder!",
      place: {
        G: { row: 2, col: 4 },
        B: { row: 6, col: 0 },
        V: { row: 7, col: 7 },
      },
    },
  ],
  solution: {
    A: { row: 3, col: 2 },
    B: { row: 6, col: 0 },
    C: { row: 9, col: 6 },
    D: { row: 8, col: 1 },
    E: { row: 4, col: 5 },
    F: { row: 5, col: 8 },
    G: { row: 2, col: 4 },
    H: { row: 1, col: 3 },
    I: { row: 0, col: 9 },
    V: { row: 7, col: 7 },
  },
};
