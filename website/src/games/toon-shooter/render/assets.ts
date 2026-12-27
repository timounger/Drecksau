/**
 * Loading the kit's models: the three characters with their animations, and
 * one file holding every prop.
 *
 * @module
 * @remarks
 * The models are the "Toon Shooter Game Kit" by Quaternius, packed into four
 * GLB files under `public/toon-shooter/`: each character with only the
 * weapons and animations the game uses, and all props side by side in one
 * file, each a top-level node named after the model. They are loaded once per
 * visit of the page and shared by every mission played there; only
 * {@link ShooterAssets.dispose} frees them.
 */
import * as THREE from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import type { WeaponId } from "@/games/toon-shooter/engine/types";

/** Where the site is served from, for files under `public`. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The folder of the game's model files. */
const FOLDER = `${BASE_PATH}/toon-shooter/`;

/** Which node of a character model holds each weapon. */
export const WEAPON_NODES: Readonly<Record<WeaponId, string>> = {
  pistol: "Pistol",
  smg: "SMG",
  shotgun: "Shotgun",
  rifle: "AK",
  sniper: "Sniper",
  rocket: "RocketLauncher",
};

/** Everything loaded. */
export type ShooterAssets = {
  readonly soldier: GLTF;
  readonly enemy: GLTF;
  readonly hazmat: GLTF;
  /** Each prop's template by the kit's model name, at the origin, unturned. */
  readonly props: ReadonlyMap<string, THREE.Object3D>;
  /** Each weapon's model, lifted out of the soldier's hand. */
  readonly guns: ReadonlyMap<WeaponId, THREE.Object3D>;
  /** Frees every geometry, material and texture loaded. */
  readonly dispose: () => void;
};

/**
 * Loads the models.
 *
 * @param onProgress - told how far along the download is, 0 to 1
 * @returns the loaded models
 */
export async function loadAssets(
  onProgress: (share: number) => void,
): Promise<ShooterAssets> {
  const loader = new GLTFLoader();
  const files = ["soldier", "enemy", "hazmat", "props"];
  const done = files.map(() => 0);
  const report = () => {
    onProgress(done.reduce((sum, v) => sum + v, 0) / files.length);
  };
  const [soldier, enemy, hazmat, props] = await Promise.all(
    files.map((name, index) =>
      loader.loadAsync(`${FOLDER}${name}.glb`, (event) => {
        done[index] = event.total > 0 ? event.loaded / event.total : 0;
        report();
      }),
    ),
  );
  for (const gltf of [soldier, enemy, hazmat, props]) {
    tune(gltf.scene);
  }
  const templates = new Map<string, THREE.Object3D>();
  for (const child of props.scene.children) {
    templates.set(child.name, child);
  }
  return {
    soldier,
    enemy,
    hazmat,
    props: templates,
    guns: liftGuns(soldier),
    dispose: () => {
      for (const gltf of [soldier, enemy, hazmat, props]) {
        freeAll(gltf.scene);
      }
    },
  };
}

/**
 * Frees what an object tree holds on the GPU.
 *
 * @param root - the tree
 */
export function freeAll(root: THREE.Object3D): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const material of materials) {
        const map = (material as THREE.MeshStandardMaterial).map;
        map?.dispose();
        material.dispose();
      }
    }
  });
}

/** Flat, matte toon materials, and shadows on everything. */
function tune(root: THREE.Object3D): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const material of materials) {
        const standard = material as THREE.MeshStandardMaterial;
        if (standard.isMeshStandardMaterial) {
          standard.metalness = 0;
          standard.roughness = 1;
        }
      }
    }
  });
}

/** Copies of the weapon models in the soldier's hand, set at the origin. */
function liftGuns(soldier: GLTF): Map<WeaponId, THREE.Object3D> {
  const guns = new Map<WeaponId, THREE.Object3D>();
  for (const [id, name] of Object.entries(WEAPON_NODES) as [
    WeaponId,
    string,
  ][]) {
    const source = soldier.scene.getObjectByName(name);
    if (source !== undefined) {
      const copy = source.clone();
      copy.position.set(0, 0, 0);
      copy.quaternion.identity();
      copy.scale.set(1, 1, 1);
      copy.visible = true;
      // Shares geometry and materials with the soldier's; freed with him.
      guns.set(id, copy);
    }
  }
  return guns;
}
