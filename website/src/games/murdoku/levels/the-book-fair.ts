/**
 * Die Buchmesse: five kiosks, three walkways round a central lawn with
 * hedges, a food truck and a terrace at an open-air book fair in Brazil - and
 * a murder on the terrace.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 72.png`,
 * English solution sheet "72. The Book Fair"; there is no photo of the
 * puzzle page - the solver proves the solution is the only one). The victim
 * is alone on the terrace with Heloísa, who killed him.
 *
 * Read from the book (solution sheet):
 * - The map, thirteen by thirteen: Kiosk 1 to 5, the north, west and east
 *   walkways, the central lawn, the food truck and the terrace, with the
 *   shelves, the tables and counters, the trash cans, the trees and the
 *   chairs. The novels lie on fields: a field framed in yellow holds a
 *   crime novel, red a romance novel, blue a science-fiction novel - some of
 *   them on a chair. Whoever stands on such a field reads that novel. On the
 *   lawn only the light green patches can be stood on, the dark green hedges
 *   cannot ("the only three squares not blocked by objects" in R4); they
 *   are shrubs, the book's standard plant, one per field. Row 6 of
 *   C12 and C13 belongs to the east walkway, not to Kiosk 3 - the map has no
 *   wall there, and step 3 counts R6 C13 as a square of the east walkway.
 * - The solution, the culprit (Heloísa) and the numbered solution steps.
 *
 * Reconstructed from the solution steps:
 * - Afonso was alone, reading a crime novel ("A, who's on a Crime novel
 *   square", "since A is alone"); Beatriz was the only person reading a
 *   romance novel; Caio was east of Daniela; Daniela was alone on a walkway;
 *   Elisa was two rows south of a woman reading a crime novel ("per E's
 *   clue", "E is two rows south of her"); Gustavo was in the food truck;
 *   Heloísa was beside a trash can; Isabela was beside a tree, one row north
 *   of Afonso; Juliana was not alone ("J isn't alone"); Lucas sat on a chair
 *   ("the only other chair").
 * - The rule "Genau zwei Personen lasen einen Krimi und genau drei einen
 *   Science-Fiction-Roman." from "the two Crime novel readers", "too many
 *   Crime readers" and "we need two more Sci-Fi readers"; the printed wording
 *   is not known.
 * - Genders from the steps: Daniela, Elisa, Heloísa, Isabela and Juliana are
 *   women, Caio, Gustavo and Lucas are men.
 *
 * Invented:
 * - The clues of Fernanda ("las einen Science-Fiction-Roman" - the steps only
 *   call her "the last reader") and Kauã ("in einem Kiosk" - the steps only
 *   say he can only be in C1 or C12).
 * - All names but Heloísa, the genders of Afonso, Beatriz, Fernanda, Kauã and
 *   the victim Vitor, the faces, the story line and the German area names.
 *   The grey boxes are taken as tables and counters, the tall grey cabinet
 *   in Kiosk 5 and the yellow stand in Kiosk 3 as shelves, the yellow stand
 *   in Kiosk 5 as a table, the grey block with two purple cushions in Kiosk 4 as a table over two
 *   fields, nobody stands on it (step 2 knows no chair there). The small
 *   dark thing in R10 C11, half hidden under the sign, is taken as plain
 *   floor.
 */
import {
  about,
  all,
  alone,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many people read a crime novel. */
const CRIME_READERS = 2;

/** How many people read a science-fiction novel. */
const SCIFI_READERS = 3;

/** How many people stand on a novel of this genre. */
function readers(c: Context, genre: string): number {
  return c.people().filter((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, genre);
  }).length;
}

/** Whether nobody but the suspect read a romance novel. */
function onlyRomanceReader(c: Context): boolean {
  return readers(c, "romance") === 1;
}

/** Whether a woman reading a crime novel stood two rows north of the suspect. */
function southOfACrimeWoman(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      there !== undefined &&
      c.has(id, "woman") &&
      c.is(there, "crime") &&
      there.row === c.cell.row - 2
    );
  });
}

/** Whether the suspect stood one row north of Afonso. */
function northOfAfonso(c: Context): boolean {
  const afonso = c.cellOf("A");
  return afonso !== undefined && c.cell.row === afonso.row - 1;
}

/** Whether the suspect stood east of Daniela. */
function eastOfDaniela(c: Context): boolean {
  const daniela = c.cellOf("D");
  return daniela !== undefined && c.cell.col > daniela.col;
}

/** Whether somebody else stood in the suspect's area. */
function notAlone(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length > 1;
}

/** Whether the suspect with this id, once placed, still has nobody else in the area. */
function stillAlone(c: Context, id: string): boolean {
  const there = c.cellOf(id);
  return there === undefined || c.peopleIn(c.areaOf(there) ?? "").length === 1;
}

/** Whether the victim, once placed, has at most one other person in the area. */
function victimNotCrowded(c: Context): boolean {
  const there = c.cellOf("V");
  return there === undefined || c.peopleIn(c.areaOf(there) ?? "").length <= 2;
}

/** Whether Elisa, once placed, can still have a woman reading a crime novel two rows north. */
function elisaStillFits(c: Context): boolean {
  const elisa = c.cellOf("E");
  const above = c
    .people()
    .find((id) => elisa !== undefined && c.cellOf(id)?.row === elisa.row - 2);
  const there = above === undefined ? undefined : c.cellOf(above);
  return (
    elisa === undefined ||
    (elisa.row >= 2 &&
      (there === undefined ||
        (c.has(above as string, "woman") && c.is(there, "crime"))))
  );
}

/** Whether only Beatriz reads a romance novel and only Afonso and women read a crime novel. */
function readersStillFit(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return (
      there === undefined ||
      ((id === "B" || !c.is(there, "romance")) &&
        (id === "A" || c.has(id, "woman") || !c.is(there, "crime")))
    );
  });
}

/** Whether enough readers of a genre can still be found: placed ones plus free fields of it. */
function enoughCanRead(c: Context, genre: string, needed: number): boolean {
  const taken = c
    .people()
    .map((id) => c.cellOf(id))
    .filter((cell) => cell !== undefined);
  let free = 0;
  for (let row = 0; row < c.rows; row += 1) {
    for (let col = 0; col < c.cols; col += 1) {
      const cell = { row, col };
      if (
        c.inside(cell) &&
        c.is(cell, genre) &&
        !taken.some((one) => one.row === row || one.col === col)
      ) {
        free += 1;
      }
    }
  }
  return readers(c, genre) + free >= needed;
}

/** For the solver only: whether a partial placement can still be completed. */
function canStillFit(c: Context): boolean {
  return (
    stillAlone(c, "A") &&
    stillAlone(c, "D") &&
    victimNotCrowded(c) &&
    elisaStillFits(c) &&
    readersStillFit(c) &&
    enoughCanRead(c, "crime", CRIME_READERS) &&
    enoughCanRead(c, "scifi", SCIFI_READERS)
  );
}

/** The case. */
export const THE_BOOK_FAIR: Level = {
  id: "the-book-fair",
  name: "Die Buchmesse",
  series: { book: "worldTravel", number: 72 },
  story:
    "Zwischen Krimis und Liebesromanen schreibt jemand das letzte Kapitel selbst.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "1",
      name: "Kiosk 1",
      at: "im Kiosk 1",
      ground: "floor",
      tint: "#c8a27a",
      label: { row: 1, col: 0 },
    },
    {
      key: "N",
      name: "Nordweg",
      at: "auf dem Nordweg",
      ground: "stone",
      label: { row: 1, col: 4 },
    },
    {
      key: "W",
      name: "Westweg",
      at: "auf dem Westweg",
      ground: "stone",
      label: { row: 9, col: 4 },
    },
    {
      key: "L",
      name: "Zentrale Wiese",
      at: "auf der Zentralen Wiese",
      ground: "grass",
      label: { row: 7, col: 5 },
    },
    {
      key: "E",
      name: "Ostweg",
      at: "auf dem Ostweg",
      ground: "stone",
      label: { row: 9, col: 7 },
    },
    {
      key: "2",
      name: "Kiosk 2",
      at: "im Kiosk 2",
      ground: "floor",
      tint: "#e8a7a7",
      label: { row: 5, col: 0 },
    },
    {
      key: "3",
      name: "Kiosk 3",
      at: "im Kiosk 3",
      ground: "floor",
      tint: "#e6c98a",
      label: { row: 4, col: 11 },
    },
    {
      key: "4",
      name: "Kiosk 4",
      at: "im Kiosk 4",
      ground: "floor",
      tint: "#d9c7e0",
      label: { row: 9, col: 0 },
    },
    {
      key: "5",
      name: "Kiosk 5",
      at: "im Kiosk 5",
      ground: "floor",
      tint: "#a9cfe6",
      label: { row: 9, col: 11 },
    },
    {
      key: "F",
      name: "Foodtruck",
      at: "im Foodtruck",
      ground: "floor",
      tint: "#9fb8d0",
      label: { row: 12, col: 0 },
    },
    {
      key: "T",
      name: "Terrasse",
      at: "auf der Terrasse",
      ground: "floor",
      label: { row: 12, col: 6 },
    },
  ],
  areaMap: [
    "111NNNNNNNNNN",
    "111NNNNNNNNNN",
    "WWWWLLLLLEE33",
    "22WWLLLLLEE33",
    "22WWLLLLLEE33",
    "22WWLLLLLEEEE",
    "WWWWLLLLLEE55",
    "44WWLLLLLEE55",
    "44WWLLLLLEE55",
    "44WWWWWEEEE55",
    "FFFTTTTTTTTTT",
    "FFFTTTTTTTTTT",
    "FFFTTTTTTTTTT",
  ],
  thingMap: [
    "sr.ctxctkctcf",
    "fttk..kc..c..",
    "k..r.h.h.c.ts",
    "rsx.hhhhhr.rk",
    "RskTh.hfhT..s",
    ".rk.h.h.hk.xr",
    "...Thfh.hT..r",
    "f..khhhhhk.s.",
    ".t.T.hfh.T.sf",
    ".t..kT..T..t.",
    ".tsfRtR.t..tt",
    ".ftxr...K.K..",
    "tt.KtKf...tKt",
  ],
  things: {
    c: "chair",
    f: "scifiNovel",
    h: "shrub",
    k: "crimeNovel",
    r: "romanceNovel",
    s: "shelf",
    t: "table",
    x: "trashCan",
    K: "crimeChair",
    R: "romanceChair",
    T: "tree",
  },
  extraThings: {
    crimeNovel: {
      name: "Krimi",
      emoji: "\u{1F4D2}",
      standable: true,
      kinds: ["crime", "novel"],
    },
    romanceNovel: {
      name: "Liebesroman",
      emoji: "\u{1F4D5}",
      standable: true,
      kinds: ["romance", "novel"],
    },
    scifiNovel: {
      name: "Science-Fiction-Roman",
      emoji: "\u{1F4D8}",
      standable: true,
      kinds: ["scifi", "novel"],
    },
    crimeChair: {
      name: "Stuhl mit Krimi",
      emoji: "\u{1FA91}",
      standable: true,
      kinds: ["chair", "seat", "crime", "novel"],
    },
    romanceChair: {
      name: "Stuhl mit Liebesroman",
      emoji: "\u{1FA91}",
      standable: true,
      kinds: ["chair", "seat", "romance", "novel"],
    },
    trashCan: {
      name: "Mülleimer",
      emoji: "\u{1F5D1}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 1, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 7, col: 11 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 10, col: 11 }, rows: 1, cols: 2 },
    { at: { row: 12, col: 0 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Afonso",
      pronoun: "er",
      clue: {
        text: "Er war allein und las einen Krimi.",
        ...all(on("crime"), alone()),
      },
      colour: "#b91c1c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Beatriz",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person, die einen Liebesroman las.",
        ...all(on("romance"), counting(onlyRomanceReader)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "C",
      name: "Caio",
      pronoun: "er",
      clue: {
        text: "Er war östlich von Daniela.",
        ...about(["D"], eastOfDaniela),
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Daniela",
      pronoun: "sie",
      clue: {
        text: "Sie war allein auf einem der Wege.",
        ...all(inArea("N", "W", "E"), alone()),
      },
      colour: "#3b5bdb",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Elisa",
      pronoun: "sie",
      clue: {
        text: "Sie war zwei Reihen südlich einer Frau, die einen Krimi las.",
        ...counting(southOfACrimeWoman),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Fernanda",
      pronoun: "sie",
      clue: {
        text: "Sie las einen Science-Fiction-Roman.",
        ...on("scifi"),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gustavo",
      pronoun: "er",
      clue: { text: "Er war im Foodtruck.", ...inArea("F") },
      colour: "#ea580c",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Heloísa",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Mülleimer.", ...beside("trashCan") },
      colour: "#4338ca",
      face: "\u{1F469}\u{1F3FF}",
    },
    {
      id: "I",
      name: "Isabela",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Baum, genau eine Reihe nördlich von Afonso.",
        ...all(beside("tree"), about(["A"], northOfAfonso)),
      },
      colour: "#65a30d",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
    {
      id: "J",
      name: "Juliana",
      pronoun: "sie",
      clue: { text: "Sie war nicht allein.", ...counting(notAlone) },
      colour: "#a8a29e",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "K",
      name: "Kauã",
      pronoun: "er",
      clue: {
        text: "Er war in einem Kiosk.",
        ...inArea("1", "2", "3", "4", "5"),
      },
      colour: "#64748b",
      face: "\u{1F466}\u{1F3FE}",
    },
    {
      id: "L",
      name: "Lucas",
      pronoun: "er",
      clue: { text: "Er saß auf einem Stuhl.", ...on("chair") },
      colour: "#292524",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Vitor",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9d174d",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Genau zwei Personen lasen einen Krimi und genau drei einen Science-Fiction-Roman.",
      check: (c) =>
        readers(c, "crime") === CRIME_READERS &&
        readers(c, "scifi") === SCIFI_READERS,
      prune: (c) =>
        readers(c, "crime") <= CRIME_READERS &&
        readers(c, "scifi") <= SCIFI_READERS,
    },
  ],
  prune: canStillFit,
  hints: [
    {
      text: "Isabela ist neben einem Baum, also irgendwo in R4 bis R10 auf dem West- oder Ostweg, und genau eine Reihe nördlich von Afonso, der einen Krimi liest. In R11 gibt es keinen Krimi, und alle Krimis in R5 bis R10 liegen auf dem West- oder Ostweg - also ist auch Afonso auf einem dieser Wege. Afonso ist allein, Isabela ist also nicht bei ihm: Einer ist auf dem Westweg, die andere auf dem Ostweg. Daniela ist ebenfalls allein auf einem Weg - sie kann nur auf dem Nordweg sein.",
    },
    {
      text: "Beatriz liest als Einzige einen Liebesroman, Afonso und eine Frau (laut Elisa) sind die beiden Krimileser. Lucas liest also weder einen Liebesroman noch einen Krimi. Damit kann er nicht auf der Terrasse oder im Kiosk 2 sitzen (dort liegt auf jedem Stuhl ein Liebesroman oder ein Krimi), und auf dem Nordweg ist Daniela allein. Das isoliert Lucas auf dem einzigen anderen Stuhl, in R3 C10. Afonso muss also allein auf dem Westweg sein, und Isabela steht neben einem Baum in C11 auf dem Ostweg, in R5, R7 oder R9, mit Afonso eine Reihe tiefer. (R10 C8 kommt für Isabela nicht in Frage, denn Afonso ist nicht in R11.)",
      place: { L: { row: 2, col: 9 } },
    },
    {
      text: "Heloísa ist neben einem Mülleimer. Auf dem Nord- oder Westweg kann sie nicht sein (dort sind Daniela und Afonso allein), auf dem Ostweg auch nicht (R6 C11 liegt in Isabelas Spalte, und in R6 C13 läse sie einen Liebesroman). Sie ist also auf der Terrasse. Einen Liebesroman liest sie nicht, und die Krimileserin kann sie auch nicht sein: Elisa müsste zwei Reihen südlich von ihr stehen. Das isoliert Heloísa in R11 C4 - sie liest einen Science-Fiction-Roman.",
      place: { H: { row: 10, col: 3 } },
    },
    {
      text: "Wer ist die Frau, die einen Krimi liest? Elisa ist zwei Reihen südlich von ihr. Daniela käme in Frage - auf dem Nordweg liegen Krimis in R1 und R2 -, aber Elisa kann nicht in R3 sein (dort ist Lucas) und nicht in R4: Von den drei Feldern dort, die weder von Dingen noch von Verdächtigen gesperrt sind, fallen C1 und C12 weg, weil nur Beatriz einen Liebesroman liest, und C13, weil dann Daniela und Elisa beide Krimis läsen - zu viele Krimileser. Bleibt nur Juliana. Sie kann nicht auf dem Westweg (dort ist Afonso allein) oder auf der Terrasse sein (südlich der Krimis dort ist kein Platz mehr): Das isoliert Juliana in R4 C13. Damit ist Elisa in R6 und Kauã (der jetzt nicht mehr in C12 stehen kann) in C1. Juliana ist nicht allein, also steht eine noch unbekannte Person in R5 C12.",
      place: { J: { row: 3, col: 12 } },
    },
    {
      text: "Das isoliert Afonso in R10 C5 (dem letzten freien Krimi auf dem Westweg) und Isabela in R9 C11.",
      place: { A: { row: 9, col: 4 }, I: { row: 8, col: 10 } },
    },
    {
      text: "Das isoliert Beatriz auf dem letzten Liebesroman, in R1 C2 (nicht R6 C2, dort ist Elisas Reihe). Das isoliert Gustavo in R13 C3 (in C1 steht Kauã). Jetzt liegen nur noch zwei Science-Fiction-Romane frei (R7 C6 und R8 C1; R2 C1 sperrt Daniela), und es fehlen noch zwei Science-Fiction-Leser - beide Felder sind also besetzt. Das isoliert Kauã auf dem Science-Fiction-Roman in R8 C1 und Fernanda, die letzte Leserin, auf dem anderen.",
      place: {
        B: { row: 0, col: 1 },
        G: { row: 12, col: 2 },
        K: { row: 7, col: 0 },
        F: { row: 6, col: 5 },
      },
    },
    {
      text: "Das isoliert Elisa auf dem letzten Feld in R6 und damit Daniela auf dem letzten Feld des Nordwegs, auf dem kein Roman liegt. Caio ist östlich von Daniela, er ist also die Person in R5 C12. Damit bleibt Vitor allein auf der Terrasse mit Heloísa. Heloísa ist die Mörderin!",
      place: {
        E: { row: 5, col: 7 },
        D: { row: 1, col: 8 },
        C: { row: 4, col: 11 },
        V: { row: 11, col: 6 },
      },
    },
  ],
  solution: {
    A: { row: 9, col: 4 },
    B: { row: 0, col: 1 },
    C: { row: 4, col: 11 },
    D: { row: 1, col: 8 },
    E: { row: 5, col: 7 },
    F: { row: 6, col: 5 },
    G: { row: 12, col: 2 },
    H: { row: 10, col: 3 },
    I: { row: 8, col: 10 },
    J: { row: 3, col: 12 },
    K: { row: 7, col: 0 },
    L: { row: 2, col: 9 },
    V: { row: 11, col: 6 },
  },
};
