/**
 * The six weapons: what they do, how much they hold, how fast they fire.
 *
 * @module
 * @remarks
 * Enemies use the same table; the difficulty scales what their hits do, not
 * the weapon itself, so a shotgun reads the same in either hand.
 */
import type { Difficulty, WeaponId } from "./types";

/** One weapon's numbers. */
export type WeaponSpec = {
  readonly id: WeaponId;
  /** Shown name, German. */
  readonly name: string;
  /** Damage of one pellet or bullet; for a rocket, at the blast's middle. */
  readonly damage: number;
  /** Seconds between shots. */
  readonly interval: number;
  /** Whether holding the trigger keeps firing. */
  readonly automatic: boolean;
  readonly magazine: number;
  /** The most rounds that can be carried besides the magazine. */
  readonly reserveMax: number;
  /** Rounds that come with the weapon when it is picked up. */
  readonly pickupRounds: number;
  /** Rounds an ammo box gives. */
  readonly boxRounds: number;
  /** Seconds a reload takes. */
  readonly reload: number;
  /** Largest stray from the aim, radians. */
  readonly spread: number;
  /** Bullets per shot. */
  readonly pellets: number;
  /** How far a bullet reaches. */
  readonly range: number;
  /** For a rocket: its speed; 0 for bullets. */
  readonly speed: number;
  /** For a rocket: the blast's radius; 0 for bullets. */
  readonly blast: number;
};

/** The weapons in number-key order. */
export const WEAPON_IDS: readonly WeaponId[] = [
  "pistol",
  "smg",
  "shotgun",
  "rifle",
  "sniper",
  "rocket",
];

/** Every weapon's numbers. */
export const WEAPONS: Readonly<Record<WeaponId, WeaponSpec>> = {
  pistol: {
    id: "pistol",
    name: "Pistole",
    damage: 24,
    interval: 0.28,
    automatic: false,
    magazine: 12,
    reserveMax: 120,
    pickupRounds: 36,
    boxRounds: 24,
    reload: 1.1,
    spread: 0.02,
    pellets: 1,
    range: 45,
    speed: 0,
    blast: 0,
  },
  smg: {
    id: "smg",
    name: "Maschinenpistole",
    damage: 13,
    interval: 0.085,
    automatic: true,
    magazine: 30,
    reserveMax: 210,
    pickupRounds: 60,
    boxRounds: 45,
    reload: 1.6,
    spread: 0.055,
    pellets: 1,
    range: 34,
    speed: 0,
    blast: 0,
  },
  shotgun: {
    id: "shotgun",
    name: "Schrotflinte",
    damage: 12,
    interval: 0.85,
    automatic: false,
    magazine: 6,
    reserveMax: 42,
    pickupRounds: 12,
    boxRounds: 8,
    reload: 2,
    spread: 0.14,
    pellets: 8,
    range: 20,
    speed: 0,
    blast: 0,
  },
  rifle: {
    id: "rifle",
    name: "Sturmgewehr",
    damage: 26,
    interval: 0.12,
    automatic: true,
    magazine: 25,
    reserveMax: 175,
    pickupRounds: 50,
    boxRounds: 35,
    reload: 1.9,
    spread: 0.028,
    pellets: 1,
    range: 55,
    speed: 0,
    blast: 0,
  },
  sniper: {
    id: "sniper",
    name: "Scharfschützengewehr",
    damage: 110,
    interval: 1.1,
    automatic: false,
    magazine: 5,
    reserveMax: 30,
    pickupRounds: 10,
    boxRounds: 5,
    reload: 2.3,
    spread: 0.003,
    pellets: 1,
    range: 95,
    speed: 0,
    blast: 0,
  },
  rocket: {
    id: "rocket",
    name: "Raketenwerfer",
    damage: 140,
    interval: 1.2,
    automatic: false,
    magazine: 1,
    reserveMax: 8,
    pickupRounds: 3,
    boxRounds: 2,
    reload: 2.1,
    spread: 0.01,
    pellets: 1,
    range: 70,
    speed: 26,
    blast: 4.5,
  },
};

/** How hard enemies hit the player, per difficulty. */
export const ENEMY_DAMAGE: Readonly<Record<Difficulty, number>> = {
  easy: 0.28,
  normal: 0.45,
  hard: 0.6,
};

/**
 * Up to how much health the soldier heals by himself, per difficulty.
 *
 * @remarks
 * After a few quiet seconds the soldier gets his breath back - fully on
 * easy, to half on normal, not at all on hard, where only first-aid kits help.
 */
export const REGEN_CAP: Readonly<Record<Difficulty, number>> = {
  easy: 100,
  normal: 50,
  hard: 0,
};
