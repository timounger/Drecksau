/**
 * The shapes ToonShooter's engine works with: the mission, the soldier, the
 * enemies, what flies and what lies around, and what one frame of input says.
 *
 * @module
 * @remarks
 * The engine plays on the ground plane: x runs east, z runs north along the
 * mission, and heights only come from the terrain. Shots, sight lines and
 * collisions are worked out in those two dimensions, which keeps them cheap
 * and exactly repeatable; the 3D view only draws what the engine decided.
 *
 * The state is changed in place every step. A shooter steps sixty times a
 * second with a dozen actors and a few hundred particles' worth of events,
 * and making a fresh state each time would mean allocating in the hottest
 * path of the game.
 */

/** How hard the mission is. */
export type Difficulty = "easy" | "normal" | "hard";

/** The weapons, in the order of their number keys. */
export type WeaponId =
  "pistol" | "smg" | "shotgun" | "rifle" | "sniper" | "rocket";

/** The kinds of enemy. */
export type EnemyKind = "scout" | "gunner" | "rifleman" | "hazmat" | "heavy";

/** Which character model an enemy wears. */
export type EnemyLook = "enemy" | "hazmat";

/** The static props of the kit a level can place. */
export type PropKind =
  | "Tree_1"
  | "Tree_2"
  | "Tree_3"
  | "Tree_4"
  | "Crate"
  | "Barrier_Single"
  | "Barrier_Large"
  | "SackTrench"
  | "SackTrench_Small"
  | "Container_Small"
  | "Container_Long"
  | "Fence"
  | "Fence_Long"
  | "Debris_BrokenCar"
  | "Debris_Tires"
  | "Pallet"
  | "TrafficCone"
  | "StreetLight"
  | "Tank"
  | "WaterTank_Platform"
  | "CardboardBoxes_1"
  | "Sign"
  | "GasTank"
  | "Structure_1"
  | "TrashContainer";

/** What can be picked up. */
export type PickupKind = "health" | "ammo" | "key" | WeaponId;

/** A point or a direction on the ground plane. */
export type Vec = { x: number; z: number };

/** One collider on the ground: a turned box or a circle. */
export type Collider = {
  readonly shape: "box" | "circle";
  readonly x: number;
  readonly z: number;
  /** Half width along the box's own x, or the circle's radius. */
  readonly hx: number;
  /** Half depth along the box's own z; unused for a circle. */
  readonly hz: number;
  /** Cosine of the box's turn. */
  readonly cos: number;
  /** Sine of the box's turn. */
  readonly sin: number;
  /** Whether it stops bullets, or only feet. */
  readonly blocksShots: boolean;
  /** Whether it is switched on - the gate's is switched off once it opens. */
  active: boolean;
};

/** One prop as a level places it. */
export type PropPlacement = {
  readonly kind: PropKind;
  readonly x: number;
  readonly z: number;
  /** Turn about the vertical, radians. */
  readonly turn: number;
  /** Size factor, 1 for the kit's own size. */
  readonly scale: number;
};

/** One enemy as a level places it. */
export type EnemyPlacement = {
  readonly kind: EnemyKind;
  readonly x: number;
  readonly z: number;
  /** The points it walks between before it notices anything. */
  readonly patrol: readonly Vec[];
  /** Whether it carries the key to the exit. */
  readonly carriesKey: boolean;
};

/** One thing lying on the ground at the start. */
export type PickupPlacement = {
  readonly kind: PickupKind;
  readonly x: number;
  readonly z: number;
};

/** The colours of a level's ground and sky. */
export type Palette = {
  readonly grass: string;
  readonly grassDark: string;
  readonly path: string;
  readonly rim: string;
  readonly sky: string;
  readonly fog: string;
  readonly sun: string;
};

/** One mission. */
export type LevelDefinition = {
  readonly id: string;
  /** Shown name, German. */
  readonly name: string;
  /** A sentence or two of briefing, German. */
  readonly briefing: string;
  /** Half the width of the playable strip. */
  readonly halfWidth: number;
  /** Length of the strip; it runs from z = 0 to z = length. */
  readonly length: number;
  /** How much the ground rolls. */
  readonly hills: number;
  /** A number that turns the hills and the scattered trees differently. */
  readonly seed: number;
  readonly palette: Palette;
  readonly start: Vec;
  /** The exit gate's middle; the way out lies just behind it. */
  readonly exit: Vec;
  /** The trodden way from start to exit, drawn on the ground. */
  readonly path: readonly Vec[];
  readonly props: readonly PropPlacement[];
  /** How many trees are scattered off the path. */
  readonly scatterTrees: number;
  readonly enemies: readonly EnemyPlacement[];
  readonly pickups: readonly PickupPlacement[];
  readonly barrels: readonly Vec[];
  /** The weapons the soldier starts with, besides the pistol. */
  readonly loadout: readonly WeaponId[];
};

/** What an actor is doing, for the animation the view picks. */
export type Pose =
  | "idle"
  | "walk"
  | "run"
  | "aim"
  | "walkShoot"
  | "runShoot"
  | "duck"
  | "hit"
  | "jump"
  | "dead"
  | "cheer";

/** One weapon's load in the soldier's hands. */
export type WeaponLoad = {
  owned: boolean;
  /** Rounds in the magazine. */
  mag: number;
  /** Rounds carried besides. */
  reserve: number;
};

/** The player's soldier. */
export type Player = {
  x: number;
  z: number;
  /** Height of a jump above the ground. */
  hop: number;
  /** Upward speed of a jump. */
  hopSpeed: number;
  /** Facing, radians; zero looks along +z. */
  yaw: number;
  hp: number;
  weapon: WeaponId;
  /** The weapon held before the last switch. */
  previous: WeaponId;
  readonly loads: Record<WeaponId, WeaponLoad>;
  /** Seconds until the next shot may leave. */
  cooldown: number;
  /** Seconds of reloading left, 0 when not reloading. */
  reloading: number;
  /** Whether the trigger was held last step, for single-shot weapons. */
  triggerWas: boolean;
  /** Seconds since the last shot, for the pose. */
  sinceShot: number;
  /** Seconds since the last hit taken, for the view's flash. */
  sinceHurt: number;
  /** Seconds the hit pose still shows. */
  stagger: number;
  hasKey: boolean;
  moving: boolean;
  running: boolean;
  pose: Pose;
  /** Seconds since the soldier fell, once dead. */
  deadFor: number;
};

/** What an enemy is up to. */
export type Mind = "patrol" | "search" | "fight" | "cover" | "dead";

/** One enemy. */
export type Enemy = {
  readonly index: number;
  readonly kind: EnemyKind;
  readonly look: EnemyLook;
  readonly weapon: WeaponId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  readonly maxHp: number;
  mind: Mind;
  readonly patrol: readonly Vec[];
  /** Which patrol point it walks to. */
  patrolAt: number;
  /** Seconds it still waits at a patrol point or in cover. */
  wait: number;
  /** Where the player was last seen or heard. */
  readonly last: Vec;
  /** Whether it can see the player this step. */
  sees: boolean;
  /** Seconds the player has been in sight; it fires once this passes its reaction. */
  spotted: number;
  /** Seconds since it last saw the player. */
  lostFor: number;
  cooldown: number;
  /** Shots left in the current burst. */
  burst: number;
  /** Rounds left before it has to reload. */
  mag: number;
  reloading: number;
  /** The spot it runs to for cover. */
  readonly cover: Vec;
  /** Seconds until it may look for cover again. */
  coverRest: number;
  /** Which way it sidesteps while fighting, -1 or 1. */
  strafe: number;
  /** Seconds until it changes its sidestep. */
  strafeFor: number;
  /** A turn added to its way while it walks around something, radians. */
  detour: number;
  /** Seconds the detour still lasts. */
  detourFor: number;
  /** Seconds it has made little headway, to notice being stuck. */
  stuck: number;
  stagger: number;
  /** Set by a hit: it should think about cover. */
  wantsCover: boolean;
  /** Whether it has called out for help since it last calmed down. */
  calledOut: boolean;
  sinceShot: number;
  moving: boolean;
  running: boolean;
  pose: Pose;
  carriesKey: boolean;
  /** Seconds since it fell, once dead. */
  deadFor: number;
};

/** A rocket in flight. */
export type Rocket = {
  active: boolean;
  x: number;
  z: number;
  /** Height above the ground at launch, kept for the view. */
  y: number;
  dx: number;
  dz: number;
  /** Seconds left before it bursts by itself. */
  life: number;
  /** -1 for the player, else the enemy's index. */
  owner: number;
};

/** An exploding barrel. */
export type Barrel = {
  readonly x: number;
  readonly z: number;
  hp: number;
  /** Whether it has gone up. */
  burst: boolean;
  /** Seconds until it goes up, once set off by a blast; -1 when not lit. */
  fuse: number;
  readonly collider: Collider;
};

/** Something lying on the ground. */
export type Pickup = {
  kind: PickupKind;
  x: number;
  z: number;
  active: boolean;
};

/** Kinds of event a step reports to the view and the sound. */
export type EventType =
  | "shot"
  | "impact"
  | "explosion"
  | "pickup"
  | "hurt"
  | "enemyHit"
  | "enemyDown"
  | "reload"
  | "empty"
  | "switch"
  | "gateOpen"
  | "alert"
  | "keyDrop"
  | "won"
  | "lost";

/** One event; a pool of these is reused step after step. */
export type GameEvent = {
  type: EventType;
  /** Where it happened, or where a shot started. */
  x: number;
  z: number;
  /** Where a shot ended. */
  toX: number;
  toZ: number;
  /** -1 for the player, else the enemy's index; for pickups the kind's index. */
  who: number;
  weapon: WeaponId;
  /** What a shot hit: 0 nothing, 1 a wall, 2 an actor, 3 a barrel. */
  hit: number;
  /** False for the further pellets of one shot, which make no sound. */
  first: boolean;
};

/** Where the mission stands. */
export type Phase = "playing" | "won" | "lost";

/** The whole game. */
export type GameState = {
  readonly level: LevelDefinition;
  readonly levelIndex: number;
  readonly difficulty: Difficulty;
  /** The random generator's state. */
  seed: number;
  phase: Phase;
  /** Seconds played. */
  time: number;
  readonly player: Player;
  readonly enemies: Enemy[];
  /** Every prop standing in the mission, scattered trees and walls included. */
  readonly props: readonly PropPlacement[];
  readonly colliders: Collider[];
  /** The gate's collider, switched off when it opens. */
  readonly gate: Collider;
  gateOpen: boolean;
  /** Seconds since the gate opened, for the view. */
  gateOpenFor: number;
  readonly rockets: Rocket[];
  readonly barrels: Barrel[];
  readonly pickups: Pickup[];
  readonly events: GameEvent[];
  /** How many of {@link GameState.events} are this step's. */
  eventCount: number;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  /** Seconds since the mission ended, once it has. */
  overFor: number;
};

/** One step's worth of input, as the hook gathers it. */
export type InputFrame = {
  /** Sideways, -1 left to 1 right. */
  moveX: number;
  /** Forwards, -1 back to 1 ahead. */
  moveZ: number;
  /** Where the camera looks, radians. */
  yaw: number;
  fire: boolean;
  reload: boolean;
  sprint: boolean;
  jump: boolean;
  /** A weapon asked for by number, or null. */
  select: WeaponId | null;
  /** Step through the weapons: -1, 0 or 1. */
  cycle: number;
  /** Switch back to the weapon held before. */
  swap: boolean;
};
