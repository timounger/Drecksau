/**
 * The ground: a height field built from the terrain (hills rise,
 * mountains tower, water sinks), coloured per terrain with fine noise,
 * and the water surface over it.
 *
 * @module
 * @remarks
 * The engine is flat; heights exist only in the picture. {@link Heights}
 * gives the drawn height at any point so units, buildings and trees stand
 * on the ground they are drawn on.
 */
import * as THREE from "three";
import {
  TERRAINS,
  TERRAIN_INDEX,
} from "@/games/dawn-of-kingdoms/engine/config/world";
import { hash2 } from "@/games/dawn-of-kingdoms/engine/random";
import type { Game } from "@/games/dawn-of-kingdoms/engine/types";
import {
  groundMaterial,
  waterMaterial,
  type SharedUniforms,
} from "./materials";

/* eslint-disable @typescript-eslint/no-magic-numbers -- landscape shaping:
   heights per terrain, smoothing and colour noise */

/** Drawn height of each terrain, tiles. */
const TERRAIN_HEIGHT: readonly number[] = [
  0, 0, 0.05, 0.7, 2.6, 0, -0.05, 0.1, -0.1, -0.35, -0.7, -1.2,
];

/** Height of the water surface. */
export const WATER_LEVEL = -0.22;

/** The drawn heights of the map. */
export type Heights = {
  readonly n: number;
  /** Height per grid corner, (n+1) by (n+1). */
  readonly corners: Float32Array;
  /**
   * The height at a point.
   *
   * @param x - tiles
   * @param y - tiles
   * @returns height in tiles
   */
  readonly at: (x: number, y: number) => number;
};

/** The ground meshes. */
export type Landscape = {
  readonly group: THREE.Group;
  readonly heights: Heights;
  /** Paints stumps of felled trees into the ground colour. */
  readonly dispose: () => void;
};

/**
 * Works out the drawn heights from the terrain.
 *
 * @param game - the game
 * @returns the heights
 */
export function buildHeights(game: Game): Heights {
  const n = game.map.n;
  const tile = new Float32Array(n * n);
  for (let i = 0; i < n * n; i += 1) {
    const x = i % n;
    const y = Math.floor(i / n);
    const base = TERRAIN_HEIGHT[game.map.terrain[i]] ?? 0;
    const bump =
      game.map.terrain[i] === TERRAIN_INDEX.mountain
        ? hash2(x, y, game.seed) * 1.4
        : hash2(x, y, game.seed) * 0.06;
    tile[i] = base + bump;
  }
  // Two passes of smoothing so slopes are soft.
  for (let pass = 0; pass < 2; pass += 1) {
    const copy = tile.slice();
    for (let y = 1; y < n - 1; y += 1) {
      for (let x = 1; x < n - 1; x += 1) {
        const i = y * n + x;
        const keep = game.map.terrain[i] === TERRAIN_INDEX.mountain ? 0.6 : 0.4;
        tile[i] =
          copy[i] * keep +
          ((copy[i - 1] + copy[i + 1] + copy[i - n] + copy[i + n]) / 4) *
            (1 - keep);
      }
    }
  }
  const corners = new Float32Array((n + 1) * (n + 1));
  for (let y = 0; y <= n; y += 1) {
    for (let x = 0; x <= n; x += 1) {
      let sum = 0;
      let count = 0;
      for (const [dx, dy] of [
        [-1, -1],
        [0, -1],
        [-1, 0],
        [0, 0],
      ]) {
        const tx = x + dx;
        const ty = y + dy;
        if (tx >= 0 && ty >= 0 && tx < n && ty < n) {
          sum += tile[ty * n + tx];
          count += 1;
        }
      }
      corners[y * (n + 1) + x] = count > 0 ? sum / count : 0;
    }
  }
  const at = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(n - 1e-3, x));
    const cy = Math.max(0, Math.min(n - 1e-3, y));
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const fx = cx - x0;
    const fy = cy - y0;
    const row = n + 1;
    const a = corners[y0 * row + x0];
    const b = corners[y0 * row + x0 + 1];
    const c = corners[(y0 + 1) * row + x0];
    const d = corners[(y0 + 1) * row + x0 + 1];
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  };
  return { n, corners, at };
}

/**
 * Builds the ground and the water.
 *
 * @param game - the game
 * @param uniforms - the shared uniforms
 * @param waves - true for moving water
 * @returns the landscape
 */
export function buildLandscape(
  game: Game,
  uniforms: SharedUniforms,
  waves: boolean,
): Landscape {
  const n = game.map.n;
  const heights = buildHeights(game);
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(n, n, n, n);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(n / 2, 0, n / 2);
  const position = geometry.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(position.count * 3);
  const tint = new THREE.Color();
  const mix = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const x = Math.round(position.getX(i));
    const z = Math.round(position.getZ(i));
    position.setY(i, heights.corners[z * (n + 1) + x]);
    // Average the colours of the tiles meeting at this corner.
    tint.setRGB(0, 0, 0);
    let count = 0;
    for (const [dx, dy] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ]) {
      const tx = x + dx;
      const ty = z + dy;
      if (tx >= 0 && ty >= 0 && tx < n && ty < n) {
        mix.setHex(TERRAINS[game.map.terrain[ty * n + tx]].color);
        tint.add(mix);
        count += 1;
      }
    }
    tint.multiplyScalar(1 / Math.max(1, count));
    const noise = 0.92 + hash2(x * 3, z * 5, game.seed + 11) * 0.14;
    const h = heights.corners[z * (n + 1) + x];
    const light = h > 1.4 ? 1.08 : 1;
    colors[i * 3] = tint.r * noise * light;
    colors[i * 3 + 1] = tint.g * noise * light;
    colors[i * 3 + 2] = tint.b * noise * light;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.deleteAttribute("uv");
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, groundMaterial(uniforms));
  ground.receiveShadow = true;
  group.add(ground);
  const hasWater = game.map.terrain.some((value) => TERRAINS[value].sail);
  let water: THREE.Mesh | null = null;
  if (hasWater) {
    const segments = waves ? Math.min(256, n * 2) : 1;
    const plane = new THREE.PlaneGeometry(n + 40, n + 40, segments, segments);
    plane.rotateX(-Math.PI / 2);
    plane.translate(n / 2, WATER_LEVEL, n / 2);
    water = new THREE.Mesh(plane, waterMaterial(uniforms, waves));
    water.renderOrder = 1;
    group.add(water);
  }
  return {
    group,
    heights,
    dispose: () => {
      geometry.dispose();
      (ground.material as THREE.Material).dispose();
      if (water !== null) {
        water.geometry.dispose();
        (water.material as THREE.Material).dispose();
      }
    },
  };
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
