/**
 * The place the duel is fought in: the sky, the light, the two fortresses
 * with their platforms and edges, the mud below and the landscape far
 * behind.
 *
 * @module
 * @remarks
 * Everything here is built to the engine's arena module: the platforms are
 * exactly as deep and as high as the engine says, and their back edges -
 * where a fighter falls off - carry a hazard stripe. The gap between the
 * fortresses stays empty; hills, trees, mountains and clouds stand far behind
 * the plane the throws fly in, and the flags that show the wind stand at the
 * back corners of the platforms, behind that plane.
 */
import * as THREE from "three";
import {
  GAP,
  PLATFORM_DEPTH,
  PLATFORM_HEIGHT,
  backEdgeX,
  frontEdgeX,
} from "@/games/wurfduell/engine/arena";
import { Bin, ShapeBuilder, dice, meshOf } from "./kit";
import type { Quality3d } from "./quality";

/** The built world, and how to keep it moving. */
export type World = {
  readonly group: THREE.Group;
  readonly sun: THREE.DirectionalLight;
  /**
   * Moves what moves by itself: flags and clouds.
   *
   * @param time - seconds since the start
   * @param dt - seconds since the last frame
   * @param wind - wind in steps, positive to the right
   */
  readonly update: (time: number, dt: number, wind: number) => void;
};

/** One light mood. */
type Mood = {
  readonly skyTop: string;
  readonly skyLow: string;
  readonly sun: string;
  readonly sunPower: number;
  readonly sunFrom: readonly number[];
  readonly skyLight: string;
  readonly groundLight: string;
  readonly hemiPower: number;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- the scenery: sizes
   and places in metres, colours and light strengths */

/** Noon, afternoon and evening. */
const MOODS: readonly Mood[] = [
  {
    skyTop: "#4f9ef5",
    skyLow: "#d7ecff",
    sun: "#fff4e0",
    sunPower: 2.6,
    sunFrom: [-0.45, 1, 0.75],
    skyLight: "#cfe6ff",
    groundLight: "#5b6b3a",
    hemiPower: 1.25,
  },
  {
    skyTop: "#6c93d8",
    skyLow: "#ffe0b8",
    sun: "#ffd7a0",
    sunPower: 2.5,
    sunFrom: [0.6, 0.85, 0.7],
    skyLight: "#ffe9cf",
    groundLight: "#5d5a38",
    hemiPower: 1.15,
  },
  {
    skyTop: "#3c4a8c",
    skyLow: "#ffad86",
    sun: "#ffb27a",
    sunPower: 2.3,
    sunFrom: [-0.8, 0.55, 0.65],
    skyLight: "#ffc9a8",
    groundLight: "#3d3a3a",
    hemiPower: 1.05,
  },
];

/** How deep the fortresses are across the picture. */
const FORT_HALF_DEPTH = 1.7;

/** Where the flags fly from: behind the throwing plane. */
const FLAG_Z = -1.35;
const POLE_HEIGHT = 3.2;
const FLAG_LONG = 1.3;
const FLAG_HIGH = 0.75;
const FLAG_SEGMENTS = 10;

/** How fast the clouds drift per wind step. */
const CLOUD_DRIFT = 0.25;

/**
 * Builds the world.
 *
 * @param scene - where the lights and the fog go
 * @param scenery - which mood, from the match
 * @param quality - how much to draw
 * @param bin - where everything is kept for freeing
 * @returns the world
 */
export function buildWorld(
  scene: THREE.Scene,
  scenery: number,
  quality: Quality3d,
  bin: Bin,
): World {
  const mood = MOODS[scenery % MOODS.length];
  const group = new THREE.Group();
  const material = bin.keep(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.9,
    }),
  );

  group.add(buildSky(mood, bin));
  scene.fog = new THREE.Fog(new THREE.Color(mood.skyLow), 60, 190);

  const hemi = new THREE.HemisphereLight(
    new THREE.Color(mood.skyLight),
    new THREE.Color(mood.groundLight),
    mood.hemiPower,
  );
  group.add(hemi);
  const sun = new THREE.DirectionalLight(
    new THREE.Color(mood.sun),
    mood.sunPower,
  );
  const [sx, sy, sz] = mood.sunFrom;
  sun.position.set(sx * 30, sy * 30, sz * 30);
  sun.target.position.set(0, 4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  const cam = sun.shadow.camera;
  cam.left = -17;
  cam.right = 17;
  cam.top = 15;
  cam.bottom = -6;
  cam.near = 1;
  cam.far = 80;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = quality.softShadows ? 3 : 1;
  group.add(sun, sun.target);

  group.add(buildGround(material, quality, bin));
  group.add(buildStoneKeep(material, bin));
  group.add(buildRockFort(material, bin));
  group.add(buildBackdrop(material, quality, bin));
  const clouds = buildClouds(bin);
  group.add(clouds);
  const flags = [0, 1].map((seat) => buildFlag(seat, bin));
  for (const flag of flags) {
    group.add(flag.group);
  }

  const update = (time: number, dt: number, wind: number) => {
    for (const flag of flags) {
      waveFlag(flag, time, wind);
    }
    for (const cloud of clouds.children) {
      cloud.position.x += (0.15 + wind * CLOUD_DRIFT) * dt;
      if (cloud.position.x > 90) {
        cloud.position.x = -90;
      } else if (cloud.position.x < -90) {
        cloud.position.x = 90;
      }
    }
  };
  return { group, sun, update };
}

/** A big sphere painted from the horizon up. */
function buildSky(mood: Mood, bin: Bin): THREE.Mesh {
  const geometry = bin.keep(new THREE.SphereGeometry(200, 24, 12));
  const top = new THREE.Color(mood.skyTop).convertSRGBToLinear();
  const low = new THREE.Color(mood.skyLow).convertSRGBToLinear();
  const at = geometry.getAttribute("position");
  const colors = new Float32Array(at.count * 3);
  const mix = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const up = Math.max(0, at.getY(i) / 200);
    mix.copy(low).lerp(top, Math.pow(up, 0.6));
    colors.set([mix.r, mix.g, mix.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(
    geometry,
    bin.keep(
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      }),
    ),
  );
  sky.renderOrder = -1;
  return sky;
}

/** The meadow, the mud in the gap and the mud pits behind each fortress. */
function buildGround(
  material: THREE.Material,
  quality: Quality3d,
  bin: Bin,
): THREE.Group {
  const group = new THREE.Group();
  const b = new ShapeBuilder();
  b.box(220, 0.4, 140, 0, -0.2, -40, "#6aa84f");
  b.box(GAP + 2, 0.42, 7, 0, -0.18, 0, "#7a5a3a");
  for (const side of [-1, 1]) {
    b.box(
      6,
      0.42,
      6,
      side * (GAP / 2 + PLATFORM_DEPTH + 2.6),
      -0.17,
      0.3,
      "#6b4a2e",
    );
  }
  const tufts = Math.round(60 * quality.scenery);
  for (let i = 0; i < tufts; i++) {
    const x = (dice(i, 1) - 0.5) * 60;
    const z = 2.5 + dice(i, 2) * 9;
    b.cyl(
      0,
      0.12,
      0.35,
      x,
      0.17,
      z,
      dice(i, 3) > 0.5 ? "#4d8a36" : "#5f9e40",
      4,
    );
  }
  group.add(meshOf(bin, b, material, false));
  const mud = new ShapeBuilder();
  mud.box(GAP - 0.4, 0.05, 5.6, 0, 0.02, 0, "#5a3d22");
  for (const side of [-1, 1]) {
    mud.box(
      4.6,
      0.05,
      4.8,
      side * (GAP / 2 + PLATFORM_DEPTH + 2.6),
      0.04,
      0.3,
      "#4e331c",
    );
  }
  const wet = bin.keep(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.1,
    }),
  );
  group.add(meshOf(bin, mud, wet, false));
  return group;
}

/** The left fortress: a grey stone keep with a plank top. */
function buildStoneKeep(material: THREE.Material, bin: Bin): THREE.Group {
  const seat = 0;
  const front = frontEdgeX(seat);
  const back = backEdgeX(seat);
  const mid = (front + back) / 2;
  const b = new ShapeBuilder();
  // The tower, block by block, a little uneven.
  const rows = 10;
  const rowHigh = (PLATFORM_HEIGHT - 0.2) / rows;
  for (let row = 0; row < rows; row++) {
    const y = row * rowHigh + rowHigh / 2;
    const shift = row % 2 === 0 ? 0 : -0.45;
    for (let col = 0; col < 5; col++) {
      const left = Math.max(back, back + shift + col * 0.9);
      const right = Math.min(front, back + shift + col * 0.9 + 0.88);
      if (right - left > 0.1) {
        const shade = dice(row, col) * 0.12;
        const grey = new THREE.Color("#8c8f96").offsetHSL(0, 0, shade - 0.06);
        b.box(
          right - left,
          rowHigh - 0.04,
          FORT_HALF_DEPTH * 2 + dice(col, row) * 0.06,
          (left + right) / 2,
          y,
          0,
          `#${grey.getHexString()}`,
        );
      }
    }
  }
  b.box(
    PLATFORM_DEPTH + 0.02,
    PLATFORM_HEIGHT - 0.2,
    FORT_HALF_DEPTH * 2 - 0.1,
    mid,
    (PLATFORM_HEIGHT - 0.2) / 2,
    0,
    "#7b7e85",
  );
  // The top: a stone lip and the planks.
  b.box(
    PLATFORM_DEPTH,
    0.14,
    FORT_HALF_DEPTH * 2 + 0.1,
    mid,
    PLATFORM_HEIGHT - 0.13,
    0,
    "#6f7279",
  );
  for (let i = 0; i < 6; i++) {
    const z = -FORT_HALF_DEPTH + 0.3 + i * 0.56;
    b.box(
      PLATFORM_DEPTH - 0.04,
      0.06,
      0.52,
      mid,
      PLATFORM_HEIGHT - 0.03,
      z,
      i % 2 === 0 ? "#b98b5a" : "#a97b4c",
    );
  }
  hazardEdge(b, back, -1);
  frontLip(b, front, "#5d6067");
  // A turret behind, well out of the way, with a blue banner.
  b.cyl(0.9, 1, 8.5, back - 0.8, 4.25, -3.4, "#868991", 10);
  b.cyl(0, 1.25, 2, back - 0.8, 9.5, -3.4, "#3b5bab", 10);
  b.box(0.06, 1.8, 0.9, back - 0.8 + 0.95, 6.2, -3.4, "#2f6fdb");
  b.box(
    0.07,
    0.5,
    0.5,
    back - 0.8 + 0.96,
    6.4,
    -3.4,
    "#facc15",
    0,
    0,
    Math.PI / 4,
  );
  // Windows and a door so it reads as a keep.
  for (const y of [2.2, 4.1]) {
    b.box(0.1, 0.7, 0.4, front + 0.01, y, -0.6, "#2b2d33");
    b.box(0.1, 0.7, 0.4, front + 0.01, y, 0.6, "#2b2d33");
  }
  b.box(0.12, 1.5, 1, front + 0.02, 0.75, 0, "#5b3a1e");
  const group = new THREE.Group();
  group.add(meshOf(bin, b, material));
  return group;
}

/** The right fortress: a sandstone rock with a timber deck. */
function buildRockFort(material: THREE.Material, bin: Bin): THREE.Group {
  const seat = 1;
  const front = frontEdgeX(seat);
  const back = backEdgeX(seat);
  const mid = (front + back) / 2;
  const b = new ShapeBuilder();
  // The rock: stacked, uneven slabs.
  for (let i = 0; i < 9; i++) {
    const y = 0.35 + i * 0.62;
    const wobble = (dice(i, 7) - 0.5) * 0.22;
    const tones = ["#c9955c", "#b9844f", "#d6a66b"];
    b.box(
      PLATFORM_DEPTH - 0.1 + wobble,
      0.66,
      FORT_HALF_DEPTH * 2 - 0.15 + wobble,
      mid + wobble * 0.5,
      y,
      0,
      tones[i % tones.length],
      0,
      (dice(i, 3) - 0.5) * 0.12,
      0,
    );
  }
  b.box(
    PLATFORM_DEPTH + 0.6,
    0.7,
    FORT_HALF_DEPTH * 2 + 0.6,
    mid,
    0.3,
    0,
    "#a87545",
  );
  // Timber deck on beams.
  b.box(
    PLATFORM_DEPTH,
    0.22,
    FORT_HALF_DEPTH * 2 + 0.05,
    mid,
    PLATFORM_HEIGHT - 0.25,
    0,
    "#5b3a1e",
  );
  for (let i = 0; i < 7; i++) {
    const x = front + 0.26 + i * 0.52;
    b.box(
      0.48,
      0.08,
      FORT_HALF_DEPTH * 2 + 0.1,
      x,
      PLATFORM_HEIGHT - 0.04,
      0,
      i % 2 === 0 ? "#8a5a32" : "#7a4e2b",
    );
  }
  for (const z of [-1.2, 0, 1.2]) {
    b.box(
      0.2,
      0.9,
      0.2,
      front + 0.15,
      PLATFORM_HEIGHT - 0.7,
      z,
      "#4a2f18",
      0,
      0,
      -0.5,
    );
  }
  hazardEdge(b, back, 1);
  frontLip(b, front, "#4a2f18");
  // A tent at the foot of the rock, behind and below the field.
  b.cyl(0, 1.6, 2.4, back + 2.2, 1.2, -4.5, "#e05a47", 4);
  const group = new THREE.Group();
  group.add(meshOf(bin, b, material));
  return group;
}

/** A yellow and black stripe along a back edge, top and face. */
function hazardEdge(b: ShapeBuilder, edge: number, outward: number): void {
  const stripes = 9;
  const long = (FORT_HALF_DEPTH * 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const z = -FORT_HALF_DEPTH + long * (i + 0.5);
    const color = i % 2 === 0 ? "#facc15" : "#1f2937";
    b.box(
      0.22,
      0.02,
      long,
      edge - outward * 0.11,
      PLATFORM_HEIGHT + 0.01,
      z,
      color,
    );
    b.box(
      0.03,
      0.3,
      long,
      edge + outward * 0.015,
      PLATFORM_HEIGHT - 0.15,
      z,
      color,
    );
  }
}

/** A dark lip along a front edge. */
function frontLip(b: ShapeBuilder, edge: number, color: string): void {
  b.box(
    0.08,
    0.12,
    FORT_HALF_DEPTH * 2 + 0.1,
    edge,
    PLATFORM_HEIGHT - 0.04,
    0,
    color,
  );
}

/** Hills, mountains and trees far behind the field. */
function buildBackdrop(
  material: THREE.Material,
  quality: Quality3d,
  bin: Bin,
): THREE.Group {
  const b = new ShapeBuilder();
  for (let i = 0; i < 7; i++) {
    const x = -90 + i * 30 + (dice(i, 11) - 0.5) * 10;
    b.cyl(
      0,
      22 + dice(i, 12) * 10,
      30 + dice(i, 13) * 18,
      x,
      14,
      -120,
      "#7d8fb0",
      6,
    );
    b.cyl(0, 6, 7, x, 26 + dice(i, 13) * 9, -120, "#eef4ff", 6);
  }
  for (let i = 0; i < 9; i++) {
    const x = -80 + i * 20;
    b.ball(
      16 + dice(i, 4) * 6,
      x,
      -6,
      -55 - dice(i, 5) * 15,
      i % 2 === 0 ? "#5e9a45" : "#6aa84f",
      1.2,
      0.5,
      1,
    );
  }
  const trees = Math.round(46 * quality.scenery);
  for (let i = 0; i < trees; i++) {
    const x = (dice(i, 21) - 0.5) * 150;
    // Behind the gap the trees stand further off, so the corridor stays calm.
    const z = (Math.abs(x) < 18 ? -62 : -30) - dice(i, 22) * 30;
    const high = 4 + dice(i, 23) * 4;
    b.cyl(0.18, 0.22, high * 0.4, x, high * 0.2, z, "#6b4423", 5);
    b.cyl(
      0,
      high * 0.42,
      high,
      x,
      high * 0.4 + high * 0.5,
      z,
      dice(i, 24) > 0.5 ? "#2f6b2a" : "#3d7d32",
      7,
    );
  }
  for (let i = 0; i < Math.round(14 * quality.scenery); i++) {
    const x = (dice(i, 31) - 0.5) * 90;
    b.ball(
      0.5 + dice(i, 32) * 0.8,
      x,
      0.2,
      -16 - dice(i, 33) * 12,
      "#8e8e86",
      1.3,
      0.7,
      1,
    );
  }
  const group = new THREE.Group();
  group.add(meshOf(bin, b, material, false));
  return group;
}

/** A few white clouds high up and far back. */
function buildClouds(bin: Bin): THREE.Group {
  const group = new THREE.Group();
  const material = bin.keep(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      flatShading: true,
      roughness: 1,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 0.35,
    }),
  );
  for (let i = 0; i < 9; i++) {
    const b = new ShapeBuilder();
    for (let k = 0; k < 4; k++) {
      b.ball(
        1.5 + dice(i, k) * 1.4,
        k * 1.8 - 2.7,
        dice(k, i) * 0.8,
        0,
        "#ffffff",
        1,
        0.7,
        1,
      );
    }
    const cloud = meshOf(bin, b, material, false);
    cloud.position.set(
      -80 + i * 20,
      17 + dice(i, 41) * 8,
      -30 - dice(i, 42) * 30,
    );
    group.add(cloud);
  }
  return group;
}

/** One wind flag: a pole and a cloth that waves. */
type Flag = {
  readonly group: THREE.Group;
  readonly cloth: THREE.Mesh;
  readonly rest: Float32Array;
};

/** Builds the wind flag at a fortress's back corner. */
function buildFlag(seat: number, bin: Bin): Flag {
  const group = new THREE.Group();
  const x = backEdgeX(seat) + (seat === 0 ? 0.25 : -0.25);
  group.position.set(x, PLATFORM_HEIGHT, FLAG_Z);
  const pole = new THREE.Mesh(
    bin.keep(new THREE.CylinderGeometry(0.04, 0.05, POLE_HEIGHT, 6)),
    bin.keep(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color("#d4d4d8"),
        roughness: 0.5,
      }),
    ),
  );
  pole.position.y = POLE_HEIGHT / 2;
  pole.castShadow = true;
  group.add(pole);
  const geometry = bin.keep(
    new THREE.PlaneGeometry(FLAG_LONG, FLAG_HIGH, FLAG_SEGMENTS, 2),
  );
  geometry.translate(FLAG_LONG / 2, 0, 0);
  const cloth = new THREE.Mesh(
    geometry,
    bin.keep(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(seat === 0 ? "#2f6fdb" : "#f97316"),
        side: THREE.DoubleSide,
        roughness: 0.8,
      }),
    ),
  );
  cloth.position.y = POLE_HEIGHT - FLAG_HIGH / 2 - 0.05;
  cloth.castShadow = true;
  group.add(cloth);
  const rest = Float32Array.from(geometry.getAttribute("position").array);
  return { group, cloth, rest };
}

/** Lets a flag stream with the wind, or hang when there is none. */
function waveFlag(flag: Flag, time: number, wind: number): void {
  const strength = Math.min(1, Math.abs(wind) / 5);
  const way = wind >= 0 ? 1 : -1;
  const at = flag.cloth.geometry.getAttribute(
    "position",
  ) as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) {
    const along = flag.rest[i * 3];
    const up = flag.rest[i * 3 + 1];
    const share = along / FLAG_LONG;
    const droop = (1 - strength) * 1.2;
    const flutter =
      Math.sin(time * (4 + strength * 8) - share * 6) *
      share *
      (0.08 + strength * 0.12);
    const reach = along * (0.35 + strength * 0.65);
    at.setXYZ(
      i,
      way * reach * Math.cos(droop * share),
      up - along * Math.sin(droop * share) * 0.8,
      flutter,
    );
  }
  at.needsUpdate = true;
  flag.cloth.geometry.computeVertexNormals();
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
