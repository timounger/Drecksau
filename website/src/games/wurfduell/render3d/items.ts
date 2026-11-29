/**
 * The things that are thrown, as small low-poly 3D models.
 *
 * @module
 * @remarks
 * Each model is centred on its origin and as big as the engine's radius for
 * that item says, so the tomato seen in the air is the tomato that hits. The
 * magic orb glows by itself; everything else is lit like the fighters.
 */
import * as THREE from "three";
import { ITEMS } from "@/games/wurfduell/engine/characters";
import type { ItemId } from "@/games/wurfduell/engine/types";
import { Bin, ShapeBuilder, meshOf } from "./kit";

/** Fills a model built at radius 1. */
type ItemShape = (b: ShapeBuilder) => void;

/* eslint-disable @typescript-eslint/no-magic-numbers -- the shapes, all at
   radius 1, and their colours */
/** Every item's shape, at radius 1. */
const SHAPES: Readonly<Record<ItemId, ItemShape>> = {
  tomate: (b) => {
    b.ball(1, 0, 0, 0, "#e0362c", 1, 0.88, 1, 2);
    b.cyl(0.1, 0.1, 0.3, 0, 0.95, 0, "#3d9a32", 5);
    b.box(0.7, 0.08, 0.2, 0, 0.88, 0, "#3d9a32", 0, 0.5);
    b.box(0.7, 0.08, 0.2, 0, 0.88, 0, "#3d9a32", 0, -0.7);
  },
  blumentopf: (b) => {
    b.cyl(0.85, 0.6, 1.2, 0, -0.2, 0, "#b8582e", 9);
    b.cyl(0.95, 0.95, 0.25, 0, 0.42, 0, "#9c4320", 9);
    b.cyl(0.78, 0.78, 0.06, 0, 0.55, 0, "#3f2a1d", 9);
    b.cyl(0.06, 0.06, 0.7, 0, 0.9, 0, "#3d9a32", 4);
    b.ball(0.28, 0, 1.3, 0, "#f472b6");
    b.ball(0.12, 0, 1.3, 0.2, "#facc15");
  },
  kokosnuss: (b) => {
    b.ball(1, 0, 0, 0, "#7a5232", 1, 1.08, 1, 1);
    b.ball(0.13, 0.5, 0.75, 0.2, "#2e1d10");
    b.ball(0.13, 0.2, 0.85, -0.3, "#2e1d10");
    b.ball(0.13, -0.2, 0.85, 0.2, "#2e1d10");
  },
  apfel: (b) => {
    b.ball(1, 0, 0, 0, "#d8262d", 1, 0.92, 1, 2);
    b.cyl(0.07, 0.09, 0.45, 0.05, 0.95, 0, "#5b3a1e", 4);
    b.box(0.5, 0.06, 0.25, 0.25, 1.05, 0, "#3d9a32", 0, 0, 0.4);
  },
  torte: (b) => {
    b.cyl(1, 1, 0.75, 0, -0.1, 0, "#f6d7b0", 14);
    b.cyl(1.04, 1.04, 0.22, 0, 0.36, 0, "#fff4f0", 14);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.ball(0.16, Math.cos(a) * 0.78, 0.52, Math.sin(a) * 0.78, "#fff4f0");
    }
    b.ball(0.22, 0, 0.62, 0, "#dc2626");
  },
  schneeball: (b) => {
    b.ball(1, 0, 0, 0, "#f3f8ff", 1, 1, 1, 1);
    b.ball(0.3, 0.6, 0.5, 0.3, "#dbe7f5");
  },
  schraube: (b) => {
    b.cyl(0.32, 0.32, 1.5, 0, 0, 0, "#b8bec6", 8, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      b.cyl(
        0.4,
        0.4,
        0.08,
        -0.6 + i * 0.28,
        0,
        0,
        "#8a929c",
        8,
        0,
        0,
        Math.PI / 2,
      );
    }
    b.cyl(0.75, 0.75, 0.38, 0.85, 0, 0, "#9aa3ad", 6, 0, 0, Math.PI / 2);
  },
  knochen: (b) => {
    b.cyl(0.25, 0.25, 1.4, 0, 0, 0, "#f1ead8", 7, 0, 0, Math.PI / 2);
    for (const [x, y] of [
      [0.8, 0.28],
      [0.8, -0.28],
      [-0.8, 0.28],
      [-0.8, -0.28],
    ]) {
      b.ball(0.36, x, y, 0, "#f1ead8");
    }
  },
  wurfstern: (b) => {
    for (let i = 0; i < 4; i++) {
      b.box(1.9, 0.38, 0.12, 0, 0, 0, "#cbd5e1", 0, 0, (i * Math.PI) / 4);
    }
    b.cyl(0.25, 0.25, 0.16, 0, 0, 0, "#475569", 8, Math.PI / 2);
  },
  zauberkugel: (b) => {
    b.ball(1, 0, 0, 0, "#c4b5fd", 1, 1, 1, 2);
    b.torus(1.25, 0.08, 0, 0, 0, "#fde68a", Math.PI / 2.4);
  },
  faesschen: (b) => {
    b.cyl(0.8, 0.8, 1.5, 0, 0, 0, "#9a6532", 10);
    b.cyl(0.95, 0.95, 0.55, 0, 0, 0, "#a8703a", 10);
    for (const y of [-0.55, 0, 0.55]) {
      b.cyl(0.9, 0.9, 0.09, 0, y, 0, "#52525b", 10);
    }
  },
  keule: (b) => {
    b.ball(0.7, 0.4, 0, 0, "#f43f5e", 1.4, 1, 1);
    b.cyl(0.16, 0.3, 1.2, -0.6, 0, 0, "#fde68a", 7, 0, 0, Math.PI / 2);
    b.ball(0.24, -1.2, 0, 0, "#f43f5e");
  },
  kanonenkugel: (b) => {
    b.ball(1, 0, 0, 0, "#2b2d31", 1, 1, 1, 2);
    b.ball(0.25, 0.45, 0.6, 0.4, "#4b5058");
  },
  hochzeitstorte: (b) => {
    b.cyl(1, 1, 0.55, 0, -0.55, 0, "#fffaf4", 16);
    b.cyl(0.72, 0.72, 0.48, 0, -0.03, 0, "#fff1f2", 16);
    b.cyl(0.46, 0.46, 0.42, 0, 0.42, 0, "#fffaf4", 14);
    b.torus(1.0, 0.05, 0, -0.3, 0, "#f9a8d4", Math.PI / 2);
    b.torus(0.72, 0.05, 0, 0.2, 0, "#f9a8d4", Math.PI / 2);
    b.ball(0.12, 0, 0.75, 0, "#dc2626");
  },
  federbombe: (b) => {
    b.ball(1, 0, 0, 0, "#facc15", 1, 1, 1, 1);
    b.box(1.5, 0.3, 0.3, 0, 0, 0, "#1f2937");
    b.cyl(0.18, 0.18, 0.5, 0, 1.05, 0, "#52525b", 6);
    b.torus(0.22, 0.06, 0, 1.4, 0, "#a1a1aa", Math.PI / 2);
    b.torus(0.22, 0.06, 0, 1.55, 0, "#a1a1aa", Math.PI / 2);
    b.ball(0.12, 0, 1.75, 0, "#f97316");
  },
};
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** Glow of the magic orb. */
const ORB_GLOW = "#8b5cf6";

/**
 * The shared materials of the items.
 *
 * @param bin - where they are kept
 * @returns the plain one and the glowing one
 */
export function itemMaterials(bin: Bin): {
  readonly plain: THREE.Material;
  readonly glow: THREE.Material;
} {
  return {
    plain: bin.keep(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.6,
      }),
    ),
    glow: bin.keep(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        roughness: 0.3,
        emissive: new THREE.Color(ORB_GLOW),
        emissiveIntensity: 1.2,
      }),
    ),
  };
}

/**
 * Builds one item, as big as the engine says it is.
 *
 * @param id - which item
 * @param bin - where its geometry is kept
 * @param materials - from {@link itemMaterials}
 * @param scale - drawn this much bigger than its radius (held in the hand)
 * @returns the model, centred on its origin
 */
export function buildItem(
  id: ItemId,
  bin: Bin,
  materials: ReturnType<typeof itemMaterials>,
  scale = 1,
): THREE.Group {
  const b = new ShapeBuilder();
  SHAPES[id](b);
  const glows = id === "zauberkugel";
  const mesh = meshOf(bin, b, glows ? materials.glow : materials.plain);
  mesh.scale.setScalar(ITEMS[id].radius * scale);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
