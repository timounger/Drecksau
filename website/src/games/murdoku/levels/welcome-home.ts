/**
 * Willkommen zu Hause: back in the present day - a vacant lot, a park, a
 * street, a hot dog stand, a warehouse, a quay, a frigate, a sloop and the
 * water of the harbour, with guests from earlier chapters and a murdered man.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand
 * (`game_instructions/Murdoku/Murdoku 2 - Auf Zeitreise/79. Willkommen zu Hause.png` -
 * the page itself is titled "Bienvenido a casa"; Spanish edition, solution
 * sheet in `Lösungen 77-80.png`; the solver proves it is the only solution).
 * Vlad is the victim; whoever was alone with him killed him.
 *
 * The map is twelve by twelve, with twelve people. The legend says cars can
 * be stood on and rubble cannot; as in the book's other cases, crates, ropes,
 * barrels, trees, the campfire, the tables, the till and the park bench
 * cannot be stood on either. The four badges under the cards say there was
 * one fisher, one toolmaker, one wolf tamer and one gatherer: the marked
 * fields - a fish, a tool, a wolf, a berry basket - can be stood on, exactly
 * one person stood on the fields of each mark ({@link ROLE_RULES}), and
 * having a task means standing on one of them. "The sea" is the water and
 * both boats, the frigate and the sloop - the solution sheet counts the
 * people on them as at sea. The water field east of the sloop, cut off from
 * the rest by the sloop's hull, is read as part of the water.
 */
import {
  alone,
  all,
  beside,
  counting,
  inArea,
  on,
  own,
  victim,
} from "../engine/clues";
import type { Context, Level, Rule } from "../engine/types";

/** The areas at sea: the water and the two boats. */
const SEA: readonly string[] = ["W", "F", "L"];

/** The areas that are boats: the frigate and the sloop. */
const BOATS: readonly string[] = ["F", "L"];

/** The marked fields of the four roles: one person each, on its fields. */
const ROLES: readonly string[] = ["fishingSpot", "stoneAxe", "wolf", "berries"];

/** How many people stand on a field of this thing. */
function standingOn(c: Context, what: string): number {
  return c.people().filter((id) => {
    const there = c.cellOf(id);
    return there !== undefined && c.is(there, what);
  }).length;
}

/** Whether one stands on a marked field - has a task. */
function hasTask(c: Context): boolean {
  return ROLES.some((what) => c.is(c.cell, what));
}

/** Whether somebody stands at sea. */
function atSea(c: Context, id: string): boolean {
  const there = c.cellOf(id);
  return there !== undefined && SEA.includes(c.areaOf(there) ?? "");
}

/** Whether a man other than oneself stood on a boat exactly one column west. */
function manOnBoatWest(c: Context): boolean {
  return c.people().some((id) => {
    const there = c.cellOf(id);
    return (
      id !== c.self &&
      there !== undefined &&
      c.has(id, "man") &&
      there.col === c.cell.col - 1 &&
      BOATS.includes(c.areaOf(there) ?? "")
    );
  });
}

/** One badge: exactly one person of this role, on the fields of its mark. */
function role(text: string, what: string): Rule {
  return {
    text,
    // Search only: no role may be taken twice.
    prune: (c) => standingOn(c, what) <= 1,
    check: (c) => standingOn(c, what) === 1,
  };
}

/** The four badges under the cards. */
const ROLE_RULES: readonly Rule[] = [
  role(
    "Es gab genau einen Fischer: Auf den Fischfeldern stand genau eine Person.",
    "fishingSpot",
  ),
  role(
    "Es gab genau einen Werkzeugmacher: Auf den Werkzeugfeldern stand genau eine Person.",
    "stoneAxe",
  ),
  role(
    "Es gab genau einen Wolfsbändiger: Auf den Wolfsfeldern stand genau eine Person.",
    "wolf",
  ),
  role(
    "Es gab genau einen Sammler: Auf den Beerenfeldern stand genau eine Person.",
    "berries",
  ),
];

/**
 * For the solver: whether a partial placement can still be finished. Elena
 * and Jolene stay alone in their areas, and Vlad's area never holds more
 * than two.
 */
function stillPossible(c: Context): boolean {
  return c.people().every((id) => {
    const there = c.cellOf(id);
    const count =
      there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
    return (
      ((id !== "E" && id !== "J") || count <= 1) && (id !== "V" || count <= 2)
    );
  });
}

/** The case. */
export const WELCOME_HOME: Level = {
  id: "welcome-home",
  name: "Willkommen zu Hause",
  series: { book: "timeTravel", number: 79 },
  story:
    "Wir sind nach Hause gekommen - mit ein paar unerwarteten Gästen. Na ja, wenigstens wissen wir jetzt, wofür die Zufallswiedergabe gut ist.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "S",
      name: "Brachfläche",
      at: "auf der Brachfläche",
      ground: "path",
      tint: "#d9cfe0",
      label: { row: 3, col: 1 },
    },
    {
      key: "P",
      name: "Park",
      at: "im Park",
      ground: "grass",
      tint: "#c6dfba",
      label: { row: 3, col: 7 },
    },
    {
      key: "C",
      name: "Straße",
      at: "auf der Straße",
      ground: "stone",
      tint: "#cdd3dc",
      label: { row: 5, col: 6 },
    },
    {
      key: "H",
      name: "Hotdog-Stand",
      at: "am Hotdog-Stand",
      ground: "floor",
      tint: "#b9c2cf",
      label: { row: 7, col: 5 },
      labelOverhang: true,
    },
    {
      key: "A",
      name: "Lagerhaus",
      at: "im Lagerhaus",
      ground: "floor",
      tint: "#c9bde0",
      label: { row: 8, col: 2 },
    },
    {
      key: "M",
      name: "Kai",
      at: "am Kai",
      ground: "floor",
      tint: "#eee2d6",
      label: { row: 8, col: 5 },
    },
    {
      key: "F",
      name: "Fregatte",
      at: "auf der Fregatte",
      ground: "floor",
      tint: "#f3e6c8",
      label: { row: 10, col: 3 },
    },
    {
      key: "W",
      name: "Wasser",
      at: "im Wasser",
      ground: "water",
      label: { row: 11, col: 0 },
    },
    {
      key: "L",
      name: "Schaluppe",
      at: "in der Schaluppe",
      ground: "floor",
      tint: "#f3e6c8",
      label: { row: 11, col: 7 },
      labelOverhang: true,
    },
  ],
  areaMap: [
    "SSSSPPPPPPPP",
    "SSSSPPPPPPPP",
    "SSSSSSPPPPPP",
    "SSSSSSPPPPPP",
    "CCCCCCCCCCCC",
    "CCCCCCCCCCCC",
    "AAAMMHHHMMMM",
    "AAAAMHHHMMMM",
    "AAAAMMMMMMMM",
    "AAFFFWWWWMMM",
    "WWFFFWWWWMMM",
    "WWWWWWWLLWMM",
  ],
  thingMap: [
    "x..r..bw...t",
    "x.faw.t....b",
    "r....rw.b.n.",
    "..r.a...tb..",
    "b...cc...cc.",
    ".cc........b",
    "x....kk..os.",
    "kks....g...w",
    "ka..p.sp....",
    "x...w....p.x",
    "..op...p..sx",
    ".....p......",
  ],
  things: {
    a: "stoneAxe",
    b: "berries",
    c: "car",
    f: "campfire",
    g: "cashRegister",
    k: "table",
    n: "parkBench",
    o: "barrel",
    p: "fishingSpot",
    r: "rubble",
    s: "rope",
    t: "tree",
    w: "wolf",
    x: "woodCrate",
  },
  extraThings: {
    cashRegister: { name: "Kasse", emoji: "\u{1F4B5}", standable: false },
    parkBench: { name: "Parkbank", emoji: "\u{1FA91}", standable: false },
  },
  pieces: [
    { at: { row: 4, col: 4 }, rows: 1, cols: 2 },
    { at: { row: 4, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 5, col: 1 }, rows: 1, cols: 2 },
    { at: { row: 6, col: 5 }, rows: 1, cols: 2 },
  ],
  // The warehouse counter round the corner.
  shapes: [
    [
      { row: 7, col: 0 },
      { row: 7, col: 1 },
      { row: 8, col: 0 },
    ],
  ],
  suspects: [
    {
      id: "A",
      name: "Aruk",
      pronoun: "er",
      clue: { text: "Er war am Hotdog-Stand.", ...inArea("H") },
      colour: "#9a3412",
      face: "\u{1F9D4}",
    },
    {
      id: "B",
      name: "Bruce",
      pronoun: "er",
      clue: {
        text: "Er hatte eine Aufgabe. Entweder er oder Frek war auf dem Meer.",
        ...all(
          own(hasTask),
          counting((c) => atSea(c, c.self) !== atSea(c, "F")),
        ),
      },
      colour: "#1e3a8a",
      face: "\u{1F468}\u{1F3FF}",
    },
    {
      id: "C",
      name: "Claha",
      pronoun: "sie",
      clue: { text: "Sie war neben dem Feuer.", ...beside("campfire") },
      colour: "#ca8a04",
      face: "\u{1F471}‍♀️",
    },
    {
      id: "D",
      name: "Diana",
      pronoun: "sie",
      clue: {
        text: "Sie war auf dem Meer - im Wasser oder auf einem Boot. Sie hatte eine Aufgabe.",
        ...all(inArea(...SEA), own(hasTask)),
      },
      colour: "#0e7490",
      face: "\u{1F469}\u{1F3FD}",
    },
    {
      id: "E",
      name: "Elena",
      pronoun: "sie",
      clue: { text: "Sie war allein.", ...alone() },
      colour: "#64748b",
      face: "\u{1F475}",
    },
    {
      id: "F",
      name: "Frek",
      pronoun: "er",
      clue: {
        text: "Ein Mann war auf einem Boot, genau eine Spalte westlich von ihm.",
        ...counting(manOnBoatWest),
      },
      colour: "#a16207",
      face: "\u{1F471}‍♂️",
    },
    {
      id: "G",
      name: "Gerard",
      pronoun: "er",
      clue: { text: "Er war in einem Auto.", ...on("car") },
      colour: "#6d28d9",
      face: "\u{1F468}",
    },
    {
      id: "H",
      name: "Hark",
      pronoun: "er",
      clue: { text: "Er war neben einem Baum.", ...beside("tree") },
      colour: "#57534e",
      face: "\u{1F9D4}\u{1F3FD}",
    },
    {
      id: "I",
      name: "Irok",
      pronoun: "er",
      clue: { text: "Er war neben einem Seil.", ...beside("rope") },
      colour: "#78716c",
      face: "\u{1F474}",
    },
    {
      id: "J",
      name: "Jolene",
      pronoun: "sie",
      clue: {
        text: "Sie war allein, neben einer Kiste.",
        ...all(alone(), beside("woodCrate")),
      },
      colour: "#be185d",
      face: "\u{1F469}‍\u{1F9B1}",
    },
    {
      id: "K",
      name: "Kregu",
      pronoun: "er",
      clue: { text: "Er hatte eine Aufgabe.", ...own(hasTask) },
      colour: "#15803d",
      face: "\u{1F468}\u{1F3FF}‍\u{1F9B1}",
    },
    {
      id: "V",
      name: "Vlad",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#b91c1c",
      face: "\u{1F471}",
    },
  ],
  rules: ROLE_RULES,
  prune: stillPossible,
  hints: [
    {
      text: "Jolene ist allein neben einer Kiste, also nicht auf der Brachfläche - dort steht Claha am Feuer: Jolene ist im Lagerhaus oder am Kai. Irok neben einem Seil ebenfalls. Hark steht neben einem Baum im Park, Gerard in einem Auto auf der Straße, Aruk am Hotdog-Stand. Für Elena, die allein ist, bleibt nur das Meer. Auch Diana ist auf dem Meer, dazu Bruce oder Frek. Nur Bruce kann der Mann auf einem Boot eine Spalte westlich von Frek sein: Bruce, Diana und Elena sind auf dem Meer und belegen die Zeilen 10 bis 12. Bruce und Diana haben eine Aufgabe - auf dem Meer gibt es nur Wolf und Fisch, also ist der eine der Wolfsbändiger, die andere die Fischerin. Die Landfelder der Zeilen 10 bis 12 und alle anderen Wolfs- und Fischfelder fallen weg.",
    },
    {
      text: "Bruce steht auf einem Boot und hat eine Aufgabe, eine Spalte westlich von Frek. Als Fischer in R11C4 bliebe Diana nur der Wolf in R10C5, in Freks Spalte. Also ist Bruce der Wolfsbändiger in R10C5, und Frek steht in Spalte 6 - dort ist nur noch R4C6 frei.",
      place: { B: { row: 9, col: 4 }, F: { row: 3, col: 5 } },
    },
    {
      text: "Jolene kann nur in R7C2 oder R9C12 stehen, das sperrt R7C12 und R9C2. Das Werkzeug in R4C5 liegt in Freks Zeile und Bruces Spalte: Die Werkzeugmacherin steht in R2C4 - das ist Claha neben dem Feuer. Diana ist die Fischerin in R11C8. Elena steht allein in der Schaluppe in R12C9, Aruk am Hotdog-Stand in R8C7.",
      place: {
        C: { row: 1, col: 3 },
        D: { row: 10, col: 7 },
        E: { row: 11, col: 8 },
        A: { row: 7, col: 6 },
      },
    },
    {
      text: "Irok steht neben dem Seil in Spalte 3, in R7C3 oder R9C3 - beide im Lagerhaus. Jolene ist allein, also nicht im Lagerhaus: Sie steht am Kai in R9C12, Irok in R7C3.",
      place: { J: { row: 8, col: 11 }, I: { row: 6, col: 2 } },
    },
    {
      text: "Kregu hat die letzte Aufgabe, er ist der Sammler. Hark steht also nicht auf dem Beerenkorb in R4C10, sondern auf dem einzigen anderen Feld neben einem Baum: R1C11. Von den Beerenkörben bleibt nur R5C1 für Kregu, und Gerard steht im letzten Auto außerhalb von Spalte 6: R6C2.",
      place: {
        H: { row: 0, col: 10 },
        K: { row: 4, col: 0 },
        G: { row: 5, col: 1 },
      },
    },
    {
      text: "Vlad bleibt das letzte Feld, R3C10 im Park - allein mit Hark. Hark ist der Mörder!",
      place: { V: { row: 2, col: 9 } },
    },
  ],
  solution: {
    A: { row: 7, col: 6 },
    B: { row: 9, col: 4 },
    C: { row: 1, col: 3 },
    D: { row: 10, col: 7 },
    E: { row: 11, col: 8 },
    F: { row: 3, col: 5 },
    G: { row: 5, col: 1 },
    H: { row: 0, col: 10 },
    I: { row: 6, col: 2 },
    J: { row: 8, col: 11 },
    K: { row: 4, col: 0 },
    V: { row: 2, col: 9 },
  },
};
