/**
 * Chunnel Vision: London and Paris on either side of the Channel Tunnel -
 * St Thomas' Garden, the Thames, the House of Commons, Westminster Bridge,
 * a street, a walkway, Queen's Walk, Portcullis House and a police station in
 * London; a stadium, the Tower Plaza, the Champ-de-Mars, an avenue, a café, a
 * bakery and the artists' corner in Paris - and a murder.
 *
 * @module
 * @remarks
 * After the case of Murdoku by Manuel Garand (solution sheets
 * `game_instructions/Murdoku/Murdoku 3 - Auf Weltreise/Lösungen 1-80/Lösung 80 (Teil 1).png`
 * and `Lösung 80 (Teil 2).png` in the same folder, English edition - the
 * solver proves the solution is the only one). There is no photo of the
 * puzzle page, so the case is rebuilt from the solution sheets alone. Vincent
 * is the victim; whoever was alone with him killed him.
 *
 * **Every city is a grid of its own**: twelve by twelve, one person per row
 * and column of the city, twelve people in each. The engine knows one grid
 * only, so the cities are laid out corner to corner along the diagonal of a
 * twenty-four by twenty-four map: London in rows and columns 1-12, Paris in
 * 13-24. "The same position in the other city" is twelve rows and twelve
 * columns away. The hints name the fields as the book does, counted within
 * each city.
 *
 * Read from the solution sheets:
 * - the map: areas, trees, boats, cars, the bus, bicycles, phone booths,
 *   street lamps, bins, chairs, tables, shelves, the easel, Big Ben and the
 *   Eiffel Tower; the solution and the culprit ("Denise is the murderer!");
 *   the sixteen steps are the hints, in order.
 *
 * Reconstructed from the solution steps (the wording is ours):
 * - Alice: alone, on a carpet (step 3). Bernadette: beside the easel
 *   (step 4). Colin: on a bicycle, nobody at the same position in the other
 *   city (step 10). Denise: in a corner of the Champ-de-Mars (North)
 *   (step 12). Émile: not on grass (step 16). Fiona: in a phone booth
 *   (step 1). Gérard: wears glasses, not beside the border of his area
 *   (step 13). Harry: beside a street lamp (step 8). Ivy: beside a tree in
 *   London (step 6). Jules: on a chair in Paris, no glasses (step 5). Kate:
 *   south-east of Ulysses (step 8). Léa: beside a shelf (step 4). Mathilde:
 *   beside a tree (step 15). Noël: in the stadium with a person wearing
 *   glasses (steps 5 and 13). Peter: on a chair in London (step 2). Quentin:
 *   in St Thomas' Garden (step 6). Rémi: in the front seat of a car or bus
 *   (step 7). Sophie: three rows north and one column east of Peter
 *   (step 2). Thomas: on a boat (step 6). Ulysses: in London, at the same
 *   position as Jules (step 5). Wilfried: in the same city as Vincent, in
 *   the other city than Olivia at the same position (step 11). Xavier:
 *   beside a chair, and at most two people sat on chairs in his city
 *   (steps 14 and 15).
 * - Under the pawns: Ivy (R2 C1) and Quentin (R3 C3) sit on the two chairs
 *   of St Thomas' Garden (step 2 speaks of "the chairs in St. Thomas'
 *   Garden"; a chair peeps out beside Quentin), Alice in R1 C12 of London
 *   stands on the carpet of the House of Commons, Léa (Paris R11
 *   C1) on a chair (step 14: "J and L are in chairs"), Jules (Paris R9 C6)
 *   on a chair, Ulysses (London R9 C6) in a phone booth.
 * - What the things are, where the drawing alone does not say: the pale
 *   frame of the House of Commons (R2 C10 to C12 and down C12) is its
 *   carpet, the chequered squares around it are plain floor. Steps 3 and 9
 *   put Alice "on a carpet" there in R1 C12, under her pawn, so the carpet
 *   is taken to run up C12 into R1 - the pawn hides that field. The pale
 *   runner of Portcullis House and the short pale runner of the stadium (R3
 *   and R4 C4, under Noël) are carpets (step 3: Sophie and Noël stand on
 *   carpets there); the pink strip beside the pitch is plain floor. The
 *   path of the Champ-de-Mars (South) is a closed loop, its bottom along
 *   R12 C7 to C10. The dark grey squares on legs
 *   are tables (step 2 names every chair Peter could take, and they are not
 *   among them), the grey domes are bins. Big Ben and the Eiffel Tower
 *   cannot be stood on; under the arch of the tower and south of it lies the
 *   Tower Plaza. Cars and the bus have a front seat (the end the vehicle
 *   faces) and back seats; both can be stood on.
 *
 * For the solver only (no change to what the clues mean): Sophie's, Ulysses'
 * and Wilfried's clues also check their own field against what Peter's,
 * Jules' and Olivia's clues allow (a London chair three rows south and one
 * column west, a Paris chair at the same position, the street at the same
 * position), and the case has a lookahead ({@link everyLineCoverable}) - with
 * twenty-four people on a twenty-four by twenty-four map the plain search
 * takes many minutes.
 *
 * Invented: all names but Denise (placeholders with the right initials,
 * English in London and French in Paris; the pronouns follow "he"/"she" in
 * the steps where there is one), Olivia's clue ("Sie war auf der Straße." -
 * no step quotes it; it is true and keeps the solution unique), which
 * suspects wear glasses besides Gérard (Peter and Kate, both in London), and
 * the story.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the case is data: rows, columns and counts straight off the printed page. */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  on,
  onGround,
  own,
  victim,
} from "../engine/clues";
import { contextOf, isStandableFor } from "../engine/rules";
import type { Cell, Context, Level } from "../engine/types";

/** The size of one city. */
const CITY = 12;

/** Whether a field lies in Paris. */
function inParis(cell: Cell): boolean {
  return cell.row >= CITY;
}

/** The field at the same position in the other city. */
function twinOf(cell: Cell): Cell {
  const step = inParis(cell) ? -CITY : CITY;
  return { row: cell.row + step, col: cell.col + step };
}

/** Whether two fields are the same. */
function same(one: Cell | undefined, other: Cell): boolean {
  return one !== undefined && one.row === other.row && one.col === other.col;
}

/** Whether a field lies in a corner of its area. */
function inCorner(c: Context, cell: Cell): boolean {
  const area = c.areaOf(cell);
  const outside = (row: number, col: number): boolean =>
    c.areaOf({ row, col }) !== area;
  const vertical =
    outside(cell.row - 1, cell.col) || outside(cell.row + 1, cell.col);
  const horizontal =
    outside(cell.row, cell.col - 1) || outside(cell.row, cell.col + 1);
  return vertical && horizontal;
}

/** Whether all four fields next to one lie in its area. */
function awayFromTheBorder(c: Context): boolean {
  const area = c.areaOf(c.cell);
  const { row, col } = c.cell;
  return [
    { row: row - 1, col },
    { row: row + 1, col },
    { row, col: col - 1 },
    { row, col: col + 1 },
  ].every((next) => c.areaOf(next) === area);
}

/** Whether nobody stood at the same position in the other city. */
function twinEmpty(c: Context): boolean {
  return c.personAt(twinOf(c.cell)) === null;
}

/** Whether Kate stood south-east of Ulysses, in the same city. */
function southEastOfUlysses(c: Context): boolean {
  const ulysses = c.cellOf("U");
  return (
    ulysses !== undefined &&
    inParis(ulysses) === inParis(c.cell) &&
    c.cell.row > ulysses.row &&
    c.cell.col > ulysses.col
  );
}

/** Whether Ulysses stood at the same position as Jules, in the other city. */
function samePositionAsJules(c: Context): boolean {
  return same(c.cellOf("J"), twinOf(c.cell));
}

/** Whether Sophie stood three rows north and one column east of Peter. */
function northEastOfPeter(c: Context): boolean {
  const peter = c.cellOf("P");
  return same(peter, { row: c.cell.row + 3, col: c.cell.col - 1 });
}

/**
 * Whether three rows south and one column west of Sophie's field there is a
 * chair in London - where Peter, by his own clue, must sit.
 */
function peterCouldSitThere(c: Context): boolean {
  const seat = { row: c.cell.row + 3, col: c.cell.col - 1 };
  return c.inside(seat) && !inParis(seat) && c.is(seat, "chair");
}

/** Whether Wilfried stood with Vincent's city and at Olivia's position in the other city. */
function besideVincentOppositeOlivia(c: Context): boolean {
  const vincent = c.cellOf("V");
  return (
    vincent !== undefined &&
    inParis(vincent) === inParis(c.cell) &&
    same(c.cellOf("O"), twinOf(c.cell))
  );
}

/** Whether the suspect was in the stadium with exactly one other, wearing glasses. */
function withSomebodyInGlasses(c: Context): boolean {
  const others = c
    .peopleIn(c.areaOf(c.cell) ?? "")
    .filter((id) => id !== c.self);
  return others.length === 1 && c.has(others[0] ?? "", "glasses");
}

/** Whether the suspect was alone in the area. */
function aloneThere(c: Context): boolean {
  return c.peopleIn(c.areaOf(c.cell) ?? "").length === 1;
}

/** Whether at most two people in the suspect's city sat on a chair. */
function atMostTwoSeated(c: Context): boolean {
  const seated = c.people().filter((id) => {
    const there = c.cellOf(id);
    return (
      there !== undefined &&
      inParis(there) === inParis(c.cell) &&
      c.is(there, "chair")
    );
  });
  return seated.length <= 2;
}

/** Per case and suspect, the fields their own clue and the rules leave them. */
const DOMAINS = new WeakMap<Level, Map<string, readonly Cell[]>>();

/** The fields a suspect could stand on by their own clue and the rules, worked out once. */
function domainOf(level: Level, id: string): readonly Cell[] {
  const known = DOMAINS.get(level) ?? new Map<string, readonly Cell[]>();
  DOMAINS.set(level, known);
  const suspect = level.suspects.find((one) => one.id === id);
  const cached = known.get(id);
  const cells: Cell[] = [];
  if (cached === undefined && suspect !== undefined) {
    for (let row = 0; row < 2 * CITY; row += 1) {
      for (let col = 0; col < 2 * CITY; col += 1) {
        const cell = { row, col };
        const alone = contextOf(level, { [id]: cell }, id);
        if (
          isStandableFor(level, id, cell) &&
          (suspect.clue.unary === undefined || suspect.clue.unary(alone)) &&
          (level.rules ?? []).every(
            (rule) => rule.unary === undefined || rule.unary(suspect, alone),
          )
        ) {
          cells.push(cell);
        }
      }
    }
    known.set(id, cells);
  }
  return cached ?? cells;
}

/**
 * Whether the clues that count people still hold for those placed so far -
 * more people can only break them: Alice alone, nobody at Colin's position
 * in the other city, Noël with nobody but one person in glasses, at most two
 * seated in Xavier's city.
 */
function countsStillHold(c: Context): boolean {
  const held = (id: string, check: (one: Context) => boolean): boolean => {
    const there = c.cellOf(id);
    return there === undefined || check(contextOf(c.level, c.placement, id));
  };
  return (
    held("A", aloneThere) &&
    held("C", twinEmpty) &&
    held("X", atMostTwoSeated) &&
    held(
      "N",
      (one) =>
        one
          .peopleIn(one.areaOf(one.cell) ?? "")
          .every((id) => id === "N" || one.has(id, "glasses")) &&
        one.peopleIn(one.areaOf(one.cell) ?? "").length <= 2,
    )
  );
}

/** The pairs of suspects whose clues tie their fields together, both ways round. */
const TIES: Readonly<Record<string, (mine: Cell, theirs: Cell) => boolean>> = {
  SP: (mine, theirs) => same(theirs, { row: mine.row + 3, col: mine.col - 1 }),
  PS: (mine, theirs) => same(theirs, { row: mine.row - 3, col: mine.col + 1 }),
  UJ: (mine, theirs) => same(theirs, twinOf(mine)),
  JU: (mine, theirs) => same(theirs, twinOf(mine)),
  WO: (mine, theirs) => same(theirs, twinOf(mine)),
  OW: (mine, theirs) => same(theirs, twinOf(mine)),
  WV: (mine, theirs) => inParis(mine) === inParis(theirs),
  VW: (mine, theirs) => inParis(mine) === inParis(theirs),
  KU: (mine, theirs) =>
    inParis(mine) === inParis(theirs) &&
    mine.row > theirs.row &&
    mine.col > theirs.col,
  UK: (mine, theirs) =>
    inParis(mine) === inParis(theirs) &&
    mine.row < theirs.row &&
    mine.col < theirs.col,
};

/**
 * For the solver: whether a field is still open to a suspect not yet placed,
 * given the people placed so far - the ties between pairs of clues, and the
 * clues that keep people out of an area or off a field.
 */
function stillAllowed(c: Context, id: string, cell: Cell): boolean {
  const area = c.areaOf(cell);
  const tied = Object.entries(TIES).every(([pair, tie]) => {
    const other = pair[1] ?? "";
    const theirs = c.cellOf(other);
    return pair[0] !== id || theirs === undefined || tie(cell, theirs);
  });
  const alice = c.cellOf("A");
  const colin = c.cellOf("C");
  const noel = c.cellOf("N");
  const vincent = c.cellOf("V");
  const crowd = (there: Cell | undefined): number =>
    there === undefined ? 0 : c.peopleIn(c.areaOf(there) ?? "").length;
  return (
    tied &&
    (alice === undefined || c.areaOf(alice) !== area) &&
    (colin === undefined || !same(colin, twinOf(cell))) &&
    (id !== "C" || c.personAt(twinOf(cell)) === null) &&
    (noel === undefined ||
      c.areaOf(noel) !== area ||
      (crowd(noel) < 2 && c.has(id, "glasses"))) &&
    (vincent === undefined || c.areaOf(vincent) !== area || crowd(vincent) < 2)
  );
}

/**
 * Whether each of several suspects can get a line of their own (a row, or a
 * column) out of those still open to them - a perfect matching, found by
 * augmenting paths.
 */
function everyoneGetsALine(options: readonly (readonly number[])[]): boolean {
  const owner = new Map<number, number>();
  const tryOne = (who: number, seen: Set<number>): boolean =>
    (options[who] ?? []).some((line) => {
      const before = owner.get(line);
      const free = !seen.has(line);
      seen.add(line);
      const won = free && (before === undefined || tryOne(before, seen));
      if (won) {
        owner.set(line, who);
      }
      return won;
    });
  return options.every((_, who) => tryOne(who, new Set<number>()));
}

/**
 * For the solver: whether the people not yet placed can still each get a
 * free row and a free column of their own, on fields their own clue allows.
 *
 * @param c - the context, with the people placed so far
 * @returns false when the placement can no longer be finished
 */
function everyLineCoverable(c: Context): boolean {
  const placed = Object.values(c.placement);
  const rowsTaken = new Set(placed.map((cell) => cell.row));
  const colsTaken = new Set(placed.map((cell) => cell.col));
  const open = c.level.suspects
    .filter((one) => c.placement[one.id] === undefined)
    .map((one) =>
      domainOf(c.level, one.id).filter(
        (cell) =>
          !rowsTaken.has(cell.row) &&
          !colsTaken.has(cell.col) &&
          stillAllowed(c, one.id, cell),
      ),
    );
  return (
    countsStillHold(c) &&
    everyoneGetsALine(
      open.map((cells) => [...new Set(cells.map((cell) => cell.row))]),
    ) &&
    everyoneGetsALine(
      open.map((cells) => [...new Set(cells.map((cell) => cell.col))]),
    )
  );
}

/** The case. */
export const CHUNNEL_VISION: Level = {
  id: "chunnel-vision",
  name: "Tunnelblick",
  series: { book: "worldTravel", number: 80 },
  story:
    "Zwei Städte, ein Tunnel und zu viele Leute, die zur selben Zeit am selben Platz waren - nur eben auf der anderen Seite des Ärmelkanals.",
  culprit: { name: "der Mörder", dative: "dem Mörder" },
  areas: [
    {
      key: "g",
      name: "St Thomas' Garden",
      at: "im St Thomas' Garden",
      ground: "grass",
      tint: "#8fcf74",
      label: { row: 2, col: 0 },
      labelOverhang: true,
    },
    {
      key: "t",
      name: "Themse",
      at: "auf der Themse",
      ground: "water",
      tint: "#9cbde6",
      label: { row: 11, col: 3 },
      labelOverhang: true,
    },
    {
      key: "h",
      name: "House of Commons",
      at: "im House of Commons",
      ground: "floor",
      tint: "#d9b98f",
      label: { row: 2, col: 8 },
      labelOverhang: true,
    },
    {
      key: "b",
      name: "Westminster Bridge",
      at: "auf der Westminster Bridge",
      ground: "stone",
      tint: "#b9c3da",
      label: { row: 4, col: 0 },
      labelOverhang: true,
    },
    {
      key: "s",
      name: "Straße",
      at: "auf der Straße",
      ground: "stone",
      tint: "#aebbd8",
      label: { row: 4, col: 7 },
      labelOverhang: true,
    },
    {
      key: "q",
      name: "Queen's Walk",
      at: "auf dem Queen's Walk",
      ground: "stone",
      tint: "#e3e8f2",
      label: { row: 11, col: 0 },
      labelOverhang: true,
    },
    {
      key: "w",
      name: "Fußweg",
      at: "auf dem Fußweg",
      ground: "stone",
      tint: "#e8ecf4",
      label: { row: 5, col: 9 },
      labelOverhang: true,
    },
    {
      key: "p",
      name: "Portcullis House",
      at: "im Portcullis House",
      ground: "floor",
      tint: "#f4f1ea",
      label: { row: 9, col: 9 },
      labelOverhang: true,
    },
    {
      key: "o",
      name: "Polizeiwache",
      at: "in der Polizeiwache",
      ground: "floor",
      tint: "#a9b8d6",
      label: { row: 11, col: 8 },
      labelOverhang: true,
    },
    {
      key: "S",
      name: "Stadion",
      at: "im Stadion",
      ground: "grass",
      tint: "#9fd486",
      label: { row: 16, col: 13 },
      labelOverhang: true,
    },
    {
      key: "P",
      name: "Turmplatz",
      at: "auf dem Turmplatz",
      ground: "stone",
      tint: "#9fb0bb",
      label: { row: 15, col: 19 },
      labelOverhang: true,
    },
    {
      key: "N",
      name: "Champ-de-Mars (Nord)",
      at: "auf dem Champ-de-Mars (Nord)",
      ground: "grass",
      tint: "#8fcf74",
      label: { row: 16, col: 19 },
      labelOverhang: true,
    },
    {
      key: "A",
      name: "Avenue",
      at: "auf der Avenue",
      ground: "stone",
      tint: "#a8c8e8",
      label: { row: 17, col: 17 },
      labelOverhang: true,
    },
    {
      key: "C",
      name: "Café",
      at: "im Café",
      ground: "floor",
      tint: "#e6c9e6",
      label: { row: 20, col: 13 },
    },
    {
      key: "K",
      name: "Bäckerei",
      at: "in der Bäckerei",
      ground: "floor",
      tint: "#f3e3a6",
      label: { row: 23, col: 12 },
      labelOverhang: true,
    },
    {
      key: "M",
      name: "Champ-de-Mars (Süd)",
      at: "auf dem Champ-de-Mars (Süd)",
      ground: "grass",
      tint: "#8fcf74",
      label: { row: 23, col: 17 },
      labelOverhang: true,
    },
    {
      key: "R",
      name: "Künstlerecke",
      at: "in der Künstlerecke",
      ground: "stone",
      tint: "#e2d6c2",
      label: { row: 23, col: 22 },
      labelEnd: true,
    },
  ],
  areaMap: [
    "gggggtthhhhh............",
    "gggggtthhhhh............",
    "gggtttthhhhh............",
    "bbbbbbbsssss............",
    "bbbbbbbsssss............",
    "qqttttwwwwww............",
    "qqttttwwpppp............",
    "qqqtttwwpppp............",
    "qqqttwwwpppp............",
    "qqqttwwopppp............",
    "qqqttwwooooo............",
    "qqqttwwooooo............",
    "............SSSSNNPPPPNN",
    "............SSSSNNPPPPNN",
    "............SSSSNNPPPPNN",
    "............SSSSNNNPPNNN",
    "............SSSSNNNNNNNN",
    "............AAAAAAAAAAAA",
    "............CCCAAMMMMMMM",
    "............CCCAMMMMMMMM",
    "............CCKAMMMMMMMM",
    "............KKKAMMMMMMMR",
    "............KKKAMMMMMMRR",
    "............KKKAMMMMMMRR",
  ],
  groundMap: [
    "gggggwwffffc............",
    "gggggwwffccc............",
    "gggwwwwffffc............",
    "ssssssssssss............",
    "ssssssssssss............",
    "sswwwwssssss............",
    "sswwwwssfccf............",
    "ssswwwssfccf............",
    "ssswwsssfccf............",
    "ssswwssfcccc............",
    "ssswwssfffff............",
    "ssswwssfffff............",
    "............gggfggssssgg",
    "............gggfppsssspp",
    "............gggcggssssgg",
    "............gggcgggssggg",
    "............gggfgggppggg",
    "............ssssssssssss",
    "............fffssgppppgg",
    "............fffsggpggpgg",
    "............fffsggpggpgg",
    "............fffsggpggpgs",
    "............fffsggpggpss",
    "............fffsggppppss",
  ],
  grounds: {
    ".": "floor",
    c: "carpet",
    f: "floor",
    g: "grass",
    p: "path",
    s: "stone",
    w: "water",
  },
  things: {
    B: "boat",
    E: "eiffelTower",
    F: "carFront",
    P: "phoneBooth",
    T: "tree",
    U: "busFront",
    V: "carFront",
    X: "bigBen",
    Z: "carBack",
    a: "table",
    c: "chair",
    e: "easel",
    f: "shelf",
    h: "shrub",
    k: "bicycle",
    l: "streetLamp",
    n: "bin",
    u: "busBack",
    v: "carBack",
  },
  extraThings: {
    carFront: {
      name: "Auto (Vordersitz)",
      emoji: "\u{1F695}",
      standable: true,
      kinds: ["car", "frontSeat"],
    },
    carBack: {
      name: "Auto (Rücksitz)",
      emoji: "\u{1F695}",
      standable: true,
      kinds: ["car"],
    },
    busFront: {
      name: "Bus (Vordersitz)",
      emoji: "\u{1F68C}",
      standable: true,
      kinds: ["bus", "frontSeat"],
    },
    busBack: {
      name: "Bus (Rücksitz)",
      emoji: "\u{1F68C}",
      standable: true,
      kinds: ["bus"],
    },
    bicycle: { name: "Fahrrad", emoji: "\u{1F6B2}", standable: true },
    phoneBooth: {
      name: "Telefonzelle",
      emoji: "\u{260E}\u{FE0F}",
      standable: true,
    },
    streetLamp: { name: "Laterne", emoji: "\u{1F3EE}", standable: false },
    bin: { name: "Mülleimer", emoji: "\u{1F5D1}\u{FE0F}", standable: false },
    bigBen: { name: "Big Ben", emoji: "\u{1F570}\u{FE0F}", standable: false },
    eiffelTower: {
      name: "Eiffelturm",
      emoji: "\u{1F5FC}",
      standable: false,
    },
  },
  pieces: [
    { at: { row: 0, col: 6 }, rows: 2, cols: 1 },
    { at: { row: 0, col: 7 }, rows: 3, cols: 2 },
    { at: { row: 3, col: 2 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 3, col: 8 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 4, col: 9 }, rows: 1, cols: 3, thing: "bus" },
    { at: { row: 5, col: 5 }, rows: 2, cols: 1 },
    { at: { row: 9, col: 3 }, rows: 2, cols: 1 },
    { at: { row: 17, col: 12 }, rows: 1, cols: 2, thing: "car" },
    { at: { row: 21, col: 12 }, rows: 1, cols: 2 },
    { at: { row: 22, col: 15 }, rows: 2, cols: 1, thing: "car" },
  ],
  shapes: [
    [
      { row: 12, col: 18 },
      { row: 12, col: 19 },
      { row: 12, col: 20 },
      { row: 12, col: 21 },
      { row: 13, col: 18 },
      { row: 13, col: 19 },
      { row: 13, col: 20 },
      { row: 13, col: 21 },
      { row: 14, col: 18 },
      { row: 14, col: 21 },
    ],
  ],
  carpets: [
    [
      { row: 0, col: 11 },
      { row: 1, col: 9 },
      { row: 1, col: 10 },
      { row: 1, col: 11 },
      { row: 2, col: 11 },
    ],
    [
      { row: 6, col: 9 },
      { row: 6, col: 10 },
      { row: 7, col: 9 },
      { row: 7, col: 10 },
      { row: 8, col: 9 },
      { row: 8, col: 10 },
      { row: 9, col: 8 },
      { row: 9, col: 9 },
      { row: 9, col: 10 },
      { row: 9, col: 11 },
    ],
    [
      { row: 14, col: 15 },
      { row: 15, col: 15 },
    ],
  ],
  thingMap: [
    "T.T.n.BXX.f.............",
    "c.....BXX...............",
    "T.c....XX...............",
    "k.ZF....ZF..............",
    "....k...kuuU............",
    ".P...B..P.n.............",
    ".n...B..T..T............",
    "......l.T..T............",
    "c.l..P..a...............",
    "c..B...c................",
    "...B.....c.a............",
    "..l..l.h.acf............",
    "................T.EEEE..",
    "...............c..EEEE..",
    "..................E..ET.",
    "........................",
    "...............c.k.....T",
    "............vV......k...",
    "............c.c.........",
    "............a.........T.",
    ".............a...c....T.",
    "............aa...T....T.",
    "............c..FT...c.e.",
    "............ff.ZT......c",
  ],
  suspects: [
    {
      id: "A",
      name: "Alice",
      pronoun: "sie",
      clue: {
        text: "Sie war allein. Sie war auf einem Teppich.",
        ...all(onGround("carpet"), counting(aloneThere)),
      },
      colour: "#b91c1c",
      face: "\u{1F469}",
    },
    {
      id: "B",
      name: "Bernadette",
      pronoun: "sie",
      clue: { text: "Sie war neben der Staffelei.", ...beside("easel") },
      colour: "#166534",
      face: "\u{1F469}\u{200D}\u{1F3A8}",
    },
    {
      id: "C",
      name: "Colin",
      pronoun: "er",
      clue: {
        text: "Er war auf einem Fahrrad. An derselben Position in der anderen Stadt war niemand.",
        ...all(on("bicycle"), counting(twinEmpty)),
      },
      colour: "#0d9488",
      face: "\u{1F6B4}",
    },
    {
      id: "D",
      name: "Denise",
      pronoun: "sie",
      clue: {
        text: "Sie war in einer Ecke des Champ-de-Mars (Nord).",
        ...all(
          inArea("N"),
          own((c) => inCorner(c, c.cell)),
        ),
      },
      colour: "#3b5bb5",
      face: "\u{1F469}\u{200D}\u{1F9B3}",
    },
    {
      id: "E",
      name: "Émile",
      pronoun: "er",
      clue: {
        text: "Er war nicht auf einer Wiese.",
        ...own((c) => c.groundAt(c.cell) !== "grass"),
      },
      colour: "#5b21b6",
      face: "\u{1F468}",
    },
    {
      id: "F",
      name: "Fiona",
      pronoun: "sie",
      clue: { text: "Sie war in einer Telefonzelle.", ...on("phoneBooth") },
      colour: "#7f1d1d",
      face: "\u{1F469}\u{200D}\u{1F9B0}",
    },
    {
      id: "G",
      name: "Gérard",
      pronoun: "er",
      traits: ["glasses"],
      clue: {
        text: "Er trug eine Brille. Er war nicht neben der Grenze seines Bereichs.",
        ...own(awayFromTheBorder),
      },
      colour: "#ea580c",
      face: "\u{1F913}",
    },
    {
      id: "H",
      name: "Harry",
      pronoun: "er",
      clue: { text: "Er war neben einer Laterne.", ...beside("streetLamp") },
      colour: "#1e3a8a",
      face: "\u{1F9D4}",
    },
    {
      id: "I",
      name: "Ivy",
      pronoun: "sie",
      clue: {
        text: "Sie war in London neben einem Baum.",
        ...all(
          own((c) => !inParis(c.cell)),
          beside("tree"),
        ),
      },
      colour: "#a8a29e",
      face: "\u{1F475}",
    },
    {
      id: "J",
      name: "Jules",
      pronoun: "er",
      clue: {
        text: "Er saß in Paris auf einem Stuhl. Er trug keine Brille.",
        ...all(
          own((c) => inParis(c.cell)),
          on("chair"),
        ),
      },
      colour: "#d6c7a1",
      face: "\u{1F468}\u{200D}\u{1F9B1}",
    },
    {
      id: "K",
      name: "Kate",
      pronoun: "sie",
      traits: ["glasses"],
      clue: {
        text: "Sie trug eine Brille. Sie war südöstlich von Ulysses, in derselben Stadt.",
        ...about(["U"], southEastOfUlysses),
      },
      colour: "#64748b",
      face: "\u{1F469}\u{200D}\u{1F4BC}",
    },
    {
      id: "L",
      name: "Léa",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Regal.", ...beside("shelf") },
      colour: "#1f2937",
      face: "\u{1F469}\u{200D}\u{1F373}",
    },
    {
      id: "M",
      name: "Mathilde",
      pronoun: "sie",
      clue: { text: "Sie war neben einem Baum.", ...beside("tree") },
      colour: "#94a3b8",
      face: "\u{1F471}\u{200D}\u{2640}\u{FE0F}",
    },
    {
      id: "N",
      name: "Noël",
      pronoun: "er",
      clue: {
        text: "Er war im Stadion, mit genau einer weiteren Person, die eine Brille trug.",
        ...all(inArea("S"), counting(withSomebodyInGlasses)),
      },
      colour: "#ca8a04",
      face: "\u{26BD}",
    },
    {
      id: "O",
      name: "Olivia",
      pronoun: "sie",
      clue: { text: "Sie war auf der Straße.", ...inArea("s") },
      colour: "#db2777",
      face: "\u{1F469}\u{200D}\u{1F9B1}",
    },
    {
      id: "P",
      name: "Peter",
      pronoun: "er",
      traits: ["glasses"],
      clue: {
        text: "Er trug eine Brille. Er saß in London auf einem Stuhl.",
        ...all(
          own((c) => !inParis(c.cell)),
          on("chair"),
        ),
      },
      colour: "#d4b483",
      face: "\u{1F46E}",
    },
    {
      id: "Q",
      name: "Quentin",
      pronoun: "er",
      clue: { text: "Er war im St Thomas' Garden.", ...inArea("g") },
      colour: "#a21caf",
      face: "\u{1F9D1}",
    },
    {
      id: "R",
      name: "Rémi",
      pronoun: "er",
      clue: {
        text: "Er war auf dem Vordersitz eines Autos oder Busses.",
        ...on("frontSeat"),
      },
      colour: "#c2410c",
      face: "\u{1F468}\u{200D}\u{1F527}",
    },
    {
      id: "S",
      name: "Sophie",
      pronoun: "sie",
      clue: {
        text: "Sie war drei Zeilen nördlich und eine Spalte östlich von Peter.",
        ...all(own(peterCouldSitThere), about(["P"], northEastOfPeter)),
      },
      colour: "#7c3aed",
      face: "\u{1F469}\u{200D}\u{1F4BB}",
    },
    {
      id: "T",
      name: "Thomas",
      pronoun: "er",
      clue: { text: "Er war auf einem Boot.", ...on("boat") },
      colour: "#78350f",
      face: "\u{1F6A3}",
    },
    {
      id: "U",
      name: "Ulysses",
      pronoun: "er",
      clue: {
        text: "Er war in London, an derselben Position wie Jules in Paris.",
        ...all(
          own((c) => !inParis(c.cell)),
          own((c) => c.is(twinOf(c.cell), "chair")),
          about(["J"], samePositionAsJules),
        ),
      },
      colour: "#99c5c4",
      face: "\u{1F474}",
    },
    {
      id: "V",
      name: "Vincent",
      pronoun: "er",
      clue: {
        text: "Das Opfer. Er war allein mit der Person, die den Mord beging.",
        ...victim(),
      },
      colour: "#9f1239",
      face: "\u{1F468}\u{200D}\u{1F9B3}",
    },
    {
      id: "W",
      name: "Wilfried",
      pronoun: "er",
      clue: {
        text: "Er war in derselben Stadt wie Vincent. Er war in der anderen Stadt als Olivia, an derselben Position.",
        ...all(
          own((c) => c.areaOf(twinOf(c.cell)) === "s"),
          about(["V", "O"], besideVincentOppositeOlivia),
        ),
      },
      colour: "#be7c8c",
      face: "\u{1F935}",
    },
    {
      id: "X",
      name: "Xavier",
      pronoun: "er",
      clue: {
        text: "Er war neben einem Stuhl. In seiner Stadt saßen höchstens zwei Personen auf einem Stuhl.",
        ...all(beside("chair"), counting(atMostTwoSeated)),
      },
      colour: "#65a30d",
      face: "\u{1F9D1}\u{200D}\u{1F3A8}",
    },
  ],
  prune: everyLineCoverable,
  rules: [
    {
      text: "In jeder Stadt war in jeder Zeile und jeder Spalte genau eine Person. Alle Telefonzellen stehen in London.",
      note: true,
    },
  ],
  hints: [
    {
      text: "Fiona ist in einer Telefonzelle. Alle Telefonzellen stehen in London und kreuzen sich in R6 C6; sperre dieses Feld.",
    },
    {
      text: "Sophie ist drei Zeilen nördlich und eine Spalte östlich von Peter, der in London auf einem Stuhl sitzt. Welcher Stuhl kommt infrage? Die Stühle im St Thomas' Garden liegen zu weit im Norden. Keiner der Stühle in R10 geht, denn die passenden Felder sind gesperrt. Und Peter kann nicht auf dem Stuhl in R9 C1 sein, denn dann wäre Sophie in der Telefonzelle in R6 C2, und Peter und Sophie würden zusammen jede Telefonzelle besetzen oder sperren - Fiona wäre ganz blockiert. Es bleiben nur zwei Stühle für Peter: R11 C10 und R12 C11 (mit Sophie in R8 C11 oder R9 C12). In beiden Fällen ist Peter in der Polizeiwache und Sophie im Portcullis House, und einer von beiden besetzt C11.",
    },
    {
      text: "Alice ist allein und auf einem Teppich. Sie kann nicht im Stadion sein (dort ist Noël) und nicht im Portcullis House (dort ist Sophie). Es bleibt nur ein Teppich: der im House of Commons. Alice muss dort allein in C10 oder C12 sein. Zusammen besetzen Alice, Peter und Sophie C10-C12 in irgendeiner Reihenfolge, also kann niemand sonst in diese drei Spalten.",
    },
    {
      text: "Léa kann nun in London nicht neben einem Regal sein; damit ist sie neben einem Regal in der Bäckerei in R11 oder R12. Bernadette, neben der Staffelei, ist auch in R11 oder R12; sperre den Rest von R11 und R12 in Paris.",
    },
    {
      text: "Jules sitzt in Paris auf einem Stuhl, trägt keine Brille und ist deshalb nicht mit Noël im Stadion (und natürlich nicht in R11 oder R12). Es bleiben nur drei Stühle für Jules: R7 C1, R7 C3 oder R9 C6. Diese Stühle kreuzen sich in R7 C6; sperre dieses Feld. Da Ulysses in London an derselben Position wie Jules ist, sperrt er dieselben Felder wie Jules - sperre also auch R7 C6 in London.",
    },
    {
      text: "Ivy, in London neben einem Baum, kann nur im St Thomas' Garden sein (alle anderen Felder neben einem Baum liegen in C10-C12). Auch Quentin ist im St Thomas' Garden, also besetzen Alice, Ivy und Quentin R1-R3 in irgendeiner Reihenfolge; sperre die Themse in diesen Zeilen. Damit ist Thomas auf dem letzten Boot auf der Themse, in C4.",
    },
    {
      text: "Das isoliert Rémi auf dem letzten Vordersitz eines Autos oder Busses: R6 C2 in Paris. Im Stadion besetzen Noël und die Person bei ihm zwei der übrigen Spalten in C1-C4; in der Bäckerei besetzt Léa C1 oder C3. Zusammen besetzen also Léa, Noël, Rémi und die Person bei Noël C1-C4 ganz; das isoliert Jules in R9 C6, auf dem letzten Stuhl in Paris außerhalb dieser Spalten, und das isoliert Ulysses in R9 C6 in London. Sperre in Paris das Café und den Teil der Avenue in C4.",
      place: {
        R: { row: 17, col: 13 },
        J: { row: 20, col: 17 },
        U: { row: 8, col: 5 },
      },
    },
    {
      text: "Mit Ulysses in R9 C6 fällt eine der beiden Möglichkeiten für Peter und Sophie weg: Peter ist in R11 C10 und Sophie in R8 C11. Das isoliert Thomas auf dem letzten Bootsfeld der Themse, R10 C4. Damit ist Kate, südöstlich von Ulysses, in R12 in London (in C7 oder C9). Das isoliert Harry in London in R7 C7 (das letzte Feld außerhalb von R12 neben einer Laterne), das isoliert Kate in R12 C9 und dann Fiona in R6 C2, in der letzten Telefonzelle.",
      place: {
        P: { row: 10, col: 9 },
        S: { row: 7, col: 10 },
        T: { row: 9, col: 3 },
        H: { row: 6, col: 6 },
        K: { row: 11, col: 8 },
        F: { row: 5, col: 1 },
      },
    },
    {
      text: "In R1 in London bleibt nur ein Feld: R1 C12. Das isoliert Alice dort. Ivy ist im St Thomas' Garden neben einem Baum; dort sind nur noch R2 C1 und R2 C3 neben einem Baum frei - sperre den Rest von R2. Das isoliert Quentin in R3 C3 im St Thomas' Garden, und das isoliert Ivy in R2 C1.",
      place: {
        A: { row: 0, col: 11 },
        Q: { row: 2, col: 2 },
        I: { row: 1, col: 0 },
      },
    },
    {
      text: "Das isoliert Colin in London in R5 C5 auf dem letzten Fahrrad. An Colins Position in der anderen Stadt ist niemand, also sperre R5 C5 in Paris.",
      place: { C: { row: 4, col: 4 } },
    },
    {
      text: "In London bleibt nur ein Feld: R4 C8. Olivia und Wilfried sind in verschiedenen Städten, also muss einer von ihnen in London sein; Vincent ist nicht in London, also ist es Olivia (laut Wilfrieds Hinweis sind Vincent und Wilfried in derselben Stadt). Damit ist ganz London besetzt, und alle übrigen sind in Paris.",
      place: { O: { row: 3, col: 7 } },
    },
    {
      text: "Olivia und Wilfried sind an derselben Position; das isoliert Wilfried auf dem Turmplatz in R4 C8. Das isoliert Denise in R1 C12, der letzten freien Ecke des Champ-de-Mars (Nord), das isoliert Bernadette in R12 C11 (das letzte Feld neben der Staffelei) und dann Léa in R11 C1 (das letzte Feld neben einem Regal).",
      place: {
        W: { row: 15, col: 19 },
        D: { row: 12, col: 23 },
        B: { row: 23, col: 22 },
        L: { row: 22, col: 12 },
      },
    },
    {
      text: "Alle mit Brille sind gesetzt außer Gérard; er muss die Person bei Noël im Stadion sein. Gérard ist nicht neben der Grenze seines Bereichs, also ist er in R2 C3 oder R3 C3 - das setzt Noël in C4.",
    },
    {
      text: "Da Xavier in Paris ist, sitzen dort höchstens zwei Personen auf einem Stuhl. Jules und Léa sitzen auf Stühlen, also kann niemand sonst auf einem Stuhl sein; das isoliert Noël in R3 C4 und dann Gérard in R2 C3.",
      place: { N: { row: 14, col: 15 }, G: { row: 13, col: 14 } },
    },
    {
      text: "Das isoliert Xavier in R10 C9, dem letzten Feld neben einem Stuhl, und das isoliert Mathilde in R8 C10, dem letzten Feld neben einem Baum.",
      place: { X: { row: 21, col: 20 }, M: { row: 19, col: 21 } },
    },
    {
      text: "Die letzten beiden Personen müssen R5 C7 (das letzte Feld in R5) und R7 C5 (das letzte Feld in C5) besetzen. Émile ist nicht auf einer Wiese, also ist er in R7 C5; das isoliert Vincent, allein mit Denise auf dem Champ-de-Mars (Nord). Denise ist die Mörderin!",
      place: { E: { row: 18, col: 16 }, V: { row: 16, col: 18 } },
    },
  ],
  solution: {
    A: { row: 0, col: 11 },
    B: { row: 23, col: 22 },
    C: { row: 4, col: 4 },
    D: { row: 12, col: 23 },
    E: { row: 18, col: 16 },
    F: { row: 5, col: 1 },
    G: { row: 13, col: 14 },
    H: { row: 6, col: 6 },
    I: { row: 1, col: 0 },
    J: { row: 20, col: 17 },
    K: { row: 11, col: 8 },
    L: { row: 22, col: 12 },
    M: { row: 19, col: 21 },
    N: { row: 14, col: 15 },
    O: { row: 3, col: 7 },
    P: { row: 10, col: 9 },
    Q: { row: 2, col: 2 },
    R: { row: 17, col: 13 },
    S: { row: 7, col: 10 },
    T: { row: 9, col: 3 },
    U: { row: 8, col: 5 },
    V: { row: 16, col: 18 },
    W: { row: 15, col: 19 },
    X: { row: 21, col: 20 },
  },
};
