/**
 * Die verlorenen Ruinen: a river through the jungle, a camp, a river branch
 * and the ruins of an old temple - and a murdered explorer.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 25-26.png`
 * (bottom case) - the solver proves the solution is the only one. There is
 * no puzzle page of this case; the victim was alone with the culprit.
 *
 * Read from the book: the map (areas, objects), the solved grid, the culprit
 * Gonzalo and the solution steps.
 *
 * Reconstructed from the solution steps: every clue. Ana is in the River
 * Branch and Bruno in the Ruins (step 1); Gonzalo is beside a tree in the
 * East or South Jungle (step 2); Camila is the only person on a boat (steps
 * 3 and 4); Elena is on a bed and Diego beside a crate (step 5); Fernando is
 * beside a crocodile (step 6); Héctor is south of the victim (step 7). The
 * victim's clue is the book's usual one.
 *
 * Invented: the names other than Gonzalo (placeholders with the right
 * initials - the pronouns are not given by the sheet), the German title and
 * the story line. Object types: the palms are trees, the round bushes are
 * shrubs, the stone heaps in the ruins are rubble, the two wooden boxes are
 * crates - none of them can be stood on, nor can the crocodiles. Boats and
 * the two camp beds (each over two fields, pillow and blanket) and the camp
 * chair can be stood on. Héctor's field is a bank of grass on the page, but
 * it belongs to the Main River and is drawn as water here.
 *
 * The map is nine by nine.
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

/** Whether nobody but the suspect was on a boat. */
function onlyOneOnABoat(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "boat");
    });
}

/** Whether the suspect stood south of the victim. */
function southOfVictim(c: Context): boolean {
  const dead = c.cellOf("V");
  return dead !== undefined && c.cell.row > dead.row;
}

/** The case. */
export const THE_LOST_RUINS: Level = {
  id: "the-lost-ruins",
  name: "Die verlorenen Ruinen",
  series: { book: "worldTravel", number: 26 },
  story:
    "Die Expedition hat die Ruinen gefunden - und eine aus ihrer Mitte nicht mehr verlassen.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "W",
      name: "Westdschungel",
      at: "im Westdschungel",
      ground: "grass",
      tint: "#86b86a",
      label: { row: 4, col: 0 },
    },
    {
      key: "M",
      name: "Hauptfluss",
      at: "im Hauptfluss",
      ground: "water",
      tint: "#8cc6d8",
      label: { row: 8, col: 4 },
    },
    {
      key: "C",
      name: "Lager",
      at: "im Lager",
      ground: "sand",
      tint: "#d9c39a",
      label: { row: 8, col: 0 },
    },
    {
      key: "R",
      name: "Ruinen",
      at: "in den Ruinen",
      ground: "stone",
      tint: "#e6d3a3",
      label: { row: 2, col: 8 },
    },
    {
      key: "E",
      name: "Ostdschungel",
      at: "im Ostdschungel",
      ground: "grass",
      tint: "#7fb36a",
      label: { row: 3, col: 7 },
    },
    {
      key: "B",
      name: "Flussarm",
      at: "im Flussarm",
      ground: "water",
      tint: "#9fb8c0",
      label: { row: 5, col: 7 },
    },
    {
      key: "S",
      name: "Süddschungel",
      at: "im Süddschungel",
      ground: "grass",
      tint: "#8fc070",
      label: { row: 8, col: 7 },
    },
  ],
  areaMap: [
    "WWMMEERRR",
    "WWMMMEERR",
    "WWWMMMERR",
    "WWWWMMEEE",
    "WWWWWMMBE",
    "WCWWWMMBB",
    "WCCWWMMSB",
    "CCCWMMMSS",
    "CCCCMMMSS",
  ],
  thingMap: [
    ".x..p.r.r",
    "..bk..ur.",
    "pu......r",
    ".pu.k..u.",
    "..k......",
    "p.u......",
    ".dd.pk..b",
    "x..p.....",
    ".ddc.b.p.",
  ],
  things: {
    b: "boat",
    c: "chair",
    d: "bed",
    k: "crocodile",
    p: "palm",
    r: "rubble",
    u: "shrub",
    x: "crate",
  },
  pieces: [
    { at: { row: 6, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 1 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Ana",
      pronoun: "sie",
      clue: { text: "Sie war im Flussarm.", ...inArea("B") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "B",
      name: "Bruno",
      pronoun: "er",
      clue: { text: "Er war in den Ruinen.", ...inArea("R") },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Camila",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person in einem Boot.",
        ...all(on("boat"), counting(onlyOneOnABoat)),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Diego",
      pronoun: "er",
      clue: { text: "Er war neben einer Kiste.", ...beside("crate") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FE}",
    },
    {
      id: "E",
      name: "Elena",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Bett.", ...on("bed") },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "F",
      name: "Fernando",
      pronoun: "er",
      clue: { text: "Er war neben einem Krokodil.", ...beside("crocodile") },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "G",
      name: "Gonzalo",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Baum, entweder im Ostdschungel oder im Süddschungel.",
        ...all(beside("tree"), inArea("E", "S")),
      },
      colour: "#ea580c",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Héctor",
      pronoun: "er",
      clue: {
        text: "Er war südlich des Opfers.",
        ...about(["V"], southOfVictim),
      },
      colour: "#1e3a8a",
      face: "\u{1F474}\u{1F3FD}",
    },
    {
      id: "V",
      name: "Valentina",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F469}\u{1F3FD}\u{200D}\u{1F9B1}",
    },
  ],
  hints: [
    {
      text: "Bruno ist in den Ruinen, in C8 oder C9. Ana ist im Flussarm, ebenfalls in C8 oder C9. Sonst kann niemand in C8 oder C9 sein - schließe alle übrigen Felder dieser Spalten aus.",
    },
    {
      text: "Das isoliert Gonzalo in R1 C6, dem letzten Feld neben einem Baum im Ost- oder Süddschungel.",
      place: { G: { row: 0, col: 5 } },
    },
    {
      text: "Das isoliert Camila im letzten Boot, das nicht im Flussarm liegt.",
      place: { C: { row: 1, col: 2 } },
    },
    {
      text: "Das isoliert Bruno auf dem letzten Feld in den Ruinen, dann Ana auf dem letzten Feld im Flussarm ohne Boot (denn Camila ist die einzige Person in einem Boot).",
      place: { B: { row: 2, col: 7 }, A: { row: 5, col: 8 } },
    },
    {
      text: "Elena muss auf einem Bett in C2 liegen. Das isoliert Diego in R9 C1, dem letzten Feld neben einer Kiste, und damit auch Elena.",
      place: { D: { row: 8, col: 0 }, E: { row: 6, col: 1 } },
    },
    {
      text: "Das isoliert Fernando auf dem letzten Feld neben einem Krokodil.",
      place: { F: { row: 4, col: 3 } },
    },
    {
      text: "Die letzten beiden müssen in R4 C7 (dem letzten Feld in R4) und R8 C5 (dem letzten Feld in C5) sein. Héctor ist südlich des Opfers, also steht er im Hauptfluss, und Valentina ist im Ostdschungel, allein mit Gonzalo. Gonzalo ist der Mörder!",
      place: { H: { row: 7, col: 4 }, V: { row: 3, col: 6 } },
    },
  ],
  solution: {
    A: { row: 5, col: 8 },
    B: { row: 2, col: 7 },
    C: { row: 1, col: 2 },
    D: { row: 8, col: 0 },
    E: { row: 6, col: 1 },
    F: { row: 4, col: 3 },
    G: { row: 0, col: 5 },
    H: { row: 7, col: 4 },
    V: { row: 3, col: 6 },
  },
};
