/**
 * The still part of a mission's picture: the ground, the light, the sky and
 * every prop that never moves.
 *
 * @module
 * @remarks
 * Props are drawn instanced: every part of every kind of model is one draw
 * call however often the mission places it, so a forest of a hundred trees
 * costs as much as a handful.
 */
import * as THREE from "three";
import {
  RIM_WIDTH,
  distanceToPath,
  groundAt,
} from "@/games/toon-shooter/engine/terrain";
import { hash2 } from "@/games/toon-shooter/engine/random";
import type {
  GameState,
  PropKind,
  PropPlacement,
} from "@/games/toon-shooter/engine/types";
import type { ShooterAssets } from "./assets";

/* eslint-disable @typescript-eslint/no-magic-numbers -- sizes of the ground
   mesh, light strengths and shadow box, chosen by eye */

/** Edge of one ground square, metres. */
const CELL = 1.6;

/** How far beyond the slopes the ground still goes. */
const BEYOND = 30;

/** Half the side of the box the sun's shadow covers. */
const SHADOW_BOX = 30;

/** The still world. */
export type World = {
  readonly group: THREE.Group;
  readonly sun: THREE.DirectionalLight;
  /** Moves the sun's shadow box along with the player. */
  readonly follow: (x: number, z: number) => void;
  /** Frees the ground and the instance buffers (the models stay). */
  readonly dispose: () => void;
};

/**
 * Builds the ground, the light and the props of a mission.
 *
 * @param scene - where the sky and fog go
 * @param state - the mission
 * @param assets - the models
 * @param shadowSize - edge of the shadow map, in texels
 * @returns the world
 */
export function buildWorld(
  scene: THREE.Scene,
  state: GameState,
  assets: ShooterAssets,
  shadowSize: number,
): World {
  const level = state.level;
  const palette = level.palette;
  const group = new THREE.Group();
  scene.background = new THREE.Color(palette.sky);
  scene.fog = new THREE.Fog(palette.fog, 45, 140);

  const hemi = new THREE.HemisphereLight(palette.sky, palette.grassDark, 1.5);
  group.add(hemi);
  const sun = new THREE.DirectionalLight(palette.sun, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const cam = sun.shadow.camera;
  cam.left = -SHADOW_BOX;
  cam.right = SHADOW_BOX;
  cam.top = SHADOW_BOX;
  cam.bottom = -SHADOW_BOX;
  cam.near = 1;
  cam.far = 120;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  group.add(sun);
  group.add(sun.target);

  const ground = buildGround(state);
  group.add(ground);
  const instanced = buildProps(state, assets);
  for (const mesh of instanced) {
    group.add(mesh);
  }

  return {
    group,
    sun,
    follow: (x, z) => {
      sun.position.set(x + 22, 40, z - 14);
      sun.target.position.set(x, 0, z);
    },
    dispose: () => {
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      for (const mesh of instanced) {
        mesh.dispose();
      }
    },
  };
}

/** The rolling ground with the path, grass and the slopes coloured in. */
function buildGround(state: GameState): THREE.Mesh {
  const level = state.level;
  const palette = level.palette;
  const width = (level.halfWidth + RIM_WIDTH + BEYOND) * 2;
  const depth = level.length + (RIM_WIDTH + BEYOND) * 2;
  const geometry = new THREE.PlaneGeometry(
    width,
    depth,
    Math.ceil(width / CELL),
    Math.ceil(depth / CELL),
  );
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, level.length / 2);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const grass = new THREE.Color(palette.grass);
  const dark = new THREE.Color(palette.grassDark);
  const path = new THREE.Color(palette.path);
  const rim = new THREE.Color(palette.rim);
  const mix = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = groundAt(level, x, z);
    position.setY(i, y);
    mix
      .copy(grass)
      .lerp(dark, hash2(Math.floor(x / 3), Math.floor(z / 3)) * 0.6);
    const near = distanceToPath(level.path, x, z);
    if (near < 3.2) {
      mix.lerp(path, Math.min(1, (3.2 - near) / 1.2));
    }
    const out = Math.max(Math.abs(x) - level.halfWidth, -z, z - level.length);
    if (out > 0) {
      mix.lerp(rim, Math.min(1, out / RIM_WIDTH));
    }
    colors[i * 3] = mix.r;
    colors[i * 3 + 1] = mix.g;
    colors[i * 3 + 2] = mix.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** One instanced mesh per part of every prop kind the mission places. */
function buildProps(
  state: GameState,
  assets: ShooterAssets,
): THREE.InstancedMesh[] {
  const byKind = new Map<PropKind, PropPlacement[]>();
  for (const prop of state.props) {
    const list = byKind.get(prop.kind) ?? [];
    list.push(prop);
    byKind.set(prop.kind, list);
  }
  const meshes: THREE.InstancedMesh[] = [];
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3();
  const size = new THREE.Vector3();
  const full = new THREE.Matrix4();
  for (const [kind, list] of byKind) {
    const template = assets.props.get(kind);
    if (template !== undefined) {
      template.updateWorldMatrix(true, true);
      const rootInverse = template.matrixWorld.clone().invert();
      template.traverse((node) => {
        const part = node as THREE.Mesh;
        if (part.isMesh) {
          const local = rootInverse.clone().multiply(part.matrixWorld);
          const mesh = new THREE.InstancedMesh(
            part.geometry,
            part.material,
            list.length,
          );
          list.forEach((prop, i) => {
            at.set(
              prop.x,
              groundAt(state.level, prop.x, prop.z) - 0.05,
              prop.z,
            );
            turn.setFromAxisAngle(up, prop.turn);
            size.setScalar(prop.scale);
            place.compose(at, turn, size);
            full.multiplyMatrices(place, local);
            mesh.setMatrixAt(i, full);
          });
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.computeBoundingSphere();
          meshes.push(mesh);
        }
      });
    }
  }
  return meshes;
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
