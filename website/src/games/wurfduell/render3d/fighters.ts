/**
 * The twelve fighters as low-poly 3D figures, and their animations: idle,
 * aiming, throwing, flinching, sliding, tumbling, dodging, falling, cheering
 * and losing.
 *
 * @module
 * @remarks
 * Every fighter is a little puppet of rigid parts - legs, torso, arms, head
 * and whatever they carry (a tail, a hat) - each one merged geometry with a
 * colour per corner, hung on joints. An animation only turns joints; nothing
 * is skinned. The proportions follow the hit areas in the engine's arena
 * module: the head sits exactly where a throw counts as a head hit and the
 * torso is as wide as the body area, so what is seen is what can be hit.
 *
 * A figure is built facing +x with its right hand on the camera's side (+z);
 * the right-hand fortress mirrors it, so the throwing arm is always in front.
 */
import * as THREE from "three";
import { characterById } from "@/games/wurfduell/engine/characters";
import type { CharacterId } from "@/games/wurfduell/engine/types";
import { Bin, ShapeBuilder, meshOf } from "./kit";

/** What a fighter is doing. */
export type PoseKind =
  | "idle"
  | "aim"
  | "throw"
  | "hit"
  | "slide"
  | "air"
  | "hop"
  | "salto"
  | "fall"
  | "mud"
  | "win"
  | "lose"
  | "special";

/** A fighter's pose at one moment. */
export type RigPose = {
  readonly kind: PoseKind;
  /** Seconds since the pose began. */
  readonly t: number;
  /** Seconds since the page opened, for breathing. */
  readonly clock: number;
  /** The aimed angle in degrees, for aiming and throwing. */
  readonly aim: number;
  /** The power being aimed with, 0 to 1. */
  readonly power: number;
  /** How close to the back edge, 0 safe to 1 right on it. */
  readonly danger: number;
  /** How far through a flip or a tumble, 0 to 1. */
  readonly spin: number;
};

/** One fighter's puppet. */
export type Rig = {
  readonly character: CharacterId;
  /** Placed at the feet in the world. */
  readonly root: THREE.Group;
  /** Turns the whole figure about its middle, for flips and falls. */
  readonly spinner: THREE.Group;
  /** Leans the upper body about the hips. */
  readonly torso: THREE.Group;
  readonly head: THREE.Group;
  readonly armL: THREE.Group;
  readonly armR: THREE.Group;
  readonly legL: THREE.Group;
  readonly legR: THREE.Group;
  /** The throwing hand, where the held item goes. */
  readonly hand: THREE.Group;
  /** Splashes that stuck to the body and the face. */
  readonly bodyStains: THREE.Group;
  readonly headStains: THREE.Group;
  /** Stars round the head of somebody who fell. */
  readonly dizzy: THREE.Group;
  /** Whether the legs swing (the snowman has a ball instead). */
  readonly legs: boolean;
  readonly material: THREE.MeshStandardMaterial;
};

/** What a figure is made of, beyond the shared skeleton. */
type Look = {
  readonly skin: string;
  readonly shirt: string;
  readonly sleeve: string;
  readonly hand: string;
  readonly legs: string;
  readonly shoes: string;
  /** How shiny the figure is (armour, metal). */
  readonly metal: number;
  /** Fills the torso, from the hips (y 0) to the neck. */
  readonly torso: (b: ShapeBuilder, w: number) => void;
  /** Fills the head, centred on the origin, face towards +x. */
  readonly head: (b: ShapeBuilder) => void;
  /** Fills one leg, from the hip (y 0) down. */
  readonly leg?: (b: ShapeBuilder, side: number) => void;
  /** Fills one arm, from the shoulder (y 0) down. */
  readonly arm?: (b: ShapeBuilder, side: number) => void;
  /** Things hanging on the hips behind - the dino's tail. */
  readonly back?: (b: ShapeBuilder) => void;
  /** Whether the legs swing. */
  readonly legsSwing?: boolean;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- the figures: joint
   heights, part sizes and colours in metres and CSS, and the timings and
   angles of every pose */

/** Joint heights of a figure of size 1. */
const HIP = 0.8;
const SHOULDER = 0.46;
const NECK = 0.54;
/** Where the head's centre sits above the neck. */
const HEAD_UP = 0.16;
/** The middle a flip turns about, above the feet. */
const MIDDLE = 0.9;
/** Arm length to the hand. */
const ARM = 0.6;
/** How long the swing of a throw takes after the wind-up. */
export const WINDUP_SECONDS = 0.22;
const SWING_SECONDS = 0.14;
const RECOVER_SECONDS = 0.55;

/** Each fighter's look. */
const LOOKS: Readonly<Record<CharacterId, Look>> = {
  koch: {
    skin: "#f2c9a0",
    shirt: "#fbfbfb",
    sleeve: "#f1f1f1",
    hand: "#f2c9a0",
    legs: "#3a3a3a",
    shoes: "#222222",
    metal: 0,
    torso: (b, w) => {
      roundTorso(b, w, "#fbfbfb");
      for (const y of [0.18, 0.3]) {
        b.ball(0.02, 0.15 * w + 0.02, y, 0.05, "#9ca3af");
        b.ball(0.02, 0.15 * w + 0.02, y, -0.05, "#9ca3af");
      }
      b.cyl(0, 0.09, 0.12, 0.13 * w, 0.44, 0, "#dc2626", 6, 0, 0, Math.PI);
    },
    head: (b) => {
      faceOf(b, "#f2c9a0", "#1f2937");
      b.box(0.05, 0.03, 0.14, 0.2, -0.05, 0, "#5a3a1e");
      b.cyl(0.15, 0.13, 0.16, 0, 0.22, 0, "#ffffff", 10);
      for (const [x, z] of [
        [0, 0],
        [0.08, 0.07],
        [-0.08, 0.07],
        [0.08, -0.07],
        [-0.08, -0.07],
      ]) {
        b.ball(0.1, x, 0.33, z, "#ffffff");
      }
    },
  },
  gaertnerin: {
    skin: "#e9b68c",
    shirt: "#f4d35e",
    sleeve: "#f4d35e",
    hand: "#e9b68c",
    legs: "#3f7d2e",
    shoes: "#6b4423",
    metal: 0,
    torso: (b, w) => {
      roundTorso(b, w, "#f4d35e");
      b.box(0.3 * w, 0.32, 0.44 * w, 0, 0.16, 0, "#4f9a3a");
      b.box(0.03, 0.2, 0.05, 0.15 * w, 0.38, 0.1, "#4f9a3a");
      b.box(0.03, 0.2, 0.05, 0.15 * w, 0.38, -0.1, "#4f9a3a");
      b.box(0.02, 0.1, 0.16, 0.16 * w, 0.14, 0, "#6b4423");
    },
    head: (b) => {
      faceOf(b, "#e9b68c", "#1f2937");
      b.ball(0.07, -0.16, -0.08, 0, "#b45309");
      b.ball(0.06, -0.2, -0.18, 0, "#b45309");
      b.cyl(0.38, 0.38, 0.03, 0, 0.13, 0, "#e8c66a", 14);
      b.cyl(0.15, 0.18, 0.13, 0, 0.2, 0, "#e8c66a", 10);
      b.cyl(0.185, 0.185, 0.04, 0, 0.16, 0, "#4f9a3a", 10);
    },
  },
  pirat: {
    skin: "#d9a074",
    shirt: "#f2f2f2",
    sleeve: "#f2f2f2",
    hand: "#d9a074",
    legs: "#24262b",
    shoes: "#3a2414",
    metal: 0,
    torso: (b, w) => {
      roundTorso(b, w, "#f2f2f2");
      for (let i = 0; i < 4; i++) {
        b.cyl(0.165 * w, 0.165 * w, 0.04, 0, 0.12 + i * 0.1, 0, "#b3262d", 10);
      }
      b.cyl(0.17 * w, 0.17 * w, 0.06, 0, 0.04, 0, "#3a2414", 10);
      b.box(0.03, 0.06, 0.06, 0.17 * w, 0.04, 0, "#facc15");
    },
    head: (b) => {
      faceOf(b, "#d9a074", "#1f2937");
      b.box(0.04, 0.07, 0.08, 0.19, 0.04, 0.07, "#111827");
      b.box(0.3, 0.012, 0.012, 0.03, 0.05, 0.07, "#111827", 0, 0, 0.4);
      b.ball(0.12, 0.12, -0.12, 0, "#3a2414", 0.8, 0.7, 1.1);
      b.cyl(0.32, 0.32, 0.04, 0, 0.15, 0, "#1f2937", 3, 0, Math.PI / 6, 0);
      b.cyl(0.14, 0.2, 0.14, 0, 0.22, 0, "#1f2937", 8);
      b.ball(0.035, 0.2, 0.21, 0, "#ffffff");
    },
  },
  ritter: {
    skin: "#f0c8a0",
    shirt: "#a5aeb8",
    sleeve: "#8f99a6",
    hand: "#8f99a6",
    legs: "#7c8794",
    shoes: "#5f6872",
    metal: 0.45,
    torso: (b, w) => {
      b.box(0.34 * w, 0.52, 0.48 * w, 0, 0.27, 0, "#a5aeb8");
      b.box(0.36 * w, 0.4, 0.3 * w, 0.005, 0.22, 0, "#c8342d");
      b.box(0.37 * w, 0.26, 0.05, 0.01, 0.26, 0, "#facc15");
      b.box(0.37 * w, 0.05, 0.2, 0.01, 0.3, 0, "#facc15");
      b.ball(0.1, 0, 0.46, 0.25 * w, "#8f99a6", 1, 0.7, 1);
      b.ball(0.1, 0, 0.46, -0.25 * w, "#8f99a6", 1, 0.7, 1);
    },
    head: (b) => {
      b.ball(0.225, 0, 0, 0, "#a5aeb8", 1, 1.05, 1, 2);
      b.box(0.05, 0.04, 0.26, 0.2, 0.02, 0, "#1f2937");
      b.box(0.04, 0.16, 0.03, 0.21, -0.07, 0, "#5f6872");
      b.ball(0.11, -0.06, 0.26, 0, "#c8342d", 1.4, 0.8, 0.6);
    },
  },
  baeckerin: {
    skin: "#f5cfae",
    shirt: "#f2a7b8",
    sleeve: "#f2a7b8",
    hand: "#f5cfae",
    legs: "#d77f96",
    shoes: "#7a3b4b",
    metal: 0,
    torso: (b, w) => {
      roundTorso(b, w, "#f2a7b8");
      b.cyl(0.2 * w, 0.3 * w, 0.42, 0, -0.14, 0, "#f2a7b8", 12);
      b.box(0.04, 0.6, 0.3 * w, 0.2 * w, 0.02, 0, "#fffaf5");
      b.ball(0.03, 0.23 * w, 0.18, 0, "#f2a7b8");
    },
    head: (b) => {
      faceOf(b, "#f5cfae", "#1f2937");
      b.ball(0.04, 0.17, -0.04, 0.1, "#f9a8b8");
      b.ball(0.04, 0.17, -0.04, -0.1, "#f9a8b8");
      b.ball(0.1, -0.15, 0.05, 0, "#7c4a2d");
      b.ball(0.22, -0.02, 0.12, 0, "#fffaf5", 1.1, 0.55, 1.1);
    },
  },
  schneemann: {
    skin: "#f6faff",
    shirt: "#f6faff",
    sleeve: "#6b4423",
    hand: "#6b4423",
    legs: "#f6faff",
    shoes: "#f6faff",
    metal: 0,
    legsSwing: false,
    leg: (b, side) => {
      if (side > 0) {
        b.ball(0.36, 0, -0.42, -0.11, "#f6faff", 1, 1, 1, 2);
      }
    },
    arm: (b) => {
      b.cyl(0.02, 0.025, 0.58, 0, -0.29, 0, "#6b4423", 5);
      b.cyl(0.012, 0.015, 0.12, 0.04, -0.6, 0, "#6b4423", 4, 0, 0, 0.6);
      b.cyl(0.012, 0.015, 0.12, -0.04, -0.6, 0, "#6b4423", 4, 0, 0, -0.6);
    },
    torso: (b, w) => {
      b.ball(0.27 * w, 0, 0.24, 0, "#f6faff", 1, 1, 1, 2);
      for (const y of [0.36, 0.25, 0.14]) {
        b.ball(0.025, 0.26 * w, y, 0, "#222222");
      }
      b.torus(0.17, 0.045, 0, 0.5, 0, "#c8342d", Math.PI / 2);
      b.box(0.05, 0.22, 0.08, 0.12, 0.38, 0.12, "#c8342d");
    },
    head: (b) => {
      b.ball(0.215, 0, 0, 0, "#f6faff", 1, 1, 1, 2);
      b.ball(0.025, 0.19, 0.05, 0.07, "#222222");
      b.ball(0.025, 0.19, 0.05, -0.07, "#222222");
      b.cyl(0, 0.035, 0.2, 0.3, -0.01, 0, "#f08a24", 6, 0, 0, -Math.PI / 2);
      b.cyl(0.25, 0.25, 0.025, 0, 0.18, 0, "#1f2937", 12);
      b.cyl(0.15, 0.15, 0.24, 0, 0.31, 0, "#1f2937", 12);
      b.cyl(0.155, 0.155, 0.04, 0, 0.22, 0, "#c8342d", 12);
    },
  },
  roboter: {
    skin: "#9aa4ae",
    shirt: "#7c8794",
    sleeve: "#9aa4ae",
    hand: "#3e454d",
    legs: "#5f6872",
    shoes: "#3e454d",
    metal: 0.55,
    leg: (b, side) => {
      b.box(0.15, 0.7, 0.15, 0, -0.38, 0, "#5f6872");
      b.box(0.17, 0.06, 0.18, 0, -0.38, 0, "#3e454d");
      b.box(0.26, 0.08, 0.18, 0.04, -0.76, 0, "#3e454d");
      b.ball(0.03, 0.08, -0.2, side * 0.05, "#facc15");
    },
    torso: (b, w) => {
      b.box(0.34 * w, 0.54, 0.5 * w, 0, 0.27, 0, "#7c8794");
      b.box(0.04, 0.22, 0.28, 0.17 * w, 0.3, 0, "#3e454d");
      b.ball(0.035, 0.19 * w, 0.32, 0.07, "#4ade80");
      b.ball(0.035, 0.19 * w, 0.32, -0.07, "#facc15");
      b.box(0.02, 0.03, 0.2, 0.19 * w, 0.22, 0, "#22d3ee");
    },
    head: (b) => {
      b.box(0.36, 0.34, 0.38, 0, 0, 0, "#9aa4ae");
      b.box(0.04, 0.12, 0.3, 0.18, 0.02, 0, "#1f2937");
      b.box(0.03, 0.06, 0.07, 0.2, 0.02, 0.08, "#22d3ee");
      b.box(0.03, 0.06, 0.07, 0.2, 0.02, -0.08, "#22d3ee");
      b.box(0.03, 0.03, 0.16, 0.19, -0.1, 0, "#3e454d");
      b.cyl(0.012, 0.012, 0.18, 0, 0.26, 0, "#3e454d", 4);
      b.ball(0.04, 0, 0.36, 0, "#ef4444");
    },
  },
  dino: {
    skin: "#5fb04a",
    shirt: "#5fb04a",
    sleeve: "#5fb04a",
    hand: "#5fb04a",
    legs: "#4f9a3a",
    shoes: "#3f7d2e",
    metal: 0,
    arm: (b) => {
      b.cyl(0.06, 0.07, 0.3, 0, -0.15, 0, "#5fb04a", 6);
      b.ball(0.07, 0.02, -0.32, 0, "#4f9a3a");
    },
    leg: (b) => {
      b.cyl(0.13, 0.1, 0.72, 0, -0.36, 0, "#4f9a3a", 8);
      b.box(0.28, 0.08, 0.2, 0.06, -0.76, 0, "#3f7d2e");
    },
    back: (b) => {
      b.cyl(
        0.16,
        0.05,
        0.75,
        -0.42,
        -0.02,
        0,
        "#5fb04a",
        7,
        0,
        0,
        Math.PI / 2 - 0.25,
      );
    },
    torso: (b, w) => {
      b.ball(0.27 * w, 0, 0.24, 0, "#5fb04a", 0.9, 1.25, 1, 2);
      b.ball(0.2 * w, 0.08, 0.22, 0, "#e8f0b0", 0.7, 1.1, 0.9);
      for (let i = 0; i < 4; i++) {
        b.cyl(
          0,
          0.06,
          0.12,
          -0.23 * w,
          0.06 + i * 0.13,
          0,
          "#3f7d2e",
          4,
          0,
          0,
          Math.PI / 2,
        );
      }
    },
    head: (b) => {
      b.ball(0.2, -0.02, 0.02, 0, "#5fb04a", 1.1, 1, 1, 2);
      b.box(0.24, 0.16, 0.24, 0.16, -0.05, 0, "#5fb04a");
      b.ball(0.035, 0.12, 0.1, 0.11, "#ffffff");
      b.ball(0.035, 0.12, 0.1, -0.11, "#ffffff");
      b.ball(0.02, 0.145, 0.1, 0.12, "#1f2937");
      b.ball(0.02, 0.145, 0.1, -0.12, "#1f2937");
      b.box(0.02, 0.03, 0.2, 0.28, -0.1, 0, "#ffffff");
      b.cyl(0, 0.05, 0.1, -0.12, 0.18, 0, "#3f7d2e", 4);
    },
  },
  ninja: {
    skin: "#e8b88f",
    shirt: "#1f2937",
    sleeve: "#1f2937",
    hand: "#374151",
    legs: "#1f2937",
    shoes: "#111827",
    metal: 0.05,
    torso: (b, w) => {
      roundTorso(b, w, "#1f2937");
      b.cyl(0.17 * w, 0.17 * w, 0.07, 0, 0.05, 0, "#b91c1c", 10);
      b.box(0.04, 0.3, 0.06, 0.15 * w, 0.32, 0.05, "#111827", 0.4);
    },
    head: (b) => {
      b.ball(0.21, 0, 0, 0, "#1f2937", 1, 1, 1, 2);
      b.box(0.05, 0.07, 0.24, 0.18, 0.03, 0, "#e8b88f");
      b.ball(0.022, 0.21, 0.035, 0.06, "#111827");
      b.ball(0.022, 0.21, 0.035, -0.06, "#111827");
      b.cyl(0.215, 0.215, 0.05, 0, 0.1, 0, "#b91c1c", 12);
      b.box(0.22, 0.04, 0.03, -0.3, 0.06, 0.04, "#b91c1c", 0, 0, -0.4);
      b.box(0.2, 0.04, 0.03, -0.28, 0.0, -0.04, "#b91c1c", 0, 0, -0.7);
    },
  },
  magier: {
    skin: "#f0c8a0",
    shirt: "#6d28d9",
    sleeve: "#6d28d9",
    hand: "#f0c8a0",
    legs: "#3b0764",
    shoes: "#3b0764",
    metal: 0,
    arm: (b) => {
      b.cyl(0.06, 0.1, 0.5, 0, -0.25, 0, "#6d28d9", 7);
      b.ball(0.055, 0, -0.56, 0, "#f0c8a0");
    },
    torso: (b, w) => {
      b.cyl(0.15 * w, 0.22 * w, 0.56, 0, 0.27, 0, "#6d28d9", 10);
      b.cyl(0.22 * w, 0.34 * w, 0.72, 0, -0.38, 0, "#6d28d9", 12);
      for (const [x, y, z] of [
        [0.3, -0.5, 0.05],
        [0.22, -0.2, -0.12],
        [0.17, 0.2, 0.08],
        [0.27, -0.62, -0.18],
      ]) {
        b.ball(0.03, x * w, y, z, "#facc15");
      }
    },
    head: (b) => {
      faceOf(b, "#f0c8a0", "#1f2937");
      b.cyl(0.12, 0, 0.32, 0.12, -0.27, 0, "#f8fafc", 8, 0, 0, 0.15);
      b.cyl(0.33, 0.33, 0.03, 0, 0.13, 0, "#5b21b6", 14);
      b.cyl(0, 0.2, 0.55, -0.04, 0.42, 0, "#6d28d9", 10, 0, 0, 0.18);
      b.ball(0.035, 0.04, 0.4, 0.15, "#facc15");
      b.ball(0.03, -0.02, 0.55, -0.08, "#facc15");
    },
  },
  berserker: {
    skin: "#e0a982",
    shirt: "#78350f",
    sleeve: "#e0a982",
    hand: "#e0a982",
    legs: "#3f3f46",
    shoes: "#44403c",
    metal: 0.1,
    torso: (b, w) => {
      b.box(0.36 * w, 0.54, 0.5 * w, 0, 0.27, 0, "#e0a982");
      b.box(0.38 * w, 0.5, 0.18, 0, 0.27, 0.17 * w, "#78350f");
      b.box(0.38 * w, 0.5, 0.18, 0, 0.27, -0.17 * w, "#78350f");
      b.box(0.39 * w, 0.08, 0.52 * w, 0, 0.04, 0, "#44403c");
      b.box(0.04, 0.09, 0.1, 0.2 * w, 0.04, 0, "#d4d4d8");
      for (const z of [0.21, -0.21]) {
        b.ball(0.11, 0, 0.5, z * w, "#a16207", 1, 0.7, 1);
      }
    },
    head: (b) => {
      faceOf(b, "#e0a982", "#1f2937");
      b.ball(0.15, 0.13, -0.14, 0, "#b91c1c", 0.8, 1.1, 1.2);
      b.ball(0.225, 0, 0.06, 0, "#9ca3af", 1, 0.75, 1, 2);
      b.cyl(0, 0.06, 0.26, 0, 0.18, 0.27, "#f5e6c8", 6, -0.9, 0, 0);
      b.cyl(0, 0.06, 0.26, 0, 0.18, -0.27, "#f5e6c8", 6, 0.9, 0, 0);
    },
  },
  akrobatin: {
    skin: "#f1c27d",
    shirt: "#ec4899",
    sleeve: "#f1c27d",
    hand: "#f1c27d",
    legs: "#f9a8d4",
    shoes: "#ffffff",
    metal: 0,
    torso: (b, w) => {
      roundTorso(b, w, "#ec4899");
      for (const [y, z] of [
        [0.12, 0],
        [0.28, 0.08],
        [0.28, -0.08],
        [0.42, 0],
      ]) {
        b.box(0.02, 0.07, 0.07, 0.15 * w, y, z, "#facc15", Math.PI / 4);
      }
    },
    head: (b) => {
      faceOf(b, "#f1c27d", "#1f2937");
      b.ball(0.2, -0.03, 0.05, 0, "#3f2a1d", 1.05, 0.95, 1.08);
      b.ball(0.08, -0.24, 0.0, 0, "#3f2a1d");
      b.ball(0.07, -0.3, -0.12, 0, "#3f2a1d");
      b.cyl(0.215, 0.215, 0.04, 0, 0.09, 0, "#facc15", 12);
    },
  },
};

/**
 * Builds one fighter's puppet.
 *
 * @param character - who
 * @param bin - where geometry and material are kept for freeing
 * @returns the puppet, standing still at the origin
 */
export function buildRig(character: CharacterId, bin: Bin): Rig {
  const def = characterById(character);
  const look = LOOKS[character];
  const w = def.bulk;
  const material = bin.keep(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.72 - look.metal * 0.4,
      metalness: look.metal,
    }),
  );
  const part = (fill: (b: ShapeBuilder) => void) => {
    const b = new ShapeBuilder();
    fill(b);
    return meshOf(bin, b, material);
  };

  const root = new THREE.Group();
  const spinner = new THREE.Group();
  spinner.position.y = MIDDLE;
  root.add(spinner);

  const hips = new THREE.Group();
  hips.position.y = HIP - MIDDLE;
  spinner.add(hips);

  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.z = -0.11 * w;
  legR.position.z = 0.11 * w;
  legL.add(part((b) => (look.leg ?? plainLeg(look))(b, -1)));
  legR.add(part((b) => (look.leg ?? plainLeg(look))(b, 1)));
  hips.add(legL, legR);
  if (look.back !== undefined) {
    const fill = look.back;
    hips.add(part((b) => fill(b)));
  }

  const torso = new THREE.Group();
  hips.add(torso);
  torso.add(part((b) => look.torso(b, w)));

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(0, SHOULDER, -(0.22 * w + 0.05));
  armR.position.set(0, SHOULDER, 0.22 * w + 0.05);
  armL.add(part((b) => (look.arm ?? plainArm(look))(b, -1)));
  armR.add(part((b) => (look.arm ?? plainArm(look))(b, 1)));
  torso.add(armL, armR);
  const hand = new THREE.Group();
  hand.position.y = -ARM - 0.04;
  armR.add(hand);

  const head = new THREE.Group();
  head.position.y = NECK;
  const skull = part(look.head);
  skull.position.y = HEAD_UP;
  head.add(skull);
  torso.add(head);

  const bodyStains = new THREE.Group();
  torso.add(bodyStains);
  const headStains = new THREE.Group();
  headStains.position.y = HEAD_UP;
  head.add(headStains);
  const dizzy = buildDizzy(bin);
  dizzy.position.y = HEAD_UP + 0.32;
  dizzy.visible = false;
  head.add(dizzy);

  root.scale.setScalar(def.size);
  return {
    character,
    root,
    spinner,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    hand,
    bodyStains,
    headStains,
    dizzy,
    legs: look.legsSwing !== false,
    material,
  };
}

/**
 * Turns a puppet's joints into a pose.
 *
 * @param rig - the puppet
 * @param pose - what it is doing and for how long
 */
export function poseRig(rig: Rig, pose: RigPose): void {
  const j = neutral(pose);
  switch (pose.kind) {
    case "aim":
      aimPose(j, pose);
      break;
    case "throw":
      throwPose(j, pose);
      break;
    case "hit":
      hitPose(j, pose);
      break;
    case "slide":
      j.lean = -0.4;
      j.armL = 1.9 + Math.sin(pose.clock * 10) * 0.3;
      j.armR = 1.7 - Math.sin(pose.clock * 10) * 0.3;
      j.legL = 0.35;
      j.legR = -0.2;
      break;
    case "air":
      j.spin = pose.spin * Math.PI * 1.2;
      j.armL = 2.6;
      j.armR = 2.4;
      j.legL = 0.7;
      j.legR = 0.3;
      break;
    case "hop":
      j.lean = 0.35;
      j.legL = 1;
      j.legR = 0.7;
      j.armL = -0.6;
      j.armR = -0.8;
      break;
    case "salto":
      j.spin = pose.spin * Math.PI * 2;
      j.legL = 1.4;
      j.legR = 1.4;
      j.armL = 0.6;
      j.armR = 0.6;
      break;
    case "fall":
      j.spin = Math.min(1.4, pose.t * 2.2);
      j.armL = 2.8 + Math.sin(pose.t * 18) * 0.5;
      j.armR = 2.6 - Math.sin(pose.t * 18) * 0.5;
      j.legL = 0.6 + Math.sin(pose.t * 14) * 0.4;
      j.legR = 0.2 - Math.sin(pose.t * 14) * 0.4;
      break;
    case "mud":
      j.spin = Math.PI / 2;
      j.lift = -0.62;
      j.armL = 2.2;
      j.armR = 2.5;
      j.legL = 0.3;
      j.legR = 0.1;
      j.nod = 0.25 + Math.sin(pose.clock * 2) * 0.1;
      break;
    case "win":
      winPose(j, pose);
      break;
    case "lose":
      j.lean = 0.45;
      j.nod = 0.5;
      j.armL = 0.1;
      j.armR = -0.05;
      j.lift = -0.12;
      j.legL = 0.7;
      j.legR = 0.7;
      break;
    case "special": {
      const up = Math.max(0, 1 - pose.t / 0.8);
      j.armL = 2.9 * up + j.armL * (1 - up);
      j.armR = 2.9 * up + j.armR * (1 - up);
      j.lift = Math.sin(Math.min(1, pose.t / 0.8) * Math.PI) * 0.15;
      break;
    }
    default:
      break;
  }
  if (pose.kind === "idle" && pose.danger > 0.55) {
    teeter(j, pose);
  }
  rig.spinner.rotation.z = j.spin;
  rig.spinner.position.y = MIDDLE + j.lift;
  rig.torso.rotation.z = -j.lean;
  rig.torso.scale.y = 1 + Math.sin(pose.clock * 2.2) * 0.012;
  rig.head.rotation.z = -j.nod;
  rig.armL.rotation.z = j.armL;
  rig.armR.rotation.z = j.armR;
  rig.legL.rotation.z = rig.legs ? j.legL : 0;
  rig.legR.rotation.z = rig.legs ? j.legR : 0;
  rig.dizzy.visible = pose.kind === "mud" || pose.kind === "lose";
  rig.dizzy.rotation.y = pose.clock * 3;
}

/** The angles of every joint, radians, being worked out for a frame. */
type Joints = {
  spin: number;
  lift: number;
  lean: number;
  nod: number;
  armL: number;
  armR: number;
  legL: number;
  legR: number;
};

/** Standing at ease, breathing. */
function neutral(pose: RigPose): Joints {
  const sway = Math.sin(pose.clock * 1.7);
  return {
    spin: 0,
    lift: 0,
    lean: 0.03 * sway,
    nod: 0.04 * sway,
    armL: 0.08 + 0.05 * sway,
    armR: 0.1 - 0.05 * sway,
    legL: 0.08,
    legR: -0.08,
  };
}

/** Arm back like a sling, the other one pointing the way. */
function aimPose(j: Joints, pose: RigPose): void {
  const a = (pose.aim * Math.PI) / 180;
  j.armR = -(1.1 + pose.power * 1.2) + a * 0.3;
  j.armL = Math.PI / 2 + a * 0.85;
  j.lean = -0.06 - pose.power * 0.18;
  j.legL = 0.32;
  j.legR = -0.26;
}

/** The wind-up, the swing and the follow-through. */
function throwPose(j: Joints, pose: RigPose): void {
  const a = (pose.aim * Math.PI) / 180;
  const back = -2.1 + a * 0.3;
  const forward = Math.PI / 2 + a + 0.9;
  let arm = back;
  let lean = -0.2;
  if (pose.t < WINDUP_SECONDS) {
    const k = pose.t / WINDUP_SECONDS;
    arm = -1.2 + (back + 1.2) * k;
    lean = -0.1 - 0.12 * k;
  } else if (pose.t < WINDUP_SECONDS + SWING_SECONDS) {
    const k = easeOut((pose.t - WINDUP_SECONDS) / SWING_SECONDS);
    arm = back + (forward - back) * k;
    lean = -0.22 + 0.5 * k;
  } else {
    const k = Math.min(
      1,
      (pose.t - WINDUP_SECONDS - SWING_SECONDS) / RECOVER_SECONDS,
    );
    arm = forward + (j.armR - forward) * easeOut(k);
    lean = 0.28 * (1 - k);
  }
  j.armR = arm;
  j.armL = -0.5 + 0.4 * Math.sin(Math.min(1, pose.t * 3) * Math.PI);
  j.lean = lean;
  j.legL = 0.32;
  j.legR = -0.3;
}

/** Thrown back by a hit, arms flung up, then catching oneself. */
function hitPose(j: Joints, pose: RigPose): void {
  const fade = Math.max(0, 1 - pose.t / 0.7);
  const jolt = Math.exp(-pose.t * 6);
  j.lean = -0.55 * fade - 0.15 * jolt;
  j.nod = -0.5 * jolt;
  j.armL = 2.2 * fade + j.armL * (1 - fade);
  j.armR = 2.0 * fade + j.armR * (1 - fade);
  j.legL = 0.4 * fade;
  j.legR = -0.25 * fade;
  j.lift = Math.sin(Math.min(1, pose.t / 0.25) * Math.PI) * 0.08;
}

/** Hopping with both arms up. */
function winPose(j: Joints, pose: RigPose): void {
  const hop = Math.abs(Math.sin(pose.t * 5.5));
  j.lift = hop * 0.32;
  j.armL = Math.PI - 0.35 + Math.sin(pose.t * 11) * 0.25;
  j.armR = Math.PI - 0.35 - Math.sin(pose.t * 11) * 0.25;
  j.legL = 0.3 * hop;
  j.legR = -0.3 * hop;
  j.nod = -0.2;
}

/** Windmilling arms on the very edge. */
function teeter(j: Joints, pose: RigPose): void {
  const k = Math.min(1, (pose.danger - 0.55) / 0.35);
  j.armL = Math.sin(pose.clock * 9) * 2.2 * k + j.armL * (1 - k);
  j.armR = Math.cos(pose.clock * 9) * 2.2 * k + j.armR * (1 - k);
  j.lean = Math.sin(pose.clock * 4.5) * 0.22 * k;
}

/** A leg in trousers with a shoe. */
function plainLeg(look: Look): (b: ShapeBuilder, side: number) => void {
  return (b) => {
    b.cyl(0.085, 0.075, 0.74, 0, -0.37, 0, look.legs, 7);
    b.box(0.24, 0.08, 0.13, 0.05, -0.76, 0, look.shoes);
  };
}

/** An arm in a sleeve with a hand. */
function plainArm(look: Look): (b: ShapeBuilder, side: number) => void {
  return (b) => {
    b.cyl(0.07, 0.06, 0.5, 0, -0.25, 0, look.sleeve, 7);
    b.ball(0.065, 0, -0.56, 0, look.hand);
  };
}

/** A soft rounded torso. */
function roundTorso(b: ShapeBuilder, w: number, color: string): void {
  b.cyl(0.19 * w, 0.165 * w, 0.54, 0, 0.27, 0, color, 10);
  b.ball(0.19 * w, 0, 0.5, 0, color, 1, 0.45, 1.25);
}

/** A round head with eyes, a nose and a mouth. */
function faceOf(b: ShapeBuilder, skin: string, ink: string): void {
  b.ball(0.21, 0, 0, 0, skin, 1, 1, 1, 2);
  b.ball(0.028, 0.185, 0.05, 0.075, ink);
  b.ball(0.028, 0.185, 0.05, -0.075, ink);
  b.ball(0.045, 0.21, -0.01, 0, skin);
  b.box(0.03, 0.025, 0.09, 0.19, -0.09, 0, "#7f1d1d");
}

/** Little stars to circle a dazed head. */
function buildDizzy(bin: Bin): THREE.Group {
  const group = new THREE.Group();
  const material = bin.keep(
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#facc15") }),
  );
  const star = bin.keep(new THREE.OctahedronGeometry(0.06));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const mesh = new THREE.Mesh(star, material);
    mesh.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    group.add(mesh);
  }
  return group;
}

/** Starts fast and settles. */
function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
