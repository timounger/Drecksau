/**
 * Der Raketenstart: the launch tower, the launch pad, the platform, the pad
 * perimeter, the viewing lawn and the blockhouse at a rocket launch site,
 * plus the capsule on top of the rocket - and a murdered astronaut.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Unvollständig/43. Der Raketenstart.png`,
 * solution sheet `Lösungen 1-80/Lösungen 43-44.png` in the book folder, English edition -
 * the solver proves the solution is the only one). Orval is the victim; he
 * is alone in the launch tower with Dan, who killed him.
 *
 * **The capsule is a grid of its own**: three rows by two columns next to
 * the main map of eight by eight. Helga's clue speaks of "her grid", Andy's
 * of the bottom row of the capsule. The engine knows one grid only, so the
 * capsule is laid out corner to corner below and right of the main map
 * (map rows 9-11, columns 9-10); then one person per row and column of the
 * map is the same as one per row and column of each grid. With two columns
 * the capsule holds at most two people, so the other eight fill the eight
 * columns of the main map.
 *
 * The rocket stands on the launch pad over three by two fields and cannot be
 * stood on, nor can the tables, the TVs and the crates; the chairs can be
 * sat on.
 *
 * The photo of the page cuts off the left edge. Dan's name is read from the
 * solution ("Dan is the murderer"). Two clues are only partly visible and are
 * completed from the English solution steps, not read off the page: Dan was
 * the only person beside a crate ("per D's clue, H cannot be beside a crate",
 * "G can't be beside a crate, per D's clue"; visible: "... die einzige ...
 * neben ... Kiste."), and somebody sat on a chair exactly one row south of
 * Gabe ("the only occupied chair that G can be one row north of"; visible:
 * "Jemand saß ... einem Stu... genau eine Z... südlich von ..."). The German
 * name of the platform is cut off; "Plattform" translates the English sign.
 * The capsule is not visible on the photo of the page; its fields are taken
 * from the solution sheet. Andy's token there hides its field (R3 C1); the
 * white seat rim showing below it, as below Ernest, Fernanda and Becca on
 * their chairs, makes it a chair. Below Carissa (R2 C2) no such rim is clear,
 * so her field stays empty floor.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The map row of the capsule's first row, counted from nought. */
const CAPSULE_TOP = 8;

/** The map row of the capsule's bottom row, counted from nought. */
const CAPSULE_BOTTOM = 10;

/** Whether the suspect stood directly south of a TV in the same area. */
function southOfATv(c: Context): boolean {
  const above = { row: c.cell.row - 1, col: c.cell.col };
  return c.is(above, "tv") && c.areaOf(above) === c.areaOf(c.cell);
}

/** Whether nobody but the suspect stood beside a crate. */
function onlyOneBesideACrate(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.beside(there, "crate");
    });
}

/** Whether the suspect stood south of Irma. */
function southOfIrma(c: Context): boolean {
  const irma = c.cellOf("I");
  return irma !== undefined && c.cell.row > irma.row;
}

/** Whether somebody sat on a chair exactly one row south of the suspect. */
function chairOneRowSouth(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .some((id) => {
      const there = c.cellOf(id);
      return (
        there !== undefined &&
        there.row === c.cell.row + 1 &&
        c.is(there, "chair")
      );
    });
}

/** Whether exactly one suspect besides Irma - not the victim - was on the lawn. */
function oneMoreSuspectOnTheLawn(c: Context): boolean {
  return c.peopleIn("W").filter((id) => id !== "O").length === 2;
}

/** The case. */
export const THE_ROCKET_LAUNCH: Level = {
  id: "the-rocket-launch",
  name: "Der Raketenstart",
  series: { book: "worldTravel", number: 43 },
  story: "Ein Verbrechen kann auch im interstellaren Raum verfolgt werden.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "T",
      name: "Startturm",
      at: "im Startturm",
      ground: "floor",
      tint: "#a9b8e8",
      label: { row: 2, col: 6 },
    },
    {
      key: "L",
      name: "Startrampe",
      at: "auf der Startrampe",
      ground: "stone",
      tint: "#8f96ad",
      label: { row: 3, col: 3 },
    },
    {
      key: "P",
      name: "Plattform",
      at: "auf der Plattform",
      ground: "stone",
      tint: "#a7afc0",
      label: { row: 2, col: 1 },
    },
    {
      key: "U",
      name: "Rampenumfeld",
      at: "im Rampenumfeld",
      ground: "sand",
      tint: "#d9c07a",
      label: { row: 4, col: 4 },
    },
    {
      key: "W",
      name: "Zuschauerwiese",
      at: "auf der Zuschauerwiese",
      ground: "grass",
      tint: "#5fa89a",
      label: { row: 7, col: 0 },
    },
    {
      key: "B",
      name: "Blockhaus",
      at: "im Blockhaus",
      ground: "floor",
      tint: "#c9c9c9",
      label: { row: 7, col: 5 },
    },
    {
      key: "K",
      name: "Kapsel",
      at: "in der Kapsel",
      ground: "floor",
      tint: "#8c94a3",
      label: { row: 8, col: 8 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "..LLLTTT..",
    "..LLLTTT..",
    ".PLLLTTT..",
    "PPLLLLLL..",
    "PPLUUUUU..",
    "WWUUBBBB..",
    "WWWWBBBB..",
    "WWWWWBBB..",
    "........KK",
    "........KK",
    "........KK",
  ],
  thingMap: [
    "...rrt....",
    "...rrx....",
    "...rr.....",
    "a.a..x.x..",
    "c.........",
    "a.....ct..",
    ".t...cac..",
    ".cacc.....",
    "........tt",
    "........c.",
    "........ct",
  ],
  things: {
    a: "table",
    c: "chair",
    r: "rocket",
    t: "tv",
    x: "crate",
  },
  extraThings: {
    rocket: { name: "Rakete", emoji: "\u{1F680}", standable: false },
  },
  pieces: [{ at: { row: 0, col: 3 }, rows: 3, cols: 2 }],
  suspects: [
    {
      id: "A",
      name: "Andy",
      pronoun: "er",
      clue: {
        text: "Er war in der untersten Zeile der Kapsel.",
        ...all(
          inArea("K"),
          own((c) => c.cell.row === CAPSULE_BOTTOM),
        ),
      },
      colour: "#b4532a",
      face: "\u{1F468}\u{200D}\u{1F680}",
    },
    {
      id: "B",
      name: "Becca",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#2e7d32",
      face: "\u{1F469}\u{1F3FE}",
    },
    {
      id: "C",
      name: "Carissa",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Fernseher, direkt südlich davon.",
        ...own(southOfATv),
      },
      colour: "#3aa99f",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Dan",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person neben einer Kiste.",
        ...all(beside("crate"), counting(onlyOneBesideACrate)),
      },
      colour: "#5b7fc7",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "E",
      name: "Ernest",
      pronoun: "er",
      clue: {
        text: "Er war weder neben einem Stuhl noch neben einem Fernseher.",
        ...all(not(beside("chair")), not(beside("tv"))),
      },
      colour: "#5b3a8c",
      face: "\u{1F474}",
    },
    {
      id: "F",
      name: "Fernanda",
      pronoun: "sie",
      clue: {
        text: "Sie war im Blockhaus. Sie war südlich von Irma.",
        ...all(inArea("B"), about(["I"], southOfIrma)),
      },
      colour: "#7a2a3a",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gabe",
      pronoun: "er",
      clue: {
        text: "Jemand saß auf einem Stuhl genau eine Zeile südlich von ihm.",
        ...counting(chairOneRowSouth),
      },
      colour: "#e0663a",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "H",
      name: "Helga",
      pronoun: "sie",
      clue: {
        text: "Sie war in der zweiten Zeile ihres Rasters.",
        ...own((c) => c.cell.row === 1 || c.cell.row === CAPSULE_TOP + 1),
      },
      colour: "#2f3f9a",
      face: "\u{1F469}\u{200D}\u{1F680}",
    },
    {
      id: "I",
      name: "Irma",
      pronoun: "sie",
      clue: {
        text: "Sie war auf der Zuschauerwiese, mit einer weiteren verdächtigen Person.*",
        ...all(inArea("W"), counting(oneMoreSuspectOnTheLawn)),
      },
      colour: "#9a9a6a",
      face: "\u{1F469}",
    },
    {
      id: "O",
      name: "Orval",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#a3213e",
      face: "\u{1F468}\u{1F3FE}\u{200D}\u{1F680}",
    },
  ],
  rules: [
    {
      text: "*Denk daran: Orval ist kein Verdächtiger. Er ist - nun ja - das Opfer.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Andy ist in R3 C1 der Kapsel.",
      place: { A: { row: 10, col: 8 } },
    },
    {
      text: "Irma ist mit einer weiteren verdächtigen Person auf der Zuschauerwiese, und sie ist nördlich von Fernanda, die im Blockhaus ist - also ist Irma nicht in R8. Wer kann die andere Person auf der Zuschauerwiese sein? Für Dan gibt es dort keine Kiste; jedes Feld dort ist neben einem Stuhl oder einem Fernseher, also kann Ernest nicht dort sein; Helga ist in R2, und Orval ist kein Verdächtiger. Und Gabe? Ist er in R7, dann ist Irma in R6, und jemand muss in R8 auf einem Stuhl der Zuschauerwiese sitzen - aber dann passt Fernanda nicht mehr ins Blockhaus. Ist er in R6, dann ist ein Stuhl im Blockhaus in R7 besetzt, und für Irma bleibt nichts. Bleiben Becca und Carissa, und jede von beiden wäre in R8. Das isoliert Irma in R6 C2 und setzt Fernanda südlich von ihr in R7.",
      place: { I: { row: 5, col: 1 } },
    },
    {
      text: "Das isoliert Carissa in der Kapsel in R2 C2 (dem letzten freien Feld direkt südlich eines Fernsehers) und setzt Becca entweder in R8 C4 oder in R8 C5. Jemand muss auf dem Stuhl der Plattform sitzen, dem letzten Feld in C1. Das ist der einzige besetzte Stuhl, eine Zeile nördlich dessen Gabe sein kann - also ist Gabe in R4. Laut Dans Hinweis kann Gabe nicht neben einer Kiste sein; das isoliert ihn in R4 C4. Das isoliert Becca in R8 C5.",
      place: {
        C: { row: 9, col: 9 },
        G: { row: 3, col: 3 },
        B: { row: 7, col: 4 },
      },
    },
    {
      text: "Dan kann nicht in R2 sein (dort ist Helga); das isoliert ihn auf dem letzten Feld neben einer Kiste, was Fernanda im Blockhaus isoliert. Laut Dans Hinweis kann Helga nicht neben einer Kiste sein; das isoliert sie in R2 C3.",
      place: {
        D: { row: 2, col: 5 },
        F: { row: 6, col: 7 },
        H: { row: 1, col: 2 },
      },
    },
    {
      text: "Übrig sind nur R1 C7 und R5 C1. Da Ernest nicht neben einem Fernseher ist, kann er nur in R5 C1 sein. Das isoliert Orval, allein im Startturm mit Dan. Dan ist der Mörder!",
      place: { E: { row: 4, col: 0 }, O: { row: 0, col: 6 } },
    },
  ],
  solution: {
    A: { row: 10, col: 8 },
    B: { row: 7, col: 4 },
    C: { row: 9, col: 9 },
    D: { row: 2, col: 5 },
    E: { row: 4, col: 0 },
    F: { row: 6, col: 7 },
    G: { row: 3, col: 3 },
    H: { row: 1, col: 2 },
    I: { row: 5, col: 1 },
    O: { row: 0, col: 6 },
  },
};
