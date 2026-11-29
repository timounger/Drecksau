/**
 * The small things every part of the 3D view shares: a builder that merges
 * simple shapes into one low-poly geometry with a colour per corner, and a
 * bin for everything that has to be freed on the GPU.
 *
 * @module
 * @remarks
 * The same idea as the 3D views of IMPERAVIS and GTA: no model files, every
 * fighter, item and stone is put together in code from boxes, balls and
 * cylinders, each painted with its own colour, and merged so a whole limb is
 * one draw call. World units are the engine's metres.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Numbers per corner of a colour: red, green and blue. */
const RGB = 3;

/** Sides of a cylinder unless asked otherwise. */
const CYLINDER_SIDES = 8;

/** Everything made on the GPU, so it can be freed in one go. */
export class Bin {
  /** What is held. */
  private readonly held = new Set<{ dispose: () => void }>();

  /**
   * Keeps one thing for later freeing.
   *
   * @param thing - a geometry, a material, a texture or a target
   * @returns the same thing, for chaining
   */
  keep<T extends { dispose: () => void }>(thing: T): T {
    this.held.add(thing);
    return thing;
  }

  /**
   * Frees one thing now and forgets it.
   *
   * @param thing - something kept before
   */
  drop(thing: { dispose: () => void }): void {
    thing.dispose();
    this.held.delete(thing);
  }

  /** Frees everything held. */
  empty(): void {
    for (const thing of this.held) {
      thing.dispose();
    }
    this.held.clear();
  }
}

/** Builds one merged geometry from simple coloured shapes. */
export class ShapeBuilder {
  /** The shapes so far, each already coloured and placed. */
  private readonly parts: THREE.BufferGeometry[] = [];
  /** A scratch colour. */
  private readonly tint = new THREE.Color();
  /** A scratch matrix. */
  private readonly place = new THREE.Matrix4();
  /** A scratch rotation. */
  private readonly turn = new THREE.Euler();
  /** A scratch quaternion. */
  private readonly spin = new THREE.Quaternion();

  /**
   * Adds a geometry, which is used up by it.
   *
   * @param geometry - the shape, around its own origin
   * @param color - CSS colour
   * @param x - where its origin goes
   * @param y - where its origin goes
   * @param z - where its origin goes
   * @param rx - turn about x, radians
   * @param ry - turn about y
   * @param rz - turn about z
   * @param sx - stretch along x
   * @param sy - stretch along y
   * @param sz - stretch along z
   * @returns this
   */
  add(
    geometry: THREE.BufferGeometry,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ): this {
    const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
    if (flat !== geometry) {
      geometry.dispose();
    }
    this.turn.set(rx, ry, rz);
    this.spin.setFromEuler(this.turn);
    this.place.compose(
      new THREE.Vector3(x, y, z),
      this.spin,
      new THREE.Vector3(sx, sy, sz),
    );
    flat.applyMatrix4(this.place);
    flat.deleteAttribute("uv");
    flat.computeVertexNormals();
    this.tint.set(color).convertSRGBToLinear();
    const count = flat.getAttribute("position").count;
    const colors = new Float32Array(count * RGB);
    for (let i = 0; i < count; i++) {
      colors[i * RGB] = this.tint.r;
      colors[i * RGB + 1] = this.tint.g;
      colors[i * RGB + 2] = this.tint.b;
    }
    flat.setAttribute("color", new THREE.BufferAttribute(colors, RGB));
    this.parts.push(flat);
    return this;
  }

  /**
   * Adds a box centred on a point.
   *
   * @returns this
   */
  box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ): this {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
  }

  /**
   * Adds a ball, stretched if wanted.
   *
   * @returns this
   */
  ball(
    r: number,
    x: number,
    y: number,
    z: number,
    color: string,
    sx = 1,
    sy = 1,
    sz = 1,
    detail = 1,
  ): this {
    return this.add(
      new THREE.IcosahedronGeometry(r, detail),
      color,
      x,
      y,
      z,
      0,
      0,
      0,
      sx,
      sy,
      sz,
    );
  }

  /**
   * Adds a cylinder (or a cone, with one radius nought) centred on a point,
   * upright unless turned.
   *
   * @returns this
   */
  cyl(
    top: number,
    bottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    color: string,
    sides = CYLINDER_SIDES,
    rx = 0,
    ry = 0,
    rz = 0,
  ): this {
    return this.add(
      new THREE.CylinderGeometry(top, bottom, h, sides),
      color,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }

  /**
   * Adds a ring lying in the x-y plane unless turned.
   *
   * @returns this
   */
  torus(
    r: number,
    tube: number,
    x: number,
    y: number,
    z: number,
    color: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ): this {
    const sides = 6;
    const around = 14;
    return this.add(
      new THREE.TorusGeometry(r, tube, sides, around),
      color,
      x,
      y,
      z,
      rx,
      ry,
      rz,
    );
  }

  /** Whether nothing was added. */
  get empty(): boolean {
    return this.parts.length === 0;
  }

  /**
   * Merges everything added into one geometry.
   *
   * @returns the geometry, or an empty one when nothing was added
   */
  build(): THREE.BufferGeometry {
    const merged =
      this.parts.length === 0
        ? new THREE.BufferGeometry()
        : (mergeGeometries(this.parts) ?? new THREE.BufferGeometry());
    for (const part of this.parts) {
      part.dispose();
    }
    this.parts.length = 0;
    merged.computeBoundingSphere();
    return merged;
  }
}

/**
 * A mesh from a builder, kept in the bin, casting and taking shadows.
 *
 * @param bin - where the geometry is kept
 * @param shapes - the builder
 * @param material - what it is drawn with
 * @param shadows - whether it casts a shadow
 * @returns the mesh
 */
export function meshOf(
  bin: Bin,
  shapes: ShapeBuilder,
  material: THREE.Material,
  shadows = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(bin.keep(shapes.build()), material);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * A number between nought and one that is always the same for two numbers.
 *
 * @param across - anything
 * @param down - anything else
 * @returns their hash
 */
export function dice(across: number, down: number): number {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- the usual shader
     hash constants: what makes the result spread evenly */
  const mixed = Math.sin(across * 127.1 + down * 311.7) * 43758.5453;
  /* eslint-enable @typescript-eslint/no-magic-numbers */
  return mixed - Math.floor(mixed);
}
