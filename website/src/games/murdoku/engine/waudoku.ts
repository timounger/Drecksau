/**
 * What the Waudoku cases share: the furniture of the dog boarding house, its
 * rooms, its residents and the clue object that takes the victim's place.
 *
 * @module
 * @remarks
 * After "Waudoku - 64 Sudoku-Logikrätsel rund um Hunde, Chaos und
 * verschwundene Schuhe" by Nathalie Schäfer
 * (`game_instructions/Murdoku/Waudoku/`). The rules are Murdoku's: one figure
 * per row and column, "neben" means left, right, above or below and in the
 * same room. **There is no victim.** Instead each case has an Indiz - the
 * knocked-over water bowl, the chewed house rules - found on the last free
 * field, in the one row and column left once all figures stand. Like the
 * victim, it is alone in its room with exactly one figure: whoever did it.
 * The Indiz is a piece of its own ({@link Suspect.object}), so it keeps
 * nobody company and is never the culprit.
 *
 * The book's furniture is light or dark (pages 7 and 8): a figure can be on
 * light furniture just as on a free field (sofa, Ohrensessel, Teppich,
 * Sitzsack, Gartenbank, Liegestuhl, Bodenkissen), never on dark furniture
 * (Tresen, Kühlschrank, Vorratsschrank, Bücherregal, Pflanzkübel,
 * Wäscheständer, Aquarium, Kommode, Futtersack). "Vor einem Fenster" means
 * on the field at the edge of the grid with a window in its wall
 * ({@link beforeWindow} in ./clues). The residents are drawn as emoji with
 * their breed shown on the card, not as the book's portraits.
 */
import { about, counting, evidence, type ClueParts } from "./clues";
import type { Area, Cell, Clue, Context, Suspect, ThingDef } from "./types";

/** The furniture of the Waudoku cases that the catalog does not have, by id. */
export const WAUDOKU_THINGS: Readonly<Record<string, ThingDef>> = {
  // Light furniture: a figure can be on it.
  armchair: {
    name: "Ohrensessel",
    emoji: "\u{1F4BA}",
    standable: true,
    kinds: ["seat"],
  },
  beanbag: { name: "Sitzsack", emoji: "\u{1FAD8}", standable: true },
  gardenBench: {
    name: "Gartenbank",
    emoji: "\u{1FA91}",
    standable: true,
    kinds: ["seat"],
  },
  deckchair: {
    name: "Liegestuhl",
    emoji: "\u{1F3D6}\u{FE0F}",
    standable: true,
    kinds: ["seat"],
  },
  floorCushion: { name: "Bodenkissen", emoji: "\u{1F7E1}", standable: true },
  // Dark furniture: nobody is on it.
  counter: { name: "Tresen", emoji: "\u{1F6CE}\u{FE0F}", standable: false },
  fridge: { name: "Kühlschrank", emoji: "\u{1F9CA}", standable: false },
  pantry: {
    name: "Vorratsschrank",
    emoji: "\u{1F5C4}\u{FE0F}",
    standable: false,
  },
  bookshelf: { name: "Bücherregal", emoji: "\u{1F4DA}", standable: false },
  planter: {
    name: "Pflanzkübel",
    emoji: "\u{1FAB4}",
    standable: false,
    kinds: ["plant"],
  },
  clothesHorse: {
    name: "Wäscheständer",
    emoji: "\u{1F455}",
    standable: false,
  },
  aquarium: { name: "Aquarium", emoji: "\u{1F420}", standable: false },
  dresser: { name: "Kommode", emoji: "\u{1F5C3}\u{FE0F}", standable: false },
  feedSack: { name: "Futtersack", emoji: "\u{1F9B4}", standable: false },
};

/**
 * The letters every Waudoku case uses in its thing map - the same letter for
 * the same piece of furniture in every case.
 */
export const WAUDOKU_KEYS: Readonly<Record<string, string>> = {
  y: "sofa",
  o: "armchair",
  r: "rug",
  s: "beanbag",
  g: "gardenBench",
  l: "deckchair",
  k: "floorCushion",
  t: "counter",
  z: "fridge",
  v: "pantry",
  b: "bookshelf",
  p: "planter",
  w: "clothesHorse",
  a: "aquarium",
  d: "dresser",
  f: "feedSack",
};

/** The word for the culprit, where one is needed - the dialog names the deed instead. */
export const WAUDOKU_CULPRIT = {
  name: "der Übeltäter",
  dative: "dem Übeltäter",
} as const;

/** The id of the Indiz in every Waudoku case. */
export const INDIZ = "I";

/** The rooms of the boarding house, as the book draws them. */
const ROOMS = {
  conservatory: {
    name: "Wintergarten",
    at: "im Wintergarten",
    ground: "stone",
    tint: "#d3e3ee",
  },
  garden: { name: "Garten", at: "im Garten", ground: "grass", tint: "#d3e2bd" },
  reception: {
    name: "Empfang",
    at: "am Empfang",
    ground: "floor",
    tint: "#efdcc3",
  },
  hall: { name: "Flur", at: "im Flur", ground: "floor", tint: "#e0dad3" },
  flat: {
    name: "Walters Wohnung",
    at: "in Walters Wohnung",
    ground: "floor",
    tint: "#f0d2c2",
  },
  kitchen: {
    name: "Futterküche",
    at: "in der Futterküche",
    ground: "floor",
    tint: "#f2dca8",
  },
  playroom: {
    name: "Spielzimmer",
    at: "im Spielzimmer",
    ground: "floor",
    tint: "#ddd3ea",
  },
  cuddleRoom: {
    name: "Kuschelzimmer",
    at: "im Kuschelzimmer",
    ground: "floor",
    tint: "#f0cfcf",
  },
} as const;

/** A room of the boarding house. */
export type Room = keyof typeof ROOMS;

/**
 * A room of a case.
 *
 * @param key - its letter in the case's area map
 * @param room - which room it is
 * @param label - the field its sign is on
 * @returns the area
 */
export function room(key: string, room: Room, label: Cell): Area {
  return { key, ...ROOMS[room], label };
}

/** Who lives in or visits the boarding house: name, breed, look. */
const RESIDENTS = {
  F: {
    name: "Frieda",
    pronoun: "sie",
    breed: "Border Collie",
    face: "\u{1F415}",
    colour: "#334155",
  },
  O: {
    name: "Otto",
    pronoun: "er",
    breed: "Beagle",
    face: "\u{1F436}",
    colour: "#b45309",
  },
  S: {
    name: "Sonny",
    pronoun: "er",
    breed: "Golden Retriever",
    face: "\u{1F9AE}",
    colour: "#ca8a04",
  },
  E: {
    name: "Egon",
    pronoun: "er",
    breed: "Rauhaardackel",
    face: "\u{1F415}",
    colour: "#78350f",
  },
  B: {
    name: "Brösel",
    pronoun: "er",
    breed: "Französische Bulldogge",
    face: "\u{1F436}",
    colour: "#a16207",
  },
  T: {
    name: "Tundra",
    pronoun: "sie",
    breed: "Husky",
    face: "\u{1F43A}",
    colour: "#475569",
  },
  C: {
    name: "Chica",
    pronoun: "sie",
    breed: "Chihuahua",
    face: "\u{1F415}",
    colour: "#db2777",
  },
  M: {
    name: "Moritz",
    pronoun: "er",
    breed: "Bernhardiner",
    face: "\u{1F415}\u{200D}\u{1F9BA}",
    colour: "#9a3412",
  },
  L: {
    name: "Lady Keks",
    pronoun: "sie",
    breed: "Corgi",
    face: "\u{1F429}",
    colour: "#ea580c",
  },
  H: {
    name: "Hektor",
    pronoun: "er",
    breed: "Schäferhund",
    face: "\u{1F415}\u{200D}\u{1F9BA}",
    colour: "#1d4ed8",
  },
  P: {
    name: "Pepe",
    pronoun: "er",
    breed: "Jack Russell",
    face: "\u{1F436}",
    colour: "#15803d",
  },
  K: {
    name: "Karlo",
    pronoun: "er",
    breed: "Kater",
    face: "\u{1F408}",
    colour: "#f97316",
  },
  W: {
    name: "Walter",
    pronoun: "er",
    breed: "Pensionswirt",
    face: "\u{1F474}",
    colour: "#4338ca",
  },
  J: {
    name: "Jana",
    pronoun: "sie",
    breed: "Walters Enkelin",
    face: "\u{1F469}",
    colour: "#7c3aed",
  },
} as const satisfies Readonly<
  Record<
    string,
    {
      readonly name: string;
      readonly pronoun: "sie" | "er";
      readonly breed: string;
      readonly face: string;
      readonly colour: string;
    }
  >
>;

/** The letter of a resident, as on the book's pawns. */
export type Resident = keyof typeof RESIDENTS;

/**
 * A resident as a suspect of a case.
 *
 * @param id - their letter
 * @param clue - what they say, with the check behind it
 * @returns the suspect
 */
export function resident(id: Resident, clue: Clue): Suspect {
  const who = RESIDENTS[id];
  return {
    id,
    name: who.name,
    pronoun: who.pronoun,
    traits: [who.breed],
    clue,
    colour: who.colour,
    face: who.face,
  };
}

/**
 * The Indiz of a case: a piece on the last free field, alone in its room with
 * the culprit.
 *
 * @param name - what it is, as the book names it - "Die umgestoßene Wasserschale"
 * @param pronoun - how German speaks of it
 * @param face - its emoji
 * @returns the piece
 */
export function indiz(
  name: string,
  pronoun: "sie" | "er",
  face: string,
): Suspect {
  return {
    id: INDIZ,
    name,
    pronoun,
    object: true,
    clue: {
      text: "Das Indiz. Im letzten freien Feld zu finden.",
      ...evidence(),
    },
    colour: "#b91c1c",
    face,
  };
}

/**
 * Alone with one other figure in a room - "allein mit Egon in einem Raum":
 * exactly these two share the room, nobody else.
 *
 * @param other - the other figure
 * @returns the clue's parts
 */
export function aloneWith(other: string): ClueParts {
  return counting((c) => {
    const there = c.peopleIn(c.areaOf(c.cell) ?? "");
    return there.length === 2 && there.includes(other);
  });
}

/** The directions a clue can name, from the book's page 11. */
type Direction = "north" | "south" | "west" | "east";

/**
 * Further in one direction than another figure - "westlich von Jana" is any
 * column further left, whatever the row.
 *
 * @param direction - which way
 * @param other - the other figure
 * @returns the clue's parts
 */
export function from(direction: Direction, other: string): ClueParts {
  return about([other], (c: Context) => {
    const there = c.cellOf(other);
    let fits = false;
    if (there !== undefined) {
      const lies: Readonly<Record<Direction, boolean>> = {
        north: c.cell.row < there.row,
        south: c.cell.row > there.row,
        west: c.cell.col < there.col,
        east: c.cell.col > there.col,
      };
      fits = lies[direction];
    }
    return fits;
  });
}
