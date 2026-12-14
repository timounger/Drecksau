/**
 * Fernab der Zivilisation: a homestead in the Australian bush - a shed, a
 * bedroom, a living room and the bushland round them - and a murdered
 * hermit.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand, solution sheet
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösungen 7-8.png`
 * (top case, English edition "Off the Grid"). The puzzle page itself is not
 * in the folder - the solver proves the solution below is the only one.
 *
 * Read from the book (the solved map on the solution sheet):
 * - The map, eight by eight, and its four areas.
 * - The things: the shelves (one in the shed, one in the bedroom), the bed
 *   over two fields of column 5, the truck over two fields of row 7, the two
 *   chairs of the living room, the trees, the shrubs and the two kangaroos.
 *   The bed, the truck and the chairs can be stood on; the rest cannot.
 * - The solution, the culprit and the name Carla.
 *
 * Reconstructed from the solution steps, one clue each: Fiona "was on the
 * bed", Abigail was "inside the truck", Dylan "beside a kangaroo", Grace on
 * "the last chair", Carla "beside a shelf", Bruce "beside a shrub", Ethan
 * "beside a tree".
 *
 * Invented: all names but Carla (placeholders with the book's initials;
 * Abigail is a woman as step 2 says, the other pronouns are guesses), the
 * German title and the story line, and the two grey pieces of furniture with
 * legs in the bedroom and the living room, taken to be tables.
 */
import { beside, on, victim } from "../engine/clues";
import type { Level } from "../engine/types";

/** The case. */
export const OFF_THE_GRID: Level = {
  id: "off-the-grid",
  name: "Fernab der Zivilisation",
  series: { book: "worldTravel", number: 7 },
  story:
    "Wer ins Outback zieht, sucht die Ruhe - und manchmal findet ihn jemand anderes.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Schuppen",
      at: "im Schuppen",
      ground: "floor",
      tint: "#a8826a",
      label: { row: 1, col: 0 },
    },
    {
      key: "B",
      name: "Buschland",
      at: "im Buschland",
      ground: "sand",
      tint: "#e0a77e",
      label: { row: 7, col: 0 },
    },
    {
      key: "R",
      name: "Schlafzimmer",
      at: "im Schlafzimmer",
      ground: "floor",
      tint: "#b89c86",
      label: { row: 3, col: 4 },
    },
    {
      key: "L",
      name: "Wohnzimmer",
      at: "im Wohnzimmer",
      ground: "floor",
      tint: "#b0957f",
      label: { row: 5, col: 3 },
    },
  ],
  areaMap: [
    "SSSBBBBB",
    "SSBBBBBB",
    "BBBRRRBB",
    "BBLRRRBB",
    "BBLLLLBB",
    "BBLLLBBB",
    "BBBBBBBB",
    "BBBBBBBB",
  ],
  thingMap: [
    "...hk...",
    "s.....r.",
    "...tb...",
    "r...bs..",
    "kr.c...r",
    "..ct...h",
    "h...uu..",
    ".....h..",
  ],
  things: {
    b: "bed",
    c: "chair",
    h: "shrub",
    k: "kangaroo",
    r: "tree",
    s: "shelf",
    t: "table",
    u: "truck",
  },
  extraThings: {
    kangaroo: {
      name: "Känguru",
      emoji: "\u{1F998}",
      standable: false,
      kinds: ["animal"],
    },
    truck: { name: "Lastwagen", emoji: "\u{1F69A}", standable: true },
  },
  pieces: [
    { at: { row: 2, col: 4 }, rows: 2, cols: 1 },
    { at: { row: 6, col: 4 }, rows: 1, cols: 2 },
  ],
  suspects: [
    {
      id: "A",
      name: "Abigail",
      pronoun: "sie",
      clue: { text: "Sie war im Lastwagen.", ...on("truck") },
      colour: "#9a3412",
      face: "\u{1F469}\u{1F3FC}",
    },
    {
      id: "B",
      name: "Bruce",
      pronoun: "er",
      clue: { text: "Er war neben einem Strauch.", ...beside("shrub") },
      colour: "#15803d",
      face: "\u{1F9D4}\u{1F3FC}",
    },
    {
      id: "C",
      name: "Carla",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FB}\u{200D}\u{1F9B0}",
    },
    {
      id: "D",
      name: "Dylan",
      pronoun: "er",
      clue: { text: "Er war neben einem Känguru.", ...beside("kangaroo") },
      colour: "#4338ca",
      face: "\u{1F468}\u{1F3FB}",
    },
    {
      id: "E",
      name: "Ethan",
      pronoun: "er",
      clue: { text: "Er war neben einem Baum.", ...beside("tree") },
      colour: "#6b21a8",
      face: "\u{1F468}\u{1F3FD}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: { text: "Sie war auf einem Bett.", ...on("bed") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{1F3FC}\u{200D}\u{1F9B1}",
    },
    {
      id: "G",
      name: "Grace",
      pronoun: "sie",
      clue: { text: "Sie saß auf einem Stuhl.", ...on("chair") },
      colour: "#ea580c",
      face: "\u{1F475}\u{1F3FC}",
    },
    {
      id: "V",
      name: "Victor",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#be123c",
      face: "\u{1F474}\u{1F3FC}",
    },
  ],
  hints: [
    {
      text: "Fiona war auf dem Bett in C5 (R3 oder R4). Sonst kann niemand in dieser Spalte sein - sperre den Rest von C5.",
    },
    {
      text: "Das isoliert Abigail auf dem letzten Feld im Lastwagen. Sperre ihre Reihe und Spalte.",
      place: { A: { row: 6, col: 5 } },
    },
    {
      text: "Das isoliert Dylan auf dem letzten Feld neben einem Känguru.",
      place: { D: { row: 5, col: 0 } },
    },
    {
      text: "Das isoliert Grace auf dem letzten Stuhl und Carla auf dem letzten Feld neben einem Regal (aber nicht auf dem Bett, wo Fiona ist).",
      place: { G: { row: 4, col: 3 }, C: { row: 1, col: 1 } },
    },
    {
      text: "Das isoliert Bruce auf dem letzten Feld neben einem Strauch.",
      place: { B: { row: 7, col: 6 } },
    },
    {
      text: "Das isoliert Ethan auf dem letzten Feld neben einem Baum, dann Fiona auf dem Bett.",
      place: { E: { row: 3, col: 7 }, F: { row: 2, col: 4 } },
    },
    {
      text: "Das isoliert Victor auf dem letzten freien Feld: R1 C3, allein mit Carla im Schuppen. Carla ist die Mörderin!",
      place: { V: { row: 0, col: 2 } },
    },
  ],
  solution: {
    A: { row: 6, col: 5 },
    B: { row: 7, col: 6 },
    C: { row: 1, col: 1 },
    D: { row: 5, col: 0 },
    E: { row: 3, col: 7 },
    F: { row: 2, col: 4 },
    G: { row: 4, col: 3 },
    V: { row: 0, col: 2 },
  },
};
