/**
 * Everything short-lived on screen: bullet tracers, muzzle flashes, sparks,
 * dust, smoke, fireballs and the rockets in flight.
 *
 * @module
 * @remarks
 * All of it comes out of fixed pools made once: one line buffer for the
 * tracers, one instanced mesh for every particle, a handful of fireballs and
 * rocket models. A busy firefight only rewrites numbers in buffers that
 * already exist; nothing is created or thrown away while playing.
 */
import * as THREE from "three";

/* eslint-disable @typescript-eslint/no-magic-numbers -- pool sizes, colours,
   speeds and lifetimes of the effects, chosen by eye */

/** Most tracers on screen at once. */
const TRACERS = 64;

/** Most particles alive at once. */
const PARTICLES = 500;

/** Most fireballs at once. */
const FIREBALLS = 8;

/** Seconds a tracer is seen. */
const TRACER_LIFE = 0.07;

/** Gravity on falling sparks. */
const FALL = 9;

/** Colours of a muzzle flash. */
const FLASH_TINTS = ["#fff3b0", "#ffc04d"];

/** Colours of a hit on an actor. */
const BLOOD_TINTS = ["#d93b3b", "#8f1d1d"];

/** Colours of a hit on a wall or the ground. */
const DUST_TINTS = ["#c9b79a", "#8d7b63", "#fff1a8"];

/** Colours of a blast's sparks. */
const FIRE_TINTS = ["#ffd35c", "#ff8a2b", "#fff2b0"];

/** Colours of a blast's smoke. */
const SMOKE_TINTS = ["#555555", "#6f6f6f", "#3d3d3d"];

/** The effects, as the view sees them. */
export type Effects = {
  readonly group: THREE.Group;
  /** A bullet's line from muzzle to where it stopped. */
  readonly tracer: (
    from: THREE.Vector3,
    to: THREE.Vector3,
    strong: boolean,
  ) => void;
  /** The flash at a muzzle. */
  readonly flash: (at: THREE.Vector3) => void;
  /** What flies off where a bullet hits: dust from walls, red from actors. */
  readonly impact: (at: THREE.Vector3, kind: number) => void;
  /** A fireball with smoke and sparks. */
  readonly explosion: (at: THREE.Vector3, radius: number) => void;
  /** A puff of smoke behind a rocket. */
  readonly smoke: (at: THREE.Vector3) => void;
  /** A ring of sparkles where something was picked up. */
  readonly sparkle: (at: THREE.Vector3, color: string) => void;
  /** Moves everything on. */
  readonly update: (dt: number) => void;
  readonly dispose: () => void;
};

/**
 * Makes the effect pools.
 *
 * @returns the effects
 */
export function createEffects(): Effects {
  const group = new THREE.Group();

  // Tracers: one buffer of line pieces, faded through their vertex colours.
  const tracerPositions = new Float32Array(TRACERS * 6);
  const tracerColors = new Float32Array(TRACERS * 6);
  const tracerLife = new Float32Array(TRACERS);
  const tracerStrength = new Float32Array(TRACERS);
  const tracerGeometry = new THREE.BufferGeometry();
  tracerGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(tracerPositions, 3),
  );
  tracerGeometry.setAttribute(
    "color",
    new THREE.BufferAttribute(tracerColors, 3),
  );
  const tracerMaterial = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tracers = new THREE.LineSegments(tracerGeometry, tracerMaterial);
  tracers.frustumCulled = false;
  group.add(tracers);
  let nextTracer = 0;

  // Particles: one instanced mesh; a dead particle is scaled to nothing.
  const particleGeometry = new THREE.IcosahedronGeometry(1, 0);
  const particleMaterial = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const particles = new THREE.InstancedMesh(
    particleGeometry,
    particleMaterial,
    PARTICLES,
  );
  particles.frustumCulled = false;
  particles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const px = new Float32Array(PARTICLES * 3);
  const pv = new Float32Array(PARTICLES * 3);
  const life = new Float32Array(PARTICLES);
  const lifeMax = new Float32Array(PARTICLES);
  const size = new Float32Array(PARTICLES);
  const grow = new Float32Array(PARTICLES);
  const gravity = new Float32Array(PARTICLES);
  const color = new THREE.Color();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < PARTICLES; i++) {
    particles.setMatrixAt(i, zero);
    particles.setColorAt(i, color.set("#ffffff"));
  }
  group.add(particles);
  let nextParticle = 0;
  let anyAlive = false;

  // Fireballs: few, each with its own material to fade.
  const ballGeometry = new THREE.IcosahedronGeometry(1, 1);
  const balls: {
    mesh: THREE.Mesh;
    material: THREE.MeshBasicMaterial;
    life: number;
    radius: number;
  }[] = [];
  for (let i = 0; i < FIREBALLS; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: "#ffb347",
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ballGeometry, material);
    mesh.visible = false;
    group.add(mesh);
    balls.push({ mesh, material, life: 0, radius: 1 });
  }
  let nextBall = 0;
  const blastLight = new THREE.PointLight("#ffaa55", 0, 18, 1.6);
  group.add(blastLight);
  const muzzleLight = new THREE.PointLight("#ffd27a", 0, 7, 2);
  group.add(muzzleLight);

  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const where = new THREE.Vector3();
  const scale = new THREE.Vector3();

  const spawn = (
    at: THREE.Vector3,
    vx: number,
    vy: number,
    vz: number,
    seconds: number,
    radius: number,
    swell: number,
    fall: number,
    tint: string,
  ) => {
    const i = nextParticle;
    nextParticle = (nextParticle + 1) % PARTICLES;
    px[i * 3] = at.x;
    px[i * 3 + 1] = at.y;
    px[i * 3 + 2] = at.z;
    pv[i * 3] = vx;
    pv[i * 3 + 1] = vy;
    pv[i * 3 + 2] = vz;
    life[i] = seconds;
    lifeMax[i] = seconds;
    size[i] = radius;
    grow[i] = swell;
    gravity[i] = fall;
    particles.setColorAt(i, color.set(tint));
    anyAlive = true;
  };

  const burstOf = (
    at: THREE.Vector3,
    count: number,
    speed: number,
    up: number,
    seconds: number,
    radius: number,
    swell: number,
    fall: number,
    tints: readonly string[],
  ) => {
    for (let n = 0; n < count; n++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      spawn(
        at,
        Math.cos(a) * s,
        up * (0.4 + Math.random()),
        Math.sin(a) * s,
        seconds * (0.6 + Math.random() * 0.6),
        radius * (0.6 + Math.random() * 0.8),
        swell,
        fall,
        tints[n % tints.length],
      );
    }
  };

  return {
    group,
    tracer: (from, to, strong) => {
      const i = nextTracer;
      nextTracer = (nextTracer + 1) % TRACERS;
      tracerPositions[i * 6] = from.x;
      tracerPositions[i * 6 + 1] = from.y;
      tracerPositions[i * 6 + 2] = from.z;
      tracerPositions[i * 6 + 3] = to.x;
      tracerPositions[i * 6 + 4] = to.y;
      tracerPositions[i * 6 + 5] = to.z;
      tracerLife[i] = TRACER_LIFE;
      tracerStrength[i] = strong ? 1 : 0.7;
    },
    flash: (at) => {
      burstOf(at, 4, 1.5, 1, 0.06, 0.12, 2, 0, FLASH_TINTS);
      muzzleLight.position.copy(at);
      muzzleLight.intensity = 6;
    },
    impact: (at, kind) => {
      const tints = kind === 2 ? BLOOD_TINTS : DUST_TINTS;
      burstOf(at, kind === 2 ? 7 : 5, 2.5, 2.5, 0.35, 0.07, 0, FALL, tints);
    },
    explosion: (at, radius) => {
      const ball = balls[nextBall];
      nextBall = (nextBall + 1) % FIREBALLS;
      ball.life = 0.45;
      ball.radius = radius * 0.7;
      ball.mesh.position.copy(at);
      ball.mesh.visible = true;
      burstOf(
        at,
        26,
        radius * 2.2,
        radius * 1.4,
        0.7,
        0.18,
        0,
        FALL,
        FIRE_TINTS,
      );
      burstOf(at, 16, radius * 0.6, 1.8, 1.8, 0.5, 1.4, -0.4, SMOKE_TINTS);
      blastLight.position.copy(at);
      blastLight.position.y += 1.5;
      blastLight.intensity = 60;
    },
    smoke: (at) => {
      spawn(
        at,
        (Math.random() - 0.5) * 0.4,
        0.4,
        (Math.random() - 0.5) * 0.4,
        0.6,
        0.12,
        1.2,
        0,
        "#d8d8d8",
      );
    },
    sparkle: (at, tint) => {
      burstOf(at, 14, 2, 3.5, 0.6, 0.08, 0, 4, [tint, "#ffffff"]);
    },
    update: (dt) => {
      for (let i = 0; i < TRACERS; i++) {
        if (tracerLife[i] > 0) {
          tracerLife[i] -= dt;
        }
        const k = Math.max(0, tracerLife[i] / TRACER_LIFE) * tracerStrength[i];
        // Bright near the end that left the barrel last.
        tracerColors[i * 6] = k;
        tracerColors[i * 6 + 1] = k * 0.85;
        tracerColors[i * 6 + 2] = k * 0.45;
        tracerColors[i * 6 + 3] = k;
        tracerColors[i * 6 + 4] = k * 0.95;
        tracerColors[i * 6 + 5] = k * 0.7;
      }
      tracerGeometry.getAttribute("position").needsUpdate = true;
      tracerGeometry.getAttribute("color").needsUpdate = true;

      if (anyAlive) {
        anyAlive = false;
        for (let i = 0; i < PARTICLES; i++) {
          if (life[i] > 0) {
            life[i] -= dt;
            if (life[i] <= 0) {
              particles.setMatrixAt(i, zero);
            } else {
              anyAlive = true;
              pv[i * 3 + 1] -= gravity[i] * dt;
              px[i * 3] += pv[i * 3] * dt;
              px[i * 3 + 1] = Math.max(
                0.02,
                px[i * 3 + 1] + pv[i * 3 + 1] * dt,
              );
              px[i * 3 + 2] += pv[i * 3 + 2] * dt;
              const left = life[i] / lifeMax[i];
              const r =
                size[i] * (1 + grow[i] * (1 - left)) * Math.min(1, left * 3);
              where.set(px[i * 3], px[i * 3 + 1], px[i * 3 + 2]);
              scale.setScalar(r);
              matrix.compose(where, spin, scale);
              particles.setMatrixAt(i, matrix);
            }
          }
        }
        particles.instanceMatrix.needsUpdate = true;
        if (particles.instanceColor !== null) {
          particles.instanceColor.needsUpdate = true;
        }
      }

      for (const ball of balls) {
        if (ball.life > 0) {
          ball.life -= dt;
          const t = 1 - Math.max(0, ball.life) / 0.45;
          ball.mesh.scale.setScalar(ball.radius * (0.4 + t));
          ball.material.opacity = Math.max(0, 1 - t);
          ball.material.color.setRGB(1, 0.85 - t * 0.5, 0.4 - t * 0.35);
          ball.mesh.visible = ball.life > 0;
        }
      }
      blastLight.intensity = Math.max(0, blastLight.intensity - dt * 200);
      muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 80);
    },
    dispose: () => {
      tracerGeometry.dispose();
      tracerMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      particles.dispose();
      ballGeometry.dispose();
      for (const ball of balls) {
        ball.material.dispose();
      }
    },
  };
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
