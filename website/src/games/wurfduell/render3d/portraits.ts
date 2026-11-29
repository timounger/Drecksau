/**
 * Still pictures of every fighter and every item, rendered once from the very
 * 3D models the field uses, for the selection cards, the HUD and the
 * statistics.
 *
 * @module
 * @remarks
 * One small renderer draws all of them one after the other, hands each
 * picture over as a data URL and is thrown away again, so the cards cost no
 * WebGL context of their own. The pictures are kept for the rest of the
 * visit.
 */
import * as THREE from "three";
import {
  CHARACTER_IDS,
  ITEM_IDS,
  characterById,
} from "@/games/wurfduell/engine/characters";
import type { CharacterId, ItemId } from "@/games/wurfduell/engine/types";
import { buildRig, poseRig } from "./fighters";
import { buildItem, itemMaterials } from "./items";
import { Bin } from "./kit";

/** Every picture, by what it shows. */
export type Portraits = {
  readonly fighters: Readonly<Record<CharacterId, string>>;
  readonly items: Readonly<Record<ItemId, string>>;
};

/** Pixels of a fighter picture and of an item picture. */
const FIGHTER_W = 200;
const FIGHTER_H = 250;
const ITEM_SIZE = 96;

/** The pictures, once made. */
let made: Portraits | null = null;

/**
 * Every picture, made on the first call.
 *
 * @returns the pictures, or null when WebGL is not available
 */
export function renderPortraits(): Portraits | null {
  if (made === null) {
    made = paint();
  }
  return made;
}

/** Draws all pictures with one throw-away renderer. */
function paint(): Portraits | null {
  let result: Portraits | null = null;
  const canvas = document.createElement("canvas");
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  } catch {
    renderer = null;
  }
  if (renderer !== null) {
    const bin = new Bin();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    /* eslint-disable @typescript-eslint/no-magic-numbers -- the stills' light */
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5b45, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 4, 5);
    scene.add(key);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    /* eslint-enable @typescript-eslint/no-magic-numbers */
    const fighters = {} as Record<CharacterId, string>;
    renderer.setSize(FIGHTER_W, FIGHTER_H, false);
    camera.aspect = FIGHTER_W / FIGHTER_H;
    camera.updateProjectionMatrix();
    for (const id of CHARACTER_IDS) {
      fighters[id] = fighterPicture(renderer, scene, camera, id, bin);
    }
    const items = {} as Record<ItemId, string>;
    const materials = itemMaterials(bin);
    renderer.setSize(ITEM_SIZE, ITEM_SIZE, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
    for (const id of ITEM_IDS) {
      const model = buildItem(id, bin, materials);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()).length();
      model.position.sub(box.getCenter(new THREE.Vector3()));
      /* eslint-disable @typescript-eslint/no-magic-numbers -- framing */
      model.rotation.set(0.35, -0.6, 0.15);
      camera.position.set(0, 0, size * 2.1);
      /* eslint-enable @typescript-eslint/no-magic-numbers */
      camera.lookAt(0, 0, 0);
      scene.add(model);
      renderer.render(scene, camera);
      items[id] = canvas.toDataURL("image/png");
      scene.remove(model);
    }
    result = { fighters, items };
    bin.empty();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return result;
}

/** One fighter, standing at ease and turned a little to the viewer. */
function fighterPicture(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  id: CharacterId,
  bin: Bin,
): string {
  const rig = buildRig(id, bin);
  const size = characterById(id).size;
  poseRig(rig, {
    kind: "idle",
    t: 0,
    clock: 0,
    aim: 0,
    power: 0,
    danger: 0,
    spin: 0,
  });
  /* eslint-disable @typescript-eslint/no-magic-numbers -- framing */
  rig.root.rotation.y = -0.75;
  const tall = 2.15 * size;
  camera.position.set(0, tall * 0.5, tall * 1.8);
  camera.lookAt(0, tall * 0.47, 0);
  /* eslint-enable @typescript-eslint/no-magic-numbers */
  scene.add(rig.root);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  scene.remove(rig.root);
  return url;
}
