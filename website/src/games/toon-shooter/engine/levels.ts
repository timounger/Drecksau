/**
 * The three missions: where the props stand, who patrols where, what lies
 * around and where the way out is.
 *
 * @module
 * @remarks
 * Each mission is a long strip from the landing point in the south to a gate
 * in the north. The gate is locked; one enemy of the mission carries the key
 * and drops it when he falls. A wall of containers runs across the strip on
 * both sides of the gate, so the gate really is the only way out.
 *
 * Trees are not placed one by one: {@link missionProps} scatters them from
 * the level's seed, away from the path and from everything placed by hand, so
 * the same mission always grows the same forest.
 */
import { hash2 } from "./random";
import { distanceToPath } from "./terrain";
import type {
  EnemyKind,
  EnemyPlacement,
  LevelDefinition,
  PickupKind,
  PickupPlacement,
  PropKind,
  PropPlacement,
  Vec,
} from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- the missions are
   data: positions in metres, turns in degrees, counts */

/** Degrees to radians. */
const DEG = Math.PI / 180;

/** The trees of the kit. */
const TREES: readonly PropKind[] = ["Tree_1", "Tree_2", "Tree_3", "Tree_4"];

/** Every mission, in the order they are played. */
export const LEVELS: readonly LevelDefinition[] = [
  {
    id: "waldpfad",
    name: "Der Waldpfad",
    briefing:
      "Ein Spähtrupp hat sich im Wald eingegraben. Kämpf dich den Pfad hinauf, nimm dem Anführer den Schlüssel ab und öffne das Tor im Norden.",
    halfWidth: 24,
    length: 152,
    hills: 1,
    seed: 3.1,
    palette: {
      grass: "#6fae46",
      grassDark: "#4f8a32",
      path: "#b08a57",
      rim: "#3f7a2a",
      sky: "#9fd3f2",
      fog: "#bfe0ee",
      sun: "#fff1d6",
    },
    start: { x: 0, z: 4 },
    exit: { x: 0, z: 146 },
    path: [
      { x: 0, z: 0 },
      { x: 6, z: 30 },
      { x: -8, z: 60 },
      { x: -4, z: 90 },
      { x: 9, z: 116 },
      { x: 0, z: 146 },
      { x: 0, z: 152 },
    ],
    props: [
      prop("Sign", 3, 7, 200),
      prop("Crate", -3, 9, 10),
      prop("Crate", -3.4, 9.9, 35),
      prop("SackTrench", 2, 24, 0),
      prop("Crate", -4, 32, 0),
      prop("Crate", -3.2, 32.6, 20),
      prop("Barrier_Single", 9, 35, -15),
      prop("Container_Small", -13, 46, 10),
      prop("CardboardBoxes_1", -11, 49, 0),
      prop("Debris_Tires", 4, 46, 30),
      prop("Container_Long", 13, 66, 90),
      prop("SackTrench", 4, 62, 10),
      prop("Crate", 6, 71, 0),
      prop("Crate", 6.8, 71.5, 25),
      prop("Barrier_Single", -2, 68, 0),
      prop("Debris_BrokenCar", -1, 84, 25),
      prop("SackTrench_Small", -9, 92, -10),
      prop("Crate", 6, 97, 0),
      prop("Barrier_Single", -14, 101, 30),
      prop("Container_Small", 15, 111, 0),
      prop("Container_Long", -10, 117, 0),
      prop("SackTrench", 4, 126, 0),
      prop("SackTrench", -5, 131, 180),
      prop("Crate", 11, 124, 0),
      prop("Crate", 11.8, 124.6, 30),
      prop("StreetLight", 3.5, 142, 180),
      prop("StreetLight", -3.5, 142, 180),
      prop("Sign", 4, 143.5, 180),
    ],
    scatterTrees: 110,
    enemies: [
      foe("scout", 4, 27, [-6, 31]),
      foe("scout", -10, 42, [-2, 51]),
      foe("gunner", 8, 57, [9, 71]),
      foe("scout", -14, 73, [-5, 78]),
      foe("gunner", 3, 93, [-10, 97]),
      foe("rifleman", 8, 119, [-4, 122], true),
      foe("gunner", -6, 128, [7, 133]),
    ],
    pickups: [
      item("smg", -3, 48),
      item("health", 7, 64),
      item("ammo", -9, 84),
      item("ammo", 12, 104),
      item("health", -2, 110),
    ],
    barrels: [
      { x: 10.5, z: 59 },
      { x: 11.4, z: 60.1 },
      { x: -12, z: 95 },
      { x: 5, z: 123 },
    ],
    loadout: [],
  },
  {
    id: "schrottplatz",
    name: "Der Schrottplatz",
    briefing:
      "Zwischen Containern und Autowracks hält eine Bande ihr Lager. Die Leute in Schutzanzügen schießen mit Schrot - halte Abstand. Der Schlüssel steckt beim Mann mit dem Sturmgewehr.",
    halfWidth: 26,
    length: 168,
    hills: 0.45,
    seed: 7.4,
    palette: {
      grass: "#a59a64",
      grassDark: "#857c4e",
      path: "#8a7a62",
      rim: "#6d6a3e",
      sky: "#e7c9a0",
      fog: "#e8d2b4",
      sun: "#ffe0b0",
    },
    start: { x: 0, z: 4 },
    exit: { x: 4, z: 162 },
    path: [
      { x: 0, z: 0 },
      { x: -6, z: 28 },
      { x: 8, z: 54 },
      { x: 10, z: 84 },
      { x: -8, z: 110 },
      { x: -4, z: 136 },
      { x: 4, z: 162 },
      { x: 4, z: 168 },
    ],
    props: [
      prop("TrafficCone", 2, 8, 0),
      prop("TrafficCone", -2, 8, 0),
      prop("Debris_BrokenCar", 7, 18, 80),
      prop("Debris_Tires", -10, 20, 0),
      prop("Container_Long", -14, 32, 70),
      prop("Container_Small", 4, 34, 15),
      prop("Pallet", 1, 30, 20),
      prop("TrashContainer", -2, 44, 0),
      prop("Debris_BrokenCar", 16, 48, -20),
      prop("Container_Long", -4, 58, 0),
      prop("Container_Long", -4, 60.2, 0),
      prop("Debris_Tires", 13, 60, 60),
      prop("Crate", 3, 66, 0),
      prop("Crate", 3.8, 66.4, 20),
      prop("CardboardBoxes_1", 2.4, 67.2, 0),
      prop("Container_Small", 17, 74, 45),
      prop("Barrier_Single", 6, 78, 0),
      prop("Debris_BrokenCar", -7, 82, 10),
      prop("TrashContainer", 14, 92, 90),
      prop("SackTrench", 6, 96, 0),
      prop("Container_Long", -16, 100, 90),
      prop("Pallet", -4, 102, 0),
      prop("Container_Small", 0, 112, 0),
      prop("Debris_Tires", -14, 118, 20),
      prop("Debris_BrokenCar", 10, 122, 100),
      prop("Barrier_Single", -6, 126, 0),
      prop("Barrier_Single", -2, 126, 0),
      prop("Container_Long", 14, 138, 0),
      prop("SackTrench", -6, 146, 0),
      prop("SackTrench", 10, 150, 0),
      prop("Crate", -12, 150, 0),
      prop("StreetLight", 7.5, 158, 180),
      prop("StreetLight", 0.5, 158, 180),
    ],
    scatterTrees: 45,
    enemies: [
      foe("scout", 2, 30, [-8, 26]),
      foe("gunner", -8, 46, [6, 44]),
      foe("hazmat", 8, 56, [12, 64]),
      foe("scout", -10, 66, [-12, 76]),
      foe("gunner", 12, 86, [4, 90]),
      foe("hazmat", -6, 96, [-10, 104]),
      foe("rifleman", 2, 106, [-6, 114]),
      foe("gunner", 12, 128, [2, 132]),
      foe("rifleman", -4, 142, [6, 144], true),
      foe("hazmat", 8, 154, [-2, 156]),
    ],
    pickups: [
      item("shotgun", -2, 24),
      item("ammo", 10, 42),
      item("health", -12, 58),
      item("rifle", 4, 74),
      item("ammo", -10, 90),
      item("health", 14, 110),
      item("ammo", -10, 132),
      item("health", 2, 140),
    ],
    barrels: [
      { x: 5, z: 38 },
      { x: -1, z: 56 },
      { x: -0.2, z: 56.9 },
      { x: 9, z: 94 },
      { x: -12, z: 106 },
      { x: 1, z: 114.5 },
      { x: 16, z: 136 },
      { x: -8, z: 148 },
    ],
    loadout: ["smg"],
  },
  {
    id: "chemiewerk",
    name: "Das Chemiewerk",
    briefing:
      "Im alten Chemiewerk lagern Fässer voller Treibstoff - und ein schwer bewaffneter Trupp mit Raketenwerfern. Nutze die Fässer gegen sie, hol dir den Schlüssel und entkomme durchs Werkstor.",
    halfWidth: 28,
    length: 178,
    hills: 0.25,
    seed: 11.9,
    palette: {
      grass: "#8f9c86",
      grassDark: "#6f7d68",
      path: "#9a9a92",
      rim: "#55684f",
      sky: "#b9c8cf",
      fog: "#c8d3d6",
      sun: "#f3f0e6",
    },
    start: { x: 0, z: 4 },
    exit: { x: -2, z: 172 },
    path: [
      { x: 0, z: 0 },
      { x: 4, z: 30 },
      { x: -10, z: 58 },
      { x: 0, z: 86 },
      { x: 12, z: 112 },
      { x: 0, z: 140 },
      { x: -2, z: 172 },
      { x: -2, z: 178 },
    ],
    props: [
      prop("Sign", -3, 8, 160),
      prop("Barrier_Single", 3, 18, 0),
      prop("Barrier_Single", -5, 20, 10),
      prop("WaterTank_Platform", 14, 26, 0),
      prop("Structure_1", -14, 34, 90),
      prop("GasTank", 8, 38, 0),
      prop("GasTank", 9.2, 38.8, 0),
      prop("Container_Long", 2, 46, 20),
      prop("SackTrench", -8, 52, 0),
      prop("Tank", 12, 58, 200),
      prop("Barrier_Large", -2, 66, 0),
      prop("WaterTank_Platform", -16, 70, 90),
      prop("Container_Small", 8, 74, 0),
      prop("Container_Small", 8, 76.2, 0),
      prop("Structure_1", 16, 90, -90),
      prop("SackTrench_Small", -4, 92, 0),
      prop("GasTank", -12, 96, 0),
      prop("Barrier_Single", 4, 100, 0),
      prop("Container_Long", -10, 110, 90),
      prop("Crate", 6, 114, 0),
      prop("Crate", 6.8, 114.6, 20),
      prop("WaterTank_Platform", 20, 120, 0),
      prop("Barrier_Large", 4, 126, 0),
      prop("SackTrench", -8, 132, 0),
      prop("Tank", -16, 140, 60),
      prop("Container_Small", 12, 146, 30),
      prop("SackTrench", 4, 156, 0),
      prop("SackTrench", -10, 158, 0),
      prop("GasTank", 12, 160, 0),
      prop("StreetLight", 1.5, 168, 180),
      prop("StreetLight", -5.5, 168, 180),
      prop("Sign", 2, 169.5, 180),
    ],
    scatterTrees: 55,
    enemies: [
      foe("scout", 2, 26, [-6, 24]),
      foe("gunner", -6, 42, [6, 48]),
      foe("hazmat", -12, 56, [-4, 60]),
      foe("heavy", 6, 64, [10, 70]),
      foe("rifleman", -10, 78, [-2, 80]),
      foe("gunner", 10, 86, [4, 96]),
      foe("hazmat", -4, 104, [4, 106]),
      foe("heavy", 14, 116, [8, 124]),
      foe("rifleman", -6, 124, [-12, 128]),
      foe("hazmat", 8, 136, [0, 140]),
      foe("gunner", -12, 146, [-4, 150]),
      foe("heavy", 2, 152, [-6, 154], true),
      foe("rifleman", 10, 164, [-2, 164]),
    ],
    pickups: [
      item("rifle", -2, 22),
      item("ammo", 10, 44),
      item("health", -14, 62),
      item("sniper", 2, 72),
      item("ammo", -8, 100),
      item("health", 10, 104),
      item("rocket", -2, 118),
      item("ammo", 14, 132),
      item("health", -4, 144),
      item("ammo", 6, 160),
    ],
    barrels: [
      { x: 7, z: 36 },
      { x: 3.5, z: 44 },
      { x: -7, z: 54 },
      { x: -6, z: 55 },
      { x: 4, z: 62 },
      { x: 7, z: 72.5 },
      { x: -2, z: 90 },
      { x: -11, z: 98 },
      { x: 2, z: 116 },
      { x: 6, z: 124 },
      { x: -9, z: 144 },
      { x: 2, z: 150 },
      { x: 11, z: 158 },
    ],
    loadout: ["smg", "shotgun"],
  },
];

/** How far the gate's own gap reaches either side of its middle. */
const GATE_GAP = 2.4;

/** How far from the path scattered trees keep. */
const TREE_PATH_GAP = 5.5;

/** How far scattered trees keep from anything placed by hand. */
const TREE_PROP_GAP = 4.5;

/** How far beyond the strip trees still grow, on the slopes. */
const TREE_RIM = 12;

/**
 * Every prop of a mission: the hand-placed ones, the wall across the strip at
 * the gate, and the scattered trees.
 *
 * @param level - the mission
 * @returns the props, in a fixed order
 */
export function missionProps(level: LevelDefinition): PropPlacement[] {
  const props: PropPlacement[] = [...level.props, ...gateWall(level)];
  const placed = props.length;
  let tries = 0;
  let grown = 0;
  const limit = level.scatterTrees * 8;
  while (grown < level.scatterTrees && tries < limit) {
    tries++;
    const u = hash2(level.seed * 13 + tries, tries * 0.37);
    const v = hash2(tries * 1.91, level.seed + tries * 0.11);
    const x = (u * 2 - 1) * (level.halfWidth + TREE_RIM);
    const z = -TREE_RIM / 2 + v * (level.length + TREE_RIM);
    if (treeFits(level, props, placed, x, z)) {
      const kind = TREES[Math.floor(hash2(x, z) * TREES.length)];
      props.push(prop(kind, x, z, hash2(z, x) * 360, 0.8 + hash2(x, x) * 0.5));
      grown++;
    }
  }
  return props;
}

/** Whether a scattered tree may grow at a point. */
function treeFits(
  level: LevelDefinition,
  props: readonly PropPlacement[],
  placed: number,
  x: number,
  z: number,
): boolean {
  let fits =
    distanceToPath(level.path, x, z) > TREE_PATH_GAP &&
    Math.hypot(x - level.start.x, z - level.start.z) > TREE_PATH_GAP * 2 &&
    Math.abs(z - level.exit.z) > TREE_PATH_GAP;
  for (let i = 0; i < props.length && fits; i++) {
    const other = props[i];
    const gap = i < placed ? TREE_PROP_GAP : TREE_PROP_GAP * 0.6;
    fits = Math.hypot(other.x - x, other.z - z) > gap;
  }
  for (const enemy of level.enemies) {
    fits = fits && Math.hypot(enemy.x - x, enemy.z - z) > TREE_PROP_GAP;
  }
  return fits;
}

/** The containers across the strip on both sides of the gate. */
function gateWall(level: LevelDefinition): PropPlacement[] {
  const wall: PropPlacement[] = [];
  const width = 4.3;
  const reach = level.halfWidth + 6;
  for (let x = level.exit.x - GATE_GAP - width / 2; x > -reach; x -= width) {
    wall.push(prop("Container_Long", x, level.exit.z, 0));
  }
  for (let x = level.exit.x + GATE_GAP + width / 2; x < reach; x += width) {
    wall.push(prop("Container_Long", x, level.exit.z, 0));
  }
  return wall;
}

/** One hand-placed prop, turned in degrees. */
function prop(
  kind: PropKind,
  x: number,
  z: number,
  degrees: number,
  scale = 1,
): PropPlacement {
  return { kind, x, z, turn: degrees * DEG, scale };
}

/** One enemy that walks between where it stands and one more point. */
function foe(
  kind: EnemyKind,
  x: number,
  z: number,
  to: readonly [number, number],
  carriesKey = false,
): EnemyPlacement {
  const patrol: Vec[] = [
    { x, z },
    { x: to[0], z: to[1] },
  ];
  return { kind, x, z, patrol, carriesKey };
}

/** One thing lying on the ground. */
function item(kind: PickupKind, x: number, z: number): PickupPlacement {
  return { kind, x, z };
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
