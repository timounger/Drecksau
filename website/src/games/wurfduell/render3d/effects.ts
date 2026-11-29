/**
 * What flies about for a moment: splashes, shards, sparks, dust and mud,
 * shock rings and the words that pop up over a hit.
 *
 * @module
 * @remarks
 * One instanced mesh carries every particle, so a big splash is still one
 * draw call; rings and words are a handful of short-lived meshes and sprites
 * that free their GPU memory the moment they fade. None of it is part of the
 * physics - it only decorates what the engine decided - so it may use
 * `Math.random` freely.
 */
import * as THREE from "three";
import type { ImpactLook } from "@/games/wurfduell/engine/types";
import { Bin } from "./kit";

/** The effects layer. */
export type Effects = {
  readonly group: THREE.Group;
  /**
   * The splash of something landing.
   *
   * @param x - where, world metres
   * @param y - where
   * @param look - what kind of splash
   * @param color - the thing's colour
   * @param strength - 0 to 1 and a bit, how hard it landed
   */
  readonly burst: (
    x: number,
    y: number,
    look: ImpactLook,
    color: string,
    strength: number,
  ) => void;
  /** A ring of air that widens from a point. */
  readonly ring: (x: number, y: number, color: string, size: number) => void;
  /** A word or a number that rises and fades. */
  readonly popup: (
    x: number,
    y: number,
    text: string,
    color: string,
    big: boolean,
  ) => void;
  /** Dust kicked up by sliding feet. */
  readonly dust: (x: number, y: number, amount: number) => void;
  /** Mud thrown up by somebody landing in it. */
  readonly splash: (x: number, y: number) => void;
  /** Sparkles rising round a fighter using their special. */
  readonly sparkle: (x: number, y: number, color: string) => void;
  /**
   * Moves everything on by one frame.
   *
   * @param dt - seconds since the last frame
   */
  readonly update: (dt: number) => void;
  /** Takes away everything still flying. */
  readonly clear: () => void;
};

/** One particle. */
type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  span: number;
  size: number;
  gravity: number;
  drag: number;
  color: THREE.Color;
};

/** One short-lived mesh or sprite. */
type Flash = {
  readonly object: THREE.Mesh | THREE.Sprite;
  readonly material: THREE.Material & { opacity: number };
  readonly texture: THREE.Texture | null;
  age: number;
  readonly span: number;
  readonly grow: number;
  readonly rise: number;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- particle tuning:
   counts, speeds in m/s, sizes in metres and lifetimes in seconds */

/** How each splash look sends its pieces. */
const LOOKS: Readonly<
  Record<
    ImpactLook,
    {
      count: number;
      speed: number;
      size: number;
      gravity: number;
      span: number;
    }
  >
> = {
  splat: { count: 26, speed: 4.2, size: 0.07, gravity: 9, span: 0.8 },
  shatter: { count: 22, speed: 5, size: 0.06, gravity: 11, span: 0.9 },
  puff: { count: 30, speed: 2.4, size: 0.11, gravity: 1, span: 1 },
  clang: { count: 18, speed: 6.5, size: 0.035, gravity: 6, span: 0.45 },
  thud: { count: 20, speed: 2.8, size: 0.08, gravity: 5, span: 0.8 },
  sparkle: { count: 30, speed: 3.5, size: 0.05, gravity: -0.5, span: 0.9 },
  blast: { count: 44, speed: 7, size: 0.1, gravity: 3, span: 0.8 },
};

/** Colours of the sparks, the dust and the mud. */
const SPARK = new THREE.Color("#fde68a");
const DUST = new THREE.Color("#d6c4a2");
const MUD = new THREE.Color("#5a3d22");
const FIRE = new THREE.Color("#fb923c");

/** How big the words are drawn, metres high. */
const WORD_HIGH = 0.42;
const BIG_WORD_HIGH = 0.7;
/** Pixels of the canvas a word is painted on. */
const WORD_PIXELS = 96;
/** How long a word stays. */
const WORD_SECONDS = 1.3;

/**
 * Builds the effects layer.
 *
 * @param limit - the most particles alive at once
 * @param bin - where the lasting GPU things are kept
 * @returns the layer
 */
export function buildEffects(limit: number, bin: Bin): Effects {
  const group = new THREE.Group();
  const mesh = new THREE.InstancedMesh(
    bin.keep(new THREE.IcosahedronGeometry(1, 0)),
    bin.keep(
      new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }),
    ),
    limit,
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, new THREE.Color());
  mesh.count = 0;
  mesh.frustumCulled = false;
  group.add(mesh);
  const particles: Particle[] = [];
  const flashes: Flash[] = [];
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const where = new THREE.Vector3();
  const ringGeometry = bin.keep(new THREE.TorusGeometry(1, 0.05, 6, 28));

  const add = (p: Particle) => {
    if (particles.length >= limit) {
      particles.shift();
    }
    particles.push(p);
  };

  const spray = (
    x: number,
    y: number,
    count: number,
    speed: number,
    size: number,
    gravity: number,
    span: number,
    color: THREE.Color,
    upward: number,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const lift = Math.random() * 0.8 + upward;
      const pace = speed * (0.35 + Math.random() * 0.75);
      add({
        x,
        y,
        z: (Math.random() - 0.5) * 0.3,
        vx: Math.cos(a) * pace,
        vy: Math.abs(Math.sin(a)) * pace * lift + upward * speed * 0.4,
        vz: (Math.random() - 0.5) * pace,
        life: 0,
        span: span * (0.6 + Math.random() * 0.6),
        size: size * (0.6 + Math.random() * 0.8),
        gravity,
        drag: 1.2,
        color: color.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.12),
      });
    }
  };

  const flash = (entry: Omit<Flash, "age">) => {
    group.add(entry.object);
    flashes.push({ ...entry, age: 0 });
  };

  const ring = (x: number, y: number, color: string, size: number) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const object = new THREE.Mesh(ringGeometry, material);
    object.position.set(x, y, 0.05);
    object.scale.setScalar(0.2);
    flash({ object, material, texture: null, span: 0.45, grow: size, rise: 0 });
  };

  return {
    group,
    burst: (x, y, look, color, strength) => {
      const style = LOOKS[look];
      const tint = new THREE.Color(color);
      const amount = Math.round(style.count * (0.6 + Math.min(1.4, strength)));
      spray(
        x,
        y,
        amount,
        style.speed * (0.7 + strength * 0.5),
        style.size,
        style.gravity,
        style.span,
        tint,
        0.2,
      );
      if (look === "clang" || look === "blast") {
        spray(
          x,
          y,
          Math.round(amount / 2),
          style.speed * 1.2,
          0.03,
          4,
          0.4,
          look === "blast" ? FIRE : SPARK,
          0.1,
        );
      }
      ring(
        x,
        y,
        look === "blast" ? "#fb923c" : "#ffffff",
        0.6 + strength * (look === "blast" ? 2.2 : 0.8),
      );
    },
    ring,
    popup: (x, y, text, color, big) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const font = `900 ${WORD_PIXELS * 0.7}px system-ui, sans-serif`;
      let wide = WORD_PIXELS * 4;
      if (ctx !== null) {
        ctx.font = font;
        wide = Math.ceil(ctx.measureText(text).width + WORD_PIXELS * 0.4);
      }
      canvas.width = wide;
      canvas.height = WORD_PIXELS;
      if (ctx !== null) {
        ctx.font = font;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = WORD_PIXELS * 0.12;
        ctx.strokeStyle = "rgba(15,23,42,0.85)";
        ctx.strokeText(text, wide / 2, WORD_PIXELS / 2);
        ctx.fillStyle = color;
        ctx.fillText(text, wide / 2, WORD_PIXELS / 2);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const object = new THREE.Sprite(material);
      const high = big ? BIG_WORD_HIGH : WORD_HIGH;
      object.scale.set((high * wide) / WORD_PIXELS, high, 1);
      object.position.set(x, y, 0.6);
      object.renderOrder = 10;
      flash({
        object,
        material,
        texture,
        span: WORD_SECONDS,
        grow: 0,
        rise: 0.9,
      });
    },
    dust: (x, y, amount) => {
      spray(x, y + 0.05, Math.round(amount), 1.2, 0.06, 1.5, 0.7, DUST, 0.3);
    },
    splash: (x, y) => {
      spray(x, y + 0.1, 46, 5.5, 0.12, 12, 1.1, MUD, 0.9);
      ring(x, y + 0.1, "#7a5a3a", 2);
    },
    sparkle: (x, y, color) => {
      const tint = new THREE.Color(color);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        add({
          x: x + Math.cos(a) * 0.45,
          y: y + Math.random() * 0.3,
          z: Math.sin(a) * 0.45,
          vx: Math.cos(a) * 0.3,
          vy: 1.6 + Math.random() * 1.4,
          vz: Math.sin(a) * 0.3,
          life: 0,
          span: 0.9 + Math.random() * 0.4,
          size: 0.05,
          gravity: -0.3,
          drag: 0.5,
          color: tint.clone().offsetHSL(0, 0, Math.random() * 0.2),
        });
      }
      ring(x, y + 0.05, color, 1.1);
    },
    update: (dt) => {
      let alive = 0;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.span) {
          particles.splice(i, 1);
        }
      }
      for (const p of particles) {
        const keep = Math.exp(-p.drag * dt);
        p.vx *= keep;
        p.vz *= keep;
        p.vy = p.vy * keep - p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = 1 - p.life / p.span;
        scale.setScalar(p.size * (0.4 + fade * 0.6));
        where.set(p.x, p.y, p.z);
        spin.setFromAxisAngle(where.clone().normalize(), p.life * 6);
        matrix.compose(where, spin, scale);
        mesh.setMatrixAt(alive, matrix);
        mesh.setColorAt(alive, p.color);
        alive += 1;
      }
      mesh.count = alive;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) {
        mesh.instanceColor.needsUpdate = true;
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        const k = Math.min(1, f.age / f.span);
        if (f.grow > 0) {
          f.object.scale.setScalar(0.2 + f.grow * k);
        }
        f.object.position.y += f.rise * dt * (1 - k);
        f.material.opacity = 1 - k * k;
        if (k >= 1) {
          dropFlash(group, f);
          flashes.splice(i, 1);
        }
      }
    },
    clear: () => {
      particles.length = 0;
      mesh.count = 0;
      for (const f of flashes) {
        dropFlash(group, f);
      }
      flashes.length = 0;
    },
  };
}

/** Takes a faded mesh or word away and frees what was only its own. */
function dropFlash(group: THREE.Group, flash: Flash): void {
  group.remove(flash.object);
  flash.material.dispose();
  flash.texture?.dispose();
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
