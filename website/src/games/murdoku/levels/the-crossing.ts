/**
 * Die Kreuzung: a copy shop, a street, a restaurant, a boulevard, a chai
 * stall and a kirana shop in India, with a murdered passer-by.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/59. Die Kreuzung.png`,
 * solution sheet `Lösungen 1-80/Lösungen 59-60.png` in the same folder - the solver proves
 * the solution is the only one).
 * Owais is the victim; whoever was alone with him killed him.
 *
 * The map is ten by ten. Every car covers two fields. The cars on the
 * boulevard face east, as in the other books: the west field is the back
 * seat. The cars seen from above face south (the long bonnet is at the
 * bottom): the north field is the back seat. Cars, scooters and chairs can be
 * stood on; the TVs, shelves, tables and plants cannot. The strip of road
 * east of the kirana shop belongs to the boulevard.
 */
import {
  about,
  alone,
  all,
  beside,
  counting,
  inArea,
  on,
  victim,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** The case. */
export const THE_CROSSING: Level = {
  id: "the-crossing",
  name: "Die Kreuzung",
  series: { book: "worldTravel", number: 59 },
  story: "Erst nach links und rechts schauen, dann Beweise sammeln.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "C",
      name: "Copyshop",
      at: "im Copyshop",
      ground: "floor",
      tint: "#e2c98f",
      label: { row: 3, col: 1 },
    },
    {
      key: "S",
      name: "Straße",
      at: "auf der Straße",
      ground: "stone",
      tint: "#b4b2bd",
      label: { row: 3, col: 4 },
    },
    {
      key: "R",
      name: "Restaurant",
      at: "im Restaurant",
      ground: "floor",
      tint: "#d2a87e",
      label: { row: 3, col: 7 },
    },
    {
      key: "B",
      name: "Boulevard",
      at: "auf dem Boulevard",
      ground: "stone",
      tint: "#a9a7b4",
      label: { row: 5, col: 4 },
    },
    {
      key: "D",
      name: "Chai-Dhaba",
      at: "im Chai-Dhaba",
      ground: "floor",
      tint: "#dcc283",
      label: { row: 8, col: 0 },
    },
    {
      key: "K",
      name: "Kirana-Laden",
      at: "im Kirana-Laden",
      ground: "floor",
      tint: "#e6cf94",
      label: { row: 9, col: 5 },
    },
  ],
  areaMap: [
    "CCCCSSRRRR",
    "CCCCSSRRRR",
    "CCCCSSRRRR",
    "CCCCSSRRRR",
    "BBBBBBBBBB",
    "BBBBBBBBBB",
    "DDDKKKKKBB",
    "DDDKKKKKBB",
    "DDKKKKKKBB",
    "KKKKKKKKBB",
  ],
  thingMap: [
    "...t.m..h.",
    "st.hmbhpah",
    "th.tbcah.p",
    "aa..c.h...",
    ".m.bcmbc..",
    "..bcbcm.m.",
    "saa...ss..",
    "...aa.shbm",
    "t.....s.cb",
    "...ss....c",
  ],
  things: {
    a: "table",
    b: "carBack",
    c: "carFront",
    h: "chair",
    m: "scooter",
    p: "plant",
    s: "shelf",
    t: "tv",
  },
  extraThings: {
    carFront: {
      name: "Auto (vorn)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car"],
    },
    carBack: {
      name: "Auto (hinten)",
      emoji: "\u{1F697}",
      standable: true,
      kinds: ["car"],
    },
    scooter: { name: "Motorroller", emoji: "\u{1F6F5}", standable: true },
  },
  pieces: [
    { at: { row: 3, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 7, col: 3 }, rows: 1, cols: 2 },
    { at: { row: 1, col: 5 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 2, col: 4 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 4, col: 3 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 4, col: 6 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 2 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 5, col: 4 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 7, col: 8 }, rows: 2, cols: 1, thing: "car" },
    { at: { row: 8, col: 9 }, rows: 2, cols: 1, thing: "car" },
  ],
  // The scooters on the streets that run north and south face south.
  turned: [
    { row: 0, col: 5 },
    { row: 1, col: 4 },
    { row: 7, col: 9 },
  ],
  suspects: [
    {
      id: "A",
      name: "Arsalan",
      pronoun: "er",
      clue: { text: "Er war auf einem Motorroller.", ...on("scooter") },
      colour: "#b45309",
      face: "\u{1F9D4}",
    },
    {
      id: "B",
      name: "Bilal",
      pronoun: "er",
      clue: { text: "Er war neben einem Fernseher.", ...beside("tv") },
      colour: "#6d28d9",
      face: "\u{1F60E}",
    },
    {
      id: "C",
      name: "Chandni",
      pronoun: "sie",
      clue: { text: "Sie saß vorn in einem Auto.", ...on("carFront") },
      colour: "#0369a1",
      face: "\u{1F469}",
    },
    {
      id: "D",
      name: "Durdana",
      pronoun: "sie",
      clue: { text: "Sie saß hinten in einem Auto.", ...on("carBack") },
      colour: "#4d7c0f",
      face: "\u{1F469}\u{200D}\u{1F9B1}",
    },
    {
      id: "E",
      name: "Eshal",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#be185d",
      face: "\u{1F475}",
    },
    {
      id: "F",
      name: "Furqan",
      pronoun: "er",
      clue: { text: "Er war neben einer Pflanze.", ...beside("plant") },
      colour: "#78716c",
      face: "\u{1F474}",
    },
    {
      id: "G",
      name: "Gulnaz",
      pronoun: "sie",
      clue: {
        text: "Sie war die einzige Person, die auf einem Stuhl saß.",
        ...all(on("chair"), counting(onlyOneOnAChair)),
      },
      colour: "#c2410c",
      face: "\u{1F469}\u{1F3FE}\u{200D}\u{1F9B1}",
    },
    {
      id: "H",
      name: "Haroon",
      pronoun: "er",
      clue: {
        text: "Er war neben dem Tisch im Kirana-Laden.",
        ...all(inArea("K"), beside("table")),
      },
      colour: "#a16207",
      face: "\u{1F468}",
    },
    {
      id: "I",
      name: "Ishrat",
      pronoun: "sie",
      clue: {
        text: "Sie war allein. Sie war südöstlich von Arsalan.",
        ...all(alone(), about(["A"], southEastOfArsalan)),
      },
      colour: "#9f1239",
      face: "\u{1F469}\u{200D}\u{1F373}",
    },
    {
      id: "O",
      name: "Owais",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F468}\u{200D}\u{1F9B2}",
    },
  ],
  hints: [
    {
      text: "Alle Pflanzen stehen im Restaurant, also muss Furqan dort sein. Ishrat ist allein und südöstlich von Arsalan, der auf einem Motorroller ist. In welchem Bereich kann Ishrat sein? Restaurant und Kirana-Laden sind besetzt (von Furqan und Haroon). Im Copyshop liegt kein Feld südöstlich eines Motorrollers. Wäre Ishrat auf der Straße, müsste auch Arsalan auf der Straße sein. Und auf dem Boulevard muss mindestens eine Person sein, denn Arsalan ist auf einem Motorroller und Chandni und Durdana sind in Autos - nur zwei der drei passen auf die Straße. Ishrat kann also nur allein im Chai-Dhaba sein, wo nur ein Feld südöstlich eines Motorrollers liegt. Das isoliert Ishrat auf R8 C3 und Arsalan auf R5 C2, dem einzigen Motorroller nordwestlich davon.",
      place: { I: { row: 7, col: 2 }, A: { row: 4, col: 1 } },
    },
    {
      text: "Das isoliert Bilal, der laut Gulnaz nicht auf einem Stuhl sitzt, auf dem letzten freien Feld neben einem Fernseher.",
      place: { B: { row: 3, col: 3 } },
    },
    {
      text: "Haroon muss in C5 sein, auf einem der letzten Felder neben dem Tisch im Kirana-Laden - sperre den Rest von C5. Furqan, der laut Gulnaz auch nicht auf einem Stuhl sitzt, ist auf einem der letzten zwei freien Felder neben einer Pflanze: R1 C8 oder R3 C9. Sperre die Kreuzungsfelder R1 C9 und R3 C8, beide mit Stühlen. Für Gulnaz bleiben zwei freie Stühle, beide in R2 - sperre den Rest von R2.",
    },
    {
      text: "Das isoliert Durdana auf dem letzten Rücksitz eines Autos. Damit stehen Gulnaz und Haroon fest.",
      place: {
        D: { row: 8, col: 9 },
        G: { row: 1, col: 6 },
        H: { row: 6, col: 4 },
      },
    },
    {
      text: "Damit sitzt Chandni vorn in einem Auto, in R3 C6 oder R6 C6 - sperre den Rest von C6.",
    },
    {
      text: "Das isoliert Eshal auf dem letzten Feld neben einem Regal, dann Furqan, dann Chandni, dann Owais - allein im Kirana-Laden mit Haroon. Haroon ist der Mörder!",
      place: {
        E: { row: 0, col: 0 },
        F: { row: 2, col: 8 },
        C: { row: 5, col: 5 },
        O: { row: 9, col: 7 },
      },
    },
  ],
  solution: {
    A: { row: 4, col: 1 },
    B: { row: 3, col: 3 },
    C: { row: 5, col: 5 },
    D: { row: 8, col: 9 },
    E: { row: 0, col: 0 },
    F: { row: 2, col: 8 },
    G: { row: 1, col: 6 },
    H: { row: 6, col: 4 },
    I: { row: 7, col: 2 },
    O: { row: 9, col: 7 },
  },
};

/** Whether nobody but the suspect sat on a chair. */
function onlyOneOnAChair(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    return id === c.self || there === undefined || !c.is(there, "chair");
  });
}

/** Whether the suspect stood south-east of Arsalan. */
function southEastOfArsalan(c: Context): boolean {
  const arsalan = c.cellOf("A");
  return (
    arsalan !== undefined &&
    c.cell.row > arsalan.row &&
    c.cell.col > arsalan.col
  );
}
