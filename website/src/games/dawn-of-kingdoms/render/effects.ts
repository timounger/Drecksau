/**
 * Effects: flying arrows, bolts and stones, smoke and fire over damaged
 * buildings, dust where something falls, sparks where blows land, the
 * rally flag and the frame around a selected building.
 *
 * @module
 * @remarks
 * Particles are one point cloud with a small shader for size, colour and
 * fade, so a burning town costs one draw call. Projectiles are instanced
 * and fly the arc the engine times them on.
 */
import * as THREE from "three";
import { BUILDINGS } from "@/games/dawn-of-kingdoms/engine/config/buildings";
import { buildingStats } from "@/games/dawn-of-kingdoms/engine/stats";
import type {
  Game,
  GameEvent,
  ProjectileKind,
} from "@/games/dawn-of-kingdoms/engine/types";
import type { Heights } from "./landscape";

/* eslint-disable @typescript-eslint/no-magic-numbers -- particle sizes,
   colours, lifetimes and arc heights */

/** Most particles alive at once. */
const MAX_PARTICLES = 3000;

/** A particle. */
type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  readonly span: number;
  readonly size: number;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly grow: number;
};

/** Arc height of projectiles by kind, tiles. */
const ARC: Readonly<Record<ProjectileKind, number>> = {
  arrow: 1.2,
  bolt: 0.5,
  stone: 2.5,
  fire: 1.6,
};

/** The effects layer. */
export type EffectsLayer = {
  /**
   * Draws the effects of a frame.
   *
   * @param game - the game
   * @param dt - seconds since the last frame
   * @param alpha - share of the way to the next step
   * @param burning - buildings drawn this frame, for smoke and fire
   * @param selectedBuilding - the selected building id, -1 for none
   * @param pixelRatio - for the particle size
   */
  readonly update: (
    game: Game,
    dt: number,
    alpha: number,
    burning: readonly {
      readonly id: number;
      readonly kind: string;
      readonly owner: number;
      readonly x: number;
      readonly y: number;
      readonly complete: boolean;
      readonly hp: number;
    }[],
    selectedBuilding: number,
    pixelRatio: number,
  ) => void;
  /**
   * Takes in the events of the last steps.
   *
   * @param events - the events
   * @param visible - whether a point is in the human's sight
   */
  readonly absorb: (
    events: readonly GameEvent[],
    visible: (x: number, y: number) => boolean,
  ) => void;
  /** Particles alive, for measuring. */
  readonly count: () => number;
  readonly dispose: () => void;
};

/**
 * Creates the effects layer.
 *
 * @param scene - the scene
 * @param heights - the ground heights
 * @param amount - share of particles drawn (quality), 0 to 1
 * @returns the layer
 */
export function createEffectsLayer(
  scene: THREE.Scene,
  heights: Heights,
  amount: number,
): EffectsLayer {
  const particles: Particle[] = [];
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 4);
  const sizes = new Float32Array(MAX_PARTICLES);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.setAttribute(
    "tint",
    new THREE.BufferAttribute(colors, 4).setUsage(THREE.DynamicDrawUsage),
  );
  geometry.setAttribute(
    "size",
    new THREE.BufferAttribute(sizes, 1).setUsage(THREE.DynamicDrawUsage),
  );
  const material = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 300 } },
    vertexShader: `
      attribute vec4 tint;
      attribute float size;
      uniform float scale;
      varying vec4 vTint;
      void main() {
        vTint = tint;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * scale / -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec4 vTint;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = dot(d, d);
        if (r > 0.25) discard;
        gl_FragColor = vec4(vTint.rgb, vTint.a * (1.0 - r * 4.0));
      }`,
    transparent: true,
    depthWrite: false,
  });
  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  cloud.renderOrder = 5;
  scene.add(cloud);

  const arrowGeometry = new THREE.BoxGeometry(0.03, 0.03, 0.45);
  const stoneGeometry = new THREE.IcosahedronGeometry(0.14, 0);
  const shotMaterial = new THREE.MeshLambertMaterial({ color: 0x3a2c1e });
  const fireMaterial = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const arrows = new THREE.InstancedMesh(arrowGeometry, shotMaterial, 512);
  const stones = new THREE.InstancedMesh(stoneGeometry, shotMaterial, 128);
  const fires = new THREE.InstancedMesh(stoneGeometry, fireMaterial, 128);
  for (const mesh of [arrows, stones, fires]) {
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.2, 0.05),
    new THREE.MeshLambertMaterial({ color: 0x4e3622 }),
  );
  pole.position.y = 0.6;
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.3, 0.45),
    new THREE.MeshLambertMaterial({ color: 0xe8d48a }),
  );
  cloth.position.set(0, 1.05, 0.22);
  flag.add(pole, cloth);
  flag.visible = false;
  scene.add(flag);
  const frame = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(1, 0, 1),
      new THREE.Vector3(0, 0, 1),
    ]),
    new THREE.LineBasicMaterial({ color: 0x9cf09c }),
  );
  frame.visible = false;
  scene.add(frame);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const forward = new THREE.Vector3(0, 0, 1);
  const direction = new THREE.Vector3();
  let smokeClock = 0;

  /** Adds a particle. */
  const spawn = (p: Omit<Particle, "life">) => {
    if (particles.length < MAX_PARTICLES) {
      particles.push({ ...p, life: 0 });
    }
  };

  /** A puff of dust or sparks. */
  const burst = (
    x: number,
    y: number,
    count: number,
    kind: "dust" | "spark" | "blood" | "splash",
  ) => {
    const ground = heights.at(x, y);
    const n = Math.max(1, Math.round(count * amount));
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2 + x;
      const speed = kind === "dust" ? 0.6 : 1.4;
      const tint =
        kind === "dust"
          ? [0.55, 0.5, 0.42]
          : kind === "spark"
            ? [1, 0.85, 0.4]
            : kind === "splash"
              ? [0.75, 0.85, 0.95]
              : [0.55, 0.12, 0.1];
      spawn({
        x,
        y: ground + 0.4,
        z: y,
        vx: Math.cos(a) * speed * 0.5,
        vy: kind === "dust" ? 0.4 : 1.2,
        vz: Math.sin(a) * speed * 0.5,
        span: kind === "dust" ? 1.4 : 0.35,
        size: kind === "dust" ? 0.9 : 0.18,
        r: tint[0],
        g: tint[1],
        b: tint[2],
        grow: kind === "dust" ? 1.2 : 0,
      });
    }
  };

  return {
    absorb: (events, visible) => {
      for (const event of events) {
        if (event.type === "destroyed" && visible(event.x, event.y)) {
          burst(event.x, event.y, 26 + event.w * 6, "dust");
        } else if (event.type === "hit" && visible(event.x, event.y)) {
          if (event.kind === "stone" || event.kind === "fire") {
            burst(event.x, event.y, 10, "dust");
          } else if (event.kind === "melee") {
            burst(event.x, event.y, 3, "blood");
          } else if (event.kind === "building") {
            burst(event.x, event.y, 3, "spark");
          }
        } else if (event.type === "died" && visible(event.x, event.y)) {
          burst(event.x, event.y, 4, "dust");
        }
      }
    },
    update: (game, dt, alpha, burning, selectedBuilding, pixelRatio) => {
      material.uniforms.scale.value = 220 * pixelRatio;
      smokeClock += dt;
      const puff = smokeClock > 0.12;
      if (puff) {
        smokeClock = 0;
        for (const b of burning) {
          const max = buildingStats(game, b.owner, b.kind as never).hp;
          const share = b.hp / max;
          const size = BUILDINGS[b.kind as keyof typeof BUILDINGS].size;
          const cx = b.x + size / 2;
          const cy = b.y + size / 2;
          const ground = heights.at(cx, cy);
          if (b.complete && share < 0.65 && Math.random() < amount) {
            spawn({
              x: cx + (Math.random() - 0.5) * size * 0.6,
              y: ground + size * 0.5 + 0.6,
              z: cy + (Math.random() - 0.5) * size * 0.6,
              vx: 0.15,
              vy: 0.7,
              vz: 0.05,
              span: 2.6,
              size: 0.8,
              r: 0.25,
              g: 0.24,
              b: 0.23,
              grow: 1.4,
            });
          }
          if (b.complete && share < 0.35 && Math.random() < amount) {
            for (let k = 0; k < 2; k += 1) {
              spawn({
                x: cx + (Math.random() - 0.5) * size * 0.7,
                y: ground + size * 0.35,
                z: cy + (Math.random() - 0.5) * size * 0.7,
                vx: 0,
                vy: 1.1,
                vz: 0,
                span: 0.7,
                size: 0.55,
                r: 1.6,
                g: 0.65,
                b: 0.15,
                grow: -0.5,
              });
            }
          }
          if (
            b.kind === "blacksmith" &&
            b.complete &&
            Math.random() < amount * 0.4
          ) {
            spawn({
              x: cx + 0.8,
              y: ground + 1.8,
              z: cy - 0.7,
              vx: 0.1,
              vy: 0.5,
              vz: 0,
              span: 2.5,
              size: 0.4,
              r: 0.55,
              g: 0.55,
              b: 0.55,
              grow: 1,
            });
          }
          if (
            b.kind === "house" &&
            b.complete &&
            share >= 0.65 &&
            Math.random() < amount * 0.15
          ) {
            spawn({
              x: cx - 0.5,
              y: ground + 1.5,
              z: cy - 0.3,
              vx: 0.08,
              vy: 0.4,
              vz: 0,
              span: 2.2,
              size: 0.3,
              r: 0.75,
              g: 0.75,
              b: 0.75,
              grow: 1,
            });
          }
          if (!b.complete && Math.random() < amount * 0.3) {
            spawn({
              x: cx + (Math.random() - 0.5) * size,
              y: ground + 0.2,
              z: cy + (Math.random() - 0.5) * size,
              vx: 0,
              vy: 0.3,
              vz: 0,
              span: 1,
              size: 0.35,
              r: 0.6,
              g: 0.52,
              b: 0.4,
              grow: 0.6,
            });
          }
        }
      }
      let alive = 0;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life < p.span) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          if (p.grow === 0) {
            p.vy -= 4 * dt;
          }
          const t = p.life / p.span;
          positions[alive * 3] = p.x;
          positions[alive * 3 + 1] = p.y;
          positions[alive * 3 + 2] = p.z;
          colors[alive * 4] = p.r;
          colors[alive * 4 + 1] = p.g;
          colors[alive * 4 + 2] = p.b;
          colors[alive * 4 + 3] = (1 - t) * 0.8;
          sizes[alive] = Math.max(0.05, p.size * (1 + p.grow * t));
          particles[alive] = p;
          alive += 1;
        }
      }
      particles.length = alive;
      geometry.setDrawRange(0, alive);
      for (const name of ["position", "tint", "size"]) {
        (geometry.attributes[name] as THREE.BufferAttribute).needsUpdate = true;
      }
      let arrowCount = 0;
      let stoneCount = 0;
      let fireCount = 0;
      for (const shot of game.projectiles) {
        const t = Math.min(1, (shot.t + alpha * 0.1) / shot.duration);
        const x = shot.fromX + (shot.toX - shot.fromX) * t;
        const z = shot.fromY + (shot.toY - shot.fromY) * t;
        const arc = ARC[shot.kind] * Math.min(1, shot.duration);
        const base =
          heights.at(shot.fromX, shot.fromY) * (1 - t) +
          heights.at(shot.toX, shot.toY) * t +
          0.7;
        const y = base + 4 * arc * t * (1 - t);
        const dy = (4 * arc * (1 - 2 * t)) / Math.max(0.1, shot.duration);
        direction
          .set(
            (shot.toX - shot.fromX) / shot.duration,
            dy,
            (shot.toY - shot.fromY) / shot.duration,
          )
          .normalize();
        quaternion.setFromUnitVectors(forward, direction);
        matrix.compose(position.set(x, y, z), quaternion, one);
        if (shot.kind === "stone" && stoneCount < stones.instanceMatrix.count) {
          stones.setMatrixAt(stoneCount, matrix);
          stoneCount += 1;
        } else if (
          shot.kind === "fire" &&
          fireCount < fires.instanceMatrix.count
        ) {
          fires.setMatrixAt(fireCount, matrix);
          fireCount += 1;
          spawn({
            x,
            y,
            z,
            vx: 0,
            vy: 0.2,
            vz: 0,
            span: 0.3,
            size: 0.3,
            r: 1.5,
            g: 0.6,
            b: 0.1,
            grow: -0.5,
          });
        } else if (arrowCount < arrows.instanceMatrix.count) {
          arrows.setMatrixAt(arrowCount, matrix);
          arrowCount += 1;
        }
      }
      arrows.count = arrowCount;
      stones.count = stoneCount;
      fires.count = fireCount;
      for (const mesh of [arrows, stones, fires]) {
        mesh.instanceMatrix.needsUpdate = true;
      }
      const selected = game.buildings.find((b) => b.id === selectedBuilding);
      flag.visible = selected?.rally != null;
      frame.visible = selected !== undefined;
      if (selected !== undefined) {
        const ground =
          heights.at(selected.x + selected.w / 2, selected.y + selected.h / 2) +
          0.06;
        frame.position.set(selected.x - 0.1, ground, selected.y - 0.1);
        frame.scale.set(selected.w + 0.2, 1, selected.h + 0.2);
        if (selected.rally !== null) {
          flag.position.set(
            selected.rally.x,
            heights.at(selected.rally.x, selected.rally.y),
            selected.rally.y,
          );
        }
      }
    },
    count: () => particles.length,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      arrowGeometry.dispose();
      stoneGeometry.dispose();
      shotMaterial.dispose();
      fireMaterial.dispose();
      for (const mesh of [arrows, stones, fires]) {
        mesh.dispose();
      }
      pole.geometry.dispose();
      cloth.geometry.dispose();
      frame.geometry.dispose();
    },
  };
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
