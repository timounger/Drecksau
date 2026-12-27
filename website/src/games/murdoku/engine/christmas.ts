/**
 * What the Christmas cases share: the figures of the Christmas team and the
 * children, the Weihnachtsmann who takes the victim's place, the things of
 * the Christmas maps and the clues that come back in every case.
 *
 * @module
 * @remarks
 * After "Sudoku Detective - Weihnachten" (sudokudetective.com, German
 * edition, `game_instructions/Murdoku/Weihnachten/`). The rules are
 * Murdoku's: one figure per row and column, "neben" means left, right,
 * above or below and in the same area. **There is no murder.** The
 * Weihnachtsmann stands where the victim would - on the last free field -
 * and is alone in his area with exactly one child: the child who saw him
 * and gets the present. He is a figure like the others: he counts as
 * company ("mit jemandem zusammen") and he sits where he stands on a seat.
 *
 * Hatched fields of the book (lamps, nutcrackers, sacks, ovens …) are
 * nobody's; the things drawn without hatching (benches, chairs,
 * the sleigh, straw bales) can be stood or sat on. Tables are not hatched
 * on the page but are read as furniture nobody stands on, as in all
 * Murdoku cases. The figures are drawn as emoji, with "Kind" or
 * "Weihnachtsteam" on the card as the book's blue and green frames show.
 */
import {
  about,
  all,
  beside,
  counting,
  inArea,
  own,
  victim,
  type ClueParts,
} from "./clues";
import type { Cell, Clue, Context, Suspect, ThingDef } from "./types";

/** The trait of the children - the figures with the blue frame. */
export const KID = "Kind";

/** The trait of the Christmas team - the figures with the green frame. */
export const TEAM = "Weihnachtsteam";

/** The id of the Weihnachtsmann in every Christmas case. */
export const SANTA = "W";

/** The word for the child who saw him, where one is needed - the dialog names the deed instead. */
export const CHRISTMAS_CULPRIT = {
  name: "das Kind",
  dative: "dem Kind",
} as const;

/** What the Weihnachtsmann stands for: the piece, the deed, the question. */
export const CHRISTMAS_EVIDENCE = {
  piece: SANTA,
  deed: "hat den Weihnachtsmann gesehen",
  noun: "der Weihnachtsmann",
  question: "Wer hat den Weihnachtsmann gesehen?",
} as const;

/** The things of the Christmas maps that the catalog does not have, or names otherwise, by id. */
export const CHRISTMAS_THINGS: Readonly<Record<string, ThingDef>> = {
  // Not hatched: somebody can stand or sit on it.
  armchair: {
    name: "Sessel",
    emoji: "\u{1F6CB}\u{FE0F}",
    standable: true,
    kinds: ["seat"],
  },
  quiltBed: { name: "Bett", emoji: "\u{1F6CF}\u{FE0F}", standable: true },
  woodBench: {
    name: "Bank",
    emoji: "\u{1FA91}",
    standable: true,
    kinds: ["seat"],
  },
  hay: { name: "Strohballen", emoji: "\u{1F33E}", standable: true },
  sleigh: {
    name: "Schlitten",
    emoji: "\u{1F6F7}",
    standable: true,
    kinds: ["seat"],
  },
  // Hatched: nobody is on it.
  lightStar: { name: "Lichterstern", emoji: "\u{1F31F}", standable: false },
  nutcracker: { name: "Nussknacker", emoji: "\u{1F482}", standable: false },
  poinsettia: {
    name: "Weihnachtsstern",
    emoji: "\u{1F33A}",
    standable: false,
    kinds: ["plant"],
  },
  candelabra: {
    name: "Kerzenleuchter",
    emoji: "\u{1F56F}\u{FE0F}",
    standable: false,
  },
  uprightPiano: { name: "Klavier", emoji: "\u{1F3B9}", standable: false },
  snowFir: {
    name: "Schneetanne",
    emoji: "\u{1F332}",
    standable: false,
    kinds: ["plant", "tree"],
  },
  streetLamp: { name: "Straßenlampe", emoji: "\u{1F3EE}", standable: false },
  brickOven: { name: "Ofen", emoji: "\u{1F525}", standable: false },
  grandfatherClock: {
    name: "Standuhr",
    emoji: "\u{1F570}\u{FE0F}",
    standable: false,
  },
  sink: { name: "Spüle", emoji: "\u{1F6B0}", standable: false },
  dollhouse: { name: "Puppenhaus", emoji: "\u{1F3E0}", standable: false },
  suitcase: { name: "Koffer", emoji: "\u{1F9F3}", standable: false },
  toyChest: { name: "Spielzeugtruhe", emoji: "\u{1F9F8}", standable: false },
  rockingChair: {
    name: "Schaukelstuhl",
    emoji: "\u{1FA91}",
    standable: true,
    kinds: ["seat"],
  },
  coatStand: { name: "Garderobe", emoji: "\u{1F9E5}", standable: false },
  breadOven: { name: "Brotofen", emoji: "\u{1F525}", standable: false },
  snowPile: {
    name: "Schneehaufen",
    emoji: "\u{2744}\u{FE0F}",
    standable: false,
  },
  snowman: { name: "Schneemann", emoji: "\u{26C4}", standable: false },
  cocoaStand: { name: "Kakaostand", emoji: "\u{2615}", standable: false },
  carousel: { name: "Karussell", emoji: "\u{1F3A0}", standable: false },
  cauldron: { name: "Kessel", emoji: "\u{1F372}", standable: false },
  breadBasket: { name: "Brotkorb", emoji: "\u{1F956}", standable: false },
  rockingHorse: {
    name: "Schaukelpferd",
    emoji: "\u{1F3A0}",
    standable: false,
  },
  wheelbarrow: { name: "Schubkarre", emoji: "\u{1F6D2}", standable: false },
  harness: { name: "Geschirr", emoji: "\u{1F514}", standable: false },
  manger: { name: "Futterkrippe", emoji: "\u{1F955}", standable: false },
  mapEasel: { name: "Landkarte", emoji: "\u{1F5FA}\u{FE0F}", standable: false },
  lantern: { name: "Laterne", emoji: "\u{1F3EE}", standable: false },
  toolRack: { name: "Werkzeugwand", emoji: "\u{1F528}", standable: false },
  toolbox: { name: "Werkzeugkiste", emoji: "\u{1F9F0}", standable: false },
  toyBelt: { name: "Spielzeugband", emoji: "\u{1FA80}", standable: false },
  fabricShelf: {
    name: "Geschenkpapierregal",
    emoji: "\u{1F9FB}",
    standable: false,
  },
  ribbonBasket: { name: "Schleifenkorb", emoji: "\u{1F380}", standable: false },
  desk: { name: "Schreibtisch", emoji: "\u{1F4D6}", standable: false },
  wishList: { name: "Wunschzettel", emoji: "\u{1F4DC}", standable: false },
  fireplace: { name: "Kamin", emoji: "\u{1F9E6}", standable: false },
};

/** Who is in the Christmas cases: name, team or child, look. */
const FIGURES = {
  A: {
    name: "Astro",
    pronoun: "er",
    role: TEAM,
    face: "\u{1F98C}",
    colour: "#1e3a8a",
  },
  D: {
    name: "Duna",
    pronoun: "sie",
    role: TEAM,
    face: "\u{1F98C}",
    colour: "#b45309",
  },
  F: {
    name: "Fritz",
    pronoun: "er",
    role: TEAM,
    face: "\u{1F9DD}",
    colour: "#ea580c",
  },
  G: {
    name: "Gus",
    pronoun: "er",
    role: TEAM,
    face: "\u{1F9D9}",
    colour: "#7f1d1d",
  },
  J: {
    name: "Jojo",
    pronoun: "er",
    role: TEAM,
    face: "\u{1F9DD}",
    colour: "#0891b2",
  },
  V: {
    name: "Vega",
    pronoun: "sie",
    role: TEAM,
    face: "\u{1F98C}",
    colour: "#7c3aed",
  },
  H: {
    name: "Hugo",
    pronoun: "er",
    role: KID,
    face: "\u{1F466}",
    colour: "#ca8a04",
  },
  I: {
    name: "Iris",
    pronoun: "sie",
    role: KID,
    face: "\u{1F467}\u{1F3FE}",
    colour: "#16a34a",
  },
  L: {
    name: "Leo",
    pronoun: "er",
    role: KID,
    face: "\u{1F466}\u{1F3FC}",
    colour: "#0284c7",
  },
  M: {
    name: "Mia",
    pronoun: "sie",
    role: KID,
    face: "\u{1F467}\u{1F3FB}",
    colour: "#e11d48",
  },
  N: {
    name: "Nora",
    pronoun: "sie",
    role: KID,
    face: "\u{1F467}\u{1F3FD}",
    colour: "#a855f7",
  },
  T: {
    name: "Tom",
    pronoun: "er",
    role: KID,
    face: "\u{1F466}\u{1F3FC}",
    colour: "#dc2626",
  },
  E: {
    name: "Emma",
    pronoun: "sie",
    role: KID,
    face: "\u{1F467}\u{1F3FC}",
    colour: "#db2777",
  },
  O: {
    name: "Óscar",
    pronoun: "er",
    role: KID,
    face: "\u{1F466}\u{1F3FE}",
    colour: "#2563eb",
  },
  Z: {
    name: "Zoe",
    pronoun: "sie",
    role: KID,
    face: "\u{1F467}\u{1F3FD}",
    colour: "#eab308",
  },
} as const satisfies Readonly<
  Record<
    string,
    {
      readonly name: string;
      readonly pronoun: "sie" | "er";
      readonly role: string;
      readonly face: string;
      readonly colour: string;
    }
  >
>;

/** The children of the small house cases (1 and 11): name and look. */
const HOUSE_KIDS = {
  A: {
    name: "Ana",
    pronoun: "sie",
    face: "\u{1F467}\u{1F3FC}",
    colour: "#db2777",
  },
  B: { name: "Bruno", pronoun: "er", face: "\u{1F466}", colour: "#ca8a04" },
  C: { name: "Clara", pronoun: "sie", face: "\u{1F467}", colour: "#dc2626" },
  D: {
    name: "Dani",
    pronoun: "er",
    face: "\u{1F466}\u{1F3FE}",
    colour: "#2563eb",
  },
  E: {
    name: "Eva",
    pronoun: "sie",
    face: "\u{1F467}\u{1F3FD}",
    colour: "#16a34a",
  },
} as const satisfies Readonly<
  Record<
    string,
    {
      readonly name: string;
      readonly pronoun: "sie" | "er";
      readonly face: string;
      readonly colour: string;
    }
  >
>;

/** The letter of a child of the small house cases. */
export type HouseKid = keyof typeof HOUSE_KIDS;

/**
 * A child of the small house cases as a suspect - every figure there but
 * the Weihnachtsmann is a child.
 *
 * @param id - their letter
 * @param clue - what they say, with the check behind it
 * @returns the suspect
 */
export function houseKid(id: HouseKid, clue: Clue): Suspect {
  const who = HOUSE_KIDS[id];
  return {
    id,
    name: who.name,
    pronoun: who.pronoun,
    traits: [KID],
    clue,
    colour: who.colour,
    face: who.face,
  };
}

/** The letter of a figure, as on the book's cards. */
export type Figure = keyof typeof FIGURES;

/**
 * A figure as a suspect of a case.
 *
 * @param id - their letter
 * @param clue - what they say, with the check behind it
 * @returns the suspect
 */
export function figure(id: Figure, clue: Clue): Suspect {
  const who = FIGURES[id];
  return {
    id,
    name: who.name,
    pronoun: who.pronoun,
    traits: [who.role],
    clue,
    colour: who.colour,
    face: who.face,
  };
}

/**
 * The Weihnachtsmann: on the last free field, alone with the child who saw
 * him.
 *
 * @param text - what his card says, where the case words it otherwise
 * @returns the suspect
 */
export function santa(
  text = "Der Weihnachtsmann. Das Kind, das mit ihm allein war, bekam das Geschenk.",
): Suspect {
  return {
    id: SANTA,
    name: "Weihnachtsmann",
    pronoun: "er",
    clue: {
      text,
      ...victim(),
    },
    colour: "#b91c1c",
    face: "\u{1F385}",
  };
}

/**
 * Whether the one figure alone with the Weihnachtsmann is a child, as the
 * story says - "Der Weihnachtsmann war allein mit dem Kind, das ihn sah".
 *
 * @param c - the placement
 * @returns whether it holds
 */
export function santaWithAKid(c: Context): boolean {
  const there = c.cellOf(SANTA);
  const others =
    there === undefined
      ? []
      : c.peopleIn(c.areaOf(there) ?? "").filter((id) => id !== SANTA);
  return others.length !== 1 || c.has(others[0] ?? "", KID);
}

/**
 * Whether the figure in this column, counted from 1, is a child - "In der
 * letzten Spalte war ein Kind".
 *
 * @param number - the column, as printed
 * @returns the check
 */
export function kidInColumn(number: number): (c: Context) => boolean {
  return (c) => {
    const there = c.people().find((id) => c.cellOf(id)?.col === number - 1);
    return there === undefined || c.has(there, KID);
  };
}

/**
 * With somebody who sat - another figure in the same area on a seat.
 *
 * @returns the clue's parts
 */
export function withSomebodySitting(): ClueParts {
  return counting((c) =>
    c.peopleIn(c.areaOf(c.cell) ?? "").some((id) => {
      const there = c.cellOf(id);
      return id !== c.self && there !== undefined && c.is(there, "seat");
    }),
  );
}

/**
 * In the same area as another figure - "mit Jojo zusammen".
 *
 * @param other - the other figure
 * @returns the clue's parts
 */
export function together(other: string): ClueParts {
  return about([other], (c) => {
    const there = c.cellOf(other);
    return there !== undefined && c.areaOf(there) === c.areaOf(c.cell);
  });
}

/**
 * Whether a field lies in a corner of its area: the area ends above or
 * below it and left or right of it.
 *
 * @param c - the placement
 * @param cell - the field
 * @returns whether it does
 */
export function inAreaCorner(c: Context, cell: Cell): boolean {
  const area = c.areaOf(cell);
  const outside = (row: number, col: number): boolean =>
    c.areaOf({ row, col }) !== area;
  const vertical =
    outside(cell.row - 1, cell.col) || outside(cell.row + 1, cell.col);
  const horizontal =
    outside(cell.row, cell.col - 1) || outside(cell.row, cell.col + 1);
  return vertical && horizontal;
}

/**
 * Whether a field is a corner of the whole map.
 *
 * @param c - the placement
 * @param cell - the field
 * @returns whether it is
 */
export function inMapCorner(c: Context, cell: Cell): boolean {
  const edgeRow = cell.row === 0 || cell.row === c.rows - 1;
  const edgeCol = cell.col === 0 || cell.col === c.cols - 1;
  return edgeRow && edgeCol;
}

/**
 * In a corner of this area - "in einer Ecke des Wohnzimmers".
 *
 * @param area - the area's key
 * @returns the clue's parts
 */
export function cornerOf(area: string): ClueParts {
  return all(
    inArea(area),
    own((c) => inAreaCorner(c, c.cell)),
  );
}

/**
 * Not in the same area as another figure - "nicht mit Tom zusammen".
 *
 * @param other - the other figure
 * @returns the clue's parts
 */
export function apart(other: string): ClueParts {
  return about([other], (c) => {
    const there = c.cellOf(other);
    return there !== undefined && c.areaOf(there) !== c.areaOf(c.cell);
  });
}

/**
 * Exactly so many rows north of another figure - "genau eine Zeile nördlich
 * von Óscar" (a negative count is south).
 *
 * @param other - the other figure
 * @param rows - how many rows north
 * @returns the clue's parts
 */
export function rowsNorthOf(other: string, rows: number): ClueParts {
  return about([other], (c) => {
    const there = c.cellOf(other);
    return there !== undefined && there.row - c.cell.row === rows;
  });
}

/** The directions a figure can be of another, as the clues say them. */
export type Direction =
  | "north"
  | "south"
  | "west"
  | "east"
  | "northWest"
  | "southWest"
  | "southEast"
  | "northEast";

/**
 * Somewhere in a direction of another figure - "westlich von Gus" is any
 * column further left, "südwestlich" further down and further left.
 *
 * @param other - the other figure
 * @param direction - where the suspect is, seen from the other
 * @returns the clue's parts
 */
export function directionOf(other: string, direction: Direction): ClueParts {
  return about([other], (c) => {
    const there = c.cellOf(other);
    const down = there === undefined ? 0 : Math.sign(c.cell.row - there.row);
    const right = there === undefined ? 0 : Math.sign(c.cell.col - there.col);
    const wanted = {
      north: [-1, null],
      south: [1, null],
      west: [null, -1],
      east: [null, 1],
      northWest: [-1, -1],
      southWest: [1, -1],
      southEast: [1, 1],
      northEast: [-1, 1],
    }[direction];
    return (
      there !== undefined &&
      (wanted[0] === null || wanted[0] === down) &&
      (wanted[1] === null || wanted[1] === right)
    );
  });
}

/**
 * With another figure in the same area who stands on a thing of this id or
 * kind - "mit jemandem zusammen, der lag" (on a bed).
 *
 * @param what - the thing's id or kind
 * @returns the clue's parts
 */
export function withSomebodyOn(what: string): ClueParts {
  return counting((c) =>
    c.peopleIn(c.areaOf(c.cell) ?? "").some((id) => {
      const there = c.cellOf(id);
      return id !== c.self && there !== undefined && c.is(there, what);
    }),
  );
}

/**
 * Nobody but the suspect beside a thing of this id or kind - "Außer mir war
 * niemand neben einem Weihnachtsstern". The suspect must be beside one too.
 *
 * @param what - the thing's id or kind
 * @returns the clue's parts
 */
export function onlyOneBeside(what: string): ClueParts {
  return all(
    beside(what),
    counting((c) =>
      c.people().every((id) => {
        const there = c.cellOf(id);
        return id === c.self || there === undefined || !c.beside(there, what);
      }),
    ),
  );
}

/**
 * How many figures stand beside a thing of this id or kind - for a general
 * clue like "Genau eine Person war neben einem Weihnachtsstern".
 *
 * @param what - the thing's id or kind
 * @param count - how many must
 * @returns the check
 */
export function besideCount(
  what: string,
  count: number,
): (c: Context) => boolean {
  return (c) =>
    c.people().filter((id) => {
      const there = c.cellOf(id);
      return there !== undefined && c.beside(there, what);
    }).length === count;
}

/**
 * How many figures stand on a thing of this id or kind - "Genau zwei
 * Personen waren auf Teppichen".
 *
 * @param what - the thing's id or kind
 * @param count - how many must
 * @returns the check
 */
export function onCount(what: string, count: number): (c: Context) => boolean {
  return (c) =>
    c.people().filter((id) => {
      const there = c.cellOf(id);
      return there !== undefined && c.is(there, what);
    }).length === count;
}

/**
 * How many figures stand in the corners of the map - "Genau eine Person war
 * in einer Ecke des Plans".
 *
 * @param count - how many must
 * @returns the check
 */
export function inMapCorners(count: number): (c: Context) => boolean {
  return (c) =>
    c.people().filter((id) => {
      const there = c.cellOf(id);
      return there !== undefined && inMapCorner(c, there);
    }).length === count;
}

/**
 * Whether somebody of the Christmas team stands in this row, counted from 1 -
 * "In der untersten Zeile war jemand vom Weihnachtsteam".
 *
 * @param number - the row, as printed
 * @returns the check
 */
export function teamInRow(number: number): (c: Context) => boolean {
  return (c) =>
    c
      .people()
      .some((id) => c.cellOf(id)?.row === number - 1 && c.has(id, TEAM));
}
