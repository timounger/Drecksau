/**
 * The strategy camera: an oblique view from above that pans, zooms,
 * turns in quarter turns and glides smoothly, kept over the map.
 *
 * @module
 */
import * as THREE from "three";

/** What the camera looks at and from where, for saving and the minimap. */
export type CameraState = {
  readonly x: number;
  readonly y: number;
  readonly yaw: number;
  readonly distance: number;
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- camera feel:
   angles, zoom range and easing */

/** Tilt of the view below the horizon, radians. */
const PITCH = 0.92;

/** Nearest and farthest zoom, tiles. */
export const ZOOM_MIN = 9;
export const ZOOM_MAX = 70;

/** How fast eased values follow, per second. */
const EASE = 10;

/** The camera. */
export class RtsCamera {
  /** The three camera. */
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.5, 600);

  /** Ground point looked at (tiles), eased and wanted. */
  private x: number;
  private y: number;
  private wantX: number;
  private wantY: number;

  /** Turn about the vertical, eased and wanted. */
  private yaw = Math.PI / 4;
  private wantYaw = Math.PI / 4;

  /** Distance, eased and wanted. */
  private distance = 30;
  private wantDistance = 30;

  /**
   * @param n - map edge, tiles
   * @param x - first point looked at
   * @param y - first point looked at
   */
  constructor(
    private readonly n: number,
    x: number,
    y: number,
  ) {
    this.x = x;
    this.y = y;
    this.wantX = x;
    this.wantY = y;
  }

  /**
   * Moves the view by screen directions.
   *
   * @param right - tiles to the right of the screen
   * @param down - tiles towards the bottom of the screen
   */
  pan(right: number, down: number): void {
    const cos = Math.cos(this.yaw);
    const sin = Math.sin(this.yaw);
    // Screen right and down, laid on the ground.
    this.wantX += right * cos + down * sin;
    this.wantY += -right * sin + down * cos;
    this.clamp();
  }

  /**
   * Looks at a point at once or gliding.
   *
   * @param x - tiles
   * @param y - tiles
   * @param jump - true to skip the glide
   */
  lookAt(x: number, y: number, jump = false): void {
    this.wantX = x;
    this.wantY = y;
    this.clamp();
    if (jump) {
      this.x = this.wantX;
      this.y = this.wantY;
    }
  }

  /**
   * Turns by quarter turns.
   *
   * @param steps - quarter turns, positive anticlockwise
   */
  rotate(steps: number): void {
    const quarter = Math.PI / 2;
    this.wantYaw = (Math.round(this.wantYaw / quarter) + steps) * quarter;
  }

  /**
   * Turns freely.
   *
   * @param radians - positive anticlockwise
   */
  rotateBy(radians: number): void {
    this.wantYaw += radians;
  }

  /** Turns to the nearest quarter turn. */
  snap(): void {
    const quarter = Math.PI / 2;
    this.wantYaw = Math.round(this.wantYaw / quarter) * quarter;
  }

  /**
   * Zooms by a factor.
   *
   * @param factor - above one moves away
   */
  zoom(factor: number): void {
    this.wantDistance = Math.max(
      ZOOM_MIN,
      Math.min(ZOOM_MAX, this.wantDistance * factor),
    );
  }

  /**
   * Eases towards the wanted view and places the three camera.
   *
   * @param dt - seconds since the last frame
   * @param aspect - width by height
   * @param ground - ground height under the point looked at
   */
  update(dt: number, aspect: number, ground: number): void {
    const k = 1 - Math.exp(-EASE * dt);
    this.x += (this.wantX - this.x) * k;
    this.y += (this.wantY - this.y) * k;
    this.yaw += (this.wantYaw - this.yaw) * k;
    this.distance += (this.wantDistance - this.distance) * k;
    const flat = Math.cos(PITCH) * this.distance;
    this.camera.position.set(
      this.x + Math.sin(this.yaw) * flat,
      ground + Math.sin(PITCH) * this.distance,
      this.y + Math.cos(this.yaw) * flat,
    );
    this.camera.lookAt(this.x, ground, this.y);
    this.camera.aspect = aspect;
    this.camera.far = this.distance * 6 + 100;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  /**
   * The current view.
   *
   * @returns where the camera looks and how far away it is
   */
  state(): CameraState {
    return { x: this.x, y: this.y, yaw: this.yaw, distance: this.distance };
  }

  /** Keeps the point looked at over the map. */
  private clamp(): void {
    this.wantX = Math.max(0, Math.min(this.n, this.wantX));
    this.wantY = Math.max(0, Math.min(this.n, this.wantY));
  }
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
