/**
 * Drawing the units: one instanced mesh per kind for bodies and one for
 * arms, animated by what each unit does - idle, walk, run, work, gather,
 * build, repair, attack, defend - and the fallen as they die.
 *
 * @module
 * @remarks
 * Only units the human may see are drawn: its own and allied ones, and
 * others in sight. Positions are blended between the last two simulation
 * steps, so movement is smooth at any frame rate. Selection rings, health
 * bars and carried loads are instanced too, so a battle of hundreds costs
 * a few dozen draw calls.
 */
import * as THREE from "three";
import {
  GAIA_COLOR,
  PLAYER_COLORS,
} from "@/games/dawn-of-kingdoms/engine/config/civs";
import {
  UNITS,
  UNIT_KINDS,
} from "@/games/dawn-of-kingdoms/engine/config/units";
import { isAlly } from "@/games/dawn-of-kingdoms/engine/entities";
import { unitStats } from "@/games/dawn-of-kingdoms/engine/stats";
import type {
  Game,
  GameEvent,
  ResourceKind,
  Unit,
  UnitKind,
} from "@/games/dawn-of-kingdoms/engine/types";
import type { Heights } from "./landscape";
import { WATER_LEVEL } from "./landscape";
import { teamMaterial, type SharedUniforms } from "./materials";
import { unitModel, type UnitModel } from "./models";

/* eslint-disable @typescript-eslint/no-magic-numbers -- animation timing,
   swing angles, ring and bar sizes */

/** A fallen unit, drawn while it dies. */
type Corpse = {
  readonly kind: UnitKind;
  readonly owner: number;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  t: number;
};

/** Seconds a corpse lies before it sinks away. */
const CORPSE_SECONDS = 6;

/** Colours of carried loads. */
const LOAD_COLORS: Readonly<Record<ResourceKind, number>> = {
  food: 0xc2463a,
  wood: 0x8a5a30,
  gold: 0xe0be45,
  stone: 0xa7a39a,
};

/** One kind's meshes. */
type KindMeshes = {
  readonly model: UnitModel;
  body: THREE.InstancedMesh;
  arm: THREE.InstancedMesh;
  capacity: number;
};

/** The units layer. */
export type UnitsLayer = {
  /**
   * Draws the units of a frame.
   *
   * @param game - the game
   * @param alpha - share of the way from the last step to the next
   * @param dt - seconds since the last frame
   * @param viewer - the human's player id
   * @param selected - selected ids
   * @param camera - for the health bars to face it
   */
  readonly update: (
    game: Game,
    alpha: number,
    dt: number,
    viewer: number,
    selected: ReadonlySet<number>,
    camera: THREE.Camera,
  ) => void;
  /**
   * Takes in the events of the last steps (for the fallen).
   *
   * @param events - the events
   */
  readonly absorb: (events: readonly GameEvent[]) => void;
  /** Screen points of the drawn units, for picking and box selection. */
  readonly drawn: () => readonly {
    readonly id: number;
    readonly x: number;
    readonly y: number;
    readonly h: number;
  }[];
  readonly dispose: () => void;
};

/**
 * Creates the units layer.
 *
 * @param scene - the scene
 * @param uniforms - the shared uniforms
 * @param heights - the ground heights
 * @param shadows - true to cast shadows
 * @returns the layer
 */
export function createUnitsLayer(
  scene: THREE.Scene,
  uniforms: SharedUniforms,
  heights: Heights,
  shadows: boolean,
): UnitsLayer {
  const material = teamMaterial(uniforms);
  const kinds = new Map<UnitKind, KindMeshes>();
  const corpses: Corpse[] = [];
  const shown: { id: number; x: number; y: number; h: number }[] = [];
  const matrix = new THREE.Matrix4();
  const armMatrix = new THREE.Matrix4();
  const bodyMatrix = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const color = new THREE.Color();
  let clock = 0;

  const ringGeometry = new THREE.RingGeometry(0.85, 1, 24);
  ringGeometry.rotateX(-Math.PI / 2);
  const ringMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  let rings: THREE.InstancedMesh = new THREE.InstancedMesh(
    ringGeometry,
    ringMaterial,
    64,
  );
  rings.frustumCulled = false;
  scene.add(rings);
  const barGeometry = new THREE.PlaneGeometry(1, 0.09);
  const barMaterial = new THREE.MeshBasicMaterial({
    depthTest: false,
    transparent: true,
  });
  let bars: THREE.InstancedMesh = new THREE.InstancedMesh(
    barGeometry,
    barMaterial,
    128,
  );
  bars.frustumCulled = false;
  bars.renderOrder = 10;
  scene.add(bars);
  const loadGeometry = new THREE.BoxGeometry(0.18, 0.16, 0.14);
  const loadMaterial = new THREE.MeshLambertMaterial();
  let loads: THREE.InstancedMesh = new THREE.InstancedMesh(
    loadGeometry,
    loadMaterial,
    64,
  );
  loads.frustumCulled = false;
  scene.add(loads);

  /** The meshes of a kind, grown to fit. */
  const meshesOf = (kind: UnitKind, count: number): KindMeshes => {
    let entry = kinds.get(kind);
    if (entry === undefined || entry.capacity < count) {
      const model = entry?.model ?? unitModel(kind);
      const capacity = Math.max(16, count * 2);
      if (entry !== undefined) {
        scene.remove(entry.body, entry.arm);
        entry.body.dispose();
        entry.arm.dispose();
      }
      const body = new THREE.InstancedMesh(model.body, material, capacity);
      const arm = new THREE.InstancedMesh(model.arm, material, capacity);
      for (const mesh of [body, arm]) {
        mesh.frustumCulled = false;
        mesh.castShadow = shadows;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.setColorAt(0, color.setHex(0xffffff));
        scene.add(mesh);
      }
      entry = { model, body, arm, capacity };
      kinds.set(kind, entry);
    }
    return entry;
  };

  /** Grows a helper mesh. */
  const grow = (
    mesh: THREE.InstancedMesh,
    count: number,
  ): THREE.InstancedMesh => {
    let result = mesh;
    if (mesh.instanceMatrix.count < count) {
      const next = new THREE.InstancedMesh(
        mesh.geometry,
        mesh.material,
        count * 2,
      );
      next.frustumCulled = false;
      next.renderOrder = mesh.renderOrder;
      scene.remove(mesh);
      mesh.dispose();
      scene.add(next);
      result = next;
    }
    return result;
  };

  return {
    absorb: (events) => {
      for (const event of events) {
        if (event.type === "died") {
          corpses.push({
            kind: event.kind,
            owner: event.owner,
            x: event.x,
            y: event.y,
            angle: Math.atan2(event.fx, event.fy),
            t: 0,
          });
        }
      }
      if (corpses.length > 400) {
        corpses.splice(0, corpses.length - 400);
      }
    },
    update: (game, alpha, dt, viewer, selected, camera) => {
      clock += dt;
      shown.length = 0;
      const n = game.map.n;
      const me = game.players[viewer];
      const byKind = new Map<UnitKind, Unit[]>();
      for (const unit of game.units) {
        const tile = Math.floor(unit.y) * n + Math.floor(unit.x);
        const visible =
          game.settings.revealed ||
          me === undefined ||
          isAlly(game, viewer, unit.owner) ||
          me.visible[tile] === 1;
        if (unit.aboard < 0 && unit.hp > 0 && visible) {
          let list = byKind.get(unit.kind);
          if (list === undefined) {
            list = [];
            byKind.set(unit.kind, list);
          }
          list.push(unit);
        }
      }
      const corpseByKind = new Map<UnitKind, Corpse[]>();
      for (const corpse of corpses) {
        corpse.t += dt;
        const tile = Math.floor(corpse.y) * n + Math.floor(corpse.x);
        if (
          corpse.t < CORPSE_SECONDS &&
          (me === undefined || me.explored[tile] === 1)
        ) {
          let list = corpseByKind.get(corpse.kind);
          if (list === undefined) {
            list = [];
            corpseByKind.set(corpse.kind, list);
          }
          list.push(corpse);
        }
      }
      while (corpses.length > 0 && corpses[0].t >= CORPSE_SECONDS) {
        corpses.shift();
      }
      let ringCount = 0;
      let barCount = 0;
      let loadCount = 0;
      const ringWanted = selected.size;
      rings = grow(rings, ringWanted + 1);
      bars = grow(bars, (game.units.length + 1) * 2);
      loads = grow(loads, game.units.length + 1);
      const camQuat = camera.quaternion;
      for (const kind of UNIT_KINDS) {
        const list = byKind.get(kind) ?? [];
        const dead = corpseByKind.get(kind) ?? [];
        const total = list.length + dead.length;
        const entry =
          total > 0 || kinds.has(kind) ? meshesOf(kind, total) : null;
        if (entry !== null) {
          const info = UNITS[kind];
          const water = info.pass === "water";
          let k = 0;
          for (const unit of list) {
            const x = unit.px + (unit.x - unit.px) * alpha;
            const y = unit.py + (unit.y - unit.py) * alpha;
            const ground = water ? WATER_LEVEL : heights.at(x, y);
            const angle = Math.atan2(unit.fx, unit.fy);
            const phase = clock + unit.id * 0.37;
            const pose = poseOf(unit, phase, water);
            position.set(x, ground + pose.bob, y);
            euler.set(pose.lean, angle, pose.roll);
            quaternion.setFromEuler(euler);
            matrix.compose(position, quaternion, scale);
            entry.body.setMatrixAt(k, matrix);
            bodyMatrix.copy(matrix);
            local.makeTranslation(
              entry.model.shoulder.x,
              entry.model.shoulder.y,
              entry.model.shoulder.z + pose.thrust,
            );
            armMatrix.makeRotationX(pose.arm);
            local.multiply(armMatrix);
            armMatrix.multiplyMatrices(matrix, local);
            entry.arm.setMatrixAt(k, armMatrix);
            const tint =
              unit.owner >= 0
                ? PLAYER_COLORS[game.players[unit.owner]?.color ?? 0]
                : GAIA_COLOR;
            color.setHex(tint);
            entry.body.setColorAt(k, color);
            entry.arm.setColorAt(k, color);
            k += 1;
            const top = water
              ? 1.6
              : info.pass === "large"
                ? 1.3
                : info.tags.includes("cavalry")
                  ? 1.25
                  : 0.85;
            shown.push({ id: unit.id, x, y, h: ground + top / 2 });
            if (
              selected.has(unit.id) &&
              ringCount < rings.instanceMatrix.count
            ) {
              const r = info.radius + 0.18;
              matrix.compose(
                position.set(x, ground + 0.04, y),
                quaternion.identity(),
                new THREE.Vector3(r, 1, r),
              );
              rings.setMatrixAt(ringCount, matrix);
              rings.setColorAt(
                ringCount,
                color.setHex(
                  unit.owner === viewer
                    ? 0x7cf07c
                    : isAlly(game, viewer, unit.owner)
                      ? 0xf0e07c
                      : 0xf05c4c,
                ),
              );
              ringCount += 1;
            }
            const max = unitStats(game, unit.owner, unit.kind).hp;
            if (
              (selected.has(unit.id) || unit.hp < max) &&
              info.pop > 0 &&
              barCount + 2 <= bars.instanceMatrix.count
            ) {
              const share = Math.max(0, Math.min(1, unit.hp / max));
              const width = Math.max(0.5, info.radius * 2.2);
              position.set(x, ground + top + 0.25, y);
              matrix.compose(position, camQuat, new THREE.Vector3(width, 1, 1));
              bars.setMatrixAt(barCount, matrix);
              bars.setColorAt(barCount, color.setHex(0x1b1b1b));
              barCount += 1;
              const offset = new THREE.Vector3(
                (-(1 - share) * width) / 2,
                0,
                0.001,
              ).applyQuaternion(camQuat);
              matrix.compose(
                position.add(offset),
                camQuat,
                new THREE.Vector3(width * share, 0.8, 1),
              );
              bars.setMatrixAt(barCount, matrix);
              bars.setColorAt(
                barCount,
                color.setHex(
                  share > 0.6 ? 0x5bd15b : share > 0.3 ? 0xe8c33f : 0xe0503c,
                ),
              );
              barCount += 1;
            }
            if (
              unit.carry !== null &&
              unit.carried > 0 &&
              loadCount < loads.instanceMatrix.count
            ) {
              local.makeTranslation(0, 0.62, -0.14);
              armMatrix.multiplyMatrices(bodyMatrix, local);
              loads.setMatrixAt(loadCount, armMatrix);
              loads.setColorAt(
                loadCount,
                color.setHex(LOAD_COLORS[unit.carry]),
              );
              loadCount += 1;
            }
          }
          for (const corpse of dead) {
            const fall = Math.min(1, corpse.t / 0.6);
            const sink = Math.max(0, corpse.t - (CORPSE_SECONDS - 1.5)) * 0.5;
            const ground = water
              ? WATER_LEVEL - sink * 2
              : heights.at(corpse.x, corpse.y) - sink;
            position.set(corpse.x, ground, corpse.y);
            euler.set(
              0,
              corpse.angle,
              (Math.PI / 2) * fall * (water ? 0.6 : 1),
            );
            quaternion.setFromEuler(euler);
            matrix.compose(position, quaternion, scale);
            entry.body.setMatrixAt(k, matrix);
            local.makeTranslation(
              entry.model.shoulder.x,
              entry.model.shoulder.y,
              entry.model.shoulder.z,
            );
            armMatrix.multiplyMatrices(matrix, local);
            entry.arm.setMatrixAt(k, armMatrix);
            color
              .setHex(
                corpse.owner >= 0
                  ? PLAYER_COLORS[game.players[corpse.owner]?.color ?? 0]
                  : GAIA_COLOR,
              )
              .multiplyScalar(0.7);
            entry.body.setColorAt(k, color);
            entry.arm.setColorAt(k, color);
            k += 1;
          }
          entry.body.count = k;
          entry.arm.count = k;
          entry.body.instanceMatrix.needsUpdate = true;
          entry.arm.instanceMatrix.needsUpdate = true;
          if (entry.body.instanceColor !== null) {
            entry.body.instanceColor.needsUpdate = true;
          }
          if (entry.arm.instanceColor !== null) {
            entry.arm.instanceColor.needsUpdate = true;
          }
        }
      }
      rings.count = ringCount;
      rings.instanceMatrix.needsUpdate = true;
      if (rings.instanceColor !== null) {
        rings.instanceColor.needsUpdate = true;
      }
      bars.count = barCount;
      bars.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor !== null) {
        bars.instanceColor.needsUpdate = true;
      }
      loads.count = loadCount;
      loads.instanceMatrix.needsUpdate = true;
      if (loads.instanceColor !== null) {
        loads.instanceColor.needsUpdate = true;
      }
    },
    drawn: () => shown,
    dispose: () => {
      for (const entry of kinds.values()) {
        entry.body.dispose();
        entry.arm.dispose();
        entry.model.body.dispose();
        entry.model.arm.dispose();
      }
      material.dispose();
      for (const mesh of [rings, bars, loads]) {
        mesh.dispose();
      }
      ringGeometry.dispose();
      ringMaterial.dispose();
      barGeometry.dispose();
      barMaterial.dispose();
      loadGeometry.dispose();
      loadMaterial.dispose();
    },
  };
}

/** The pose of a unit in one frame. */
type Pose = {
  readonly bob: number;
  readonly lean: number;
  readonly roll: number;
  readonly arm: number;
  readonly thrust: number;
};

/**
 * How a unit stands, walks, works or fights right now.
 *
 * @param unit - the unit
 * @param t - its animation clock
 * @param water - true for ships
 * @returns the pose
 */
function poseOf(unit: Unit, t: number, water: boolean): Pose {
  let pose: Pose;
  const ram = unit.kind === "ram";
  if (water) {
    pose = {
      bob: Math.sin(t * 1.6) * 0.04,
      lean: Math.sin(t * 1.1) * 0.03,
      roll: Math.sin(t * 1.3) * 0.05,
      arm: Math.sin(t * 0.8) * 0.05,
      thrust: 0,
    };
  } else {
    switch (unit.act) {
      case "walk":
        pose = {
          bob: Math.abs(Math.sin(t * 8)) * 0.04,
          lean: 0.04,
          roll: 0,
          arm: Math.sin(t * 8) * 0.5,
          thrust: 0,
        };
        break;
      case "run":
        pose = {
          bob: Math.abs(Math.sin(t * 11)) * 0.07,
          lean: 0.12,
          roll: 0,
          arm: -0.4 + Math.sin(t * 11) * 0.25,
          thrust: 0,
        };
        break;
      case "work":
      case "gather":
        pose = {
          bob: 0,
          lean: 0.18,
          roll: 0,
          arm: -1.1 + Math.sin(t * 5) * 0.8,
          thrust: 0,
        };
        break;
      case "build":
      case "repair":
        pose = {
          bob: 0,
          lean: 0.1,
          roll: 0,
          arm: -1.6 + Math.abs(Math.sin(t * 6)) * 1.1,
          thrust: 0,
        };
        break;
      case "attack":
        pose = ram
          ? {
              bob: 0,
              lean: 0,
              roll: 0,
              arm: 0,
              thrust: Math.max(0, Math.sin(t * 3)) * 0.35,
            }
          : {
              bob: 0,
              lean: 0.08 + Math.max(0, Math.sin(t * 7)) * 0.1,
              roll: 0,
              arm: -1.7 + Math.max(0, Math.sin(t * 7)) * 1.6,
              thrust: 0,
            };
        break;
      case "defend":
        pose = { bob: 0, lean: -0.05, roll: 0, arm: -1, thrust: 0 };
        break;
      default:
        pose = {
          bob: Math.sin(t * 1.4) * 0.008,
          lean: 0,
          roll: 0,
          arm: Math.sin(t * 1.2) * 0.06 - (unit.stance === "hold" ? 0.8 : 0),
          thrust: 0,
        };
    }
  }
  return pose;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
