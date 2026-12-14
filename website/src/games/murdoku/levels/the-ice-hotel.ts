/**
 * Das Eishotel: four rooms, the hallway and the bar of an ice hotel in
 * Swedish Lapland - and a murdered guest.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 69.png`.
 * The puzzle page itself is not in the folder, so the case is rebuilt from
 * the solution sheet; the solver proves the solution is the only one.
 * Viktor is the victim; whoever was alone with him killed him.
 *
 * Read from the book (solution sheet): the map (rooms, beds, chairs,
 * shelves, rugs, doors, tables, the bar counter), the solution, the
 * murderer's name Birgit, and who is a man (Anders, Fredrik, Gustav: "the
 * three men") and who a woman.
 *
 * Reconstructed from the solution steps:
 * - Anders: alone with a person sitting on a chair (steps 1 and 3).
 * - Birgit: in the hallway, south of Hanna (steps 1 and 3).
 * - Cecilia: alone, south of Birgit (steps 3 and 4).
 * - Dagny: in an area with a rug nobody stood on (steps 1 and 5).
 * - Ebba: alone in Room 3 (steps 1 and 5).
 * - Fredrik: the only person on a bed (steps 1 and 4).
 * - Gustav: in front of a door (steps 1 and 2). Step 2 only counts the
 *   fields on the room side of a door, so the clue is "in a room, in front
 *   of a door" ({@link DOOR_FIELDS}).
 * - Hanna: beside a shelf, alone with a man (step 1).
 * - The general clue: somebody stood on a rug (steps 1 and 5 "per the
 *   general clue"; its exact wording is not known).
 *
 * The rug of the hallway is a T: R3 C4 to C6 and down C5 to R6. Its left
 * end lies under the victim's pawn; step 5 puts "R3 C4 on the Hallway
 * carpet".
 *
 * Invented: the names other than Birgit (Swedish, with the initials of the
 * pawns), the German title and the story line. The small blue blocks on
 * legs are taken as bedside tables, the big blue one in Room 4 as a table
 * and the L in the bar as the counter - nobody can stand on them, nor on
 * the shelves. Beds, chairs and rugs can be stood on.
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
import type { Cell, Context, Level } from "../engine/types";

/** The fields in a room right in front of its door, from nought. */
const DOOR_FIELDS: readonly Cell[] = [
  { row: 4, col: 2 },
  { row: 4, col: 5 },
  { row: 2, col: 6 },
  { row: 7, col: 2 },
];

/** Whether the suspect was alone with one other who sat on a chair. */
function aloneWithSomebodySeated(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  const there = others.length === 1 ? c.cellOf(others[0]) : undefined;
  return there !== undefined && c.is(there, "chair");
}

/** Whether the suspect was alone with one other, a man. */
function aloneWithAMan(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && c.has(others[0], "man");
}

/** Whether the suspect stood south of Hanna. */
function southOfHanna(c: Context): boolean {
  const hanna = c.cellOf("H");
  return hanna !== undefined && c.cell.row > hanna.row;
}

/** Whether the suspect stood south of Birgit. */
function southOfBirgit(c: Context): boolean {
  const birgit = c.cellOf("B");
  return birgit !== undefined && c.cell.row > birgit.row;
}

/** Whether the suspect's area has a rug and nobody stood on it. */
function emptyRugHere(c: Context): boolean {
  const area = c.areaOf(c.cell) ?? "";
  const hasRug = c.cellsOf(area).some((cell) => c.is(cell, "rug"));
  return (
    hasRug &&
    c.peopleIn(area).every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "rug");
    })
  );
}

/** Whether nobody but the suspect stood on a bed. */
function onlyOneOnABed(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.is(there, "bed");
    });
}

/** Whether the suspect stood in a room right in front of its door. */
function beforeADoor(c: Context): boolean {
  return DOOR_FIELDS.some(
    (one) => one.row === c.cell.row && one.col === c.cell.col,
  );
}

/** Whether somebody stood on a rug. */
function somebodyOnARug(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, "rug");
  });
}

/** The others standing in a suspect's area, if the suspect stands. */
function othersBy(c: Context, id: string): readonly string[] | undefined {
  const there = c.cellOf(id);
  return there === undefined
    ? undefined
    : c.peopleIn(c.areaOf(there) ?? "").filter((one) => one !== id);
}

/** Whether a placed person stands on a thing of this id or kind. */
function standsOn(c: Context, id: string, what: string): boolean {
  const there = c.cellOf(id);
  return there !== undefined && c.is(there, what);
}

/**
 * For the solver only: whether the people placed so far still leave room
 * for the clues that count people - none of them can be mended later.
 */
function stillPossible(c: Context): boolean {
  const anders = othersBy(c, "A");
  const cecilia = othersBy(c, "C");
  const dagny = othersBy(c, "D");
  const ebba = othersBy(c, "E");
  const hanna = othersBy(c, "H");
  const viktor = othersBy(c, "V");
  const fredrikMissing = c.cellOf("F") === undefined;
  return (
    (anders === undefined ||
      anders.length === 0 ||
      (anders.length === 1 && standsOn(c, anders[0], "chair"))) &&
    (cecilia === undefined || cecilia.length === 0) &&
    (ebba === undefined || ebba.length === 0) &&
    (dagny === undefined || dagny.every((id) => !standsOn(c, id, "rug"))) &&
    (hanna === undefined ||
      hanna.length === 0 ||
      (hanna.length === 1 && c.has(hanna[0], "man"))) &&
    (viktor === undefined || viktor.length <= 1) &&
    (fredrikMissing ||
      c.people().every((id) => id === "F" || !standsOn(c, id, "bed")))
  );
}

/** The case. */
export const THE_ICE_HOTEL: Level = {
  id: "the-ice-hotel",
  name: "Das Eishotel",
  series: { book: "worldTravel", number: 69 },
  story:
    "Im Eishotel ist es bitterkalt - am kältesten aber im Herzen des Mörders.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "1",
      name: "Zimmer 1",
      at: "in Zimmer 1",
      ground: "snow",
      tint: "#cfe8f3",
      label: { row: 4, col: 1 },
    },
    {
      key: "H",
      name: "Flur",
      at: "im Flur",
      ground: "snow",
      tint: "#a9d6ea",
      label: { row: 8, col: 5 },
    },
    {
      key: "3",
      name: "Zimmer 3",
      at: "in Zimmer 3",
      ground: "snow",
      tint: "#cfe8f3",
      label: { row: 2, col: 7 },
    },
    {
      key: "4",
      name: "Zimmer 4",
      at: "in Zimmer 4",
      ground: "snow",
      tint: "#cfe8f3",
      label: { row: 5, col: 7 },
    },
    {
      key: "2",
      name: "Zimmer 2",
      at: "in Zimmer 2",
      ground: "snow",
      tint: "#cfe8f3",
      label: { row: 8, col: 1 },
    },
    {
      key: "B",
      name: "Bar",
      at: "in der Bar",
      ground: "snow",
      tint: "#b8dcec",
      label: { row: 8, col: 8 },
    },
  ],
  areaMap: [
    "111HHH333",
    "111HHH333",
    "111HHH333",
    "111HH4444",
    "111HH4444",
    "222HH4444",
    "222HHHBBB",
    "222HHHBBB",
    "2222HHHBB",
  ],
  thingMap: [
    "cn.cn.cb.",
    "bbr.c..bs",
    "bbrrrr..n",
    "..r.r..tt",
    "s...r..bb",
    "n...r.s..",
    "bb.s..kk.",
    "bb...ck..",
    "s.c.....s",
  ],
  things: {
    b: "bed",
    c: "chair",
    k: "barCounter",
    n: "bedsideTable",
    r: "rug",
    s: "shelf",
    t: "table",
  },
  extraThings: {
    bedsideTable: { name: "Nachttisch", emoji: "\u{1F9CA}", standable: false },
    barCounter: { name: "Theke", emoji: "\u{1F378}", standable: false },
  },
  pieces: [
    { at: { row: 1, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 2, col: 0 }, rows: 1, cols: 2 },
    { at: { row: 0, col: 7 }, rows: 2, cols: 1 },
    { at: { row: 4, col: 7 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 0 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 1 }, rows: 2, cols: 1 },
    { at: { row: 1, col: 2 }, rows: 3, cols: 1 },
    { at: { row: 3, col: 7 }, rows: 1, cols: 2 },
  ],
  shapes: [
    [
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
      { row: 3, col: 4 },
      { row: 4, col: 4 },
      { row: 5, col: 4 },
    ],
    [
      { row: 6, col: 6 },
      { row: 6, col: 7 },
      { row: 7, col: 6 },
    ],
  ],
  windows: [
    { at: { row: 4, col: 2 }, side: "right", door: true },
    { at: { row: 4, col: 4 }, side: "right", door: true },
    { at: { row: 2, col: 5 }, side: "right", door: true },
    { at: { row: 7, col: 2 }, side: "right", door: true },
  ],
  suspects: [
    {
      id: "A",
      name: "Anders",
      pronoun: "er",
      clue: {
        text: "Er war allein mit einer Person, die auf einem Stuhl saß.",
        ...counting(aloneWithSomebodySeated),
      },
      colour: "#c2410c",
      face: "\u{1F468}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Birgit",
      pronoun: "sie",
      clue: {
        text: "Sie war im Flur, südlich von Hanna.",
        ...all(inArea("H"), about(["H"], southOfHanna)),
      },
      colour: "#15803d",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Cecilia",
      pronoun: "sie",
      clue: {
        text: "Sie war allein, südlich von Birgit.",
        ...all(alone(), about(["B"], southOfBirgit)),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Dagny",
      pronoun: "sie",
      clue: {
        text: "Sie war in einem Bereich mit einem Teppich, auf dem niemand stand.",
        ...counting(emptyRugHere),
      },
      colour: "#4f46e5",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "E",
      name: "Ebba",
      pronoun: "sie",
      clue: {
        text: "Sie war allein in Zimmer 3.",
        ...all(inArea("3"), alone()),
      },
      colour: "#6b21a8",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "F",
      name: "Fredrik",
      pronoun: "er",
      clue: {
        text: "Er war die einzige Person auf einem Bett.",
        ...all(on("bed"), counting(onlyOneOnABed)),
      },
      colour: "#7f1d1d",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "G",
      name: "Gustav",
      pronoun: "er",
      clue: {
        text: "Er stand in einem Zimmer direkt vor der Tür.",
        unary: beforeADoor,
        glow: () => DOOR_FIELDS,
      },
      colour: "#ea580c",
      face: "\u{1F474}\u{1F3FC}",
    },
    {
      id: "H",
      name: "Hanna",
      pronoun: "sie",
      clue: {
        text: "Sie war neben einem Regal, allein mit einem Mann.",
        ...all(beside("shelf"), counting(aloneWithAMan)),
      },
      colour: "#1e3a8a",
      face: "\u{1F469}\u{1F3FB}",
    },
    {
      id: "V",
      name: "Viktor",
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
      text: "Jemand stand auf einem Teppich.",
      check: somebodyOnARug,
    },
  ],
  hints: [
    {
      text: "Hanna ist neben einem Regal und allein mit einem Mann. Das geht nicht im Flur (dort ist Birgit) und nicht in Zimmer 3 (dort ist Ebba allein). Wären die beiden allein in Zimmer 1, könnte Dagny (in einem Bereich mit leerem Teppich) nicht dort sein und müsste in den Flur - dann müsste laut der allgemeinen Regel jemand auf dem Teppich in Zimmer 1 stehen. Von den drei Männern kann aber weder Fredrik (auf einem Bett) noch Gustav (vor einer Tür) auf dem Teppich stehen, und Anders kann nicht in dem Zimmer sein, weil neben dem Regal kein Stuhl für Hanna frei ist. In Zimmer 2 kann Hanna nicht neben dem Regal sein, denn laut Fredrik steht sie nicht auf einem Bett, und R9 geht nicht, weil sie nördlich von Cecilia sein muss. In der Bar kann kein Mann sein (dort gibt es weder Stuhl noch Bett noch Tür). Also ist Hanna in Zimmer 4. Dort gibt es keinen Stuhl, also ist sie allein mit Fredrik oder Gustav - und der muss in R5 sein; der Rest von R5 ist gesperrt. Damit ist Hanna in R6 neben dem Regal.",
    },
    {
      text: "Gustav ist nicht in Zimmer 3 (dort ist Ebba allein) und kann nur in Zimmer 4 in R5 C6 oder in Zimmer 2 in R8 C3 sein. Das Feld, das beide kreuzt, R8 C6, ist gesperrt.",
    },
    {
      text: "Birgit ist im Flur und südlich von Hanna, und Cecilia muss südlich von Birgit sein - zusammen belegen sie zwei der Reihen R7 bis R9. Anders kann nicht die dritte Person in R7 bis R9 sein, denn weder Birgit noch Cecilia kann die Person bei ihm sein (für Birgit gibt es im Flur keinen Stuhl, und Cecilia ist allein). Also kann Anders nur in Zimmer 1 sein. Das isoliert eine noch unbekannte Person auf dem Stuhl in R1 C1. Anders ist allein mit dieser Person, also liegt Fredrik nicht auf einem Bett in Zimmer 1 (und auch nicht in Zimmer 3, wo Ebba allein ist) - Fredrik kann nur in Zimmer 2 oder Zimmer 4 sein. Für Gustav gilt dasselbe: Wer von beiden bei Hanna in Zimmer 4 ist, der andere ist in Zimmer 2.",
    },
    {
      text: "Kein Mann kann in R9 sein (Anders ist in Zimmer 1, und wer von Fredrik und Gustav in Zimmer 2 ist, steht in R7 oder R8). Also muss Cecilia dort sein - jede andere Frau in R9 wäre südlich von Cecilia, was nicht geht. Cecilia ist allein, also weder in Zimmer 2 noch im Flur - das isoliert sie in R9 C8. Der Rest der Bar ist gesperrt. Das isoliert Hanna in R6 C6. In C9 bleibt nur ein Feld: das Bettfeld in R5, und dort muss Fredrik liegen. Gustav steht damit in R8 C3, alle anderen Bettfelder sind gesperrt. Das isoliert Birgit in R7 C5 und Anders in R4 C2 (das letzte Feld in Zimmer 1 außer dem Stuhl).",
      place: {
        C: { row: 8, col: 7 },
        H: { row: 5, col: 5 },
        F: { row: 4, col: 8 },
        G: { row: 7, col: 2 },
        B: { row: 6, col: 4 },
        A: { row: 3, col: 1 },
      },
    },
    {
      text: "Laut der allgemeinen Regel muss jemand in R3 C4 auf dem Teppich im Flur stehen. Das isoliert Ebba auf dem letzten Feld in Zimmer 3, und Dagny ist die Person in R1 C1 (im Zimmer mit dem leeren Teppich). Das isoliert Viktor - allein im Flur mit Birgit. Birgit ist die Mörderin!",
      place: {
        E: { row: 1, col: 6 },
        D: { row: 0, col: 0 },
        V: { row: 2, col: 3 },
      },
    },
  ],
  prune: stillPossible,
  solution: {
    A: { row: 3, col: 1 },
    B: { row: 6, col: 4 },
    C: { row: 8, col: 7 },
    D: { row: 0, col: 0 },
    E: { row: 1, col: 6 },
    F: { row: 4, col: 8 },
    G: { row: 7, col: 2 },
    H: { row: 5, col: 5 },
    V: { row: 2, col: 3 },
  },
};
