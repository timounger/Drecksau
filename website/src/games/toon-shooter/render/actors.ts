/**
 * The animated characters: a copy of a kit character with its own skeleton,
 * the weapon in its hand, and a blend from one animation to the next.
 *
 * @module
 */
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Pose, WeaponId } from "@/games/toon-shooter/engine/types";
import { WEAPON_NODES } from "./assets";

/** Seconds one animation takes to blend into the next. */
const BLEND = 0.15;

/** Which clip of the kit plays for each pose. */
const CLIPS: Readonly<Record<Pose, string>> = {
  idle: "Idle",
  walk: "Walk",
  run: "Run_Gun",
  aim: "Idle_Shoot",
  walkShoot: "Walk_Shoot",
  runShoot: "Run_Shoot",
  duck: "Duck",
  hit: "HitReact",
  jump: "Jump_Idle",
  dead: "Death",
  cheer: "Yes",
};

/** Poses whose clip plays once and stops on its last frame. */
const ONCE: ReadonlySet<Pose> = new Set<Pose>(["dead", "hit"]);

/** One animated character. */
export type Actor = {
  readonly root: THREE.Object3D;
  /** Shows a pose, blending from the one before. */
  readonly pose: (pose: Pose) => void;
  /** Puts a weapon in the hand. */
  readonly arm: (weapon: WeaponId) => void;
  /** Where the weapon in the hand is, in the world. */
  readonly muzzle: (into: THREE.Vector3) => THREE.Vector3;
  /** Moves the animation on. */
  readonly update: (dt: number) => void;
  /** Stops the animation and lets go of the copy. */
  readonly dispose: () => void;
};

/**
 * Makes an animated copy of a character.
 *
 * @param gltf - the loaded character
 * @param cheer - the clip played for the "cheer" pose
 * @returns the actor
 */
export function createActor(gltf: GLTF, cheer = "Yes"): Actor {
  const root = cloneSkinned(gltf.scene);
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map<string, THREE.AnimationAction>();
  for (const clip of gltf.animations) {
    actions.set(clip.name, mixer.clipAction(clip));
  }
  const guns = new Map<WeaponId, THREE.Object3D>();
  for (const [id, name] of Object.entries(WEAPON_NODES) as [
    WeaponId,
    string,
  ][]) {
    const node = root.getObjectByName(name);
    if (node !== undefined) {
      guns.set(id, node);
      node.visible = false;
    }
  }
  root.traverse((node) => {
    // Skinned meshes move outside their bind-pose box; never cull them away.
    node.frustumCulled = false;
  });
  let current: THREE.AnimationAction | null = null;
  let shown: Pose | null = null;
  let held: WeaponId | null = null;

  const pose = (next: Pose) => {
    if (next !== shown) {
      shown = next;
      const name = next === "cheer" ? cheer : CLIPS[next];
      const action = actions.get(name) ?? actions.get(CLIPS.idle) ?? null;
      if (action !== null && action !== current) {
        action.reset();
        action.setLoop(
          ONCE.has(next) ? THREE.LoopOnce : THREE.LoopRepeat,
          Infinity,
        );
        action.clampWhenFinished = ONCE.has(next);
        action.play();
        if (current !== null) {
          action.crossFadeFrom(current, BLEND, false);
        }
        current = action;
      }
    }
  };

  return {
    root,
    pose,
    arm: (weapon) => {
      if (weapon !== held) {
        if (held !== null) {
          const old = guns.get(held);
          if (old !== undefined) {
            old.visible = false;
          }
        }
        const gun = guns.get(weapon);
        if (gun !== undefined) {
          gun.visible = true;
        }
        held = weapon;
      }
    },
    muzzle: (into) => {
      const gun = held === null ? undefined : guns.get(held);
      if (gun === undefined) {
        root.getWorldPosition(into);
      } else {
        gun.getWorldPosition(into);
      }
      return into;
    },
    update: (dt) => {
      mixer.update(dt);
    },
    dispose: () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
