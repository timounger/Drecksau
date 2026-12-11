/**
 * Die Pyramide: the queen's chamber, the treasure room, the secret passage,
 * the main passage, the secret chamber, the king's chamber, the descending
 * passage, the great hall and the entrance, with a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/77. Die Pyramide.png`
 * - the page itself is titled "La Pirámide"; Spanish edition, solution sheet
 * in `Lösungen 77-80.png`; the solver proves it is the only solution). Vahkor
 * is the victim; whoever was alone with him killed him.
 *
 * The map is twelve by twelve, with rooms and passages and the stone between
 * them off the map, and twelve people. The rule under the cards: only men
 * were in the king's chamber, only women in the queen's chamber
 * ({@link RULES}). Some fields carry a hieroglyph: whoever stood on Anubis
 * was alone in the area, whoever stood on Ra was not. The three passages are
 * the secret passage, the main passage and the descending passage. A corner
 * of an area is a field with the area's edge on one side and on a side next
 * to it ({@link isCorner}). The bowls are the baskets of the cards. Rugs can
 * be stood on; pillars, chests, statues, sarcophagi, baskets and weapon
 * racks cannot.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  all,
  beside,
  counting,
  inArea,
  on,
  own,
  row,
  victim,
} from "../engine/clues";
import type { Context, Level, Rule, Suspect } from "../engine/types";

/** The rules of the case: men and women in the chambers, the two hieroglyphs. */
const RULES: readonly Rule[] = [
  {
    text: "In der Königskammer waren nur Männer. In der Königinnenkammer waren nur Frauen.",
    unary: (suspect: Suspect, c: Context): boolean => {
      const area = c.areaOf(c.cell);
      return (
        (area !== "K" || suspect.pronoun === "er") &&
        (area !== "Q" || suspect.pronoun === "sie")
      );
    },
  },
  {
    text: "Wer auf einer Anubis-Hieroglyphe stand, war allein in seinem Bereich.",
    check: (c) => everyOn(c, "anubis", (count) => count === 1),
  },
  {
    text: "Wer auf einer Ra-Hieroglyphe stand, war nicht allein in seinem Bereich.",
    check: (c) => everyOn(c, "ra", (count) => count > 1),
  },
];

/** The case. */
export const THE_PYRAMID: Level = {
  id: "the-pyramid",
  name: "Die Pyramide",
  series: { book: "timeTravel", number: 77 },
  story: "Achte darauf, alle Winkel abzudecken.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "Q",
      name: "Königinnenkammer",
      at: "in der Königinnenkammer",
      ground: "stone",
      tint: "#f3e3a6",
      label: { row: 3, col: 5 },
    },
    {
      key: "T",
      name: "Schatzkammer",
      at: "in der Schatzkammer",
      ground: "stone",
      tint: "#eef2e6",
      label: { row: 4, col: 0 },
      labelOverhang: true,
    },
    {
      key: "P",
      name: "Geheimgang",
      at: "im Geheimgang",
      ground: "stone",
      tint: "#c9c2e8",
      label: { row: 0, col: 9 },
      labelOverhang: true,
    },
    {
      key: "M",
      name: "Hauptgang",
      at: "im Hauptgang",
      ground: "stone",
      tint: "#ecd6bd",
      label: { row: 5, col: 3 },
    },
    {
      key: "H",
      name: "Geheimkammer",
      at: "in der Geheimkammer",
      ground: "stone",
      tint: "#d6d0ec",
      label: { row: 8, col: 9 },
      labelOverhang: true,
    },
    {
      key: "K",
      name: "Königskammer",
      at: "in der Königskammer",
      ground: "stone",
      tint: "#f5f0d8",
      label: { row: 10, col: 0 },
    },
    {
      key: "D",
      name: "Abstiegsgang",
      at: "im Abstiegsgang",
      ground: "stone",
      tint: "#e8dcc0",
      label: { row: 11, col: 0 },
      labelOverhang: true,
    },
    {
      key: "G",
      name: "Großer Saal",
      at: "im Großen Saal",
      ground: "stone",
      tint: "#f1e2b8",
      label: { row: 11, col: 5 },
    },
    {
      key: "E",
      name: "Eingang",
      at: "im Eingang",
      ground: "stone",
      tint: "#e6eef0",
      label: { row: 11, col: 10 },
    },
  ],
  areaMap: [
    "...QQQQQQPPP",
    "TT.QQQQQQ..P",
    "TT.QQQQQQ..P",
    "TT.QQQQQQ.HH",
    "TT.....M..HH",
    ".MMMMMMM.HHH",
    "KKK...M..HHH",
    "KKK.GGGG.HHH",
    "KKK.GGGG.HHH",
    "KKK.GGGG....",
    "KKKDDGGGEEEE",
    "DDDDGGGG.EEE",
  ],
  thingMap: [
    "...kpk.px...",
    "k...ussu...a",
    ".w.xuuuk....",
    ".....o..k...",
    "x.........w.",
    ".........x..",
    "..p.........",
    ".k..p..p.w..",
    "uux.r..r.ssx",
    "ss..r.kr....",
    "w.ouu...r..r",
    "uuuup..p....",
  ],
  things: {
    a: "anubis",
    k: "chest",
    o: "basket",
    p: "pillar",
    r: "ra",
    s: "sarcophagus",
    u: "rug",
    w: "weaponRack",
    x: "statue",
  },
  extraThings: {
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 0 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 1, col: 4 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
      { row: 2, col: 6 },
      { row: 1, col: 7 },
    ],
    [
      { row: 11, col: 0 },
      { row: 11, col: 1 },
      { row: 11, col: 2 },
      { row: 11, col: 3 },
      { row: 10, col: 3 },
      { row: 10, col: 4 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Aset",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke ihres Bereichs.",
        ...own((c) => isCorner(c)),
      },
      colour: "#b91c1c",
      face: "\u{1F467}",
    },
    {
      id: "B",
      name: "Befu",
      pronoun: "er",
      clue: {
        text: "Er war in einem der drei Gänge.",
        ...inArea("P", "M", "D"),
      },
      colour: "#4338ca",
      face: "\u{1F934}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Ceret",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Sarkophag. Sie war nicht allein.",
        ...all(
          beside("sarcophagus"),
          counting((c) => c.peopleIn(c.areaOf(c.cell) ?? "").length > 1),
        ),
      },
      colour: "#0e7490",
      face: "\u{1F469}",
    },
    {
      id: "D",
      name: "Dahra",
      pronoun: "sie",
      clue: {
        text: "Sie war in der obersten oder untersten Zeile.",
        ...own((c) => c.cell.row === 0 || c.cell.row === c.rows - 1),
        glow: (level) => [
          ...(row(1).glow?.(level) ?? []),
          ...(row(12).glow?.(level) ?? []),
        ],
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Enkhot",
      pronoun: "er",
      clue: { text: "Er war im Großen Saal.", ...inArea("G") },
      colour: "#7c3aed",
      face: "\u{1F473}\u{1F3FF}",
    },
    {
      id: "F",
      name: "Fahr",
      pronoun: "er",
      clue: {
        text: "Er war eine Spalte westlich von Dahra.",
        uses: ["D"],
        check: (c: Context) => c.cell.col === (c.cellOf("D")?.col ?? -1) - 1,
      },
      colour: "#57534e",
      face: "\u{1F9D4}",
    },
    {
      id: "G",
      name: "Gehb",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Waffenständer.",
        ...beside("weaponRack"),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FD}‍\u{1F9B1}",
    },
    {
      id: "H",
      name: "Hahtu",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Korb.", ...beside("basket") },
      colour: "#a16207",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "I",
      name: "Isret",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Säule.", ...beside("pillar") },
      colour: "#be185d",
      face: "\u{1F475}",
    },
    {
      id: "J",
      name: "Jenut",
      pronoun: "er",
      clue: { text: "Er war neben einer Statue.", ...beside("statue") },
      colour: "#64748b",
      face: "\u{1F474}",
    },
    {
      id: "K",
      name: "Khabu",
      pronoun: "sie",
      clue: { text: "Sie stand auf einem Teppich.", ...on("rug") },
      colour: "#0f766e",
      face: "\u{1F467}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Vahkor",
      pronoun: "er",
      clue: {
        text: "Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FE}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "In der Königinnenkammer stehen nur Frauen, und nach ihren Hinweisen passt keine auf R2C9 oder R3C9. Spalte 9 füllt also jemand auf R11C9, einem Ra-Feld im Eingang - und eine zweite Person steht im Eingang, in Zeile 12.",
    },
    {
      text: "Damit ist für Khabu kein Teppich im Abstiegsgang frei (Zeilen 11 und 12), und in die Königskammer dürfen weder sie noch Isret und Hahtu. Enkhot, Hahtu (neben dem Korb in der Königinnenkammer), Isret (neben einer Säule) und Khabu stehen in den Spalten 5 bis 8. Ceret steht also neben dem Sarkophag in der Geheimkammer, in R8C11, nicht allein. Sie, ihre Begleitung und die Person in Zeile 12 füllen die Spalten 10 bis 12, der Geheimgang bleibt leer. Befu steht damit im Hauptgang in Zeile 6, und R1C7, das letzte Feld in Zeile 1, gehört Isret. Dahra steht in Zeile 12 im Eingang, in R12C10 mit Fahr in R11C9.",
      place: {
        C: { row: 7, col: 10 },
        I: { row: 0, col: 6 },
        D: { row: 11, col: 9 },
        F: { row: 10, col: 8 },
      },
    },
    {
      text: "Hahtu und Khabu können nur in der Königinnenkammer stehen, also ist Enkhot allein im Großen Saal, auf keinem Ra-Feld: in Spalte 6. Hahtu steht neben dem Korb in R4C5, Khabu auf dem Teppich in R2C8.",
      place: { H: { row: 3, col: 4 }, K: { row: 1, col: 7 } },
    },
    {
      text: "Aset darf nicht in die Königskammer; ihre letzte freie Ecke ist R5C2 in der Schatzkammer. Gehb steht auf dem letzten Feld neben einem Waffenständer, R3C1. Jenut steht auf dem letzten Feld neben einer Statue, R10C3 in der Königskammer, Befu damit in R6C4 und Enkhot in R9C6. Vahkor bleibt R7C12 - allein mit Ceret in der Geheimkammer. Ceret ist die Mörderin!",
      place: {
        A: { row: 4, col: 1 },
        G: { row: 2, col: 0 },
        J: { row: 9, col: 2 },
        B: { row: 5, col: 3 },
        E: { row: 8, col: 5 },
        V: { row: 6, col: 11 },
      },
    },
  ],
  solution: {
    A: { row: 4, col: 1 },
    B: { row: 5, col: 3 },
    C: { row: 7, col: 10 },
    D: { row: 11, col: 9 },
    E: { row: 8, col: 5 },
    F: { row: 10, col: 8 },
    G: { row: 2, col: 0 },
    H: { row: 3, col: 4 },
    I: { row: 0, col: 6 },
    J: { row: 9, col: 2 },
    K: { row: 1, col: 7 },
    V: { row: 6, col: 11 },
  },
};

/** Whether the suspect's field is a corner of its area: the edge on two sides that meet. */
function isCorner(c: Context): boolean {
  const area = c.areaOf(c.cell);
  const out = (dr: number, dc: number): boolean =>
    c.areaOf({ row: c.cell.row + dr, col: c.cell.col + dc }) !== area;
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
 * Whoever stands on Anubis stays alone, and Vahkor's area never holds more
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
