/**
 * Die Karawanserei: the desert round a caravanserai with its stable, the
 * merchants, the bath, the courtyard, the fireplace and the portico, with a
 * murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/74. Die Karawanserei.png`
 * and `74. Die Karawanserei 2.png` - the page itself is titled "El Caravasar";
 * Spanish edition, solution sheet in `Lösungen 73-76.png`; the solver proves
 * it is the only solution). Vadj is the victim; whoever was alone with him
 * killed him.
 *
 * The map is eleven by eleven. The rule under the cards says no area was
 * empty. Some fields carry a hieroglyph: whoever stood on Anubis was alone in
 * the area, whoever stood on Ra was not ({@link RULES}). A corner of an area
 * is a field with the area's edge on one side and on a side next to it
 * ({@link isCorner}). Camels and rugs can be stood on, as the empty grid on
 * the page shows them with a ring or a frame; bowls, tables, pillars, weapon
 * racks and shrubs cannot, the grid greys them out.
 */
import { all, beside, inArea, on, own, victim } from "../engine/clues";
import type { Context, Level, Rule } from "../engine/types";

/** The rules of the case: the two hieroglyphs and no empty area. */
const RULES: readonly Rule[] = [
  {
    text: "Wer auf einer Anubis-Hieroglyphe stand, war allein in seinem Bereich.",
    check: (c) => everyOn(c, "anubis", (count) => count === 1),
  },
  {
    text: "Wer auf einer Ra-Hieroglyphe stand, war nicht allein in seinem Bereich.",
    check: (c) => everyOn(c, "ra", (count) => count > 1),
  },
  {
    text: "Kein Bereich war leer.",
    check: (c) =>
      c.level.areas.every((area) => c.peopleIn(area.key).length > 0),
  },
];

/** The case. */
export const THE_CARAVANSERAI: Level = {
  id: "the-caravanserai",
  name: "Die Karawanserei",
  series: { book: "timeTravel", number: 74 },
  story:
    "Wenn es darum geht, wo sie ihr Reittier abstellen, verstehen die Kameltreiber keinen Spaß.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Wüste",
      at: "in der Wüste",
      ground: "sand",
      tint: "#f3e9bd",
      label: { row: 10, col: 2 },
    },
    {
      key: "S",
      name: "Stall",
      at: "im Stall",
      ground: "stone",
      tint: "#c9c6cf",
      label: { row: 6, col: 1 },
    },
    {
      key: "M",
      name: "Händler",
      at: "bei den Händlern",
      ground: "stone",
      tint: "#e2dcec",
      label: { row: 2, col: 4 },
    },
    {
      key: "B",
      name: "Bad",
      at: "im Bad",
      ground: "water",
      tint: "#b4d8ef",
      label: { row: 3, col: 8 },
    },
    {
      key: "P",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "floor",
      tint: "#e8c9c0",
      label: { row: 7, col: 5 },
    },
    {
      key: "F",
      name: "Feuerstelle",
      at: "an der Feuerstelle",
      ground: "stone",
      tint: "#d9d6ee",
      label: { row: 6, col: 8 },
    },
    {
      key: "O",
      name: "Säulengang",
      at: "im Säulengang",
      ground: "stone",
      tint: "#ece4ea",
      label: { row: 8, col: 5 },
    },
  ],
  areaMap: [
    "WWWWWWWWWWW",
    "WWSMMMMBBWW",
    "WSSMMMMBBBW",
    "WSSPPPPPBBW",
    "WSSPPPPPFFW",
    "WSSPPPPPFFW",
    "WSSPPPPPFFW",
    "WOOPPPPPOOW",
    "WOOOOOOOOOW",
    "WOOOWWWOOOW",
    "WWWWWWWWWWW",
  ],
  thingMap: [
    "...s.......",
    "..aqq.qr..k",
    ".ak.tt.....",
    ".kapuuuprr.",
    "..k.k...q..",
    "....q.r...s",
    "..q...k.uu.",
    ".tuprk.puu.",
    ".urr...rru.",
    "k.w.....wu.",
    ".s.....k...",
  ],
  things: {
    a: "anubis",
    k: "camel",
    p: "pillar",
    q: "basin",
    r: "ra",
    s: "shrub",
    t: "table",
    u: "rug",
    w: "weaponRack",
  },
  extraThings: {
    camel: { name: "Kamel", emoji: "\u{1F42A}", standable: true },
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
    basin: { name: "Schale", emoji: "\u{1F963}", standable: false },
  },
  pieces: [
    { at: { row: 2, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 4 }, rows: 1, cols: 3 },
    { at: { row: 6, col: 8 }, rows: 1, cols: 2 },
  ],
  // The rug round the corner in the portico, as the page draws it.
  shapes: [
    [
      { row: 7, col: 8 },
      { row: 7, col: 9 },
      { row: 8, col: 9 },
      { row: 9, col: 9 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Amehk",
      pronoun: "er",
      clue: {
        text: "Er stand auf einer Anubis-Hieroglyphe.",
        ...on("anubis"),
      },
      colour: "#57534e",
      face: "\u{1F9D4}",
    },
    {
      id: "B",
      name: "Beyet",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke ihres Bereichs.",
        ...own((c) => isCorner(c)),
      },
      colour: "#be185d",
      face: "\u{1F469}",
    },
    {
      id: "C",
      name: "Cahru",
      pronoun: "er",
      clue: { text: "Er war neben einem Strauch.", ...beside("shrub") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FF}‍\u{1F9B1}",
    },
    {
      id: "D",
      name: "Derat",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Waffenständer.",
        ...beside("weaponRack"),
      },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Eruan",
      pronoun: "er",
      clue: {
        text: "Er war in einer Ecke des Rasters.",
        ...own(
          (c) =>
            (c.cell.row === 0 || c.cell.row === c.rows - 1) &&
            (c.cell.col === 0 || c.cell.col === c.cols - 1),
        ),
      },
      colour: "#7c3aed",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "F",
      name: "Fahru",
      pronoun: "er",
      clue: {
        text: "Er war in der Wüste, auf einem Kamel.",
        ...all(inArea("W"), on("camel")),
      },
      colour: "#ea580c",
      face: "\u{1F473}",
    },
    {
      id: "G",
      name: "Gahen",
      pronoun: "sie",
      clue: { text: "Sie stand auf einer Ra-Hieroglyphe.", ...on("ra") },
      colour: "#b91c1c",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Hotek",
      pronoun: "er",
      clue: { text: "Er stand auf einem Teppich.", ...on("rug") },
      colour: "#4338ca",
      face: "\u{1F474}",
    },
    {
      id: "I",
      name: "Isura",
      pronoun: "sie",
      clue: { text: "Sie war bei den Händlern.", ...inArea("M") },
      colour: "#a16207",
      face: "\u{1F469}‍\u{1F9B1}",
    },
    {
      id: "J",
      name: "Jahmu",
      pronoun: "er",
      clue: { text: "Er stand auf einem Kamel.", ...on("camel") },
      colour: "#334155",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "V",
      name: "Vadj",
      pronoun: "er",
      clue: {
        text: "Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D5}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Kein Bereich war leer. Bei den Händlern kann nur Isura stehen, an der Feuerstelle nur Hotek - auf dem Teppich in Zeile 7. Im Bad kann nur Beyet stehen, allein - also auf keinem Ra-Feld, sondern auf einer Ecke: R2C9, R3C8 oder R3C10. Isura und Beyet nehmen die Zeilen 2 und 3, also steht Amehk auf dem Anubis-Feld in Zeile 4: R4C3, allein im Stall.",
      place: { A: { row: 3, col: 2 } },
    },
    {
      text: "Fahru steht auf einem Kamel in der Wüste: R10C1 oder R11C8 (R2C11 liegt in Zeile 2). Cahru steht neben einem Strauch in der Wüste: R1C3 ist Amehks Spalte, R11C3 auch, und R11C1 nähme Fahru die Spalte 1 oder die Zeile 11. Es bleiben R1C5 und R5C11 - damit sind R1C11 und R5C5 für alle anderen gesperrt.",
    },
    {
      text: "Eruan steht in einer Ecke des Rasters: R1C1, R11C1 oder R11C11. Stünde Jahmu auf dem anderen Wüstenkamel, nähmen er und Fahru Spalte 1 und Zeile 11 - für Eruan bliebe keine Ecke. Die Kamele im Stall und R7C7 liegen in belegten Zeilen oder Spalten, R5C5 ist gesperrt: Jahmu steht auf dem Kamel R8C6 im Innenhof.",
      place: { J: { row: 7, col: 5 } },
    },
    {
      text: "R2C6 liegt in Jahmus Spalte, also steht Isura in Zeile 3 und Beyet auf ihrer einzigen Ecke in Zeile 2: R2C9. Hotek bleibt nur der Teppich R7C10.",
      place: { B: { row: 1, col: 8 }, H: { row: 6, col: 9 } },
    },
    {
      text: "Derat steht neben einem Waffenständer, aber nicht in den Spalten 3, 9 und 10: R10C2, R10C4 oder R10C8 - immer in Zeile 10. Fahru steht also in R11C8, Eruan in R1C1 und Cahru in R5C11.",
      place: {
        F: { row: 10, col: 7 },
        E: { row: 0, col: 0 },
        C: { row: 4, col: 10 },
      },
    },
    {
      text: "In Spalte 5 ist nur noch R9C5 frei (R6C5 ist eine Schale), und das ist kein Ra-Feld: Dort steht Vadj. Gahen steht in Zeile 6 auf dem Ra-Feld R6C7, mit Jahmu im Innenhof. Isura steht in R3C4 und Derat in R10C2 - allein mit Vadj im Säulengang. Derat ist der Mörder!",
      place: {
        V: { row: 8, col: 4 },
        G: { row: 5, col: 6 },
        I: { row: 2, col: 3 },
        D: { row: 9, col: 1 },
      },
    },
  ],
  solution: {
    A: { row: 3, col: 2 },
    B: { row: 1, col: 8 },
    C: { row: 4, col: 10 },
    D: { row: 9, col: 1 },
    E: { row: 0, col: 0 },
    F: { row: 10, col: 7 },
    G: { row: 5, col: 6 },
    H: { row: 6, col: 9 },
    I: { row: 2, col: 3 },
    J: { row: 7, col: 5 },
    V: { row: 8, col: 4 },
  },
};

/** Whether the suspect's field is a corner of its area: the edge on one side and on a side next to it. */
function isCorner(c: Context): boolean {
  const area = c.areaOf(c.cell);
  const out = (row: number, col: number): boolean =>
    c.areaOf({ row: c.cell.row + row, col: c.cell.col + col }) !== area;
  return (out(-1, 0) || out(1, 0)) && (out(0, -1) || out(0, 1));
}

/** Whether the head count of the area holds for everybody on a thing of this id. */
function everyOn(
  c: Context,
  thing: string,
  test: (count: number) => boolean,
): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined ||
      !c.is(there, thing) ||
      test(c.peopleIn(c.areaOf(there) ?? "").length)
    );
  });
}

/**
 * For the solver: whether a partial placement can still be finished.
 * Whoever stands on Anubis stays alone, and Vadj's area never holds more
 * than two.
 */
function stillPossible(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    const count =
      there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
    return (
      there === undefined ||
      ((!c.is(there, "anubis") || count === 1) && (id !== "V" || count <= 2))
    );
  });
}
