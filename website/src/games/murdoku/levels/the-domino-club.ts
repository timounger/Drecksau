/**
 * Der Domino-Club: the domino club, the fruit stand, the street, the repair
 * shop and the musicians' corner in Havana, Cuba - four secret roles and a
 * murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 31-32.png`,
 * English solution sheet, and the cut-off photo of the German page
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/32. Der Domino-Club.png` -
 * the solver proves the solution is the only one). The victim is alone in
 * the street with Humberto, who killed him.
 *
 * Read from the book:
 * - The map, nine by nine, from the solved map on the solution sheet: the
 *   areas, the chairs, the tables, the palms, the cars (each over two
 *   fields), the boxes and the carpets - a runner over three fields in the
 *   repair shop and an L-shaped rug in the musicians' corner, whose corner
 *   field Arnaldo stands on (step 2: "A on the last carpet square").
 * - The solution, the culprit (Humberto) and the numbered solution steps.
 * - From the German page: the names Arnaldo, Bárbaro, Edelis, Gladys and
 *   Humberto, the clues of Arnaldo ("die einzige Person auf einem Teppich"),
 *   Bárbaro ("neben einem Regal"), Edelis ("neben einem Baum"), Gladys ("Der
 *   Champ saß auf einem Stuhl, genau eine Zeile nördlich von ihr.") and
 *   Humberto ("in einem Auto"), the secret roles of Arnaldo, Bárbaro and the
 *   two men after them - Musiker, Mechaniker, Champ and Obsthändler - and
 *   the role cards "Der Musiker war in der Musiker-Ecke." and "Der Mechaniker
 *   war in der Werkstatt."
 *
 * Reconstructed from the solution steps:
 * - The two other role cards, cut off: "Der Champ war im Domino-Club." (the
 *   start "Der Champ war im Domino..." is legible; step 3: "The Champ is in
 *   the Domino Club") and "Der Obsthändler war am Obststand." (step 4: the
 *   Fruit Vendor in "the last square in their respective area").
 * - The cut-off clues: Cristóbal was alone ("C, who is alone"), Dariel was
 *   not beside a table ("D, who was not beside a table"), Felicia was with
 *   the musician in the musicians' corner ("F is with the Musician in the
 *   Musicians' Corner").
 *
 * Invented: the names Cristóbal (only "Cris..." is legible), Dariel, Felicia
 * (only "Fe..." is legible) and the victim's name Vicente, and the faces; the
 * end of the subtitle, cut off after "Das Opfer liegt jetzt ... noch
 * größeren St..."; the German area names but Domino-Club, Werkstatt and
 * Musiker-Ecke; what some things are: the long blue piece in the club is
 * taken as a long table, the wooden boxes with goods in the repair shop and
 * at the fruit stand as shelves, the blue piece at the fruit stand as a
 * cooling counter, the teal thing there as a till, the tool bench in the repair
 * shop as a workbench - nobody can stand on any of them.
 */
import { all, beside, inArea, not, on, victim } from "../engine/clues";
import type { Cell, Context, Level, Rule } from "../engine/types";

/** The four men with a secret role, by suspect id. */
const ROLE_HOLDERS: readonly string[] = ["A", "B", "C", "D"];

/** Who of the four with a role stood in an area. */
function holdersIn(c: Context, area: string): readonly string[] {
  return c.peopleIn(area).filter((id) => ROLE_HOLDERS.includes(id));
}

/** The rule of a role card: exactly one of the four with a role in the area. */
function roleIn(text: string, area: string): Rule {
  return {
    text,
    check: (c: Context): boolean => holdersIn(c, area).length === 1,
  };
}

/** Whether the musician - whoever of the four is in the corner - was there with the suspect. */
function withTheMusician(c: Context): boolean {
  return holdersIn(c, "M").length === 1;
}

/** Whether the champ sat on a chair exactly one row north of the suspect. */
function champOnAChairNorth(c: Context): boolean {
  const champ = holdersIn(c, "D")[0];
  const there = champ === undefined ? undefined : c.cellOf(champ);
  return (
    there !== undefined && c.is(there, "chair") && there.row === c.cell.row - 1
  );
}

/** Whether nobody but the suspect stood on a carpet. */
function onlyOneOnACarpet(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => !c.is(c.cellOf(id) as Cell, "rug"));
}

/** Whether nobody else was in the suspect's area. */
function aloneThere(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** The case. */
export const THE_DOMINO_CLUB: Level = {
  id: "the-domino-club",
  name: "Der Domino-Club",
  series: { book: "worldTravel", number: 32 },
  story: "Das Opfer liegt jetzt unter einem noch größeren Stein.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "D",
      name: "Domino-Club",
      at: "im Domino-Club",
      ground: "floor",
      tint: "#f3dc8a",
      label: { row: 6, col: 0 },
    },
    {
      key: "O",
      name: "Obststand",
      at: "am Obststand",
      ground: "floor",
      tint: "#e2a5b0",
      label: { row: 8, col: 0 },
    },
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "stone",
      label: { row: 8, col: 7 },
    },
    {
      key: "W",
      name: "Werkstatt",
      at: "in der Werkstatt",
      ground: "floor",
      tint: "#d9a0a6",
      label: { row: 4, col: 7 },
    },
    {
      key: "M",
      name: "Musiker-Ecke",
      at: "in der Musiker-Ecke",
      ground: "floor",
      tint: "#a9d4ec",
      label: { row: 6, col: 6 },
    },
  ],
  areaMap: [
    "DDDDSSWWW",
    "DDDDSSWWW",
    "DDDDSSWWW",
    "DDDDSSWWW",
    "DDDDSSMWW",
    "DDDDSSMMM",
    "DDOOSSMMM",
    "OOOOSSSSS",
    "OOOOSSSSS",
  ],
  thingMap: [
    ".cpc...rs",
    ".tl..p.rc",
    "p.lca..rb",
    "c.lta...x",
    "tcpc.prx.",
    "c.c...rrr",
    "...x.....",
    "kkt...p.p",
    "s.g..aa..",
  ],
  things: {
    a: "car",
    b: "workbench",
    c: "chair",
    g: "till",
    k: "coolingCounter",
    l: "table",
    p: "palm",
    r: "rug",
    s: "shelf",
    t: "table",
    x: "box",
  },
  extraThings: {
    workbench: {
      name: "Werkbank",
      emoji: "\u{1F6E0}\u{FE0F}",
      standable: false,
    },
    till: { name: "Kasse", emoji: "\u{1F4B5}", standable: false },
    coolingCounter: {
      name: "Kühltheke",
      emoji: "\u{1F9CA}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 1, col: 2 }, rows: 3, cols: 1 },
    { at: { row: 0, col: 7 }, rows: 3, cols: 1 },
    { at: { row: 2, col: 4 }, rows: 2, cols: 1 },
    { at: { row: 8, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 0 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 4, col: 6 },
      { row: 5, col: 6 },
      { row: 5, col: 7 },
      { row: 5, col: 8 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Arnaldo",
      pronoun: "er",
      clue: {
        text: "Rolle unbekannt. Er war die einzige Person auf einem Teppich.",
        ...all(on("rug"), { global: true, check: onlyOneOnACarpet }),
      },
      colour: "#9a3412",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bárbaro",
      pronoun: "er",
      clue: {
        text: "Rolle unbekannt. Er war neben einem Regal.",
        ...beside("shelf"),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "C",
      name: "Cristóbal",
      pronoun: "er",
      clue: {
        text: "Rolle unbekannt. Er war allein.",
        global: true,
        check: aloneThere,
      },
      colour: "#0e7490",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "D",
      name: "Dariel",
      pronoun: "er",
      clue: {
        text: "Rolle unbekannt. Er war nicht neben einem Tisch.",
        ...not(beside("table")),
      },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Edelis",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Felicia",
      pronoun: "sie",
      clue: {
        text: "Sie war mit dem Musiker in der Musiker-Ecke.",
        ...all(inArea("M"), { global: true, check: withTheMusician }),
      },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "G",
      name: "Gladys",
      pronoun: "sie",
      clue: {
        text: "Der Champ saß auf einem Stuhl, genau eine Zeile nördlich von ihr.",
        global: true,
        check: champOnAChairNorth,
      },
      colour: "#ea580c",
      face: "\u{1F475}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Humberto",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#1e3a8a",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Vicente",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FD}",
    },
  ],
  rules: [
    {
      text: "Geheime Rollen: Arnaldo, Bárbaro, Cristóbal und Dariel sind in unbekannter Reihenfolge der Musiker, der Mechaniker, der Champ und der Obsthändler. Finde heraus, wer wer ist.",
    },
    roleIn("Der Musiker war in der Musiker-Ecke.", "M"),
    roleIn("Der Mechaniker war in der Werkstatt.", "W"),
    roleIn("Der Champ war im Domino-Club.", "D"),
    roleIn("Der Obsthändler war am Obststand.", "O"),
  ],
  hints: [
    {
      text: "Felicia ist mit dem Musiker in der Musiker-Ecke. Damit beide in diesen Bereich passen, muss einer von ihnen auf einem Teppichfeld stehen. Arnaldo, die einzige Person auf einem Teppich, muss also der Musiker sein. Sperre alle Teppichfelder in anderen Bereichen. Felicia steht laut Arnaldos Hinweis nicht auf einem Teppich, ist also in R7; sperre den Rest von R7.",
    },
    {
      text: "Das einzige freie Feld in C3 ist R6 C3. Das isoliert eine noch unbekannte Person auf diesem Stuhl, was Arnaldo auf dem letzten Teppichfeld isoliert.",
      place: { A: { row: 4, col: 6 } },
    },
    {
      text: "Der Champ ist im Domino-Club und laut Gladys' Hinweis auf einem Stuhl. Er kann nicht in R6 C3 sein, denn dann müsste Gladys in R7 stehen, wo Felicia ist. Der Champ kann nicht Bárbaro sein, der neben einem Regal steht - im Domino-Club gibt es keine Regale -, und auch nicht Cristóbal, der allein ist. Also ist Dariel der Champ, der nicht neben einem Tisch war. Das isoliert Dariel in R1 C4, denn alle anderen freien Stühle stehen neben einem Tisch. Das setzt Gladys in R2.",
      place: { D: { row: 0, col: 3 } },
    },
    {
      text: "Das isoliert den Mechaniker in R4 C8 und den Obsthändler in R9 C2, jeweils das letzte Feld in seinem Bereich. Der Obsthändler steht neben einem Regal, ist also Bárbaro - damit ist Cristóbal der Mechaniker. Das isoliert Felicia in R7 C9 und Humberto auf dem letzten Autofeld, dann Gladys auf dem letzten Feld in R2.",
      place: {
        C: { row: 3, col: 7 },
        B: { row: 8, col: 1 },
        F: { row: 6, col: 8 },
        H: { row: 2, col: 4 },
        G: { row: 1, col: 0 },
      },
    },
    {
      text: "Vicente war allein mit dem Mörder, kann also nicht mit zwei anderen Personen im Domino-Club sein. Edelis ist also in R6 C3, und Vicente ist allein mit Humberto auf der Straße. Humberto ist der Mörder!",
      place: { E: { row: 5, col: 2 }, V: { row: 7, col: 5 } },
    },
  ],
  solution: {
    A: { row: 4, col: 6 },
    B: { row: 8, col: 1 },
    C: { row: 3, col: 7 },
    D: { row: 0, col: 3 },
    E: { row: 5, col: 2 },
    F: { row: 6, col: 8 },
    G: { row: 1, col: 0 },
    H: { row: 2, col: 4 },
    V: { row: 7, col: 5 },
  },
};
