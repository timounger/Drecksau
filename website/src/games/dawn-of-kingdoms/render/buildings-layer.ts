/**
 * Drawing buildings, construction sites, connected walls and everything
 * that stands on the map: trees and stumps, mines, bushes, fish, ruins,
 * relics and strategic points, plus the ghost of a building being placed.
 *
 * @module
 * @remarks
 * Buildings are instanced per kind and civilisation, so each culture
 * shows its own roofs and colours. A site rises with its progress inside
 * a scaffold. Enemy buildings out of sight are drawn as they were last
 * seen. Walls join up with their neighbours.
 */
import * as THREE from "three";
import { BUILDINGS } from "@/games/dawn-of-kingdoms/engine/config/buildings";
import {
  CIVS,
  GAIA_COLOR,
  PLAYER_COLORS,
} from "@/games/dawn-of-kingdoms/engine/config/civs";
import { NODE_AMOUNT } from "@/games/dawn-of-kingdoms/engine/config/world";
import { isAlly, unitById } from "@/games/dawn-of-kingdoms/engine/entities";
import type {
  BuildingKind,
  CivId,
  Game,
  NodeKind,
} from "@/games/dawn-of-kingdoms/engine/types";
import type { Heights } from "./landscape";
import { groundMaterial, teamMaterial, type SharedUniforms } from "./materials";
import {
  buildingModel,
  nodeModel,
  pointModel,
  relicModel,
  scaffoldModel,
  stumpModel,
  treeModel,
  wallSegmentModel,
} from "./models";

/* eslint-disable @typescript-eslint/no-magic-numbers -- placement of the
   drawn props: rise of sites, scales and refresh times */

/** A building as drawn this frame. */
type DrawnBuilding = {
  readonly id: number;
  readonly kind: BuildingKind;
  readonly owner: number;
  readonly x: number;
  readonly y: number;
  readonly progress: number;
  readonly complete: boolean;
  readonly hp: number;
};

/** Seconds between two rebuilds of the props. */
const PROPS_EVERY = 0.6;

/** Tree looks by map type. */
const TREE_LOOKS: Readonly<Record<string, readonly number[]>> = {
  continent: [0, 0, 2, 1],
  coast: [0, 2, 0, 2],
  highland: [1, 1, 0, 1],
  desert: [3, 3, 3, 0],
  north: [4, 1, 4, 4],
};

/** The buildings and props layer. */
export type BuildingsLayer = {
  /**
   * Draws the buildings of a frame.
   *
   * @param game - the game
   * @param viewer - the human's player id
   * @param dt - seconds since the last frame
   */
  readonly update: (game: Game, viewer: number, dt: number) => void;
  /**
   * Shows or hides the ghost of a building being placed.
   *
   * @param kind - the building, null for none
   * @param civ - the builder's civilisation
   * @param tiles - top-left tiles of every copy (several for walls)
   * @param ok - true when it may stand there
   */
  readonly ghost: (
    kind: BuildingKind | null,
    civ: CivId,
    tiles: readonly { x: number; y: number }[],
    ok: boolean,
  ) => void;
  /** Buildings drawn in the last frame, for effects. */
  readonly drawn: () => readonly DrawnBuilding[];
  readonly dispose: () => void;
};

/**
 * Creates the layer.
 *
 * @param scene - the scene
 * @param uniforms - the shared uniforms
 * @param heights - the ground heights
 * @param shadows - true to cast shadows
 * @returns the layer
 */
export function createBuildingsLayer(
  scene: THREE.Scene,
  uniforms: SharedUniforms,
  heights: Heights,
  shadows: boolean,
): BuildingsLayer {
  const material = teamMaterial(uniforms);
  const plain = groundMaterial(uniforms);
  const ghostMaterial = teamMaterial(uniforms, true);
  const meshes = new Map<string, THREE.InstancedMesh>();
  const geometries = new Map<string, THREE.BufferGeometry>();
  const used = new Map<string, number>();
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  const drawn: DrawnBuilding[] = [];
  let propsClock = PROPS_EVERY;
  let ghostMeshes: THREE.Mesh[] = [];

  /** The geometry for a key, made once. */
  const geometryOf = (
    key: string,
    make: () => THREE.BufferGeometry,
  ): THREE.BufferGeometry => {
    let geometry = geometries.get(key);
    if (geometry === undefined) {
      geometry = make();
      geometries.set(key, geometry);
    }
    return geometry;
  };

  /** Starts filling a mesh, grown to fit. */
  const slot = (
    key: string,
    make: () => THREE.BufferGeometry,
    mat: THREE.Material,
    need: number,
  ): THREE.InstancedMesh => {
    let mesh = meshes.get(key);
    if (mesh === undefined || mesh.instanceMatrix.count < need) {
      if (mesh !== undefined) {
        scene.remove(mesh);
        mesh.dispose();
      }
      mesh = new THREE.InstancedMesh(
        geometryOf(key, make),
        mat,
        Math.max(8, need * 2),
      );
      mesh.frustumCulled = false;
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      mesh.count = 0;
      scene.add(mesh);
      meshes.set(key, mesh);
    }
    return mesh;
  };

  /** Puts one instance into a mesh. */
  const put = (
    key: string,
    make: () => THREE.BufferGeometry,
    mat: THREE.Material,
    need: number,
    m: THREE.Matrix4,
    tint: number,
  ) => {
    const mesh = slot(key, make, mat, need);
    const index = used.get(key) ?? 0;
    if (index < mesh.instanceMatrix.count) {
      mesh.setMatrixAt(index, m);
      mesh.setColorAt(index, color.setHex(tint));
      used.set(key, index + 1);
    }
  };

  /** Closes the frame: counts and update flags. */
  const finish = (prefix: (key: string) => boolean) => {
    for (const [key, mesh] of meshes) {
      if (prefix(key)) {
        mesh.count = used.get(key) ?? 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) {
          mesh.instanceColor.needsUpdate = true;
        }
      }
    }
  };

  /** Rebuilds trees, stumps, mines, relics and points. */
  const props = (game: Game) => {
    const n = game.map.n;
    for (const key of [...used.keys()]) {
      if (key.startsWith("p:")) {
        used.delete(key);
      }
    }
    const looks = TREE_LOOKS[game.settings.mapType] ?? [0];
    const counts = new Map<string, number>();
    const keyOf = (kind: NodeKind, variant: number) =>
      kind === "tree" ? `p:tree${looks[variant % looks.length]}` : `p:${kind}`;
    for (const node of game.nodes) {
      const key = keyOf(node.kind, node.variant);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const node of game.nodes) {
      const key = keyOf(node.kind, node.variant);
      const look =
        node.kind === "tree" ? looks[node.variant % looks.length] : 0;
      const make = () =>
        node.kind === "tree"
          ? treeModel(look)
          : nodeModel(node.kind as Exclude<NodeKind, "tree">);
      const share =
        node.kind === "tree"
          ? 1
          : 0.55 + 0.45 * Math.min(1, node.amount / NODE_AMOUNT[node.kind]);
      const jitter = ((node.x * 13 + node.y * 7) % 10) / 10;
      const cx =
        node.kind === "carcass" ? node.x : node.x + 0.5 + (jitter - 0.5) * 0.2;
      const cy = node.kind === "carcass" ? node.y : node.y + 0.5;
      const ground = node.kind === "fish" ? -0.2 : heights.at(cx, cy);
      quaternion.setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        jitter * Math.PI * 2,
      );
      const size = node.kind === "tree" ? 0.85 + jitter * 0.35 : share;
      matrix.compose(
        position.set(cx, ground, cy),
        quaternion,
        scale.set(size, size, size),
      );
      put(key, make, plain, counts.get(key) ?? 1, matrix, 0xffffff);
    }
    let stumps = 0;
    for (let i = 0; i < n * n; i += 1) {
      stumps += game.map.stumps[i];
    }
    for (let i = 0; i < n * n; i += 1) {
      if (game.map.stumps[i] === 1) {
        const x = (i % n) + 0.5;
        const y = Math.floor(i / n) + 0.5;
        matrix.compose(
          position.set(x, heights.at(x, y), y),
          quaternion.identity(),
          scale.set(1, 1, 1),
        );
        put("p:stump", stumpModel, plain, stumps, matrix, 0xffffff);
      }
    }
    for (const point of game.points) {
      const tint =
        point.owner >= 0
          ? PLAYER_COLORS[game.players[point.owner].color]
          : GAIA_COLOR;
      matrix.compose(
        position.set(
          point.x,
          heights.at(point.x + 0.5, point.y + 0.5),
          point.y,
        ),
        quaternion.identity(),
        scale.set(1, 1, 1),
      );
      put("p:point", pointModel, material, game.points.length, matrix, tint);
    }
    finish((key) => key.startsWith("p:"));
  };

  return {
    update: (game, viewer, dt) => {
      const n = game.map.n;
      propsClock += dt;
      if (propsClock >= PROPS_EVERY) {
        propsClock = 0;
        props(game);
      }
      for (const key of [...used.keys()]) {
        if (key.startsWith("b:") || key.startsWith("r:")) {
          used.delete(key);
        }
      }
      drawn.length = 0;
      const me = game.players[viewer];
      const seen = (x: number, y: number, w: number) => {
        let any = game.settings.revealed || me === undefined;
        for (let ty = y; ty < y + w && !any; ty += 1) {
          for (let tx = x; tx < x + w && !any; tx += 1) {
            any = me.visible[ty * n + tx] === 1;
          }
        }
        return any;
      };
      for (const b of game.buildings) {
        if (isAlly(game, viewer, b.owner) || seen(b.x, b.y, b.w)) {
          drawn.push({
            id: b.id,
            kind: b.kind,
            owner: b.owner,
            x: b.x,
            y: b.y,
            progress: b.progress,
            complete: b.complete,
            hp: b.hp,
          });
        }
      }
      if (me !== undefined) {
        const live = new Set(drawn.map((d) => d.id));
        for (const memory of me.memory) {
          if (!live.has(memory.id)) {
            drawn.push({
              id: memory.id,
              kind: memory.kind,
              owner: memory.owner,
              x: memory.x,
              y: memory.y,
              progress: memory.complete ? 1 : 0.5,
              complete: memory.complete,
              hp: 1,
            });
          }
        }
      }
      const counts = new Map<string, number>();
      const keyOf = (d: DrawnBuilding) =>
        `b:${d.kind}|${game.players[d.owner]?.civ ?? "west"}`;
      for (const d of drawn) {
        counts.set(keyOf(d), (counts.get(keyOf(d)) ?? 0) + 1);
      }
      const wallAt = new Map<number, DrawnBuilding>();
      for (const d of drawn) {
        if (d.kind === "wall" || d.kind === "gate") {
          wallAt.set(d.y * n + d.x, d);
        }
      }
      for (const d of drawn) {
        const size = BUILDINGS[d.kind].size;
        const civ = game.players[d.owner]?.civ ?? "west";
        const cx = d.x + size / 2;
        const cy = d.y + size / 2;
        let ground = heights.at(cx, cy);
        for (const [ox, oy] of [
          [d.x, d.y],
          [d.x + size, d.y],
          [d.x, d.y + size],
          [d.x + size, d.y + size],
        ]) {
          ground = Math.min(ground, heights.at(ox, oy));
        }
        if (d.kind === "harbour") {
          ground = Math.max(ground, -0.05);
        }
        const rise = d.complete ? 1 : 0.15 + 0.85 * d.progress;
        const tint =
          d.owner >= 0
            ? PLAYER_COLORS[game.players[d.owner]?.color ?? 0]
            : GAIA_COLOR;
        matrix.compose(
          position.set(cx, ground, cy),
          quaternion.identity(),
          scale.set(1, rise, 1),
        );
        put(
          keyOf(d),
          () => buildingModel(d.kind, CIVS[civ].look),
          material,
          counts.get(keyOf(d)) ?? 1,
          matrix,
          tint,
        );
        if (!d.complete) {
          matrix.compose(
            position.set(cx, ground, cy),
            quaternion.identity(),
            scale.set(1, 1, 1),
          );
          put(
            `b:scaffold${size}`,
            () => scaffoldModel(size),
            plain,
            drawn.length,
            matrix,
            0xffffff,
          );
        }
        if (d.kind === "wall" || d.kind === "gate") {
          for (const [dx, dy, angle] of [
            [1, 0, 0],
            [0, 1, -Math.PI / 2],
            [-1, 0, Math.PI],
            [0, -1, Math.PI / 2],
          ]) {
            const other = wallAt.get((d.y + dy) * n + d.x + dx);
            if (other !== undefined && other.owner === d.owner) {
              quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
              matrix.compose(
                position.set(cx, ground, cy),
                quaternion,
                scale.set(1, rise, 1),
              );
              put(
                "b:segment",
                wallSegmentModel,
                material,
                wallAt.size * 4,
                matrix,
                tint,
              );
            }
          }
          quaternion.identity();
        }
      }
      const kept = game.buildings
        .filter((b) => b.relics.length > 0)
        .reduce((sum, b) => sum + b.relics.length, 0);
      for (const relic of game.relics) {
        let x = relic.x;
        let y = relic.y;
        let lift = 0;
        if (relic.carrier >= 0) {
          const monk = unitById(game, relic.carrier);
          x = monk?.x ?? x;
          y = monk?.y ?? y;
          lift = 0.95;
        } else if (relic.keeper >= 0) {
          const keeper = game.buildings.find((b) => b.id === relic.keeper);
          if (keeper !== undefined) {
            const index = keeper.relics.indexOf(relic.id);
            x = keeper.x + 0.4 + index * 0.45;
            y = keeper.y + keeper.h + 0.2;
          }
        }
        const visible =
          me === undefined ||
          me.explored[Math.floor(y) * n + Math.floor(x)] === 1;
        if (visible) {
          matrix.compose(
            position.set(x, heights.at(x, y) + lift, y),
            quaternion.identity(),
            scale.set(1, 1, 1),
          );
          put(
            "r:relic",
            relicModel,
            plain,
            game.relics.length + kept,
            matrix,
            0xffffff,
          );
        }
      }
      finish((key) => key.startsWith("b:") || key.startsWith("r:"));
    },
    ghost: (kind, civ, tiles, ok) => {
      for (const mesh of ghostMeshes) {
        scene.remove(mesh);
      }
      ghostMeshes = [];
      if (kind !== null) {
        const size = BUILDINGS[kind].size;
        const geometry = geometryOf(`g:${kind}|${civ}`, () =>
          buildingModel(kind, CIVS[civ].look),
        );
        ghostMaterial.color.setHex(ok ? 0x88ff88 : 0xff6666);
        for (const tile of tiles.slice(0, 64)) {
          const mesh = new THREE.Mesh(geometry, ghostMaterial);
          const cx = tile.x + size / 2;
          const cy = tile.y + size / 2;
          mesh.position.set(cx, heights.at(cx, cy), cy);
          ghostMeshes.push(mesh);
          scene.add(mesh);
        }
      }
    },
    drawn: () => drawn,
    dispose: () => {
      for (const mesh of meshes.values()) {
        mesh.dispose();
      }
      for (const geometry of geometries.values()) {
        geometry.dispose();
      }
      material.dispose();
      plain.dispose();
      ghostMaterial.dispose();
    },
  };
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
