/**
 * Die Startbahn: the Weihnachtsmann's workshop the night before Christmas,
 * and the child who saw him.
 *
 * @module
 * @remarks
 * After case 55 of "Sudoku Detective - Weihnachten"
 * (`game_instructions/Murdoku/Weihnachten/55. Die Startbahn.pdf`, solution
 * grid in `55. Die Startbahn - Lösung.pdf`). Title, story, map, figures and
 * clues are the book's; the solution sheet shows only the solved grid, so
 * the hints are written here. The Weihnachtsmann stands in the sleigh hall,
 * alone with Tom: Tom saw him.
 *
 * Read from the page: the sacks, the barrel, the wheelbarrow, the crate,
 * the street lamps, the tool wall, the toolbox, the rocking horse, the
 * harness, the manger, the map, the lantern, the paper shelf, the ribbon
 * basket, the wish list, the desk and the fireplace are hatched - nobody
 * stands there. Not hatched: the chairs and the sleigh (seats) and the
 * straw bales. The page's armchair in the office is a plain chair ("Stuhl")
 * here, the wrapping table a plain table ("Tisch") - no clue names either.
 * The toy belt and the tables are read as furniture nobody stands on. The
 * toy belt and the sleigh are one piece each over their fields. "Eine Ecke
 * meines Bereichs" is a field where the area ends above or below and left or
 * right of it; "am Rand des Plans" is a field on the edge of the whole map.
 */
import {
  CHRISTMAS_CULPRIT,
  CHRISTMAS_EVIDENCE,
  CHRISTMAS_THINGS,
  figure,
  inAreaCorner,
  KID,
  kidInColumn,
  santa,
  SANTA,
  santaWithAKid,
  TEAM,
  together,
} from "../engine/christmas";
import {
  about,
  all,
  beside,
  counting,
  inArea,
  not,
  on,
  own,
} from "../engine/clues";
import type { Context, Level } from "../engine/types";

/** How many figures Tom shared his area with, himself included. */
const TOM_AND_ONE = 2;

/**
 * Whether the figure one row south of the suspect is of the Christmas team
 * and beside a street lamp. One figure stands in every row once all stand;
 * while that row is still empty, the clue is open.
 *
 * @param c - the placement
 * @returns whether it holds, as far as placed
 */
function teamBelowAtALamp(c: Context): boolean {
  const below = c.people().find((id) => c.cellOf(id)?.row === c.cell.row + 1);
  const there = below === undefined ? undefined : c.cellOf(below);
  return there === undefined || below === undefined
    ? c.people().length < c.level.suspects.length
    : c.has(below, TEAM) && c.beside(there, "streetLamp");
}

/**
 * Astro's clue: with Vega, and the team member a row south beside a lamp.
 *
 * @param c - the placement
 * @returns whether it holds, as far as placed
 */
function astroClue(c: Context): boolean {
  const vega = c.cellOf("V");
  return (
    vega !== undefined &&
    c.areaOf(vega) === c.areaOf(c.cell) &&
    teamBelowAtALamp(c)
  );
}

/** Whether nobody but the suspect stood beside a straw bale. */
function onlyOneBesideHay(c: Context): boolean {
  return c
    .people()
    .filter((id) => id !== c.self)
    .every((id) => {
      const there = c.cellOf(id);
      return there === undefined || !c.beside(there, "hay");
    });
}

/**
 * Whether the suspect stood exactly one row north of another figure.
 *
 * @param other - the other figure
 * @returns the check
 */
function rowNorthOf(other: string): (c: Context) => boolean {
  return (c) => {
    const there = c.cellOf(other);
    return there !== undefined && c.cell.row === there.row - 1;
  };
}

/**
 * Whether the suspect stands one row north of a row of the wrapping room -
 * where Fritz is, by his own clue. Follows from Leo's and Fritz's clues
 * together; on Leo's own field it lets the solver place him early.
 *
 * @param c - the placement
 * @returns whether it holds
 */
function aboveTheWrappingRoom(c: Context): boolean {
  return c.cellsOf("E").some((cell) => cell.row === c.cell.row + 1);
}

/** Whether the suspect stood in no row next to Astro's. */
function notNextRowToAstro(c: Context): boolean {
  const astro = c.cellOf("A");
  return astro !== undefined && Math.abs(c.cell.row - astro.row) !== 1;
}

/** Whether the suspect stood north of Iris - in a row further up. */
function northOfIris(c: Context): boolean {
  const iris = c.cellOf("I");
  return iris !== undefined && c.cell.row < iris.row;
}

/**
 * Whether the suspect stood in a column next to another figure's.
 *
 * @param other - the other figure
 * @returns the check
 */
function nextColumnTo(other: string): (c: Context) => boolean {
  return (c) => {
    const there = c.cellOf(other);
    return there !== undefined && Math.abs(c.cell.col - there.col) === 1;
  };
}

/**
 * Whether the suspect shares the area with Nora and nobody else. Areas only
 * fill up, so a third figure breaks it as soon as it stands.
 *
 * @param c - the placement
 * @returns whether it holds, as far as placed
 */
function aloneWithNora(c: Context): boolean {
  const there = c.peopleIn(c.areaOf(c.cell) ?? "");
  return (
    there.includes("N") && there.every((id) => id === c.self || id === "N")
  );
}

/**
 * Duna's clue past the straw bale: nobody else beside one, and exactly one
 * row north of Mia.
 *
 * @param c - the placement
 * @returns whether it holds, as far as placed
 */
function dunaClue(c: Context): boolean {
  return onlyOneBesideHay(c) && rowNorthOf("M")(c);
}

/** Whether the suspect stood on the edge of the map. */
function onTheEdge(c: Context): boolean {
  return (
    c.cell.row === 0 ||
    c.cell.col === 0 ||
    c.cell.row === c.rows - 1 ||
    c.cell.col === c.cols - 1
  );
}

/**
 * For the solver only: whether a partial placement can still be finished.
 * Areas only fill up, so Tom's and the Weihnachtsmann's areas must not hold
 * too many figures already, nobody but Duna may stand beside a straw bale
 * and the figure in the first column must be a child.
 *
 * @param c - the partial placement
 * @returns whether it can still lead to a solution
 */
function canStillWork(c: Context): boolean {
  const crowd = (id: string): readonly string[] => {
    const there = c.cellOf(id);
    return there === undefined ? [] : c.peopleIn(c.areaOf(there) ?? "");
  };
  const santaCrowd = crowd(SANTA);
  return (
    crowd("T").length <= TOM_AND_ONE &&
    santaCrowd.length <= TOM_AND_ONE &&
    santaCrowd.every((id) => id === SANTA || c.has(id, KID)) &&
    c.people().every((id) => {
      const there = c.cellOf(id);
      return (
        there === undefined ||
        ((id === "D" || !c.beside(there, "hay")) &&
          (there.col !== 0 || c.has(id, KID)))
      );
    })
  );
}

/** The case. */
export const CHRISTMAS_RUNWAY: Level = {
  id: "christmas-runway",
  name: "Die Startbahn",
  series: { book: "christmas", number: 55 },
  story:
    "Heute Nacht packt der Weihnachtsmann in der Werkstatt Geschenke. Das Kind, das ihn sieht, bekommt seins. Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
  culprit: CHRISTMAS_CULPRIT,
  evidence: CHRISTMAS_EVIDENCE,
  areas: [
    {
      key: "L",
      name: "Geschenkelager",
      at: "im Geschenkelager",
      ground: "floor",
      tint: "#cfcfd4",
      label: { row: 3, col: 1 },
    },
    {
      key: "R",
      name: "Rentierstall",
      at: "im Rentierstall",
      ground: "floor",
      tint: "#e3c88f",
      label: { row: 7, col: 2 },
    },
    {
      key: "H",
      name: "Schlittenhalle",
      at: "in der Schlittenhalle",
      ground: "floor",
      tint: "#dcc0a0",
      label: { row: 11, col: 1 },
    },
    {
      key: "S",
      name: "Startbahn",
      at: "auf der Startbahn",
      ground: "snow",
      tint: "#eef2f7",
      label: { row: 8, col: 4 },
    },
    {
      key: "W",
      name: "Spielzeugwerkstatt",
      at: "in der Spielzeugwerkstatt",
      ground: "floor",
      tint: "#e9c49a",
      label: { row: 2, col: 8 },
    },
    {
      key: "E",
      name: "Einpackraum",
      at: "im Einpackraum",
      ground: "floor",
      tint: "#d98c95",
      label: { row: 4, col: 8 },
    },
    {
      key: "P",
      name: "Wichtelspeisesaal",
      at: "im Wichtelspeisesaal",
      ground: "floor",
      tint: "#d9a19a",
      label: { row: 7, col: 7 },
    },
    {
      key: "B",
      name: "Büro des Weihnachtsmanns",
      at: "im Büro des Weihnachtsmanns",
      ground: "floor",
      tint: "#c27884",
      label: { row: 10, col: 7 },
    },
  ],
  areaMap: [
    "LLLLSSSWWWWW",
    "LLLLSSSWWWWW",
    "LLLLSSSWWWWW",
    "LLLLSSSWWWWW",
    "RRRRSSSEEEEE",
    "RRRRSSSEEEEE",
    "RRRRSSSEEEEE",
    "RRRRSSSPPPPP",
    "HHHHSSSPPPPP",
    "HHHHSSSBBBBB",
    "HHHHSSSBBBBB",
    "HHHHSSSBBBBB",
  ],
  thingMap: [
    "s..sl.lt....",
    "...f....yyy.",
    "..w........c",
    "k...l.l.r..x",
    "h.z........q",
    "...m....pp..",
    "..h.l.l..c.b",
    "h........c..",
    "s..e....ddd.",
    ".....g...uu.",
    "..n..g....a.",
    "s...sg..v.oo",
  ],
  things: {
    a: "chair",
    b: "ribbonBasket",
    c: "chair",
    d: "table",
    e: "mapEasel",
    f: "barrel",
    g: "sleigh",
    h: "hay",
    k: "crate",
    l: "streetLamp",
    m: "manger",
    n: "lantern",
    o: "fireplace",
    p: "table",
    q: "fabricShelf",
    r: "rockingHorse",
    s: "sack",
    t: "toolRack",
    u: "desk",
    v: "wishList",
    w: "wheelbarrow",
    x: "toolbox",
    y: "toyBelt",
    z: "harness",
  },
  extraThings: CHRISTMAS_THINGS,
  pieces: [
    { at: { row: 1, col: 8 }, rows: 1, cols: 3 },
    { at: { row: 5, col: 8 }, rows: 1, cols: 2 },
    { at: { row: 8, col: 8 }, rows: 1, cols: 3 },
    { at: { row: 9, col: 5 }, rows: 3, cols: 1 },
    { at: { row: 9, col: 9 }, rows: 1, cols: 2 },
    { at: { row: 11, col: 10 }, rows: 1, cols: 2 },
  ],
  suspects: [
    figure("A", {
      text: "Ich war mit Vega zusammen. Eine Zeile südlich von mir war jemand vom Weihnachtsteam neben einer Straßenlampe.",
      ...about(["V"], astroClue),
    }),
    figure("D", {
      text: "Außer mir war niemand neben einem Strohballen. Ich war genau eine Zeile nördlich von Mia.",
      ...all(beside("hay"), about(["M"], dunaClue)),
    }),
    figure("F", { text: "Ich war im Einpackraum.", ...inArea("E") }),
    figure("G", {
      text: "Ich war in keiner Nachbarzeile von Astro. Ich war nördlich von Iris.",
      ...all(about(["A"], notNextRowToAstro), about(["I"], northOfIris)),
    }),
    figure("I", {
      text: "Ich war in einer Ecke meines Bereichs und in einer Nachbarspalte von Leo.",
      ...all(
        own((c) => inAreaCorner(c, c.cell)),
        about(["L"], nextColumnTo("L")),
      ),
    }),
    figure("J", {
      text: "Ich war im Bereich mit dem Schreibtisch.",
      ...inArea("B"),
    }),
    figure("L", {
      text: "Ich war mit Astro zusammen und genau eine Zeile nördlich von Fritz.",
      ...all(
        together("A"),
        about(["F"], rowNorthOf("F")),
        own(aboveTheWrappingRoom),
      ),
    }),
    figure("M", {
      text: "Ich war allein mit Nora. Ich saß auf keinem Stuhl.",
      ...all(about(["N"], aloneWithNora), not(on("chair"))),
    }),
    figure("N", {
      text: "Ich war in einer Nachbarspalte von Jojo und am Rand des Plans.",
      ...all(about(["J"], nextColumnTo("J")), own(onTheEdge)),
    }),
    figure("T", {
      text: "Ich war mit genau einer Figur zusammen.",
      ...counting(
        (c) => c.peopleIn(c.areaOf(c.cell) ?? "").length === TOM_AND_ONE,
      ),
    }),
    figure("V", {
      text: "Ich war in einer geraden Zeile.",
      ...own((c) => c.cell.row % 2 === 1),
    }),
    santa(),
  ],
  rules: [
    { text: "In der ersten Spalte war ein Kind.", check: kidInColumn(1) },
    {
      text: "Der Weihnachtsmann war allein mit dem Kind, das ihn sah.",
      check: santaWithAKid,
    },
  ],
  hints: [
    {
      text: "Fritz war im Einpackraum (Zeilen 5 bis 7), Leo genau eine Zeile nördlich von ihm und mit Astro zusammen, Astro mit Vega. Leo, Astro und Vega stehen also im selben Bereich.",
    },
    {
      text: "Jojo war im Büro des Weihnachtsmanns, Nora in einer Nachbarspalte von Jojo und am Rand des Plans, Mia allein mit Nora - und nicht auf einem Stuhl.",
    },
    {
      text: "Nur Duna war neben einem Strohballen, und genau eine Zeile nördlich von Mia. In der ersten Spalte war ein Kind.",
    },
    {
      text: "Astro, Vega und Leo stehen auf der Startbahn: Astro in R1 C6, Vega in einer geraden Zeile in R2 C7 neben der Straßenlampe, eine Zeile südlich von Astro, und Leo in R5 C5. Damit ist Fritz in Zeile 6: R6 C8.",
      place: {
        A: { row: 0, col: 5 },
        V: { row: 1, col: 6 },
        L: { row: 4, col: 4 },
        F: { row: 5, col: 7 },
      },
    },
    {
      text: "Iris steht in einer Nachbarspalte von Leo in einer Ecke ihres Bereichs: R4 C4 im Geschenkelager. Gus ist nördlich von Iris, aber nicht in Zeile 2: R3 C10 in der Spielzeugwerkstatt.",
      place: { I: { row: 3, col: 3 }, G: { row: 2, col: 9 } },
    },
    {
      text: "Mia sitzt nicht auf einem Stuhl und ist allein mit Nora im Wichtelspeisesaal: Mia in R8 C9, Nora am Rand in R9 C12. Duna steht eine Zeile nördlich von Mia neben dem Strohballen: R7 C2. Jojo sitzt auf dem Stuhl in R11 C11, in der Nachbarspalte von Nora.",
      place: {
        M: { row: 7, col: 8 },
        N: { row: 8, col: 11 },
        D: { row: 6, col: 1 },
        J: { row: 10, col: 10 },
      },
    },
    {
      text: "Es bleiben die Zeilen 10 und 12 und die Spalten 1 und 3. In der ersten Spalte war ein Kind: Tom in R10 C1. Der Weihnachtsmann steht in R12 C3 - allein mit Tom in der Schlittenhalle. Tom hat den Weihnachtsmann gesehen!",
      place: { T: { row: 9, col: 0 }, W: { row: 11, col: 2 } },
    },
  ],
  prune: canStillWork,
  solution: {
    A: { row: 0, col: 5 },
    V: { row: 1, col: 6 },
    G: { row: 2, col: 9 },
    I: { row: 3, col: 3 },
    L: { row: 4, col: 4 },
    F: { row: 5, col: 7 },
    D: { row: 6, col: 1 },
    M: { row: 7, col: 8 },
    N: { row: 8, col: 11 },
    T: { row: 9, col: 0 },
    J: { row: 10, col: 10 },
    W: { row: 11, col: 2 },
  },
};
