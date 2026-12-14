/**
 * Die Dächer: four rooftops in Hong Kong, a parking lot and an alleyway
 * between them - and a murdered woman on one of the roofs.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, rebuilt from the solution sheet
 * alone (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 62-63.png`,
 * the upper case, English edition) - there is no page of the puzzle itself.
 * The solver proves the solution is the only one. Wing Sze is the victim; she
 * was alone on Rooftop C with Hok Yin, who killed her.
 *
 * Read from the book: the map (nine by nine, with gaps: nothing north of the
 * parking lot in C4, nothing east of Rooftop B in C9, nothing west of the
 * parking lot in R4, nothing but Rooftop D in R9), the areas, the things on
 * it, where everybody stood, the name Hok Yin and the six solution steps,
 * translated into the hints.
 *
 * Reconstructed from the solution steps: Gwok Leung was in the parking lot
 * ("G is in the Parking Lot"); Bo Wai was the only person in a car ("per B's
 * clue, he isn't inside a car", "the only person in a car"); Ah Lam was beside
 * a trash can ("the last available square beside a trash can"); Dik Fai and
 * Hok Yin were beside a water tank ("D and H are each beside a water tank");
 * Chi Ying was on Rooftop D, alone with one other person ("C is alone with
 * someone on Rooftop D"); Edmond was on a carpet ("the last available carpet
 * square"); Fung Yee was alone on Rooftop A or Rooftop C ("not possible for F
 * to be alone on Rooftop C, so she must be alone on Rooftop A") - the exact
 * wording of these clues is not known. That Hok Yin was north of Dik Fai is
 * taken from the last step ("with H in R8, north of D"); without it the two
 * could swap places.
 *
 * Invented: every name but Hok Yin (Cantonese names with the right initial
 * and the pronouns of the steps where they give one), the story, and what the
 * teal boxes are (air conditioners, which cannot be stood on). The light blue
 * mats are the carpets of the steps; the van in R4 counts as a car.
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

/** Whether nobody but the suspect was in a car. */
function onlyOneInACar(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "car");
    });
}

/** Whether the suspect shared the area with exactly one other person. */
function withExactlyOne(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 2;
}

/** Whether the suspect stood in a row north of Dik Fai. */
function northOfDikFai(c: Context): boolean {
  const dik = c.cellOf("D");
  return dik !== undefined && c.cell.row < dik.row;
}

/** The case. */
export const THE_HONG_KONG_ROOFTOPS: Level = {
  id: "the-hong-kong-rooftops",
  name: "Die Dächer",
  series: { book: "worldTravel", number: 62 },
  story:
    "Hoch über den Straßen von Hongkong ist es still - bis man unten im Hof einen Schrei hört.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "A",
      name: "Dach A",
      at: "auf Dach A",
      ground: "floor",
      tint: "#ddd2ea",
      label: { row: 2, col: 1 },
    },
    {
      key: "B",
      name: "Dach B",
      at: "auf Dach B",
      ground: "floor",
      tint: "#d5e8ea",
      label: { row: 2, col: 4 },
    },
    {
      key: "C",
      name: "Dach C",
      at: "auf Dach C",
      ground: "floor",
      tint: "#ddd2ea",
      label: { row: 7, col: 0 },
    },
    {
      key: "D",
      name: "Dach D",
      at: "auf Dach D",
      ground: "floor",
      tint: "#bfe0e4",
      label: { row: 8, col: 6 },
    },
    {
      key: "P",
      name: "Parkplatz",
      at: "auf dem Parkplatz",
      ground: "stone",
      tint: "#b8bec4",
      label: { row: 5, col: 2 },
    },
    {
      key: "G",
      name: "Gasse",
      at: "in der Gasse",
      ground: "stone",
      tint: "#9ea3a8",
      label: { row: 7, col: 3 },
    },
  ],
  areaMap: [
    "AAA.BBBB.",
    "AAA.BBBB.",
    "AAAPBBBB.",
    "..PPGGG..",
    "CCPPGDDDD",
    "CCPPGDDDD",
    "CCCGGDDDD",
    "CCCGGDDDD",
    ".....DDDD",
  ],
  thingMap: [
    ".k..pp...",
    "rr..rrk..",
    "kr....pp.",
    "..t..vv..",
    "x.cc..wxx",
    "x.cc.....",
    "..w...rr.",
    "w...t..x.",
    "......xw.",
  ],
  things: {
    c: "car",
    k: "airCon",
    p: "plant",
    r: "rug",
    t: "trashCan",
    v: "van",
    w: "waterTank",
    x: "box",
  },
  extraThings: {
    airCon: {
      name: "Klimaanlage",
      emoji: "\u{2744}\u{FE0F}",
      standable: false,
    },
    trashCan: {
      name: "Mülltonne",
      emoji: "\u{1F5D1}\u{FE0F}",
      standable: false,
    },
    van: {
      name: "Lieferwagen",
      emoji: "\u{1F690}",
      standable: true,
      kinds: ["car"],
    },
    waterTank: {
      name: "Wassertank",
      emoji: "\u{1F6E2}\u{FE0F}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 1, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 3, col: 5 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 2 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 6 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 1, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 1 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Ah Lam",
      pronoun: "sie",
      clue: { text: "Sie war neben einer Mülltonne.", ...beside("trashCan") },
      colour: "#c2410c",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "B",
      name: "Bo Wai",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person in einem Auto.",
        ...all(on("car"), counting(onlyOneInACar)),
      },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "C",
      name: "Chi Ying",
      pronoun: "sie",
      clue: {
        text: "Sie war auf Dach D, allein mit genau einer anderen Person.",
        ...all(inArea("D"), counting(withExactlyOne)),
      },
      colour: "#0f766e",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "D",
      name: "Dik Fai",
      pronoun: "er",
      clue: { text: "Er war neben einem Wassertank.", ...beside("waterTank") },
      colour: "#4f46e5",
      face: "\u{1F474}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Edmond",
      pronoun: "er",
      clue: { text: "Er war auf einem Teppich.", ...on("rug") },
      colour: "#6d28d9",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F4BC}",
    },
    {
      id: "F",
      name: "Fung Yee",
      pronoun: "sie",
      clue: {
        text: "Sie war allein - entweder auf Dach A oder auf Dach C.",
        ...all(inArea("A", "C"), alone()),
      },
      colour: "#9f1239",
      face: "\u{1F475}\u{1F3FB}",
    },
    {
      id: "G",
      name: "Gwok Leung",
      pronoun: "er",
      clue: { text: "Er war auf dem Parkplatz.", ...inArea("P") },
      colour: "#ea580c",
      face: "\u{1F9D4}\u{1F3FB}",
    },
    {
      id: "H",
      name: "Hok Yin",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Wassertank, irgendwo nördlich von Dik Fai.",
        ...all(beside("waterTank"), about(["D"], northOfDikFai)),
      },
      colour: "#3730a3",
      face: "\u{1F468}\u{1F3FB}\u{200D}\u{1F9B1}",
    },
    {
      id: "W",
      name: "Wing Sze",
      pronoun: "sie",
      clue: {
        text: "Das Opfer. Sie war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9d174d",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
  ],
  hints: [
    {
      text: "Gwok Leung ist auf dem Parkplatz, laut Bo Wai aber nicht in einem Auto. Damit ist er in C4, in R3 oder R4. Sperre den Rest von C4.",
    },
    {
      text: "Das isoliert Ah Lam (die laut Bo Wai auch nicht in einem Auto ist) auf dem letzten freien Feld neben einer Mülltonne.",
      place: { A: { row: 6, col: 4 } },
    },
    {
      text: "Dik Fai und Hok Yin sind jeder neben einem Wassertank, und die stehen alle auf Dach C und Dach D. Chi Ying ist auf Dach D allein mit einer anderen Person, also können Dik Fai und Hok Yin nicht beide dort sein. Einer der beiden muss auf Dach C sein, in R8 C2 oder R8 C3 - sperre den Rest von R8.",
    },
    {
      text: "Fung Yee kann jetzt nicht mehr allein auf Dach C sein, also ist sie allein auf Dach A. Das isoliert Edmond auf dem letzten freien Teppichfeld, R2 C6. In C1 bleibt damit nur noch R1 C1. Dort muss jemand sein, und das kann nur Fung Yee sein, die einzige Person auf Dach A. Sperre den Rest von Dach A.",
      place: { E: { row: 1, col: 5 }, F: { row: 0, col: 0 } },
    },
    {
      text: "Das isoliert jemanden auf R6 C8 (dem letzten Feld in C8). Das Feld ist nicht neben einem Wassertank, also kann es nur Chi Ying sein. Außerdem isoliert es jemanden auf R3 C4 (dem letzten Feld in R3) - das ist Gwok Leung, der ja in C4 ist. Das isoliert jemanden auf R4 C7 (dem letzten Feld in R4), und das muss Bo Wai sein, die einzige Person in einem Auto. Sperre das andere Feld des Lieferwagens.",
      place: {
        C: { row: 5, col: 7 },
        G: { row: 2, col: 3 },
        B: { row: 3, col: 6 },
      },
    },
    {
      text: "Das isoliert jemanden auf R5 C2 (dem letzten Feld in R5). Hok Yin und Dik Fai müssen auf R8 C3 und R9 C9 sein, Hok Yin in R8, nördlich von Dik Fai. Das isoliert Wing Sze auf Dach C, allein mit Hok Yin. Hok Yin ist der Mörder!",
      place: {
        H: { row: 7, col: 2 },
        D: { row: 8, col: 8 },
        W: { row: 4, col: 1 },
      },
    },
  ],
  solution: {
    A: { row: 6, col: 4 },
    B: { row: 3, col: 6 },
    C: { row: 5, col: 7 },
    D: { row: 8, col: 8 },
    E: { row: 1, col: 5 },
    F: { row: 0, col: 0 },
    G: { row: 2, col: 3 },
    H: { row: 7, col: 2 },
    W: { row: 4, col: 1 },
  },
};
