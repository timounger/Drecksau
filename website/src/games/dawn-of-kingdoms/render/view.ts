/**
 * The 3D view of Dawn of Kingdoms: one WebGL canvas with the map, the
 * fog of war, buildings, units and effects, seen through the strategy
 * camera, and the picking that turns clicks into things on the map.
 *
 * @module
 * @remarks
 * Loaded on demand by the game hook, so three.js only reaches the browser
 * on this game's page. It reads the game and never changes it. Built on
 * IMPERAVIS's patterns: merged low-poly models with vertex colours,
 * instanced meshes and its post-processing chain for the glow of fire.
 */
import * as THREE from "three";
import { createPost, type Post } from "@/games/imperavis/render/post";
import type { QualityProfile as PostProfile } from "@/games/imperavis/render/quality";
import { cacheOf } from "@/games/dawn-of-kingdoms/engine/cache";
import { isAlly } from "@/games/dawn-of-kingdoms/engine/entities";
import type {
  BuildingKind,
  CivId,
  Game,
  GameEvent,
} from "@/games/dawn-of-kingdoms/engine/types";
import { createBuildingsLayer } from "./buildings-layer";
import { RtsCamera, type CameraState } from "./camera";
import { createEffectsLayer } from "./effects";
import { buildLandscape } from "./landscape";
import { createUniforms } from "./materials";
import { QUALITY_PROFILES, type Quality } from "./quality";
import { createUnitsLayer } from "./units-layer";

/** What lies under a point of the screen. */
export type Pick =
  | {
      readonly type: "unit";
      readonly id: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "building";
      readonly id: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "node";
      readonly id: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: "relic";
      readonly id: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly type: "ground"; readonly x: number; readonly y: number }
  | { readonly type: "none" };

/** What a frame cost. */
export type ViewStats = {
  readonly calls: number;
  readonly triangles: number;
  readonly cpuMs: number;
  readonly particles: number;
};

/** The view, as the game hook sees it. */
export type DokView = {
  /**
   * Draws one frame.
   *
   * @param game - the game
   * @param alpha - share of the way to the next step
   * @param dt - seconds since the last frame
   * @param selected - selected unit ids
   * @param selectedBuilding - selected building id, -1 for none
   */
  readonly render: (
    game: Game,
    alpha: number,
    dt: number,
    selected: ReadonlySet<number>,
    selectedBuilding: number,
  ) => void;
  /**
   * Takes in the events of the last steps (corpses, dust, sparks).
   *
   * @param game - the game
   * @param events - the events
   */
  readonly absorb: (game: Game, events: readonly GameEvent[]) => void;
  readonly pan: (right: number, down: number) => void;
  readonly lookAt: (x: number, y: number, jump?: boolean) => void;
  readonly rotate: (steps: number) => void;
  /**
   * Turns the camera freely.
   *
   * @param radians - positive anticlockwise
   */
  readonly rotateBy: (radians: number) => void;
  /** Turns the camera to the nearest quarter turn. */
  readonly snap: () => void;
  readonly zoom: (factor: number) => void;
  readonly camera: () => CameraState;
  /**
   * What lies under a point of the canvas.
   *
   * @param px - CSS pixels from the left
   * @param py - CSS pixels from the top
   * @param game - the game
   * @returns the pick
   */
  readonly pick: (px: number, py: number, game: Game) => Pick;
  /**
   * The ground point under a point of the canvas.
   *
   * @param px - CSS pixels
   * @param py - CSS pixels
   * @returns tiles, or null off the map
   */
  readonly groundAt: (
    px: number,
    py: number,
  ) => { x: number; y: number } | null;
  /**
   * Units drawn inside a screen rectangle.
   *
   * @param x0 - left, CSS pixels
   * @param y0 - top
   * @param x1 - right
   * @param y1 - bottom
   * @returns their ids
   */
  readonly unitsInRect: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ) => number[];
  /**
   * Units drawn on screen at all (for double-click selection).
   *
   * @returns their ids
   */
  readonly unitsOnScreen: () => number[];
  /**
   * Where a map point is drawn on the canvas.
   *
   * @param x - tiles
   * @param y - tiles
   * @returns CSS pixels
   */
  readonly screenOf: (x: number, y: number) => { x: number; y: number };
  readonly ghost: (
    kind: BuildingKind | null,
    civ: CivId,
    tiles: readonly { x: number; y: number }[],
    ok: boolean,
  ) => void;
  /** The ground corners seen by the camera, for the minimap frame. */
  readonly corners: () => { x: number; y: number }[];
  readonly stats: () => ViewStats;
  readonly dispose: () => void;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- light colours,
   strengths, shadow box and fog levels */

/** Fog texture values: unexplored, explored, in sight. */
const FOG_DARK = 0;
const FOG_SEEN = 110;
const FOG_LIT = 255;

/** Seconds between fog texture refreshes. */
const FOG_EVERY = 0.15;

/** Farthest the minimap frame reaches, in camera distances. */
const FRAME_REACH = 4;

/** How near a unit must be to a click, CSS pixels. */
const PICK_PX = 22;

/**
 * Makes the view on a canvas.
 *
 * @param canvas - the canvas
 * @param game - the game at the start
 * @param viewer - the human's player id
 * @param quality - graphics level
 * @returns the view, or null without WebGL
 */
export function createView(
  canvas: HTMLCanvasElement,
  game: Game,
  viewer: number,
  quality: Quality,
): DokView | null {
  const profile = QUALITY_PROFILES[quality];
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: profile.antialias,
      powerPreference: "high-performance",
    });
  } catch {
    renderer = null;
  }
  return renderer === null
    ? null
    : makeView(renderer, canvas, game, viewer, profile);
}

/**
 * The view once there is a renderer.
 *
 * @param renderer - the renderer
 * @param canvas - the canvas
 * @param game - the game
 * @param viewer - the human's player id
 * @param profile - the graphics level
 * @returns the view
 */
function makeView(
  renderer: THREE.WebGLRenderer,
  canvas: HTMLCanvasElement,
  game: Game,
  viewer: number,
  profile: QualityProfile,
): DokView {
  const n = game.map.n;
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14110d);
  scene.fog = new THREE.Fog(0x14110d, 80, 260);
  const uniforms = createUniforms(n);
  const start = game.map.starts[viewer] ?? { x: n / 2, y: n / 2 };
  const eye = new RtsCamera(n, start.x + 2, start.y + 2);
  const sky = new THREE.HemisphereLight(0xdfeaff, 0x5b5040, 1.5);
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.4);
  sun.castShadow = profile.shadows;
  sun.shadow.mapSize.set(profile.shadowSize, profile.shadowSize);
  const reach = 40;
  sun.shadow.camera.left = -reach;
  sun.shadow.camera.right = reach;
  sun.shadow.camera.top = reach;
  sun.shadow.camera.bottom = -reach;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 200;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sky, sun, sun.target);
  const landscape = buildLandscape(game, uniforms, profile.waves);
  scene.add(landscape.group);
  const units = createUnitsLayer(
    scene,
    uniforms,
    landscape.heights,
    profile.shadows,
  );
  const buildings = createBuildingsLayer(
    scene,
    uniforms,
    landscape.heights,
    profile.shadows,
  );
  const effects = createEffectsLayer(
    scene,
    landscape.heights,
    profile.particles,
  );
  const post: Post = createPost(renderer, scene, eye.camera);
  post.setProfile(postProfile(profile));
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const project = new THREE.Vector3();
  const size = { width: 0, height: 0, ratio: 0 };
  let fogClock = FOG_EVERY;
  let cost = 0;
  let disposed = false;
  let time = 0;

  /** The ground point under a canvas point, refined against the heights. */
  const groundAt = (px: number, py: number) => {
    pointer.set(
      (px / Math.max(1, size.width)) * 2 - 1,
      -(py / Math.max(1, size.height)) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, eye.camera);
    const ray = raycaster.ray;
    let h = 0;
    let hit: { x: number; y: number } | null = null;
    for (let pass = 0; pass < 4; pass += 1) {
      if (Math.abs(ray.direction.y) > 1e-6) {
        const t = (h - ray.origin.y) / ray.direction.y;
        const x = ray.origin.x + ray.direction.x * t;
        const z = ray.origin.z + ray.direction.z * t;
        hit = { x, y: z };
        h = landscape.heights.at(x, z);
      }
    }
    return hit !== null && hit.x >= 0 && hit.y >= 0 && hit.x < n && hit.y < n
      ? hit
      : null;
  };

  /** Where a world point lands on the canvas. */
  const toScreen = (x: number, h: number, y: number) => {
    project.set(x, h, y).project(eye.camera);
    return {
      sx: ((project.x + 1) / 2) * size.width,
      sy: ((1 - project.y) / 2) * size.height,
      front: project.z < 1,
    };
  };

  return {
    render: (now, alpha, dt, selected, selectedBuilding) => {
      if (!disposed) {
        const began = performance.now();
        time += dt;
        const ratio = Math.min(
          window.devicePixelRatio || 1,
          profile.pixelRatio,
        );
        const width = Math.max(1, canvas.clientWidth);
        const height = Math.max(1, canvas.clientHeight);
        if (
          width !== size.width ||
          height !== size.height ||
          ratio !== size.ratio
        ) {
          size.width = width;
          size.height = height;
          size.ratio = ratio;
          renderer.setPixelRatio(ratio);
          renderer.setSize(width, height, false);
          post.setSize(width, height, ratio);
        }
        const look = eye.state();
        eye.update(dt, width / height, landscape.heights.at(look.x, look.y));
        const target = eye.state();
        sun.target.position.set(target.x, 0, target.y);
        sun.position.set(target.x + 30, 60, target.y + 20);
        sun.target.updateMatrixWorld();
        const shadowReach = Math.max(25, target.distance * 1.2);
        sun.shadow.camera.left = -shadowReach;
        sun.shadow.camera.right = shadowReach;
        sun.shadow.camera.top = shadowReach;
        sun.shadow.camera.bottom = -shadowReach;
        sun.shadow.camera.updateProjectionMatrix();
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.near = target.distance * 2.2;
          scene.fog.far = target.distance * 5 + 60;
        }
        fogClock += dt;
        if (fogClock >= FOG_EVERY) {
          fogClock = 0;
          const me = now.players[viewer];
          const data = uniforms.fog.value.image.data as Uint8Array;
          for (let i = 0; i < n * n; i += 1) {
            const lit =
              now.settings.revealed || me === undefined || me.visible[i] === 1;
            const explored = me === undefined || me.explored[i] === 1;
            data[i] = lit ? FOG_LIT : explored ? FOG_SEEN : FOG_DARK;
          }
          uniforms.fog.value.needsUpdate = true;
        }
        uniforms.time.value = time;
        units.update(now, alpha, dt, viewer, selected, eye.camera);
        buildings.update(now, viewer, dt);
        effects.update(
          now,
          dt,
          alpha,
          buildings.drawn(),
          selectedBuilding,
          ratio,
        );
        renderer.info.reset();
        post.render({ night: 0, sun: 1, flash: 0 });
        cost += (performance.now() - began - cost) * 0.05;
      }
    },
    absorb: (now, events) => {
      units.absorb(events);
      const me = now.players[viewer];
      effects.absorb(events, (x, y) => {
        const tile = Math.floor(y) * n + Math.floor(x);
        return (
          now.settings.revealed || me === undefined || me.visible[tile] === 1
        );
      });
    },
    pan: (right, down) => eye.pan(right, down),
    lookAt: (x, y, jump) => eye.lookAt(x, y, jump),
    rotate: (steps) => eye.rotate(steps),
    rotateBy: (radians) => eye.rotateBy(radians),
    snap: () => eye.snap(),
    zoom: (factor) => eye.zoom(factor),
    camera: () => eye.state(),
    groundAt,
    pick: (px, py, now) => {
      let best: Pick = { type: "none" };
      let bestD = PICK_PX;
      for (const unit of units.drawn()) {
        const screen = toScreen(unit.x, unit.h, unit.y);
        const d = Math.hypot(screen.sx - px, screen.sy - py);
        if (screen.front && d < bestD) {
          bestD = d;
          best = { type: "unit", id: unit.id, x: unit.x, y: unit.y };
        }
      }
      const ground = groundAt(px, py);
      if (best.type === "none" && ground !== null) {
        const cache = cacheOf(now);
        const tx = Math.floor(ground.x);
        const ty = Math.floor(ground.y);
        const tile = ty * n + tx;
        const me = now.players[viewer];
        const buildingId = cache.buildingAt[tile];
        const building = cache.buildings.get(buildingId);
        const seenNow =
          now.settings.revealed || me === undefined || me.visible[tile] === 1;
        const memory = me?.memory.find(
          (m) =>
            tile >= 0 &&
            tx >= m.x &&
            ty >= m.y &&
            tx < m.x + 5 &&
            ty < m.y + 5 &&
            m.id === buildingId,
        );
        const node = cache.nodes.get(cache.nodeAt[tile]);
        const relic = now.relics.find(
          (r) =>
            r.keeper < 0 &&
            r.carrier < 0 &&
            Math.hypot(r.x - ground.x, r.y - ground.y) < 0.8,
        );
        if (
          building !== undefined &&
          (isAlly(now, viewer, building.owner) ||
            seenNow ||
            memory !== undefined)
        ) {
          best = {
            type: "building",
            id: building.id,
            x: ground.x,
            y: ground.y,
          };
        } else if (
          relic !== undefined &&
          me !== undefined &&
          me.explored[tile] === 1
        ) {
          best = { type: "relic", id: relic.id, x: relic.x, y: relic.y };
        } else if (
          node !== undefined &&
          (me === undefined || me.explored[tile] === 1)
        ) {
          best = { type: "node", id: node.id, x: ground.x, y: ground.y };
        } else {
          const carcass = now.nodes.find(
            (nd) =>
              nd.kind === "carcass" &&
              Math.hypot(nd.x - ground.x, nd.y - ground.y) < 0.9,
          );
          best =
            carcass !== undefined
              ? { type: "node", id: carcass.id, x: ground.x, y: ground.y }
              : { type: "ground", x: ground.x, y: ground.y };
        }
      }
      return best;
    },
    unitsInRect: (x0, y0, x1, y1) => {
      const ids: number[] = [];
      const left = Math.min(x0, x1);
      const right = Math.max(x0, x1);
      const top = Math.min(y0, y1);
      const bottom = Math.max(y0, y1);
      for (const unit of units.drawn()) {
        const screen = toScreen(unit.x, unit.h, unit.y);
        if (
          screen.front &&
          screen.sx >= left &&
          screen.sx <= right &&
          screen.sy >= top &&
          screen.sy <= bottom
        ) {
          ids.push(unit.id);
        }
      }
      return ids;
    },
    unitsOnScreen: () => {
      const ids: number[] = [];
      for (const unit of units.drawn()) {
        const screen = toScreen(unit.x, unit.h, unit.y);
        if (
          screen.front &&
          screen.sx >= 0 &&
          screen.sx <= size.width &&
          screen.sy >= 0 &&
          screen.sy <= size.height
        ) {
          ids.push(unit.id);
        }
      }
      return ids;
    },
    screenOf: (x, y) => {
      const screen = toScreen(x, landscape.heights.at(x, y), y);
      return { x: screen.sx, y: screen.sy };
    },
    ghost: (kind, civ, tiles, ok) => buildings.ghost(kind, civ, tiles, ok),
    corners: () => {
      // Each screen corner's ray meets the ground plane, wherever that is;
      // rays at or above the horizon are cut off at a far distance. The
      // minimap clips the shape to the map.
      const reach = eye.state().distance * FRAME_REACH;
      return [
        [0, 0],
        [size.width, 0],
        [size.width, size.height],
        [0, size.height],
      ].map(([px, py]) => {
        pointer.set(
          (px / Math.max(1, size.width)) * 2 - 1,
          -(py / Math.max(1, size.height)) * 2 + 1,
        );
        raycaster.setFromCamera(pointer, eye.camera);
        const { origin, direction } = raycaster.ray;
        const down = -direction.y;
        const flat = Math.hypot(direction.x, direction.z) || 1;
        const t =
          down > 1e-3 ? Math.min(origin.y / down, reach / flat) : reach / flat;
        return { x: origin.x + direction.x * t, y: origin.z + direction.z * t };
      });
    },
    stats: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      cpuMs: cost,
      particles: effects.count(),
    }),
    dispose: () => {
      if (!disposed) {
        disposed = true;
        units.dispose();
        buildings.dispose();
        effects.dispose();
        landscape.dispose();
        post.dispose();
        uniforms.fog.value.dispose();
        scene.clear();
        renderer.renderLists.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      }
    },
  };
}

/** The drawing profile. */
type QualityProfile = (typeof QUALITY_PROFILES)[Quality];

/**
 * What IMPERAVIS's post chain is asked for: the glow of fire on high.
 *
 * @param profile - the graphics level
 * @returns the profile the chain reads
 */
function postProfile(profile: QualityProfile): PostProfile {
  return {
    pixelRatio: profile.pixelRatio,
    shadowSize: profile.shadowSize,
    shadowSoftness: 1,
    bloom: profile.bloom,
    // The chain only glows by day together with its ambient occlusion.
    occlusion: profile.bloom,
    vegetation: 0,
    detail: 0,
    water: 0,
    ground: 0,
    wind: false,
  };
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
