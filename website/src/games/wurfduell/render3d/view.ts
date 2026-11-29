/**
 * The 3D view of Wurfduell: one WebGL canvas with both fortresses, the two
 * fighters, whatever is in the air, the aiming help and the effects.
 *
 * @module
 * @remarks
 * Loaded on demand by the arena hook, so three.js only reaches the browser on
 * the Wurfduell pages. It reads what the hook hands it every frame - where
 * each fighter stands and in which pose, where the projectile is, how the
 * player is aiming - and never decides anything: the engine has already
 * worked every throw out, and the hook plays it back.
 *
 * The camera looks at the field from the side. It eases towards a box the
 * hook names - the whole field, the projectile in the air or the target being
 * pushed - and always keeps that box in the picture, whatever the shape of
 * the screen.
 */
import * as THREE from "three";
import {
  PLATFORM_HEIGHT,
  backEdgeX,
  frontEdgeX,
  handOf,
} from "@/games/wurfduell/engine/arena";
import type {
  CharacterId,
  GuardKind,
  ItemId,
} from "@/games/wurfduell/engine/types";
import { buildEffects, type Effects } from "./effects";
import { buildRig, poseRig, type Rig, type RigPose } from "./fighters";
import { buildItem, itemMaterials } from "./items";
import { Bin } from "./kit";
import type { Quality3d } from "./quality";
import { buildWorld, type World } from "./world";
import { characterById } from "@/games/wurfduell/engine/characters";

/** One fighter as the frame shows it. */
export type FighterFrame = {
  readonly character: CharacterId;
  /** World x of the feet, metres. */
  readonly x: number;
  /** Height of the feet. */
  readonly y: number;
  readonly pose: RigPose;
  /** What is in the throwing hand, if anything. */
  readonly held: ItemId | null;
  /** The defence armed for the opponent's next throw. */
  readonly guard: GuardKind | null;
  /** Whether their platform is iced. */
  readonly iced: boolean;
  /** Whether their next throw wobbles. */
  readonly shaky: boolean;
  /** Whether it is their turn. */
  readonly active: boolean;
};

/** A box of the field the camera must show. */
export type Shot = {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  /** How quickly the camera gets there, per second. */
  readonly rate: number;
};

/** The aiming help of the player on turn. */
export type AimFrame = {
  readonly seat: number;
  /** Degrees above the horizontal. */
  readonly angle: number;
  /** 0 to 1. */
  readonly power: number;
  /** The previewed path, x and y pairs. */
  readonly points: readonly number[];
  /** Where an armed hop of the opponent would land them, world x. */
  readonly hopTo: number | null;
};

/** Everything one frame shows. */
export type FrameInput = {
  /** Seconds since the last frame. */
  readonly dt: number;
  /** Seconds since the view started. */
  readonly time: number;
  /** Left seat first. */
  readonly fighters: readonly FighterFrame[];
  /** The projectile in the air, if any. */
  readonly projectile: {
    readonly item: ItemId;
    readonly x: number;
    readonly y: number;
    readonly turn: number;
    readonly glow: boolean;
  } | null;
  readonly aim: AimFrame | null;
  /** Wind in steps. */
  readonly wind: number;
  readonly shot: Shot;
};

/** What a frame cost. */
export type ViewStats = {
  readonly level: string;
  readonly calls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
};

/** The 3D view, as the hook sees it. */
export type WurfView = {
  /** Draws one frame. */
  readonly render: (frame: FrameInput) => void;
  /** The effects, for the hook to set off. */
  readonly effects: Effects;
  /**
   * Sticks a splash to a fighter.
   *
   * @param seat - who was hit
   * @param color - the splash's colour
   * @param onHead - on the face or on the body
   */
  readonly stain: (seat: number, color: string, onHead: boolean) => void;
  /** Washes both fighters. */
  readonly clean: () => void;
  /** What the last frame cost. */
  readonly stats: () => ViewStats;
  /** Frees everything on the GPU and gives the WebGL context back. */
  readonly dispose: () => void;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- camera, markers and
   the aiming arrow: sizes in metres, angles, colours and rates */

/** The camera's field of view, degrees. */
const FOV = 32;
/** How much higher than the box's middle the camera stands, per metre away. */
const LOOK_DOWN = 0.07;
/** The closest the camera comes. */
const MIN_DISTANCE = 7;
/** Room kept round the box, metres. */
const MARGIN = 0.6;

/** The most dots the aiming help shows. */
const MAX_DOTS = 70;
/** Every how many path points a dot is drawn. */
const DOT_EVERY = 3;
/** How many balls the projectile's trail has. */
const TRAIL = 14;

/** Marker colours: the hop, the leap, the roots, the turn, danger and ice. */
const HOP_COLOR = "#a78bfa";
const LEAP_COLOR = "#38bdf8";
const ROOTS_COLOR = "#22c55e";
const TURN_COLOR = "#fde047";
const DANGER_COLOR = "#ef4444";
const ICE_COLOR = "#bae6fd";
const SHAKY_COLOR = "#fb923c";

/** A splash's size on a fighter. */
const STAIN_SIZE = 0.075;
/** The most splashes one fighter carries. */
const MAX_STAINS = 6;

/**
 * Builds the 3D view on a canvas.
 *
 * @param canvas - where to draw
 * @param scenery - the match's light mood
 * @param quality - how much to draw
 * @returns the view, or null when WebGL is not available
 */
export function createWurfView(
  canvas: HTMLCanvasElement,
  scenery: number,
  quality: Quality3d,
): WurfView | null {
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: quality.antialias,
      powerPreference: "high-performance",
    });
  } catch {
    renderer = null;
  }
  return renderer === null ? null : assemble(renderer, scenery, quality);
}

/** Puts the scene together once there is a renderer. */
function assemble(
  renderer: THREE.WebGLRenderer,
  scenery: number,
  quality: Quality3d,
): WurfView {
  const canvas = renderer.domElement;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, quality.pixelRatio),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  // Soft edges come from the shadow radius; PCF is the filter that honours it.
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const bin = new Bin();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  camera.position.set(0, 8, 30);
  const world: World = buildWorld(scene, scenery, quality, bin);
  scene.add(world.group);
  const effects = buildEffects(quality.particles, bin);
  scene.add(effects.group);
  const items = itemMaterials(bin);
  const markers = buildMarkers(bin);
  scene.add(markers.group);
  const aim = buildAim(bin);
  scene.add(aim.group);

  const rigs: (Rig | null)[] = [null, null];
  const held: { id: ItemId | null; model: THREE.Group | null }[] = [
    { id: null, model: null },
    { id: null, model: null },
  ];
  const flying = new Map<ItemId, THREE.Group>();
  const inHand = new Map<string, THREE.Group>();
  const trail = buildTrail(bin);
  scene.add(trail.mesh);
  const stainGeometry = bin.keep(new THREE.IcosahedronGeometry(1, 1));
  const stainMaterials = new Map<string, THREE.Material>();
  let sizeKey = "";
  const look = new THREE.Vector3(0, 7, 0);
  const lookAt = new THREE.Vector3(0, 7, 0);

  const rigFor = (seat: number, character: CharacterId): Rig => {
    let rig = rigs[seat];
    if (rig === null || rig.character !== character) {
      if (rig !== null) {
        scene.remove(rig.root);
      }
      rig = buildRig(character, bin);
      rigs[seat] = rig;
      held[seat] = { id: null, model: null };
      scene.add(rig.root);
    }
    return rig;
  };

  const itemFor = (id: ItemId): THREE.Group => {
    let model = flying.get(id);
    if (model === undefined) {
      model = buildItem(id, bin, items);
      flying.set(id, model);
      scene.add(model);
    }
    return model;
  };

  const resize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const key = `${w}x${h}`;
    if (key !== sizeKey) {
      sizeKey = key;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  };

  const render = (frame: FrameInput) => {
    resize();
    frame.fighters.forEach((fighter, seat) => {
      const rig = rigFor(seat, fighter.character);
      placeRig(rig, seat, fighter);
      showHeld(seat, rig, fighter.held);
      markers.place(seat, fighter, frame.time);
    });
    for (const [id, model] of flying) {
      model.visible = frame.projectile?.item === id;
    }
    if (frame.projectile !== null) {
      const model = itemFor(frame.projectile.item);
      model.position.set(frame.projectile.x, frame.projectile.y, 0);
      model.rotation.z = frame.projectile.turn;
      trail.push(frame.projectile.x, frame.projectile.y);
    } else {
      trail.reset();
    }
    trail.draw();
    aim.place(frame.aim, frame.fighters);
    markers.ghost(frame.aim?.hopTo ?? null, frame.time);
    world.update(frame.time, frame.dt, frame.wind);
    effects.update(frame.dt);
    steerCamera(frame.shot, frame.dt);
    renderer.render(scene, camera);
  };

  const showHeld = (seat: number, rig: Rig, id: ItemId | null) => {
    const slot = held[seat];
    if (slot.id !== id) {
      if (slot.model !== null) {
        rig.hand.remove(slot.model);
      }
      slot.id = id;
      slot.model = null;
      if (id !== null) {
        const key = `${seat}-${rig.character}-${id}`;
        slot.model = inHand.get(key) ?? buildItem(id, bin, items, 1);
        inHand.set(key, slot.model);
      }
      if (slot.model !== null) {
        // The hand is scaled with the fighter; the item keeps its own size.
        slot.model.scale.setScalar(1 / characterById(rig.character).size);
        rig.hand.add(slot.model);
      }
    }
  };

  const steerCamera = (shot: Shot, dt: number) => {
    const t = Math.tan(((FOV / 2) * Math.PI) / 180);
    const halfW = (shot.maxX - shot.minX) / 2 + MARGIN;
    const halfH = (shot.maxY - shot.minY) / 2 + MARGIN;
    const distance = Math.max(
      MIN_DISTANCE,
      halfH / t,
      halfW / (t * camera.aspect),
    );
    const cx = (shot.minX + shot.maxX) / 2;
    const cy = (shot.minY + shot.maxY) / 2;
    const ease = 1 - Math.exp(-shot.rate * Math.min(dt, 0.1));
    look.set(cx, cy, 0);
    lookAt.lerp(look, ease);
    const wantY = cy + distance * LOOK_DOWN;
    camera.position.x += (cx - camera.position.x) * ease;
    camera.position.y += (wantY - camera.position.y) * ease;
    camera.position.z += (distance - camera.position.z) * ease;
    camera.lookAt(lookAt);
  };

  return {
    render,
    effects,
    stain: (seat, color, onHead) => {
      const rig = rigs[seat];
      if (rig !== null) {
        let material = stainMaterials.get(color);
        if (material === undefined) {
          material = bin.keep(
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(color),
              roughness: 0.35,
            }),
          );
          stainMaterials.set(color, material);
        }
        const blob = new THREE.Mesh(stainGeometry, material);
        const group = onHead ? rig.headStains : rig.bodyStains;
        const side = (Math.random() - 0.5) * 0.3;
        if (onHead) {
          blob.position.set(0.19, (Math.random() - 0.3) * 0.15, side * 0.6);
        } else {
          blob.position.set(
            0.2 * characterById(rig.character).bulk,
            0.15 + Math.random() * 0.25,
            side,
          );
        }
        blob.scale.set(
          STAIN_SIZE * 0.6,
          STAIN_SIZE * (1 + Math.random()),
          STAIN_SIZE * 1.3,
        );
        group.add(blob);
        while (group.children.length > MAX_STAINS) {
          group.remove(group.children[0]);
        }
      }
    },
    clean: () => {
      for (const rig of rigs) {
        rig?.bodyStains.clear();
        rig?.headStains.clear();
      }
      effects.clear();
    },
    stats: () => ({
      level: quality.level,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    }),
    dispose: () => {
      effects.clear();
      bin.empty();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** Puts a fighter where the frame says, facing the other side. */
function placeRig(rig: Rig, seat: number, fighter: FighterFrame): void {
  const size = characterById(rig.character).size;
  rig.root.position.set(fighter.x, fighter.y, 0);
  // Mirrored on the right, so the throwing arm is always in front, and turned
  // a little towards the camera so faces can be seen.
  rig.root.scale.set(seat === 0 ? size : -size, size, size);
  rig.root.rotation.y = seat === 0 ? -0.5 : 0.5;
  poseRig(rig, fighter.pose);
}

/** The rings and plates that show turns, defences, ice and danger. */
type Markers = {
  readonly group: THREE.Group;
  readonly place: (seat: number, fighter: FighterFrame, time: number) => void;
  readonly ghost: (x: number | null, time: number) => void;
};

/** Builds the markers of both fighters. */
function buildMarkers(bin: Bin): Markers {
  const group = new THREE.Group();
  const ringGeometry = bin.keep(new THREE.TorusGeometry(0.55, 0.04, 6, 32));
  const discGeometry = bin.keep(new THREE.CircleGeometry(0.6, 28));
  const plate = bin.keep(new THREE.BoxGeometry(1, 0.02, 3.3));
  const glow = (color: string, opacity: number) =>
    bin.keep(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
  const make = () => {
    const turn = new THREE.Mesh(discGeometry, glow(TURN_COLOR, 0.35));
    turn.rotation.x = -Math.PI / 2;
    const guard = new THREE.Mesh(ringGeometry, glow(HOP_COLOR, 0.9));
    guard.rotation.x = -Math.PI / 2;
    const shaky = new THREE.Mesh(ringGeometry, glow(SHAKY_COLOR, 0.9));
    shaky.scale.setScalar(0.45);
    shaky.rotation.x = -Math.PI / 2;
    const ice = new THREE.Mesh(plate, glow(ICE_COLOR, 0.55));
    const danger = new THREE.Mesh(
      bin.keep(new THREE.BoxGeometry(0.08, 0.05, 3.4)),
      glow(DANGER_COLOR, 0.9),
    );
    group.add(turn, guard, shaky, ice, danger);
    return { turn, guard, shaky, ice, danger };
  };
  const sets = [make(), make()];
  const ghost = new THREE.Mesh(discGeometry, glow(HOP_COLOR, 0.45));
  ghost.rotation.x = -Math.PI / 2;
  group.add(ghost);
  return {
    group,
    place: (seat, fighter, time) => {
      const set = sets[seat];
      const standing = Math.abs(fighter.y - PLATFORM_HEIGHT) < 0.01;
      const floor = PLATFORM_HEIGHT + 0.03;
      set.turn.visible = fighter.active && standing;
      set.turn.position.set(fighter.x, floor, 0);
      set.turn.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
      set.guard.visible = fighter.guard !== null;
      set.guard.position.set(
        fighter.x,
        floor + 0.02 + Math.abs(Math.sin(time * 3)) * 0.12,
        0,
      );
      const color =
        fighter.guard === "leap"
          ? LEAP_COLOR
          : fighter.guard === "roots"
            ? ROOTS_COLOR
            : HOP_COLOR;
      (set.guard.material as THREE.MeshBasicMaterial).color.set(color);
      set.guard.rotation.z = time * 2;
      set.shaky.visible = fighter.shaky;
      set.shaky.position.set(
        fighter.x,
        fighter.y + 2.05 * characterById(fighter.character).size,
        0,
      );
      set.shaky.rotation.z = Math.sin(time * 9) * 0.6;
      const front = frontEdgeX(seat);
      const back = backEdgeX(seat);
      set.ice.visible = fighter.iced;
      set.ice.scale.x = Math.abs(back - front);
      set.ice.position.set((front + back) / 2, PLATFORM_HEIGHT + 0.03, 0);
      const toEdge = Math.abs(fighter.x - back);
      set.danger.visible = toEdge < 1.1 && standing;
      set.danger.position.set(back, PLATFORM_HEIGHT + 0.05, 0);
      (set.danger.material as THREE.MeshBasicMaterial).opacity =
        0.45 + 0.45 * Math.abs(Math.sin(time * 6));
    },
    ghost: (x, time) => {
      ghost.visible = x !== null;
      if (x !== null) {
        ghost.position.set(x, PLATFORM_HEIGHT + 0.04, 0);
        ghost.scale.setScalar(0.7 + Math.sin(time * 5) * 0.1);
      }
    },
  };
}

/** The aiming arrow and the dotted path. */
type Aim = {
  readonly group: THREE.Group;
  readonly place: (
    aim: AimFrame | null,
    fighters: readonly FighterFrame[],
  ) => void;
};

/** Builds the aiming help. */
function buildAim(bin: Bin): Aim {
  const group = new THREE.Group();
  const arrow = new THREE.Group();
  const material = bin.keep(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ffffff"),
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    }),
  );
  const shaft = new THREE.Mesh(
    bin.keep(new THREE.CylinderGeometry(0.035, 0.035, 1, 6)),
    material,
  );
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = 0.5;
  const tip = new THREE.Mesh(
    bin.keep(new THREE.ConeGeometry(0.11, 0.26, 8)),
    material,
  );
  tip.rotation.z = -Math.PI / 2;
  arrow.add(shaft, tip);
  arrow.renderOrder = 5;
  group.add(arrow);
  const dots = new THREE.InstancedMesh(
    bin.keep(new THREE.SphereGeometry(0.06, 8, 6)),
    bin.keep(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#ffffff"),
        transparent: true,
        opacity: 0.85,
      }),
    ),
    MAX_DOTS,
  );
  dots.frustumCulled = false;
  group.add(dots);
  const matrix = new THREE.Matrix4();
  const low = new THREE.Color("#4ade80");
  const high = new THREE.Color("#ef4444");
  return {
    group,
    place: (aim, fighters) => {
      group.visible = aim !== null;
      if (aim !== null) {
        const fighter = fighters[aim.seat];
        const def = characterById(fighter.character);
        const hand = handOf(aim.seat, 0, def);
        const way = aim.seat === 0 ? 1 : -1;
        const a = (aim.angle * Math.PI) / 180;
        arrow.position.set(fighter.x + way * 0.32, hand.y, 0.3);
        arrow.rotation.z = way > 0 ? a : Math.PI - a;
        const long = 0.6 + aim.power * 1.6;
        shaft.scale.y = long;
        shaft.position.x = long / 2;
        tip.position.x = long + 0.1;
        material.color.copy(low).lerp(high, aim.power);
        let shown = 0;
        for (
          let i = DOT_EVERY;
          i < aim.points.length / 2 && shown < MAX_DOTS;
          i += DOT_EVERY
        ) {
          const fade = 1 - i / (aim.points.length / 2);
          matrix.makeScale(
            0.5 + fade * 0.6,
            0.5 + fade * 0.6,
            0.5 + fade * 0.6,
          );
          matrix.setPosition(aim.points[i * 2], aim.points[i * 2 + 1], 0);
          dots.setMatrixAt(shown, matrix);
          shown += 1;
        }
        dots.count = shown;
        dots.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** The fading trail behind the projectile. */
type Trail = {
  readonly mesh: THREE.InstancedMesh;
  readonly push: (x: number, y: number) => void;
  readonly reset: () => void;
  readonly draw: () => void;
};

/** Builds the trail. */
function buildTrail(bin: Bin): Trail {
  const mesh = new THREE.InstancedMesh(
    bin.keep(new THREE.SphereGeometry(0.05, 6, 4)),
    bin.keep(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#ffffff"),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    ),
    TRAIL,
  );
  mesh.frustumCulled = false;
  mesh.count = 0;
  const points: number[] = [];
  const matrix = new THREE.Matrix4();
  return {
    mesh,
    push: (x, y) => {
      const n = points.length;
      if (n < 2 || Math.hypot(points[n - 2] - x, points[n - 1] - y) > 0.18) {
        points.push(x, y);
        if (points.length > TRAIL * 2) {
          points.splice(0, 2);
        }
      }
    },
    reset: () => {
      points.length = 0;
    },
    draw: () => {
      const n = points.length / 2;
      for (let i = 0; i < n; i++) {
        const s = 0.3 + (i / Math.max(1, n)) * 0.9;
        matrix.makeScale(s, s, s);
        matrix.setPosition(points[i * 2], points[i * 2 + 1], 0);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
