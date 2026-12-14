/**
 * Das Autokino: a snack stand, the drive-in, a washroom, the driveway, the
 * film area and the projection room of a drive-in cinema in Vermont - and a
 * murdered moviegoer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/53. Das Autokino.png`,
 * solution sheet `Lösungen 1-80/Lösungen 53-54.png` in the book folder - the solver proves
 * the solution is the only one). Vincent is the victim; whoever was alone
 * with him killed him.
 *
 * The photo of the page is cut off at the fold, so some of it is
 * reconstructed from the (English) solution steps and not read off the page:
 * - Carl's clue ("Er war neben einem Regal.") - step 3 isolates him "in the
 *   last square beside a shelf".
 * - Frank's clue ("Er saß auf einem Stuhl.") - step 1 opens with "F is in a
 *   chair"; the visible start of the card reads "Er sa...".
 * - The end of the rule under the suspects ("... oder alle auf dem
 *   Rücksitz."), cut off after "alle auf dem R...".
 * - The names Carl, Frank (the card shows "Fran...") and Vincent are
 *   placeholders with the right initials; the real names are not visible.
 * - The end of the subtitle ("... Rücksitz zu schauen."): only "...sitz z..." is
 *   visible.
 * - The dark cabinets with bottles at the snack stand are not in the legend;
 *   they are called shelves after the solution.
 *
 * The map is nine by nine. Every car covers two fields. The cars seen from
 * the side face east: the west field is the back seat. The cars seen from
 * above face south: the north field is the back seat. Cars, chairs and rugs
 * can be stood on; the shelves, the table, the trash cans, the screen and
 * the projector cannot - the empty grid on the page greys them out. The
 * light blue counter round the corner at the snack stand is a table, drawn
 * as one piece; the screen is one piece over three fields, and the
 * projector beams west, at it.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many columns east of Amber Grace was. */
const COLUMNS_EAST_OF_AMBER = 4;

/** Whether every other woman sat in a car. */
function otherWomenInCars(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self && c.has(id, "woman"))
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || c.is(there, "car");
    });
}

/** Whether nobody but the suspect stood on a rug. */
function onlyOneOnARug(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "rug");
    });
}

/** Whether the suspect stood west of Grace. */
function westOfGrace(c: Context): boolean {
  const grace = c.cellOf("G");
  return grace !== undefined && c.cell.col < grace.col;
}

/** Whether the suspect stood exactly four columns east of Amber. */
function fourColumnsEastOfAmber(c: Context): boolean {
  const amber = c.cellOf("A");
  return (
    amber !== undefined && c.cell.col === amber.col + COLUMNS_EAST_OF_AMBER
  );
}

/** Whether the suspect stood east of Grace. */
function eastOfGrace(c: Context): boolean {
  const grace = c.cellOf("G");
  return grace !== undefined && c.cell.col > grace.col;
}

/**
 * Whether the people in cars in the film area all sat in front or all in the
 * back - also true while people are still missing.
 */
function sameSeatsInFilmArea(c: Context): boolean {
  const seats = c.peopleIn("M").flatMap((id) => {
    const there = c.cellOf(id);
    return there === undefined || !c.is(there, "car")
      ? []
      : [c.is(there, "carFront")];
  });
  return seats.every((front) => front) || seats.every((front) => !front);
}

/** The case. */
export const THE_DRIVE_IN_CINEMA: Level = {
  id: "the-drive-in-cinema",
  name: "Das Autokino",
  series: { book: "worldTravel", number: 53 },
  story: "Vergiss nie, auf den Rücksitz zu schauen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Snackstand",
      at: "am Snackstand",
      ground: "floor",
      tint: "#9fcac4",
      label: { row: 1, col: 2 },
    },
    {
      key: "D",
      name: "Drive-in",
      at: "im Bereich Drive-in",
      ground: "stone",
      tint: "#8c95b4",
      label: { row: 2, col: 4 },
    },
    {
      key: "W",
      name: "Waschraum",
      at: "im Waschraum",
      ground: "floor",
      tint: "#b9a7c9",
      label: { row: 1, col: 7 },
    },
    {
      key: "Z",
      name: "Zufahrt",
      at: "auf der Zufahrt",
      ground: "stone",
      tint: "#7f8aa8",
      label: { row: 4, col: 4 },
    },
    {
      key: "M",
      name: "Filmbereich",
      at: "im Filmbereich",
      ground: "stone",
      tint: "#9aa6c4",
      label: { row: 8, col: 2 },
    },
    {
      key: "P",
      name: "Vorführraum",
      at: "im Vorführraum",
      ground: "floor",
      tint: "#6f7590",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "SSSSSDDWW",
    "SSSSSDDWW",
    "SSDDDDDZZ",
    "SSDZZZZZZ",
    "SSDZZZZZZ",
    "MMMMMMMPP",
    "MMMMMMMPP",
    "MMMMMMMPP",
    "MMMMMMMPP",
  ],
  thingMap: [
    "rrs.s.bhh",
    "rm....frr",
    ".kb.....b",
    "skfbf...f",
    "kk.....m.",
    "bf.rrbfl.",
    "bf.hbf.lp",
    ".bf.bf.l.",
    "bf...bfrr",
  ],
  things: {
    b: "carBack",
    f: "carFront",
    h: "chair",
    k: "table",
    l: "screen",
    m: "trashCan",
    p: "projector",
    r: "rug",
    s: "shelf",
  },
  extraThings: {
    carFront: {
      name: "Auto (Vordersitz)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car"],
    },
    carBack: {
      name: "Auto (Rücksitz)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car"],
    },
    trashCan: { name: "Mülleimer", emoji: "\u{1F5D1}️", standable: false },
    screen: { name: "Leinwand", emoji: "\u{2B1C}", standable: false },
    projector: { name: "Projektor", emoji: "\u{1F4FD}️", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 6 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 2, col: 2 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 2, col: 8 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 3, col: 3 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 0 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 5 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 6, col: 0 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 6, col: 4 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 7, col: 1 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 7, col: 4 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 8, col: 0 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 8, col: 5 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 1, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 7 }, rows: 3, cols: 1 },
  ],
  shapes: [
    [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
    ],
    [
      { row: 2, col: 1 },
      { row: 3, col: 1 },
      { row: 4, col: 1 },
      { row: 4, col: 0 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Amber",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Frau, die nicht in einem Auto war.",
        ...all(
          {
            unary: (c) => !c.is(c.cell, "car"),
          },
          counting(otherWomenInCars),
        ),
      },
      colour: "#b45309",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "B",
      name: "Billy",
      pronoun: "er",
      clue: {
        text: "Er war in einem Auto im Bereich Drive-in.",
        ...all(on("car"), inArea("D")),
      },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Carl",
      pronoun: "er",
      clue: { text: "Er war neben einem Regal.", ...beside("shelf") },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Diana",
      pronoun: "sie",
      clue: {
        text: "Sie war westlich von Grace.",
        ...about(["G"], westOfGrace),
      },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Ethan",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Teppich.",
        ...all(on("rug"), counting(onlyOneOnARug)),
      },
      colour: "#6b21a8",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "F",
      name: "Frank",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#7f1d1d",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "G",
      name: "Grace",
      pronoun: "sie",
      clue: {
        text: "Sie war genau vier Spalten östlich von Amber.",
        ...about(["A"], fourColumnsEastOfAmber),
      },
      colour: "#ea580c",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "H",
      name: "Honora",
      pronoun: "sie",
      clue: {
        text: "Sie war östlich von Grace. Sie saß auf dem Vordersitz eines Autos.",
        ...all(on("carFront"), about(["G"], eastOfGrace)),
      },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Vincent",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F468}\u{1F3FB}",
    },
  ],
  rules: [
    {
      text: "Im Filmbereich saßen die Personen in Autos alle auf dem Vordersitz oder alle auf dem Rücksitz.",
      check: sameSeatsInFilmArea,
      prune: sameSeatsInFilmArea,
    },
  ],
  hints: [
    {
      text: "Frank sitzt auf einem Stuhl in R1 oder in C4. Schließe das Feld aus, in dem sich beide kreuzen: R1 C4.",
      cross: [{ row: 0, col: 3 }],
    },
    {
      text: "Ethan ist die einzige Person auf einem Teppich, und Grace steht genau vier Spalten östlich von Amber - laut Amber sitzt Grace in einem Auto. Wo kann Amber sein? In C2 gibt es für sie kein Feld außerhalb eines Autos. In C3 stünde Grace in C7 - unmöglich, denn Billy sitzt in C3 oder C7 in einem der Autos im Drive-in. In C4 stünde Grace in C8, wo es kein Auto für sie gibt. In C5 stünde Grace in C9 - ebenfalls unmöglich, weil Honora östlich von Grace sein muss. Also ist Amber in C1 und Grace in C5.",
    },
    {
      text: "Das isoliert Carl auf dem letzten Feld neben einem Regal, das nicht in C1 oder C5 und nicht auf einem Teppich liegt.",
      place: { C: { row: 1, col: 2 } },
    },
    {
      text: "Das isoliert Billy auf dem letzten Autofeld im Drive-in, dann Frank auf dem letzten Stuhl.",
      place: { B: { row: 0, col: 6 }, F: { row: 6, col: 3 } },
    },
    {
      text: "Damit bleibt Ethan nur der letzte freie Teppich, in R9 (Grace ist ja in C5). Schließe den Rest von R9 aus.",
    },
    {
      text: "Damit ist auch Diana in C2, der einzigen freien Spalte westlich von Grace. Nun zu Grace und Honora: Grace sitzt auf einem der beiden übrigen Autofelder in C5 (R4 oder R8), und Honora auf einem Vordersitz in R4 C9 oder R8 C6. Die beiden besetzen also R4 und R8 in irgendeiner Reihenfolge. Schließe den Rest dieser Zeilen aus.",
    },
    {
      text: "Das isoliert Amber und Diana auf den letzten Feldern in C1 und C2.",
      place: { A: { row: 2, col: 0 }, D: { row: 5, col: 1 } },
    },
    {
      text: "Grace kann im Filmbereich laut der Regel nun nicht auf einem Rücksitz sitzen, also ist sie in R4 C5. Dann ist Honora in R8 C6 und Ethan in R9 C8, dem letzten Feld in C8. Vincent bleibt allein mit Grace auf der Zufahrt. Grace ist die Mörderin!",
      place: {
        G: { row: 3, col: 4 },
        H: { row: 7, col: 5 },
        E: { row: 8, col: 7 },
        V: { row: 4, col: 8 },
      },
    },
  ],
  solution: {
    A: { row: 2, col: 0 },
    B: { row: 0, col: 6 },
    C: { row: 1, col: 2 },
    D: { row: 5, col: 1 },
    E: { row: 8, col: 7 },
    F: { row: 6, col: 3 },
    G: { row: 3, col: 4 },
    H: { row: 7, col: 5 },
    V: { row: 4, col: 8 },
  },
};
