/**
 * Der Palast des Pharaos: the royal chamber, the banquet hall, the throne
 * room, the hall, the entrance, the treasury, the courtyard, the altar and
 * the guards' quarters, with a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/76. Der Palast des Pharaos.png`
 * - the page itself is titled "El Palacio del Faraón"; Spanish edition,
 * solution sheet in `Lösungen 73-76.png`; the solver proves it is the only
 * solution). Venhu is the victim; whoever was alone with him killed him.
 *
 * The map is twelve by twelve, without the first three columns of the last
 * two rows, with twelve people. Some fields carry a hieroglyph: whoever
 * stood on Anubis was alone in the area, whoever stood on Ra was not
 * ({@link RULES}). The throne in the throne room is a chair, as the solution
 * sheet counts it. "A pillar in his row, in the same area" is a pillar in
 * his row inside his own area. "Not beside a hieroglyph" is beside as
 * always - in the same area. Chairs, beds and rugs can be stood on; pillars,
 * tables, baskets (the bowls), chests, statues, plants and weapon racks cannot. The long
 * runner down the middle of the hall is only the floor, not a rug (the
 * blank grid of the page does not mark it).
 */
import {
  all,
  beside,
  cellsWhere,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level, Rule } from "../engine/types";

/** The rules of the case: the two hieroglyphs. */
const RULES: readonly Rule[] = [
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
export const THE_PHARAOHS_PALACE: Level = {
  id: "the-pharaohs-palace",
  name: "Der Palast des Pharaos",
  series: { book: "timeTravel", number: 76 },
  story:
    "Mit der Pyramide wird man wohl ein bisschen früher fertig werden müssen als geplant.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "R",
      name: "Königsgemach",
      at: "im Königsgemach",
      ground: "stone",
      tint: "#ddd6ee",
      label: { row: 4, col: 0 },
    },
    {
      key: "B",
      name: "Bankettsaal",
      at: "im Bankettsaal",
      ground: "stone",
      tint: "#e8dfb8",
      label: { row: 9, col: 0 },
    },
    {
      key: "T",
      name: "Thronsaal",
      at: "im Thronsaal",
      ground: "stone",
      tint: "#f0c9a6",
      label: { row: 2, col: 3 },
    },
    {
      key: "S",
      name: "Saal",
      at: "im Saal",
      ground: "stone",
      tint: "#ecd0da",
      label: { row: 9, col: 5 },
    },
    {
      key: "E",
      name: "Eingang",
      at: "im Eingang",
      ground: "sand",
      tint: "#f1eaa8",
      label: { row: 11, col: 5 },
    },
    {
      key: "X",
      name: "Schatzkammer",
      at: "in der Schatzkammer",
      ground: "stone",
      tint: "#f3dcc4",
      label: { row: 2, col: 8 },
    },
    {
      key: "P",
      name: "Innenhof",
      at: "im Innenhof",
      ground: "grass",
      tint: "#c6dcc6",
      label: { row: 5, col: 8 },
    },
    {
      key: "A",
      name: "Altar",
      at: "am Altar",
      ground: "stone",
      tint: "#e2dcf0",
      label: { row: 8, col: 9 },
    },
    {
      key: "W",
      name: "Wachquartier",
      at: "im Wachquartier",
      ground: "stone",
      tint: "#e7e0e6",
      label: { row: 11, col: 8 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "RRRTTTTTXXXX",
    "RRRTTTTTXXXX",
    "RRRTTTTTXXXX",
    "RRRSSSSSPPXX",
    "RRRSSSSSPPPP",
    "BBBSSSSSPPPP",
    "BBBSSSSSAAPP",
    "BBBSSSSSAAAA",
    "BBBSSSSSAAAA",
    "BBBSSSSSWWWW",
    "...EEEEEWWWW",
    "...EEEEEWWWW",
  ],
  thingMap: [
    ".tup.c.p.k..",
    "eeu.....rx.x",
    "ee.p..kp..xr",
    "co.a...as.rr",
    ".c..p.p...s.",
    "ctc......l..",
    ".o.ap.pa...l",
    "cto.....kr.x",
    ".c..p.p.x..x",
    "cto.....waee",
    "...pr..peuuw",
    ".......reaee",
  ],
  things: {
    a: "anubis",
    c: "chair",
    e: "bed",
    k: "chest",
    l: "palm",
    o: "basket",
    p: "pillar",
    r: "ra",
    s: "shrub",
    t: "table",
    u: "rug",
    w: "weaponRack",
    x: "statue",
  },
  extraThings: {
    pillar: { name: "Säule", emoji: "\u{1F3DB}\u{FE0F}", standable: false },
  },
  pieces: [
    { at: { row: 0, col: 2 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 9, col: 10 }, rows: 1, cols: 2 },
    { at: { row: 10, col: 8 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 11, col: 10 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Amenhotep",
      pronoun: "er",
      clue: {
        text: "In seinem Bereich war noch ein Mann, der auf einem Stuhl saß.",
        ...counting((c) =>
          c.peopleIn(c.areaOf(c.cell) ?? "").some((id) => {
            const there = c.cellOf(id);
            return (
              id !== c.self &&
              c.has(id, "man") &&
              there !== undefined &&
              c.is(there, "seat")
            );
          }),
        ),
      },
      colour: "#57534e",
      face: "\u{1F474}",
    },
    {
      id: "B",
      name: "Beyra",
      pronoun: "sie",
      clue: { text: "Sie stand auf einem Teppich.", ...on("rug") },
      colour: "#4338ca",
      face: "\u{1F469}",
    },
    {
      id: "C",
      name: "Cahor",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person auf einem Bett.",
        ...all(
          on("bed"),
          counting(
            (c) =>
              c.people().filter((id) => {
                const there = c.cellOf(id);
                return there !== undefined && c.is(there, "bed");
              }).length === 1,
          ),
        ),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "D",
      name: "Djera",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("seat") },
      colour: "#15803d",
      face: "\u{1F478}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Eneru",
      pronoun: "er",
      clue: {
        text: "Er war neben einer Säule. Er war nicht bei Khemet.",
        ...all(beside("pillar"), {
          uses: ["K"],
          check: (c: Context) =>
            c.areaOf(c.cell) !== c.areaOf(c.cellOf("K") ?? c.cell),
        }),
      },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fahmut",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Statue.", ...beside("statue") },
      colour: "#be185d",
      face: "\u{1F475}",
    },
    {
      id: "G",
      name: "Gahsu",
      pronoun: "er",
      clue: {
        text: "In seiner Zeile stand eine Säule, im selben Bereich.",
        ...own((c) =>
          cellsWhere(
            c.level,
            (cell) =>
              cell.row === c.cell.row &&
              c.is(cell, "pillar") &&
              c.areaOf(cell) === c.areaOf(c.cell),
          ).some(() => true),
        ),
      },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "H",
      name: "Henut",
      pronoun: "sie",
      clue: {
        text: "Sie war im Königsgemach. Sie saß nicht auf einem Stuhl.",
        ...all(inArea("R"), not(on("seat"))),
      },
      colour: "#a16207",
      face: "\u{1F469}\u{1F3FD}‍\u{1F9B1}",
    },
    {
      id: "I",
      name: "Imset",
      pronoun: "er",
      clue: { text: "Er war im Wachquartier.", ...inArea("W") },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "J",
      name: "Jahrek",
      pronoun: "er",
      clue: {
        text: "Er war nicht neben einem Hieroglyphenfeld.",
        ...not(beside("hieroglyph")),
      },
      colour: "#7c3aed",
      face: "\u{1F473}",
    },
    {
      id: "K",
      name: "Khemet",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einer Säule, östlich von Eneru.",
        ...all(beside("pillar"), {
          uses: ["E"],
          check: (c: Context) => c.cell.col > (c.cellOf("E")?.col ?? -1),
        }),
      },
      colour: "#0f766e",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "V",
      name: "Venhu",
      pronoun: "er",
      clue: {
        text: "Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#334155",
      face: "\u{1F934}\u{1F3FD}",
    },
  ],
  rules: RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Nur Cahor steht auf einem Bett, also steht Imset im Wachquartier auf R10C10, R11C10, R11C11 oder R12C10 - zwei davon sind Anubis-Felder, auf denen er allein sein müsste. Stünde Beyra auf dem Teppich im Wachquartier, bliebe Imset nur ein Anubis-Feld, nicht allein. Beyras Teppich ist also der im Königsgemach, in Spalte 3.",
    },
    {
      text: "Henut steht im Königsgemach, in den Spalten 1 bis 3 wie Beyra. Djera sitzt, und bei Amenhotep sitzt ein Mann in seinem Bereich. Alle Stühle außer dem Thron in R1C6 stehen in den Spalten 1 bis 3 - für Amenhotep, Djera und den Sitzenden bliebe dort nur eine Spalte. Also sitzt jemand auf dem Thron, und Amenhotep ist bei ihm im Thronsaal. Beyra steht damit in R2C3, Amenhotep auf dem letzten freien Feld des Thronsaals, R3C5, und Henut in R5C1.",
      place: {
        B: { row: 1, col: 2 },
        A: { row: 2, col: 4 },
        H: { row: 4, col: 0 },
      },
    },
    {
      text: "Djera sitzt auf dem letzten freien Stuhl, R9C2. Die Schatzkammer bleibt leer: Ihre letzten Felder R4C11 und R4C12 sind Ra-Felder in einer Zeile, wer dort stünde, wäre allein. Fahmut steht neben einer Statue am Altar; R8C10 liegt nicht neben einer, Zeile 9 ist Djeras: Fahmut steht in R8C11.",
      place: { D: { row: 8, col: 1 }, F: { row: 7, col: 10 } },
    },
    {
      text: "Cahor steht auf einem Bett - die Betten im Königsgemach liegen in belegten Zeilen, also im Wachquartier, bei Imset. Imset steht dann nicht auf einem Anubis-Feld, sondern auf dem Teppich: R11C10 (Spalte 11 ist Fahmuts). Eneru und Khemet stehen neben Säulen in verschiedenen Bereichen - im Thronsaal sind alle Zeilen belegt, also einer im Saal und einer allein im Eingang, nicht auf einem Ra-Feld und nicht in Zeile 11: R12C4. Dort steht Eneru, denn Khemet ist östlich von ihm. Cahor steht auf dem letzten Bett, R10C12.",
      place: {
        I: { row: 10, col: 9 },
        E: { row: 11, col: 3 },
        C: { row: 9, col: 11 },
      },
    },
    {
      text: "Übrig sind Gahsu, Jahrek, Khemet und Venhu für den Thron und die Zeilen 4, 6 und 7 in den Spalten 7 bis 9. Dort fände Gahsu keine Säule in Zeile und Bereich (R7C8 ist ein Anubis-Feld im Saal, wo Khemet steht) - er sitzt auf dem Thron. Wer in Spalte 8 steht, ist im Saal bei Khemet, also nicht auf einem Anubis-Feld: R6C8. Spalte 7 ist damit R4C7, Spalte 9 R7C9 am Altar. Khemet steht neben der Säule in R4C7, Jahrek, nicht neben einer Hieroglyphe, in R7C9, Venhu in R6C8 - allein mit Khemet im Saal. Khemet ist die Mörderin!",
      place: {
        G: { row: 0, col: 5 },
        K: { row: 3, col: 6 },
        J: { row: 6, col: 8 },
        V: { row: 5, col: 7 },
      },
    },
  ],
  solution: {
    A: { row: 2, col: 4 },
    B: { row: 1, col: 2 },
    C: { row: 9, col: 11 },
    D: { row: 8, col: 1 },
    E: { row: 11, col: 3 },
    F: { row: 7, col: 10 },
    G: { row: 0, col: 5 },
    H: { row: 4, col: 0 },
    I: { row: 10, col: 9 },
    J: { row: 6, col: 8 },
    K: { row: 3, col: 6 },
    V: { row: 5, col: 7 },
  },
};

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
 * Whoever stands on Anubis stays alone, Venhu's area never holds more
 * than two, and nobody but Cahor stands on a bed.
 */
function stillPossible(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    const count =
      there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
    return (
      there === undefined ||
      ((!c.is(there, "anubis") || count === 1) &&
        (id !== "V" || count <= 2) &&
        (id === "C" || !c.is(there, "bed")))
    );
  });
}
