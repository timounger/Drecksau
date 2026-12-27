/**
 * The 3D view of a mission: the world, the soldier seen over his shoulder, the
 * enemies, what lies and flies around, and the effects of every event.
 *
 * @module
 * @remarks
 * Loaded on demand by the game hook, so three.js only reaches the browser on
 * this game's page. It reads the engine's state every frame and decides
 * nothing: positions, poses and the events of the last step are all it needs.
 *
 * The crosshair is not simply the middle of the screen. The engine aims at
 * the point the camera's line meets on the ground plane; the view projects
 * that point onto the screen and reports it, so the crosshair the player sees
 * sits exactly where the shot will go.
 */
import * as THREE from "three";
import { SHOULDER, aimReach } from "@/games/toon-shooter/engine/game";
import { castRay } from "@/games/toon-shooter/engine/collision";
import { PICKUP_KINDS, PLAYER } from "@/games/toon-shooter/engine/combat";
import { groundAt } from "@/games/toon-shooter/engine/terrain";
import type {
  GameState,
  PickupKind,
  WeaponId,
} from "@/games/toon-shooter/engine/types";
import { createActor, type Actor } from "./actors";
import type { ShooterAssets } from "./assets";
import { createEffects } from "./effects";
import { buildWorld } from "./world";

/** What the camera does this frame. */
export type CameraInput = {
  /** Where it looks, radians; the same as the player's aim. */
  readonly yaw: number;
  /** How far it looks down, radians; negative looks up. */
  readonly pitch: number;
  /** Whether the player aims down the sights. */
  readonly zoom: boolean;
};

/** How much the view draws. */
export type Quality = "low" | "high";

/** What the last frame cost. */
export type ViewStats = {
  readonly calls: number;
  readonly triangles: number;
};

/** The view, as the hook sees it. */
export type ShooterView = {
  /**
   * Draws one frame.
   *
   * @param state - the game after its step
   * @param camera - how the camera looks
   * @param dt - seconds since the last frame
   * @param aim - filled with the crosshair's place, -1 to 1 across and up
   */
  readonly render: (
    state: GameState,
    camera: CameraInput,
    dt: number,
    aim: { x: number; y: number },
  ) => void;
  readonly stats: () => ViewStats;
  /** Frees everything on the GPU and gives the WebGL context back. */
  readonly dispose: () => void;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- camera distances,
   heights, field of view and the sizes of markers, chosen by eye */

/** Field of view, degrees. */
const FOV = 62;

/** Field of view while aiming down the sights. */
const FOV_ZOOM = 42;

/** Field of view through the sniper's scope. */
const FOV_SCOPE = 18;

/** How far the camera stays behind the shoulder. */
const CAMERA_BACK = 5.2;

/** How far while aiming. */
const CAMERA_BACK_ZOOM = 2.6;

/** Height of the shoulder the camera looks over. */
const SHOULDER_HEIGHT = 2.05;

/** Height at which bullets fly. */
const SHOT_HEIGHT = 1.25;

/** Seconds a fallen enemy lies before it sinks away. */
const CORPSE_STAYS = 12;

/** Enemies farther than this are not animated. */
const ANIMATE_RANGE = 75;

/** Colours of the rings under the pickups. */
const PICKUP_TINTS: Readonly<Record<PickupKind, string>> = {
  health: "#ff5a5a",
  ammo: "#ffd34d",
  key: "#ffe066",
  pistol: "#7ad7ff",
  smg: "#7ad7ff",
  shotgun: "#7ad7ff",
  rifle: "#7ad7ff",
  sniper: "#7ad7ff",
  rocket: "#7ad7ff",
};

/**
 * Makes the view for a mission.
 *
 * @param canvas - where to draw
 * @param state - the mission, freshly created
 * @param assets - the loaded models
 * @param quality - how much to draw
 * @returns the view, or null when WebGL is not available
 */
export function createShooterView(
  canvas: HTMLCanvasElement,
  state: GameState,
  assets: ShooterAssets,
  quality: Quality,
): ShooterView | null {
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: quality === "high",
      powerPreference: "high-performance",
    });
  } catch {
    renderer = null;
  }
  return renderer === null ? null : assemble(renderer, state, assets, quality);
}

/** Puts the scene together once there is a renderer. */
function assemble(
  renderer: THREE.WebGLRenderer,
  initial: GameState,
  assets: ShooterAssets,
  quality: Quality,
): ShooterView {
  const canvas = renderer.domElement;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, quality === "high" ? 2 : 1),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const level = initial.level;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 260);
  const world = buildWorld(
    scene,
    initial,
    assets,
    quality === "high" ? 2048 : 1024,
  );
  scene.add(world.group);
  const effects = createEffects();
  scene.add(effects.group);
  const own: { dispose: () => void }[] = [];

  // The actors.
  const player = createActor(assets.soldier, "Wave");
  scene.add(player.root);
  const enemies: Actor[] = initial.enemies.map((enemy) => {
    const actor = createActor(
      enemy.look === "hazmat" ? assets.hazmat : assets.enemy,
    );
    actor.arm(enemy.weapon);
    scene.add(actor.root);
    return actor;
  });

  // Barrels, each its own copy so it can vanish when it goes up.
  const barrelTemplate = assets.props.get("ExplodingBarrel");
  const barrels = initial.barrels.map((barrel) => {
    const copy = barrelTemplate?.clone() ?? new THREE.Group();
    copy.position.set(
      barrel.x,
      groundAt(level, barrel.x, barrel.z) - 0.05,
      barrel.z,
    );
    scene.add(copy);
    return copy;
  });

  // Pickups: a slot each, with a model per kind made when first needed.
  const ringGeometry = new THREE.RingGeometry(0.55, 0.75, 24);
  ringGeometry.rotateX(-Math.PI / 2);
  own.push(ringGeometry);
  const ringMaterials = new Map<string, THREE.MeshBasicMaterial>();
  const ringMaterial = (tint: string) => {
    let material = ringMaterials.get(tint);
    if (material === undefined) {
      material = new THREE.MeshBasicMaterial({
        color: tint,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      });
      ringMaterials.set(tint, material);
      own.push(material);
    }
    return material;
  };
  const slots = initial.pickups.map(() => {
    const holder = new THREE.Group();
    const ring = new THREE.Mesh(ringGeometry, ringMaterial("#ffffff"));
    holder.add(ring);
    scene.add(holder);
    return {
      holder,
      ring,
      models: new Map<PickupKind, THREE.Object3D>(),
      shown: null as PickupKind | null,
    };
  });
  const modelFor = (kind: PickupKind): THREE.Object3D =>
    pickupModel(assets, kind);

  // The gate, the beacon above it and the key's markers.
  const gateTemplate = assets.props.get("Barrier_Large");
  const gate = gateTemplate?.clone() ?? new THREE.Group();
  const gateGround = groundAt(level, level.exit.x, level.exit.z);
  gate.position.set(level.exit.x, gateGround, level.exit.z);
  gate.scale.set(1.3, 1, 1.4);
  scene.add(gate);
  const beamGeometry = new THREE.CylinderGeometry(0.6, 0.6, 40, 16, 1, true);
  beamGeometry.translate(0, 20, 0);
  own.push(beamGeometry);
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: "#ff4d4d",
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  own.push(beamMaterial);
  const beacon = new THREE.Mesh(beamGeometry, beamMaterial);
  beacon.position.set(level.exit.x, gateGround, level.exit.z + 3);
  scene.add(beacon);
  const keyBeamMaterial = new THREE.MeshBasicMaterial({
    color: "#ffe066",
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  own.push(keyBeamMaterial);
  const keyBeam = new THREE.Mesh(beamGeometry, keyBeamMaterial);
  keyBeam.scale.set(0.35, 0.5, 0.35);
  scene.add(keyBeam);
  const carrierKey = modelFor("key");
  scene.add(carrierKey);

  // Rockets in flight.
  const rocketGeometry = new THREE.CylinderGeometry(0.09, 0.12, 0.8, 8);
  rocketGeometry.rotateX(Math.PI / 2);
  own.push(rocketGeometry);
  const rocketMaterial = new THREE.MeshLambertMaterial({
    color: "#5b6b4a",
    emissive: "#331a00",
  });
  own.push(rocketMaterial);
  const rockets = initial.rockets.map(() => {
    const mesh = new THREE.Mesh(rocketGeometry, rocketMaterial);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });

  // Scratch values, so a frame allocates nothing.
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const pivot = new THREE.Vector3();
  const look = new THREE.Vector3();
  const aimPoint = new THREE.Vector3();
  let time = 0;
  let width = 0;
  let height = 0;
  let fov = FOV;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w > 0 && h > 0 && (w !== width || h !== height)) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  };

  const shotStart = (
    who: number,
    x: number,
    z: number,
    into: THREE.Vector3,
  ) => {
    const actor = who === PLAYER ? player : enemies[who];
    if (actor === undefined) {
      into.set(x, groundAt(level, x, z) + SHOT_HEIGHT, z);
    } else {
      actor.muzzle(into);
    }
    return into;
  };

  const handleEvents = (state: GameState) => {
    for (let i = 0; i < state.eventCount; i++) {
      const event = state.events[i];
      switch (event.type) {
        case "shot":
          shotStart(event.who, event.x, event.z, from);
          if (event.first) {
            effects.flash(from);
          }
          if (event.weapon !== "rocket") {
            to.set(
              event.toX,
              groundAt(level, event.toX, event.toZ) + SHOT_HEIGHT,
              event.toZ,
            );
            effects.tracer(from, to, event.who === PLAYER);
            if (event.hit !== 0) {
              effects.impact(to, event.hit);
            }
          }
          break;
        case "explosion":
          to.set(event.x, groundAt(level, event.x, event.z) + 0.8, event.z);
          effects.explosion(to, event.toX);
          break;
        case "pickup":
          to.set(event.x, groundAt(level, event.x, event.z) + 0.6, event.z);
          effects.sparkle(to, PICKUP_TINTS[PICKUP_KINDS[event.who] ?? "ammo"]);
          break;
        default:
          break;
      }
    }
  };

  const placeActors = (state: GameState, dt: number) => {
    const p = state.player;
    player.root.position.set(p.x, groundAt(level, p.x, p.z) + p.hop, p.z);
    player.root.rotation.y = p.yaw;
    player.arm(p.weapon);
    player.pose(p.hp <= 0 ? "dead" : p.pose);
    player.update(dt);
    let carrier = -1;
    for (let i = 0; i < state.enemies.length; i++) {
      const enemy = state.enemies[i];
      const actor = enemies[i];
      const sink = Math.max(0, enemy.deadFor - CORPSE_STAYS) * 0.4;
      const visible = enemy.mind !== "dead" || sink < 2;
      actor.root.visible = visible;
      if (visible) {
        actor.root.position.set(
          enemy.x,
          groundAt(level, enemy.x, enemy.z) - sink,
          enemy.z,
        );
        actor.root.rotation.y = enemy.yaw;
        actor.pose(enemy.pose);
        if (Math.hypot(enemy.x - p.x, enemy.z - p.z) < ANIMATE_RANGE) {
          actor.update(dt);
        }
      }
      if (enemy.carriesKey) {
        carrier = i;
      }
    }
    carrierKey.visible = carrier >= 0;
    if (carrier >= 0) {
      const enemy = state.enemies[carrier];
      carrierKey.position.set(
        enemy.x,
        groundAt(level, enemy.x, enemy.z) + 2.7 + Math.sin(time * 3) * 0.1,
        enemy.z,
      );
      carrierKey.rotation.y = time * 2;
    }
  };

  const placeThings = (state: GameState) => {
    for (let i = 0; i < barrels.length; i++) {
      barrels[i].visible = !state.barrels[i].burst;
    }
    let keyAt = -1;
    for (let i = 0; i < slots.length; i++) {
      const item = state.pickups[i];
      const slot = slots[i];
      slot.holder.visible = item.active;
      if (item.active) {
        if (slot.shown !== item.kind) {
          if (slot.shown !== null) {
            const old = slot.models.get(slot.shown);
            if (old !== undefined) {
              old.visible = false;
            }
          }
          let model = slot.models.get(item.kind);
          if (model === undefined) {
            model = modelFor(item.kind);
            slot.models.set(item.kind, model);
            slot.holder.add(model);
          }
          model.visible = true;
          slot.ring.material = ringMaterial(PICKUP_TINTS[item.kind]);
          slot.shown = item.kind;
        }
        const ground = groundAt(level, item.x, item.z);
        slot.holder.position.set(item.x, ground + 0.05, item.z);
        const model = slot.models.get(item.kind);
        if (model !== undefined) {
          model.position.y = 0.45 + Math.sin(time * 2.5 + i) * 0.12;
          model.rotation.y = time * 1.6 + i;
        }
        if (item.kind === "key") {
          keyAt = i;
        }
      }
    }
    keyBeam.visible = keyAt >= 0;
    if (keyAt >= 0) {
      const item = state.pickups[keyAt];
      keyBeam.position.set(item.x, groundAt(level, item.x, item.z), item.z);
    }
    for (let i = 0; i < rockets.length; i++) {
      const rocket = state.rockets[i];
      const mesh = rockets[i];
      mesh.visible = rocket.active;
      if (rocket.active) {
        mesh.position.set(
          rocket.x,
          groundAt(level, rocket.x, rocket.z) + SHOT_HEIGHT,
          rocket.z,
        );
        mesh.rotation.y = Math.atan2(rocket.dx, rocket.dz);
        effects.smoke(mesh.position);
      }
    }
    const sinkGate = state.gateOpen
      ? Math.min(3.4, state.gateOpenFor * 2.2)
      : 0;
    gate.position.y = gateGround - sinkGate;
    beamMaterial.color.set(
      state.gateOpen ? "#4dff88" : state.player.hasKey ? "#ffe066" : "#ff4d4d",
    );
  };

  const placeCamera = (
    state: GameState,
    input: CameraInput,
    dt: number,
    aim: { x: number; y: number },
  ) => {
    const p = state.player;
    const fx = Math.sin(input.yaw);
    const fz = Math.cos(input.yaw);
    const ground = groundAt(level, p.x, p.z);
    pivot.set(
      p.x - fz * SHOULDER,
      ground + SHOULDER_HEIGHT + p.hop * 0.5,
      p.z + fx * SHOULDER,
    );
    const scoped = input.zoom && p.weapon === ("sniper" satisfies WeaponId);
    let back = input.zoom ? CAMERA_BACK_ZOOM : CAMERA_BACK;
    if (p.hp <= 0) {
      back = CAMERA_BACK + Math.min(3, p.deadFor * 1.5);
    }
    const cosP = Math.cos(input.pitch);
    const sinP = Math.sin(input.pitch);
    // Pull in when a wall stands behind.
    const free = castRay(
      state.colliders,
      pivot.x,
      pivot.z,
      -fx,
      -fz,
      back * cosP + 0.4,
      true,
    );
    const reach = Math.max(
      0.6,
      Math.min(back, (free - 0.4) / Math.max(0.2, cosP)),
    );
    camera.position.set(
      pivot.x - fx * cosP * reach,
      pivot.y + sinP * reach,
      pivot.z - fz * cosP * reach,
    );
    const floor = groundAt(level, camera.position.x, camera.position.z) + 0.4;
    camera.position.y = Math.max(camera.position.y, floor);
    look.set(
      pivot.x + fx * cosP * 10,
      pivot.y - sinP * 10,
      pivot.z + fz * cosP * 10,
    );
    camera.lookAt(look);
    const wanted = scoped ? FOV_SCOPE : input.zoom ? FOV_ZOOM : FOV;
    fov += (wanted - fov) * Math.min(1, dt * 12);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // Where the shot goes, on the screen.
    const distance = aimReach(state, input.yaw);
    const ax = p.x - fz * SHOULDER + fx * distance;
    const az = p.z + fx * SHOULDER + fz * distance;
    aimPoint.set(ax, groundAt(level, ax, az) + SHOT_HEIGHT, az);
    camera.updateMatrixWorld();
    aimPoint.project(camera);
    aim.x = Math.max(-1, Math.min(1, aimPoint.x));
    aim.y = Math.max(-1, Math.min(1, aimPoint.y));
  };

  return {
    render: (state, input, dt, aim) => {
      time += dt;
      fit();
      handleEvents(state);
      placeActors(state, dt);
      placeThings(state);
      effects.update(dt);
      world.follow(state.player.x, state.player.z);
      placeCamera(state, input, dt, aim);
      renderer.render(scene, camera);
    },
    stats: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
    dispose: () => {
      player.dispose();
      for (const actor of enemies) {
        actor.dispose();
      }
      effects.dispose();
      world.dispose();
      for (const thing of own) {
        thing.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** A pickup's model: the kit's first-aid kit, key, crate or weapon. */
function pickupModel(assets: ShooterAssets, kind: PickupKind): THREE.Object3D {
  let model: THREE.Object3D;
  switch (kind) {
    case "health":
      model = assets.props.get("Health")?.clone() ?? new THREE.Group();
      model.scale.setScalar(0.8);
      break;
    case "ammo":
      model = assets.props.get("Crate")?.clone() ?? new THREE.Group();
      model.scale.setScalar(0.55);
      break;
    case "key":
      model = assets.props.get("Key")?.clone() ?? new THREE.Group();
      model.scale.setScalar(1.6);
      break;
    default: {
      const gun = assets.guns.get(kind);
      model = new THREE.Group();
      if (gun !== undefined) {
        const copy = gun.clone();
        const box = new THREE.Box3().setFromObject(copy);
        const size = box.getSize(new THREE.Vector3());
        const longest = Math.max(size.x, size.y, size.z) || 1;
        copy.scale.setScalar(1.4 / longest);
        model.add(copy);
      }
      break;
    }
  }
  model.traverse((node) => {
    node.castShadow = true;
  });
  return model;
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
