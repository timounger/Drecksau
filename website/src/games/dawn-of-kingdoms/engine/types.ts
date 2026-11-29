/**
 * The shape of a whole game of Dawn of Kingdoms: map, players, units,
 * buildings, resources, orders and commands.
 *
 * @module
 * @remarks
 * Everything here is plain data, so a game can be saved as JSON and loaded
 * back exactly. Lookup caches (by id, by tile, the spatial hash) live outside
 * the game object in `cache.ts` and are rebuilt whenever they are missing.
 * Positions are in tiles: x runs east, y runs south, a unit at (3.5, 7.5)
 * stands in the middle of tile (3, 7).
 */

/** The four resources. */
export type ResourceKind = "food" | "wood" | "gold" | "stone";

/** An amount of every resource. */
export type Amounts = Record<ResourceKind, number>;

/** A price: any resources, the rest are free. */
export type Cost = Partial<Amounts>;

/** Ground types of the map, by their index in the terrain table. */
export type TerrainKind =
  | "grass"
  | "fertile"
  | "forest"
  | "hills"
  | "mountain"
  | "sand"
  | "coast"
  | "snow"
  | "swamp"
  | "shallows"
  | "water"
  | "deep";

/** The kinds of map the generator can make. */
export type MapType = "continent" | "coast" | "highland" | "desert" | "north";

/** Map sizes. */
export type MapSize = "small" | "medium" | "large";

/** How much of everything lies on the map. */
export type ResourceLevel = "low" | "normal" | "high";

/** The four ages, by index 0 to 3. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the four ages
export type AgeIndex = 0 | 1 | 2 | 3;

/** The playable civilisations. */
export type CivId = "north" | "east" | "desert" | "west";

/** How a computer player thinks. */
export type Personality = "economic" | "aggressive" | "defensive" | "balanced";

/** How well a computer player plays. */
export type Difficulty = "easy" | "normal" | "hard";

/** Every unit kind, gaia animals included. */
export type UnitKind =
  | "villager"
  | "militia"
  | "swordsman"
  | "heavyInfantry"
  | "spearman"
  | "pikeman"
  | "archer"
  | "crossbowman"
  | "eliteArcher"
  | "scout"
  | "lightCavalry"
  | "eliteCavalry"
  | "knight"
  | "heavyCavalry"
  | "ram"
  | "catapult"
  | "trebuchet"
  | "siegeTower"
  | "ballista"
  | "monk"
  | "fishingBoat"
  | "tradeShip"
  | "transportShip"
  | "warGalley"
  | "heavyWarship"
  | "stormAxe"
  | "steppeRider"
  | "duneRider"
  | "bannerKnight"
  | "deer"
  | "wolf";

/** Every building kind. */
export type BuildingKind =
  | "townCenter"
  | "house"
  | "lumberCamp"
  | "storehouse"
  | "mill"
  | "farm"
  | "market"
  | "harbour"
  | "blacksmith"
  | "barracks"
  | "archeryRange"
  | "stable"
  | "siegeWorkshop"
  | "castle"
  | "tower"
  | "outpost"
  | "wall"
  | "gate"
  | "monastery"
  | "shrine"
  | "monument"
  | "university";

/** What a resource node on the map is. */
export type NodeKind =
  "tree" | "gold" | "stone" | "berries" | "fish" | "carcass" | "ruin";

/** Labels that bonuses, counters and technologies select units by. */
export type UnitTag =
  | "villager"
  | "infantry"
  | "spear"
  | "archer"
  | "cavalry"
  | "light"
  | "siege"
  | "ship"
  | "monk"
  | "animal"
  | "unique"
  | "military";

/** What a hit is measured against: armour against blades or against missiles. */
export type AttackType = "melee" | "pierce";

/** What flies from a ranged attack. */
export type ProjectileKind = "arrow" | "bolt" | "stone" | "fire";

/** How a unit reacts to enemies it sees. */
export type Stance = "aggressive" | "defensive" | "hold" | "passive";

/** The shapes a group can march in. */
export type FormationKind = "line" | "block" | "wedge" | "loose" | "defensive";

/** How a unit moves over the map. */
export type PassClass = "land" | "large" | "water";

/** Relations from one player to another. */
export type Relation = "ally" | "peace" | "war";

/** Why something could not be done - each has a German text in the HUD. */
export type Refusal =
  | "food"
  | "wood"
  | "gold"
  | "stone"
  | "pop"
  | "popMax"
  | "building"
  | "age"
  | "blocked"
  | "terrain"
  | "water"
  | "queueFull"
  | "researched"
  | "busy"
  | "notOwner"
  | "noTarget"
  | "unique"
  | "ageBusy"
  | "noUnits"
  | "noHarbour"
  | "notAllowed"
  | "full";

/** A step of a gather loop. */
export type GatherPhase = "go" | "work" | "return";

/** What a unit is doing, as one order. */
export type Order =
  | { readonly type: "idle" }
  | {
      readonly type: "move";
      readonly x: number;
      readonly y: number;
      /** Fight whatever is met on the way. */
      readonly attack: boolean;
    }
  | { readonly type: "attack"; readonly target: number }
  | {
      readonly type: "gather";
      node: number;
      phase: GatherPhase;
      /** What is gathered, kept when the node runs out. */
      readonly res: ResourceKind;
      /** Where the last node stood, to look for the next one. */
      lastX: number;
      lastY: number;
    }
  | { readonly type: "farm"; readonly farm: number; phase: GatherPhase }
  | { readonly type: "build"; readonly site: number }
  | { readonly type: "repair"; readonly site: number }
  | {
      readonly type: "patrol";
      readonly ax: number;
      readonly ay: number;
      readonly bx: number;
      readonly by: number;
      leg: number;
    }
  | { readonly type: "board"; readonly carrier: number }
  | { readonly type: "unload"; readonly x: number; readonly y: number }
  | { readonly type: "heal"; readonly target: number }
  | { readonly type: "relic"; readonly relic: number }
  | {
      readonly type: "trade";
      readonly home: number;
      readonly away: number;
      /** True while heading for the away harbour. */
      outbound: boolean;
    };

/** A unit on the map. */
export type Unit = {
  readonly id: number;
  kind: UnitKind;
  readonly owner: number;
  x: number;
  y: number;
  /** Where it stood one step ago, for smooth drawing. */
  px: number;
  py: number;
  /** Facing as a unit vector. */
  fx: number;
  fy: number;
  hp: number;
  order: Order;
  /** Tile indices still to walk through, the last one is the goal tile. */
  path: number[];
  pathAt: number;
  /** The exact point the path ends at. */
  goalX: number;
  goalY: number;
  /** True while a path is wanted but not found yet. */
  needsPath: boolean;
  /** Steps without real progress, for the stuck check. */
  stuck: number;
  /** Times a stuck unit has looked for a new path. */
  repaths: number;
  carry: ResourceKind | null;
  carried: number;
  /** Seconds until the next swing or shot. */
  cooldown: number;
  stance: Stance;
  /** Speed limit while marching in a formation, 0 for none. */
  speedCap: number;
  /** Where a defensive or holding unit returns to. */
  homeX: number;
  homeY: number;
  /** What it is doing this step, for the drawing and the sounds. */
  act: UnitAct;
  /** Units aboard (ships and siege towers). */
  cargo: number[];
  /** The carrier this unit sits in, -1 when on foot. */
  aboard: number;
  /** The relic carried, -1 for none. */
  relic: number;
  /** Seconds since it last fought, for regeneration and charges. */
  calm: number;
  /** The order to go back to once the current one ends (attack-move, patrol). */
  resume: Order | null;
  /** Fighting spirit, 0 to 1 (only used with morale on). */
  morale: number;
  /** True while fleeing after losing heart. */
  routing: boolean;
  /** Step of its birth. */
  readonly born: number;
};

/** What a unit does in one step - drives the animation. */
export type UnitAct =
  | "idle"
  | "walk"
  | "run"
  | "work"
  | "build"
  | "repair"
  | "gather"
  | "attack"
  | "defend";

/** One item in a building's production queue. */
export type QueueItem = {
  readonly type: "unit" | "tech" | "age";
  /** Unit kind, technology id or the age index as text. */
  readonly what: string;
  /** Seconds done. */
  done: number;
  /** Seconds it takes in total. */
  readonly total: number;
  /** What was paid, refunded on cancel. */
  readonly paid: Cost;
  /** Why it waits, when it does. */
  blocked: Refusal | null;
};

/** Where new units of a building go. */
export type Rally = {
  readonly x: number;
  readonly y: number;
  /** A node or building to work at, -1 for a plain point. */
  readonly target: number;
};

/** A building or construction site. */
export type Building = {
  readonly id: number;
  readonly kind: BuildingKind;
  readonly owner: number;
  /** Top-left tile. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  hp: number;
  /** Construction 0 to 1. */
  progress: number;
  complete: boolean;
  queue: QueueItem[];
  rally: Rally | null;
  /** Food left on a farm. */
  food: number;
  /** Seconds until the next arrow. */
  cooldown: number;
  /** Relics kept here (monastery). */
  relics: number[];
  /** Builders at work last step. */
  builders: number;
  /** A farm sows itself again when it is used up, if wood allows. */
  autoReseed: boolean;
  /** Step it was finished, -1 while building. */
  finishedAt: number;
  /** Seconds a gate stays locked against everyone, 0 open for friends. */
  locked: boolean;
};

/** A resource on the map. */
export type ResourceNode = {
  readonly id: number;
  readonly kind: NodeKind;
  readonly x: number;
  readonly y: number;
  amount: number;
  /** Look variant, for the drawing. */
  readonly variant: number;
};

/** A relic lying on the map, carried or kept. */
export type Relic = {
  readonly id: number;
  x: number;
  y: number;
  /** Unit carrying it, -1 for none. */
  carrier: number;
  /** Monastery keeping it, -1 for none. */
  keeper: number;
};

/** A strategic point for the domination victory. */
export type ControlPoint = {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** Owning player, -1 for none. */
  owner: number;
  /** Capture progress of the player taking it, 0 to 1. */
  capture: number;
  /** Who is taking it, -1 for nobody. */
  taker: number;
};

/** Something flying through the air. */
export type Projectile = {
  readonly id: number;
  readonly kind: ProjectileKind;
  readonly owner: number;
  /** Who fired it (a unit kind or a building kind). */
  readonly source: string;
  readonly fromX: number;
  readonly fromY: number;
  toX: number;
  toY: number;
  /** Seconds flown so far and in total. */
  t: number;
  readonly duration: number;
  /** Aimed at this unit or building. */
  readonly target: number;
  readonly damage: number;
  readonly type: AttackType;
  /** Radius of splash damage, 0 for a single target. */
  readonly area: number;
  /** Flies after its target (ballistics). */
  readonly tracking: boolean;
  /** Extra damage by target tag, carried from the shooter. */
  readonly bonus: Partial<Record<UnitTag | "building", number>>;
};

/** What a player remembers of a building it has seen. */
export type Memory = {
  readonly id: number;
  readonly kind: BuildingKind;
  readonly owner: number;
  readonly x: number;
  readonly y: number;
  readonly complete: boolean;
};

/** Running statistics of a player. */
export type PlayerStats = {
  gathered: Amounts;
  trained: number;
  lost: number;
  killed: number;
  built: number;
  razed: number;
  researched: number;
};

/** One player, human or computer. */
export type Player = {
  readonly id: number;
  readonly name: string;
  readonly civ: CivId;
  /** Index into the player colours. */
  readonly color: number;
  team: number;
  readonly human: boolean;
  res: Amounts;
  age: AgeIndex;
  techs: string[];
  popCap: number;
  popUsed: number;
  stats: PlayerStats;
  defeated: boolean;
  /** Tiles ever seen, 1 per tile. */
  explored: Uint8Array;
  /** Tiles in sight now, 1 per tile (not saved, recomputed). */
  visible: Uint8Array;
  memory: Memory[];
  /** Bumped whenever technologies change the numbers. */
  modVersion: number;
  ai: AiState | null;
  /** Relations to every player by id. */
  relations: Relation[];
  /** Players this one trades with under an agreement. */
  agreements: number[];
};

/** A message the human gets from another player. */
export type DiplomacyOffer = {
  readonly id: number;
  readonly from: number;
  readonly to: number;
  readonly kind: "peace" | "ally" | "trade";
  readonly until: number;
};

/** A computer player's memory. */
export type AiState = {
  readonly personality: Personality;
  readonly difficulty: Difficulty;
  /** Game time of the next thinking step. */
  nextThink: number;
  /** Units sent out in the current attack. */
  wave: number[];
  /** Strength of the wave when it set out. */
  waveStart: number;
  /** The building the wave is after, -1 for none. */
  waveTarget: number;
  /** Game time the next attack may set out. */
  nextAttack: number;
  /** Index into the exploring route of the scout. */
  scoutLeg: number;
  /** How many attacks have gone out. */
  attacks: number;
  /** Seen enemy units by tag, for counters. */
  seen: Partial<Record<UnitTag, number>>;
  /** Tile it wants its next lumber camp near, -1 none. */
  lastBuildFail: number;
};

/** A player as set up before the game. */
export type PlayerSetup = {
  readonly civ: CivId;
  readonly team: number;
  readonly human: boolean;
  readonly personality: Personality;
  readonly difficulty: Difficulty;
  /** Name shown, empty for a generated one. */
  readonly name?: string;
  /** Colour index, the player's index when missing. */
  readonly color?: number;
};

/** Which victories count. */
export type VictorySettings = {
  /** Destroy every town centre, every building and unit, or off. */
  readonly conquest: "towns" | "all" | "off";
  readonly domination: boolean;
  readonly relics: boolean;
  readonly monument: boolean;
  /** Seconds a point, relic or monument lead must be held. */
  readonly holdSeconds: number;
};

/** What is played. */
export type GameMode = "skirmish" | "campaign" | "tutorial";

/** All settings of a game. */
export type GameSettings = {
  readonly mode: GameMode;
  readonly mapType: MapType;
  readonly mapSize: MapSize;
  readonly resources: ResourceLevel;
  readonly players: readonly PlayerSetup[];
  readonly victory: VictorySettings;
  /** Campaign mission id, empty otherwise. */
  readonly mission: string;
  /** Start with the whole map uncovered. */
  readonly revealed: boolean;
  /** Morale: units can lose heart and flee (off when missing). */
  readonly morale?: boolean;
  /** Minutes until the best score wins, 0 or missing for no limit. */
  readonly timeLimit?: number;
};

/** The ground of the map. */
export type GameMap = {
  readonly n: number;
  /** Terrain index per tile. */
  readonly terrain: Uint8Array;
  /** Where the players' town centres stood at the start (tile x, y). */
  readonly starts: readonly { readonly x: number; readonly y: number }[];
  /** Tiles where a tree was cut down, 1 per tile, for the stumps. */
  readonly stumps: Uint8Array;
};

/** Progress of a mission's goals. */
export type MissionState = {
  /** Goals reached, by id. */
  readonly done: string[];
  /** Goals failed, by id. */
  readonly failed: string[];
  /** Script events already fired, by id. */
  readonly fired: string[];
};

/** How a game ended. */
export type GameOver = {
  /** Winning team, -1 when nobody won. */
  readonly team: number;
  readonly reason:
    | "conquest"
    | "domination"
    | "relics"
    | "monument"
    | "mission"
    | "failed"
    | "surrender"
    | "score";
  readonly at: number;
};

/** Something that happened in one step, for sounds, messages and effects. */
export type GameEvent =
  | {
      readonly type: "hit";
      readonly x: number;
      readonly y: number;
      readonly kind: "melee" | ProjectileKind | "building";
      readonly owner: number;
    }
  | {
      readonly type: "died";
      readonly kind: UnitKind;
      readonly owner: number;
      readonly x: number;
      readonly y: number;
      readonly fx: number;
      readonly fy: number;
    }
  | {
      readonly type: "destroyed";
      readonly kind: BuildingKind;
      readonly owner: number;
      readonly x: number;
      readonly y: number;
      readonly w: number;
    }
  | {
      readonly type: "built";
      readonly kind: BuildingKind;
      readonly owner: number;
      readonly id: number;
    }
  | {
      readonly type: "trained";
      readonly kind: UnitKind;
      readonly owner: number;
      readonly id: number;
    }
  | {
      readonly type: "researched";
      readonly tech: string;
      readonly owner: number;
    }
  | { readonly type: "age"; readonly age: AgeIndex; readonly owner: number }
  | {
      readonly type: "alarm";
      readonly owner: number;
      readonly x: number;
      readonly y: number;
      readonly town: boolean;
    }
  | {
      readonly type: "refused";
      readonly owner: number;
      readonly reason: Refusal;
    }
  | {
      readonly type: "fire";
      readonly x: number;
      readonly y: number;
      readonly owner: number;
    }
  | { readonly type: "defeated"; readonly owner: number }
  | { readonly type: "left"; readonly owner: number }
  | { readonly type: "back"; readonly owner: number }
  | {
      readonly type: "diplomacy";
      readonly from: number;
      readonly to: number;
      readonly relation: Relation | "trade";
    }
  | {
      readonly type: "mission";
      readonly text: string;
    }
  | { readonly type: "relic"; readonly owner: number }
  | {
      readonly type: "rout";
      readonly owner: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly type: "point"; readonly owner: number; readonly id: number }
  | { readonly type: "chop"; readonly x: number; readonly y: number };

/** A whole game. */
export type Game = {
  /** Save format version. */
  readonly version: number;
  readonly seed: number;
  rng: number;
  /** Fixed steps run so far. */
  tick: number;
  /** Game seconds. */
  time: number;
  readonly settings: GameSettings;
  readonly map: GameMap;
  players: Player[];
  units: Unit[];
  buildings: Building[];
  nodes: ResourceNode[];
  relics: Relic[];
  points: ControlPoint[];
  projectiles: Projectile[];
  nextId: number;
  /** Bumped whenever something that blocks movement appears or goes. */
  navVersion: number;
  /** Market prices in gold per 100 of each resource. */
  prices: Record<Exclude<ResourceKind, "gold">, number>;
  offers: DiplomacyOffer[];
  /** Seconds the victory lead has been held, by kind and team. */
  holds: Record<
    "domination" | "relics" | "monument",
    { team: number; since: number }
  >;
  mission: MissionState;
  over: GameOver | null;
  /** Events of the latest steps, drained by the screen. */
  events: GameEvent[];
};

/** A command any player - human, computer or remote - gives. */
export type Command =
  | {
      readonly type: "move";
      readonly player: number;
      readonly units: readonly number[];
      readonly x: number;
      readonly y: number;
      readonly attack: boolean;
      readonly formation: FormationKind | null;
    }
  | {
      readonly type: "attack";
      readonly player: number;
      readonly units: readonly number[];
      readonly target: number;
    }
  | {
      readonly type: "gather";
      readonly player: number;
      readonly units: readonly number[];
      readonly node: number;
    }
  | {
      readonly type: "place";
      readonly player: number;
      readonly units: readonly number[];
      readonly kind: BuildingKind;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "wall";
      readonly player: number;
      readonly units: readonly number[];
      readonly x0: number;
      readonly y0: number;
      readonly x1: number;
      readonly y1: number;
    }
  | {
      readonly type: "work";
      readonly player: number;
      readonly units: readonly number[];
      readonly building: number;
    }
  | {
      readonly type: "train";
      readonly player: number;
      readonly building: number;
      readonly unit: UnitKind;
    }
  | {
      readonly type: "research";
      readonly player: number;
      readonly building: number;
      readonly tech: string;
    }
  | {
      readonly type: "ageUp";
      readonly player: number;
      readonly building: number;
    }
  | {
      readonly type: "cancel";
      readonly player: number;
      readonly building: number;
      readonly index: number;
    }
  | {
      readonly type: "rally";
      readonly player: number;
      readonly buildings: readonly number[];
      readonly x: number;
      readonly y: number;
      readonly target: number;
    }
  | {
      readonly type: "stop";
      readonly player: number;
      readonly units: readonly number[];
    }
  | {
      readonly type: "stance";
      readonly player: number;
      readonly units: readonly number[];
      readonly stance: Stance;
    }
  | {
      readonly type: "patrol";
      readonly player: number;
      readonly units: readonly number[];
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "retreat";
      readonly player: number;
      readonly units: readonly number[];
    }
  | {
      readonly type: "delete";
      readonly player: number;
      readonly ids: readonly number[];
    }
  | {
      readonly type: "board";
      readonly player: number;
      readonly units: readonly number[];
      readonly carrier: number;
    }
  | {
      readonly type: "unload";
      readonly player: number;
      readonly carrier: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "market";
      readonly player: number;
      readonly action: "buy" | "sell";
      readonly res: Exclude<ResourceKind, "gold">;
    }
  | {
      readonly type: "trade";
      readonly player: number;
      readonly units: readonly number[];
      readonly harbour: number;
    }
  | {
      readonly type: "heal";
      readonly player: number;
      readonly units: readonly number[];
      readonly target: number;
    }
  | {
      readonly type: "pickRelic";
      readonly player: number;
      readonly units: readonly number[];
      readonly relic: number;
    }
  | {
      readonly type: "reseed";
      readonly player: number;
      readonly farm: number;
      readonly auto: boolean;
    }
  | {
      readonly type: "gate";
      readonly player: number;
      readonly gate: number;
      readonly locked: boolean;
    }
  | {
      readonly type: "diplomacy";
      readonly player: number;
      readonly other: number;
      readonly action:
        "war" | "peace" | "ally" | "trade" | "accept" | "decline";
      readonly offer: number;
    }
  | {
      readonly type: "tribute";
      readonly player: number;
      readonly other: number;
      readonly res: ResourceKind;
      readonly amount: number;
    }
  | { readonly type: "surrender"; readonly player: number }
  | { readonly type: "leave"; readonly player: number }
  | { readonly type: "rejoin"; readonly player: number };
