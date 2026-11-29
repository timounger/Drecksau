/**
 * Low-poly models built in code: every unit, building, tree, rock and
 * prop, with a colour per vertex and a team mask that the shader turns
 * into the owner's colour. No external assets.
 *
 * @module
 * @remarks
 * Each model is many simple shapes merged into one geometry, so all units
 * or buildings of a kind draw with a single instanced call. Units come in
 * two parts - the body and the arm with its weapon or tool - so the arm
 * can swing on its own while the body walks, works or fights. Models face
 * +z; heights are in tiles.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CivInfo } from "@/games/dawn-of-kingdoms/engine/config/civs";
import type {
  BuildingKind,
  NodeKind,
  UnitKind,
} from "@/games/dawn-of-kingdoms/engine/types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- model geometry:
   sizes, offsets and colours of the procedural low-poly models */

/** Colours used across the models. */
export const C = {
  skin: 0xe2b48c,
  tunic: 0x8a6b45,
  cloth: 0x6c5a3f,
  leather: 0x6b4a2e,
  wood: 0x7a5533,
  woodDark: 0x4e3622,
  plank: 0xb48a5a,
  iron: 0x9aa0a6,
  ironDark: 0x5c6167,
  gold: 0xd8b14a,
  stone: 0x9a968c,
  stoneDark: 0x6e6b64,
  thatch: 0xc8a35a,
  plaster: 0xe6dcc3,
  horse: 0x6e4a2e,
  horseLight: 0xb99a72,
  camel: 0xc9a46a,
  leaf: 0x4f7f32,
  leafDark: 0x355e24,
  pine: 0x2f5a35,
  trunk: 0x5a3d26,
  berry: 0xb02f45,
  soil: 0x6d5236,
  crop: 0xc7b04c,
  water: 0x3c7aa0,
  sail: 0xeee4cc,
  rope: 0x3b3128,
  black: 0x2a2a2a,
  white: 0xf4f2ec,
  deer: 0x9c6b3e,
  wolf: 0x77736c,
  snow: 0xf2f5f7,
  palm: 0x5f8f3a,
} as const;

/** How much of the owner's colour a roof takes (the rest is the civilisation's). */
const ROOF_TEAM = 0.45;

/** Builds one model from simple parts. */
export class ModelBuilder {
  /** The parts so far. */
  private readonly parts: THREE.BufferGeometry[] = [];

  /**
   * Adds a box.
   *
   * @param w - width (x)
   * @param h - height (y)
   * @param d - depth (z)
   * @param x - centre x
   * @param y - bottom y
   * @param z - centre z
   * @param color - colour
   * @param team - 1 to take the owner's colour
   * @param rotY - turn about the vertical
   * @returns this
   */
  box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    team = 0,
    rotY = 0,
  ): this {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.rotateY(rotY);
    geometry.translate(x, y + h / 2, z);
    return this.add(geometry, color, team);
  }

  /**
   * Adds a tilted box (for limbs, weapons and beams).
   *
   * @param w - width
   * @param h - length along y before tilting
   * @param d - depth
   * @param x - base x
   * @param y - base y
   * @param z - base z
   * @param rotX - tilt about x
   * @param rotZ - tilt about z
   * @param color - colour
   * @param team - 1 for the owner's colour
   * @returns this
   */
  beam(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotX: number,
    rotZ: number,
    color: number,
    team = 0,
  ): this {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.translate(0, h / 2, 0);
    geometry.rotateX(rotX);
    geometry.rotateZ(rotZ);
    geometry.translate(x, y, z);
    return this.add(geometry, color, team);
  }

  /**
   * Adds a cylinder or cone.
   *
   * @param top - top radius
   * @param bottom - bottom radius
   * @param h - height
   * @param x - centre x
   * @param y - bottom y
   * @param z - centre z
   * @param color - colour
   * @param sides - segments around
   * @param team - 1 for the owner's colour
   * @returns this
   */
  cylinder(
    top: number,
    bottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    color: number,
    sides = 8,
    team = 0,
  ): this {
    const geometry = new THREE.CylinderGeometry(top, bottom, h, sides);
    geometry.translate(x, y + h / 2, z);
    return this.add(geometry, color, team);
  }

  /**
   * Adds a ball.
   *
   * @param r - radius
   * @param x - centre x
   * @param y - centre y
   * @param z - centre z
   * @param color - colour
   * @param detail - subdivision
   * @param sy - squash in y
   * @returns this
   */
  ball(
    r: number,
    x: number,
    y: number,
    z: number,
    color: number,
    detail = 1,
    sy = 1,
  ): this {
    const geometry = new THREE.IcosahedronGeometry(r, detail);
    geometry.scale(1, sy, 1);
    geometry.translate(x, y, z);
    return this.add(geometry, color, 0);
  }

  /**
   * Adds a gabled roof, ridge along x.
   *
   * @param w - length along x
   * @param h - height
   * @param d - depth
   * @param x - centre x
   * @param y - eaves height
   * @param z - centre z
   * @param color - colour
   * @param team - 1 for the owner's colour
   * @returns this
   */
  roof(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    team = 0,
  ): this {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: w,
      bevelEnabled: false,
    });
    geometry.translate(0, 0, -w / 2);
    geometry.rotateY(Math.PI / 2);
    geometry.translate(x, y, z);
    return this.add(geometry, color, team);
  }

  /**
   * Adds a pyramid roof (square base).
   *
   * @param w - base width
   * @param h - height
   * @param x - centre x
   * @param y - base y
   * @param z - centre z
   * @param color - colour
   * @param team - 1 for the owner's colour
   * @returns this
   */
  spire(
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    color: number,
    team = 0,
  ): this {
    const geometry = new THREE.ConeGeometry(w * Math.SQRT1_2, h, 4);
    geometry.rotateY(Math.PI / 4);
    geometry.translate(x, y + h / 2, z);
    return this.add(geometry, color, team);
  }

  /**
   * Adds a part with its colour and team mask.
   *
   * @param geometry - the part
   * @param color - colour
   * @param team - team mask
   * @returns this
   */
  private add(
    geometry: THREE.BufferGeometry,
    color: number,
    team: number,
  ): this {
    const plain = geometry.index !== null ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) {
      geometry.dispose();
    }
    plain.deleteAttribute("uv");
    const count = plain.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tint = new THREE.Color(color);
    const teams = new Float32Array(count).fill(team);
    for (let i = 0; i < count; i += 1) {
      colors[i * 3] = tint.r;
      colors[i * 3 + 1] = tint.g;
      colors[i * 3 + 2] = tint.b;
    }
    plain.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    plain.setAttribute("team", new THREE.BufferAttribute(teams, 1));
    this.parts.push(plain);
    return this;
  }

  /**
   * Merges the parts into one geometry.
   *
   * @returns the model geometry
   */
  build(): THREE.BufferGeometry {
    const merged =
      this.parts.length > 0
        ? mergeGeometries(this.parts, false)
        : new THREE.BufferGeometry();
    for (const part of this.parts) {
      part.dispose();
    }
    merged.computeBoundingSphere();
    return merged;
  }
}

/** A unit model: the body and the arm that swings. */
export type UnitModel = {
  readonly body: THREE.BufferGeometry;
  readonly arm: THREE.BufferGeometry;
  /** Where the arm hangs from, relative to the unit's feet. */
  readonly shoulder: THREE.Vector3;
};

/** Which look a unit kind has. */
type Look = {
  readonly mount: "none" | "horse" | "camel";
  readonly weapon:
    | "sword"
    | "spear"
    | "pike"
    | "bow"
    | "crossbow"
    | "axe"
    | "staff"
    | "tool"
    | "lance"
    | "none";
  readonly armour: number;
  readonly shield: boolean;
};

/** Looks of the people on foot and on horse. */
const LOOKS: Partial<Record<UnitKind, Look>> = {
  villager: { mount: "none", weapon: "tool", armour: 0, shield: false },
  militia: { mount: "none", weapon: "sword", armour: 0, shield: false },
  swordsman: { mount: "none", weapon: "sword", armour: 1, shield: true },
  heavyInfantry: { mount: "none", weapon: "sword", armour: 2, shield: true },
  spearman: { mount: "none", weapon: "spear", armour: 0, shield: false },
  pikeman: { mount: "none", weapon: "pike", armour: 1, shield: false },
  archer: { mount: "none", weapon: "bow", armour: 0, shield: false },
  crossbowman: { mount: "none", weapon: "crossbow", armour: 1, shield: false },
  eliteArcher: { mount: "none", weapon: "bow", armour: 2, shield: false },
  scout: { mount: "horse", weapon: "sword", armour: 0, shield: false },
  lightCavalry: { mount: "horse", weapon: "sword", armour: 1, shield: false },
  eliteCavalry: { mount: "horse", weapon: "sword", armour: 2, shield: true },
  knight: { mount: "horse", weapon: "lance", armour: 2, shield: true },
  heavyCavalry: { mount: "horse", weapon: "lance", armour: 3, shield: true },
  monk: { mount: "none", weapon: "staff", armour: 0, shield: false },
  stormAxe: { mount: "none", weapon: "axe", armour: 1, shield: false },
  steppeRider: { mount: "horse", weapon: "bow", armour: 1, shield: false },
  duneRider: { mount: "camel", weapon: "sword", armour: 1, shield: false },
  bannerKnight: { mount: "horse", weapon: "lance", armour: 3, shield: true },
};

/**
 * Builds the model of a unit kind.
 *
 * @param kind - the unit kind
 * @returns body and arm
 */
export function unitModel(kind: UnitKind): UnitModel {
  const look = LOOKS[kind];
  let model: UnitModel;
  if (look !== undefined) {
    model = personModel(kind, look);
  } else {
    switch (kind) {
      case "deer":
      case "wolf":
        model = animalModel(kind);
        break;
      case "ram":
      case "catapult":
      case "trebuchet":
      case "siegeTower":
      case "ballista":
        model = siegeModel(kind);
        break;
      default:
        model = shipModel(kind);
    }
  }
  return model;
}

/**
 * A person, maybe mounted.
 *
 * @param kind - the unit kind
 * @param look - how it looks
 * @returns body and arm
 */
function personModel(kind: UnitKind, look: Look): UnitModel {
  const body = new ModelBuilder();
  const arm = new ModelBuilder();
  const mounted = look.mount !== "none";
  const seat = mounted ? 0.42 : 0;
  if (mounted) {
    const hide =
      look.mount === "camel"
        ? C.camel
        : kind === "knight" || kind === "heavyCavalry"
          ? C.horse
          : C.horseLight;
    const hump = look.mount === "camel";
    body.box(0.26, 0.24, 0.62, 0, 0.26, 0, hide);
    for (const [lx, lz] of [
      [-0.09, 0.22],
      [0.09, 0.22],
      [-0.09, -0.22],
      [0.09, -0.22],
    ]) {
      body.box(0.07, 0.28, 0.07, lx, 0, lz, hide);
    }
    body.beam(0.13, 0.32, 0.14, 0, 0.42, 0.28, 0.75, 0, hide);
    body.box(0.12, 0.13, 0.2, 0, 0.62, 0.48, hide);
    if (hump) {
      body.ball(0.12, 0, 0.52, -0.05, hide, 0, 1.2);
    }
    if (look.armour >= 2) {
      body.box(0.3, 0.14, 0.5, 0, 0.3, 0, C.cloth, 1);
    } else {
      body.box(0.28, 0.04, 0.24, 0, 0.5, 0, C.cloth, 1);
    }
  }
  const legs = mounted ? 0 : 0.36;
  if (!mounted) {
    body.box(0.08, legs, 0.09, -0.06, 0, 0, C.leather);
    body.box(0.08, legs, 0.09, 0.06, 0, 0, C.leather);
  }
  const torso = seat + legs;
  const coat =
    kind === "monk" ? 0x6b4b2e : kind === "villager" ? C.tunic : C.cloth;
  body.box(0.24, 0.3, 0.15, 0, torso, 0, coat, 1);
  if (kind === "monk") {
    body.cylinder(0.12, 0.17, 0.4, 0, torso - 0.32 + seat, 0, coat, 6);
  }
  if (look.armour >= 1) {
    body.box(0.26, 0.18, 0.17, 0, torso + 0.12, 0, C.iron);
  }
  body.box(
    0.07,
    0.24,
    0.07,
    -0.15,
    torso + 0.05,
    0,
    look.armour >= 1 ? C.iron : coat,
    1,
  );
  body.ball(0.09, 0, torso + 0.4, 0, C.skin, 1);
  if (look.armour >= 1 || kind === "militia") {
    body.cylinder(
      0.07,
      0.1,
      0.09,
      0,
      torso + 0.42,
      0,
      look.armour >= 2 ? C.iron : C.ironDark,
      8,
    );
  } else if (kind === "villager") {
    body.cylinder(0.04, 0.12, 0.06, 0, torso + 0.46, 0, C.thatch, 8);
  } else if (kind === "monk") {
    body.ball(0.1, 0, torso + 0.42, -0.02, coat, 1);
  }
  if (look.shield) {
    body.box(0.04, 0.26, 0.2, -0.17, torso + 0.02, 0.04, C.wood, 1);
  }
  const shoulder = new THREE.Vector3(0.15, torso + 0.27, 0);
  // The arm hangs down from the shoulder and holds its weapon forward.
  arm.box(0.07, 0.24, 0.07, 0, -0.24, 0, look.armour >= 1 ? C.iron : coat);
  switch (look.weapon) {
    case "sword":
      arm.box(0.03, 0.04, 0.32, 0, -0.26, 0.16, C.iron);
      arm.box(0.1, 0.03, 0.03, 0, -0.26, 0.02, C.gold);
      break;
    case "axe":
      arm.box(0.03, 0.03, 0.36, 0, -0.26, 0.14, C.wood);
      arm.box(0.03, 0.12, 0.08, 0, -0.32, 0.3, C.iron);
      break;
    case "spear":
      arm.box(0.025, 0.025, 0.9, 0, -0.24, 0.2, C.wood);
      arm.box(0.04, 0.04, 0.1, 0, -0.24, 0.68, C.iron);
      break;
    case "pike":
      arm.box(0.025, 0.025, 1.3, 0, -0.24, 0.3, C.wood);
      arm.box(0.04, 0.04, 0.12, 0, -0.24, 0.98, C.iron);
      break;
    case "lance":
      arm.box(0.035, 0.035, 1.2, 0, -0.22, 0.35, C.plank);
      arm.box(0.06, 0.12, 0.004, 0, -0.18, 0.75, C.white, 1);
      break;
    case "bow":
      arm.box(0.025, 0.5, 0.03, 0, -0.44, 0.1, C.wood);
      break;
    case "crossbow":
      arm.box(0.04, 0.04, 0.3, 0, -0.26, 0.12, C.wood);
      arm.box(0.3, 0.03, 0.03, 0, -0.26, 0.24, C.ironDark);
      break;
    case "staff":
      arm.box(0.03, 0.7, 0.03, 0, -0.6, 0.06, C.wood);
      break;
    case "tool":
      arm.box(0.025, 0.025, 0.3, 0, -0.26, 0.12, C.wood);
      arm.box(0.03, 0.08, 0.06, 0, -0.28, 0.26, C.ironDark);
      break;
    case "none":
      break;
  }
  return { body: body.build(), arm: arm.build(), shoulder };
}

/**
 * Deer and wolves.
 *
 * @param kind - deer or wolf
 * @returns body and head (as the arm)
 */
function animalModel(kind: "deer" | "wolf"): UnitModel {
  const body = new ModelBuilder();
  const head = new ModelBuilder();
  const hide = kind === "deer" ? C.deer : C.wolf;
  const tall = kind === "deer" ? 0.32 : 0.22;
  body.box(0.2, 0.18, 0.5, 0, tall, 0, hide);
  for (const [lx, lz] of [
    [-0.07, 0.18],
    [0.07, 0.18],
    [-0.07, -0.18],
    [0.07, -0.18],
  ]) {
    body.box(0.05, tall, 0.05, lx, 0, lz, hide);
  }
  body.box(0.05, 0.05, 0.14, 0, tall + 0.08, -0.3, hide);
  head.box(0.12, 0.12, 0.2, 0, -0.02, 0.08, hide);
  if (kind === "deer") {
    head.beam(0.02, 0.18, 0.02, -0.04, 0.08, 0.04, -0.3, 0.3, C.plank);
    head.beam(0.02, 0.18, 0.02, 0.04, 0.08, 0.04, -0.3, -0.3, C.plank);
  }
  return {
    body: body.build(),
    arm: head.build(),
    shoulder: new THREE.Vector3(0, tall + 0.18, 0.28),
  };
}

/**
 * Siege engines.
 *
 * @param kind - which engine
 * @returns frame and moving part
 */
function siegeModel(kind: UnitKind): UnitModel {
  const body = new ModelBuilder();
  const arm = new ModelBuilder();
  const wheel = (x: number, z: number, r: number) => {
    const geometryBuilder = body;
    geometryBuilder.box(0.06, r * 2, r * 2, x, 0, z, C.woodDark);
  };
  let shoulder = new THREE.Vector3(0, 0.5, 0);
  switch (kind) {
    case "ram":
      body.box(0.6, 0.12, 1.1, 0, 0.12, 0, C.wood);
      body.roof(1.1, 0.4, 0.7, 0, 0.24, 0, C.woodDark, 1);
      body.box(0.62, 0.04, 1.12, 0, 0.62, 0, C.leather, 1);
      for (const [x, z] of [
        [-0.33, 0.35],
        [0.33, 0.35],
        [-0.33, -0.35],
        [0.33, -0.35],
      ]) {
        wheel(x, z, 0.14);
      }
      arm.box(0.14, 0.14, 1.2, 0, -0.07, 0.15, C.trunk);
      arm.box(0.18, 0.18, 0.12, 0, -0.09, 0.78, C.ironDark);
      shoulder = new THREE.Vector3(0, 0.36, 0);
      break;
    case "catapult":
      body.box(0.6, 0.12, 0.9, 0, 0.14, 0, C.wood);
      body.box(0.08, 0.5, 0.08, -0.22, 0.26, 0.1, C.woodDark);
      body.box(0.08, 0.5, 0.08, 0.22, 0.26, 0.1, C.woodDark);
      body.box(0.52, 0.08, 0.08, 0, 0.7, 0.1, C.woodDark, 1);
      for (const [x, z] of [
        [-0.33, 0.3],
        [0.33, 0.3],
        [-0.33, -0.3],
        [0.33, -0.3],
      ]) {
        wheel(x, z, 0.14);
      }
      arm.box(0.07, 0.07, 0.8, 0, 0, -0.3, C.wood);
      arm.box(0.18, 0.08, 0.18, 0, 0, -0.68, C.woodDark);
      shoulder = new THREE.Vector3(0, 0.34, 0.1);
      break;
    case "trebuchet":
      body.box(0.9, 0.14, 1.3, 0, 0.1, 0, C.wood);
      body.beam(0.1, 1.5, 0.1, -0.3, 0.2, 0, 0, 0.18, C.woodDark);
      body.beam(0.1, 1.5, 0.1, 0.3, 0.2, 0, 0, -0.18, C.woodDark);
      body.box(0.7, 0.1, 0.1, 0, 1.6, 0, C.woodDark, 1);
      body.box(0.3, 0.3, 0.3, 0, 0.24, 0.4, C.stoneDark);
      arm.box(0.08, 0.08, 2.2, 0, 0, -0.5, C.wood);
      arm.box(0.3, 0.3, 0.3, 0, -0.2, 0.55, C.ironDark);
      shoulder = new THREE.Vector3(0, 1.62, 0);
      break;
    case "siegeTower":
      body.box(0.9, 1.8, 0.9, 0, 0.14, 0, C.wood);
      body.box(0.95, 0.06, 0.95, 0, 0.7, 0, C.woodDark);
      body.box(0.95, 0.06, 0.95, 0, 1.3, 0, C.woodDark);
      body.box(1, 0.2, 1, 0, 1.94, 0, C.leather, 1);
      for (const [x, z] of [
        [-0.5, 0.3],
        [0.5, 0.3],
        [-0.5, -0.3],
        [0.5, -0.3],
      ]) {
        wheel(x, z, 0.16);
      }
      arm.box(0.7, 0.05, 0.7, 0, 0, 0.35, C.plank);
      shoulder = new THREE.Vector3(0, 1.6, 0.45);
      break;
    default:
      body.box(0.5, 0.12, 0.7, 0, 0.18, 0, C.wood);
      body.box(0.1, 0.3, 0.1, 0, 0.3, 0, C.woodDark);
      for (const [x, z] of [
        [-0.28, 0.22],
        [0.28, 0.22],
        [-0.28, -0.22],
        [0.28, -0.22],
      ]) {
        wheel(x, z, 0.13);
      }
      arm.box(0.9, 0.05, 0.06, 0, 0, 0.1, C.woodDark, 1);
      arm.box(0.06, 0.06, 0.7, 0, 0, 0.1, C.wood);
      shoulder = new THREE.Vector3(0, 0.62, 0);
  }
  return { body: body.build(), arm: arm.build(), shoulder };
}

/**
 * Ships.
 *
 * @param kind - which ship
 * @returns hull and sail (as the arm)
 */
function shipModel(kind: UnitKind): UnitModel {
  const body = new ModelBuilder();
  const sail = new ModelBuilder();
  const big =
    kind === "heavyWarship" || kind === "transportShip"
      ? 1.35
      : kind === "fishingBoat"
        ? 0.75
        : 1.1;
  body.box(0.5 * big, 0.22 * big, 1.5 * big, 0, 0, 0, C.woodDark);
  body.box(0.42 * big, 0.08 * big, 1.3 * big, 0, 0.22 * big, 0, C.plank);
  body.spire(0.5 * big, 0.3 * big, 0, 0, 0.85 * big, C.woodDark);
  body.box(0.05, 1.2 * big, 0.05, 0, 0.2, 0, C.wood);
  if (kind === "warGalley" || kind === "heavyWarship") {
    for (let k = -2; k <= 2; k += 1) {
      body.beam(
        0.03,
        0.5 * big,
        0.03,
        -0.25 * big,
        0.12,
        k * 0.22 * big,
        0,
        1.2,
        C.wood,
      );
      body.beam(
        0.03,
        0.5 * big,
        0.03,
        0.25 * big,
        0.12,
        k * 0.22 * big,
        0,
        -1.2,
        C.wood,
      );
    }
  }
  if (kind === "heavyWarship") {
    body.box(0.46 * big, 0.25, 0.4, 0, 0.3, -0.5 * big, C.wood, 1);
  }
  if (kind === "tradeShip" || kind === "transportShip") {
    body.box(0.3 * big, 0.18, 0.5 * big, 0, 0.3, 0, C.plank);
  }
  sail.box(0.8 * big, 0.7 * big, 0.03, 0, -0.75 * big, 0, C.sail, 1);
  return {
    body: body.build(),
    arm: sail.build(),
    shoulder: new THREE.Vector3(0, 1.2 * big + 0.2, 0.06),
  };
}

/**
 * Builds the model of a building kind in a civilisation's style.
 *
 * @param kind - the building kind
 * @param look - the civilisation's look
 * @returns the geometry, origin at the middle of its footprint
 */
export function buildingModel(
  kind: BuildingKind,
  look: CivInfo["look"],
): THREE.BufferGeometry {
  const m = new ModelBuilder();
  const roofOf = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => civRoof(m, look, w, h, d, x, y, z);
  const wall = look.wall;
  switch (kind) {
    case "townCenter":
      m.box(3.2, 1.1, 3.2, 0, 0, 0, C.stone);
      m.box(2.6, 1, 2.6, 0, 1.1, 0, wall);
      roofOf(2.9, 1.1, 2.9, 0, 2.1, 0);
      m.box(0.6, 1.6, 0.6, 1.4, 0, 1.4, C.stoneDark);
      m.box(0.6, 1.6, 0.6, -1.4, 0, 1.4, C.stoneDark);
      m.box(0.5, 0.7, 0.05, 0, 0, 1.62, C.woodDark);
      flag(m, 0, 3.2, 0);
      break;
    case "house":
      m.box(1.5, 0.75, 1.3, 0, 0, 0, wall);
      roofOf(1.7, 0.7, 1.5, 0, 0.75, 0);
      m.box(0.3, 0.45, 0.04, 0.3, 0, 0.66, C.woodDark);
      m.box(0.2, 0.5, 0.2, -0.5, 0.9, -0.3, C.stoneDark);
      break;
    case "lumberCamp":
      m.box(1.4, 0.6, 1.2, -0.1, 0, -0.1, C.wood);
      roofOf(1.6, 0.5, 1.4, -0.1, 0.6, -0.1);
      for (let k = 0; k < 4; k += 1) {
        m.cylinder(
          0.09,
          0.09,
          0.9,
          0.6,
          0.09 + k * 0.17,
          -0.5 + k * 0.05,
          C.trunk,
          6,
        );
      }
      flag(m, 0.7, 0.9, 0.7);
      break;
    case "storehouse":
      m.box(1.5, 0.65, 1.3, 0, 0, -0.1, wall);
      roofOf(1.7, 0.5, 1.5, 0, 0.65, -0.1);
      m.box(0.3, 0.25, 0.3, 0.55, 0, 0.6, C.gold);
      m.box(0.3, 0.25, 0.3, 0.15, 0, 0.7, C.stone);
      flag(m, -0.7, 0.9, 0.7);
      break;
    case "mill":
      m.cylinder(0.55, 0.7, 1.4, 0, 0, 0, wall, 8);
      m.cylinder(0, 0.65, 0.6, 0, 1.4, 0, look.roof, 8, 1);
      for (let k = 0; k < 4; k += 1) {
        m.beam(
          0.06,
          1.1,
          0.04,
          0,
          1.2,
          0.72,
          0,
          (k * Math.PI) / 2 + 0.3,
          C.plank,
        );
      }
      break;
    case "farm":
      m.box(2.9, 0.04, 2.9, 0, 0, 0, C.soil);
      for (let k = -1; k <= 1; k += 1) {
        m.box(2.6, 0.12, 0.42, 0, 0.04, k * 0.9, C.crop);
      }
      m.box(0.06, 0.3, 2.9, -1.45, 0, 0, C.woodDark);
      m.box(0.06, 0.3, 2.9, 1.45, 0, 0, C.woodDark);
      break;
    case "market":
      m.box(2.6, 0.1, 2.6, 0, 0, 0, C.stone);
      for (const [x, z] of [
        [-0.8, -0.8],
        [0.8, -0.8],
        [-0.8, 0.8],
        [0.8, 0.8],
      ]) {
        m.box(0.7, 0.5, 0.6, x, 0.1, z, C.plank);
        m.roof(0.8, 0.3, 0.7, x, 0.75, z, look.trim, 1);
        m.box(0.05, 0.65, 0.05, x - 0.35, 0.1, z + 0.3, C.wood);
      }
      flag(m, 0, 1.5, 0);
      break;
    case "harbour":
      m.box(2.8, 0.25, 2.8, 0, -0.2, 0, C.plank);
      m.box(1.4, 0.7, 1.2, -0.5, 0.05, -0.6, wall);
      roofOf(1.6, 0.5, 1.4, -0.5, 0.75, -0.6);
      for (const [x, z] of [
        [1.2, 1.2],
        [1.2, -1.2],
        [-1.2, 1.2],
      ]) {
        m.cylinder(0.08, 0.08, 0.7, x, -0.4, z, C.woodDark, 6);
      }
      flag(m, 1, 1.2, 0.8);
      break;
    case "blacksmith":
      m.box(2.2, 0.8, 1.8, 0, 0, -0.3, C.stoneDark);
      roofOf(2.4, 0.7, 2, 0, 0.8, -0.3);
      m.box(0.4, 1.6, 0.4, 0.8, 0, -0.7, C.stone);
      m.box(0.5, 0.3, 0.3, 0.3, 0, 0.9, C.ironDark);
      break;
    case "barracks":
    case "archeryRange":
    case "stable":
    case "siegeWorkshop":
    case "university":
    case "monastery": {
      const tall = kind === "monastery" || kind === "university" ? 1.2 : 0.9;
      m.box(
        2.5,
        tall,
        2.1,
        0,
        0,
        -0.2,
        kind === "stable"
          ? C.wood
          : kind === "siegeWorkshop"
            ? C.woodDark
            : wall,
      );
      roofOf(2.7, 0.8, 2.3, 0, tall, -0.2);
      m.box(0.6, 0.6, 0.05, 0, 0, 0.86, C.woodDark);
      if (kind === "archeryRange") {
        m.cylinder(0.3, 0.3, 0.06, 0.9, 0.3, 1.1, C.berry, 12);
      }
      if (kind === "stable") {
        m.box(2.4, 0.4, 0.06, 0, 0, 1.2, C.plank);
      }
      if (kind === "siegeWorkshop") {
        m.box(0.2, 0.2, 0.9, 0.9, 0, 1, C.trunk);
      }
      if (kind === "monastery") {
        m.box(0.6, 2.4, 0.6, 0.9, 0, -0.9, wall);
        m.spire(0.7, 0.9, 0.9, 2.4, -0.9, look.roof, 1);
      }
      if (kind === "university") {
        m.cylinder(0.5, 0.5, 0.6, 0, tall + 0.6, -0.2, look.trim, 10, 1);
      }
      flag(m, -1, tall + 0.8, 0.8);
      break;
    }
    case "castle":
      m.box(3.4, 1.6, 3.4, 0, 0, 0, C.stone);
      for (const [x, z] of [
        [-1.6, -1.6],
        [1.6, -1.6],
        [-1.6, 1.6],
        [1.6, 1.6],
      ]) {
        m.box(0.9, 2.4, 0.9, x, 0, z, C.stoneDark);
        m.spire(1, 0.8, x, 2.4, z, look.roof, 1);
      }
      m.box(1.6, 2.8, 1.6, 0, 0, 0, C.stone);
      roofOf(1.8, 1, 1.8, 0, 2.8, 0);
      for (let k = -3; k <= 3; k += 2) {
        m.box(0.3, 0.3, 0.3, k * 0.4, 1.6, 1.6, C.stone);
      }
      flag(m, 0, 3.8, 0);
      break;
    case "tower":
      m.box(0.85, 2.2, 0.85, 0, 0, 0, C.stone);
      m.box(1, 0.25, 1, 0, 2.2, 0, C.stoneDark);
      m.spire(1, 0.8, 0, 2.45, 0, look.roof, 1);
      break;
    case "outpost":
      for (const [x, z] of [
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ]) {
        m.box(0.08, 1.5, 0.08, x, 0, z, C.woodDark);
      }
      m.box(0.8, 0.08, 0.8, 0, 1.5, 0, C.plank);
      m.spire(0.9, 0.5, 0, 1.6, 0, look.roof, 1);
      break;
    case "wall":
      m.box(0.7, 1.2, 0.7, 0, 0, 0, C.stone);
      m.box(0.78, 0.18, 0.78, 0, 1.2, 0, C.stoneDark);
      break;
    case "gate":
      m.box(0.95, 1.6, 0.95, 0, 0, 0, C.stoneDark);
      m.box(0.6, 0.9, 0.98, 0, 0, 0, C.woodDark, 1);
      m.box(1, 0.2, 1, 0, 1.6, 0, C.stone);
      break;
    case "shrine":
      m.box(1.6, 0.2, 1.6, 0, 0, 0, C.stone);
      for (const [x, z] of [
        [-0.6, -0.6],
        [0.6, -0.6],
        [-0.6, 0.6],
        [0.6, 0.6],
      ]) {
        m.cylinder(0.08, 0.1, 0.9, x, 0.2, z, C.plaster, 8);
      }
      m.spire(1.7, 0.6, 0, 1.1, 0, look.roof, 1);
      m.ball(0.18, 0, 0.5, 0, C.gold, 1);
      break;
    case "monument":
      m.box(4.6, 0.4, 4.6, 0, 0, 0, C.stone);
      m.box(3.4, 1, 3.4, 0, 0.4, 0, C.plaster);
      m.box(2.2, 1.6, 2.2, 0, 1.4, 0, C.plaster);
      m.spire(1.6, 2.6, 0, 3, 0, C.gold);
      m.box(4.4, 0.12, 0.3, 0, 1.4, 2.2, look.trim, 1);
      break;
  }
  return m.build();
}

/**
 * The roof in a civilisation's style.
 *
 * @param m - the builder
 * @param look - the look
 * @param w - width
 * @param h - height
 * @param d - depth
 * @param x - centre x
 * @param y - eaves height
 * @param z - centre z
 */
function civRoof(
  m: ModelBuilder,
  look: CivInfo["look"],
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
): void {
  switch (look.style) {
    case "steep":
      m.roof(w, h * 1.4, d, x, y, z, look.roof, ROOF_TEAM);
      m.box(0.08, 0.3, 0.08, x - w / 2 + 0.1, y + h * 1.3, z, look.trim);
      break;
    case "tiered":
      m.box(w * 1.1, 0.08, d * 1.1, x, y, z, look.roof, ROOF_TEAM);
      m.spire(w * 0.95, h * 0.6, x, y + 0.08, z, look.roof, ROOF_TEAM);
      m.box(w * 0.5, h * 0.3, d * 0.5, x, y + h * 0.5, z, look.wall);
      m.spire(w * 0.6, h * 0.5, x, y + h * 0.8, z, look.roof, ROOF_TEAM);
      break;
    case "flat":
      m.box(w * 1.02, 0.12, d * 1.02, x, y, z, look.roof);
      m.box(w * 0.4, 0.05, d * 0.4, x, y + 0.12, z, look.trim, 1);
      if (w > 2) {
        m.ball(w * 0.2, x, y + 0.12, z, look.wall, 1, 0.8);
      }
      break;
    case "slate":
      m.roof(w, h, d, x, y, z, look.roof, ROOF_TEAM);
      m.box(
        w * 0.12,
        h * 0.5,
        w * 0.12,
        x + w * 0.3,
        y + h * 0.5,
        z,
        look.trim,
      );
      break;
  }
}

/**
 * A banner in the owner's colour.
 *
 * @param m - the builder
 * @param x - pole x
 * @param y - pole bottom
 * @param z - pole z
 */
function flag(m: ModelBuilder, x: number, y: number, z: number): void {
  m.box(0.04, 0.8, 0.04, x, y, z, C.woodDark);
  m.box(0.02, 0.28, 0.4, x, y + 0.5, z + 0.2, C.white, 1);
}

/**
 * The scaffold around a building site.
 *
 * @param size - footprint edge, tiles
 * @returns the geometry
 */
export function scaffoldModel(size: number): THREE.BufferGeometry {
  const m = new ModelBuilder();
  const half = size / 2 - 0.1;
  for (const [x, z] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ]) {
    m.box(0.06, 1.4, 0.06, x, 0, z, C.wood);
  }
  for (const y of [0.5, 1]) {
    m.box(size - 0.1, 0.05, 0.06, 0, y, -half, C.plank);
    m.box(size - 0.1, 0.05, 0.06, 0, y, half, C.plank);
    m.box(0.06, 0.05, size - 0.1, -half, y, 0, C.plank);
    m.box(0.06, 0.05, size - 0.1, half, y, 0, C.plank);
  }
  m.box(size * 0.8, 0.06, size * 0.8, 0, 0, 0, C.soil);
  return m.build();
}

/**
 * One stretch of wall between two neighbouring wall tiles (along +x).
 *
 * @returns the geometry, from the tile middle to the edge
 */
export function wallSegmentModel(): THREE.BufferGeometry {
  return new ModelBuilder()
    .box(0.55, 1, 0.5, 0.28, 0, 0, C.stone)
    .box(0.55, 0.12, 0.6, 0.28, 1, 0, C.stoneDark)
    .build();
}

/**
 * A tree of one of the kinds the map type grows.
 *
 * @param variant - 0 broadleaf, 1 pine, 2 birch, 3 palm, 4 snowy pine
 * @returns the geometry
 */
export function treeModel(variant: number): THREE.BufferGeometry {
  const m = new ModelBuilder();
  switch (variant) {
    case 1:
      m.cylinder(0.07, 0.1, 0.4, 0, 0, 0, C.trunk, 5);
      m.cylinder(0, 0.45, 0.9, 0, 0.3, 0, C.pine, 6);
      m.cylinder(0, 0.35, 0.7, 0, 0.75, 0, C.pine, 6);
      break;
    case 2:
      m.cylinder(0.05, 0.07, 0.9, 0, 0, 0, C.white, 5);
      m.ball(0.38, 0, 1.05, 0, C.leaf, 0, 1.3);
      break;
    case 3:
      m.beam(0.08, 1.3, 0.08, 0, 0, 0, 0.12, 0, C.trunk);
      for (let k = 0; k < 5; k += 1) {
        const angle = (k / 5) * Math.PI * 2;
        m.beam(0.06, 0.55, 0.18, 0, 1.25, 0.16, 1.2, angle, C.palm);
      }
      break;
    case 4:
      m.cylinder(0.07, 0.1, 0.4, 0, 0, 0, C.trunk, 5);
      m.cylinder(0, 0.45, 0.9, 0, 0.3, 0, C.pine, 6);
      m.cylinder(0, 0.3, 0.45, 0, 0.82, 0, C.snow, 6);
      break;
    default:
      m.cylinder(0.08, 0.12, 0.55, 0, 0, 0, C.trunk, 5);
      m.ball(0.48, 0, 0.95, 0, C.leaf, 1, 0.9);
      m.ball(0.3, 0.22, 1.2, 0.1, C.leafDark, 0);
  }
  return m.build();
}

/**
 * A resource node that is not a tree.
 *
 * @param kind - gold, stone, berries, fish, carcass or ruin
 * @returns the geometry
 */
export function nodeModel(
  kind: Exclude<NodeKind, "tree">,
): THREE.BufferGeometry {
  const m = new ModelBuilder();
  switch (kind) {
    case "gold":
      m.ball(0.42, 0, 0.15, 0, C.stoneDark, 0, 0.7);
      m.ball(0.16, 0.2, 0.35, 0.1, C.gold, 0);
      m.ball(0.12, -0.15, 0.32, -0.15, C.gold, 0);
      break;
    case "stone":
      m.ball(0.45, 0, 0.18, 0, C.stone, 0, 0.75);
      m.ball(0.25, 0.25, 0.42, 0.05, C.stoneDark, 0);
      break;
    case "berries":
      m.ball(0.35, 0, 0.25, 0, C.leafDark, 1, 0.8);
      for (const [x, y, z] of [
        [0.2, 0.4, 0.15],
        [-0.15, 0.45, 0.1],
        [0.05, 0.35, -0.25],
        [-0.2, 0.3, -0.1],
      ]) {
        m.ball(0.06, x, y, z, C.berry, 0);
      }
      break;
    case "fish":
      m.box(0.3, 0.02, 0.12, 0.1, 0.02, 0, C.white);
      m.box(0.22, 0.02, 0.1, -0.2, 0.02, 0.2, C.white);
      break;
    case "carcass":
      m.box(0.2, 0.14, 0.45, 0, 0, 0, C.deer);
      break;
    case "ruin":
      m.box(0.8, 0.6, 0.25, 0, 0, -0.2, C.stone);
      m.box(0.25, 1, 0.25, 0.3, 0, 0.2, C.stoneDark);
      m.box(0.4, 0.25, 0.4, -0.2, 0, 0.25, C.stone);
      break;
  }
  return m.build();
}

/**
 * A tree stump.
 *
 * @returns the geometry
 */
export function stumpModel(): THREE.BufferGeometry {
  return new ModelBuilder()
    .cylinder(0.1, 0.13, 0.14, 0, 0, 0, C.trunk, 6)
    .build();
}

/**
 * A relic: a small golden shrine.
 *
 * @returns the geometry
 */
export function relicModel(): THREE.BufferGeometry {
  return new ModelBuilder()
    .box(0.36, 0.22, 0.26, 0, 0, 0, C.gold)
    .roof(0.36, 0.14, 0.26, 0, 0.22, 0, C.gold)
    .box(0.06, 0.12, 0.27, 0, 0.06, 0, C.berry)
    .build();
}

/**
 * A strategic point: a stone ring with a banner pole.
 *
 * @returns ring and banner (banner takes the owner's colour)
 */
export function pointModel(): THREE.BufferGeometry {
  const m = new ModelBuilder();
  for (let k = 0; k < 8; k += 1) {
    const angle = (k / 8) * Math.PI * 2;
    m.box(
      0.25,
      0.35,
      0.25,
      Math.cos(angle) * 1.2 + 0.5,
      0,
      Math.sin(angle) * 1.2 + 0.5,
      C.stone,
    );
  }
  m.box(0.07, 2, 0.07, 0.5, 0, 0.5, C.woodDark);
  m.box(0.03, 0.45, 0.7, 0.5, 1.5, 0.85, C.white, 1);
  return m.build();
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
