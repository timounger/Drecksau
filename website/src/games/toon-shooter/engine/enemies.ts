/**
 * The five kinds of enemy and how the difficulty sharpens them.
 *
 * @module
 */
import type { Difficulty, EnemyKind, EnemyLook, WeaponId } from "./types";

/** One kind of enemy. */
export type EnemySpec = {
  readonly kind: EnemyKind;
  /** Shown name, German. */
  readonly name: string;
  readonly look: EnemyLook;
  readonly weapon: WeaponId;
  readonly hp: number;
  /** Walking speed, metres per second. */
  readonly walk: number;
  /** Running speed. */
  readonly run: number;
  /** The distance it likes to fight from. */
  readonly range: number;
  /** Seconds from seeing the player to the first shot. */
  readonly reaction: number;
  /** Shots per burst. */
  readonly burst: number;
  /** How far its aim strays, as a multiple of the weapon's own spread. */
  readonly wobble: number;
  /** Seconds between bursts. */
  readonly pause: number;
};

/** How the difficulty changes the enemies. */
export type DifficultySpec = {
  /** Factor on their health. */
  readonly hp: number;
  /** Factor on their reaction time. */
  readonly reaction: number;
  /** Factor on how far their aim strays. */
  readonly wobble: number;
  /** How far they see. */
  readonly sight: number;
  /** Chance a fallen enemy leaves an ammo box. */
  readonly drop: number;
};

/** Every kind's numbers. */
export const ENEMIES: Readonly<Record<EnemyKind, EnemySpec>> = {
  scout: {
    kind: "scout",
    name: "Späher",
    look: "enemy",
    weapon: "pistol",
    hp: 60,
    walk: 1.8,
    run: 4.4,
    range: 13,
    reaction: 0.8,
    burst: 2,
    wobble: 3,
    pause: 1.1,
  },
  gunner: {
    kind: "gunner",
    name: "Schütze",
    look: "enemy",
    weapon: "smg",
    hp: 75,
    walk: 1.8,
    run: 4.6,
    range: 11,
    reaction: 0.7,
    burst: 5,
    wobble: 1.6,
    pause: 1.4,
  },
  rifleman: {
    kind: "rifleman",
    name: "Anführer",
    look: "enemy",
    weapon: "rifle",
    hp: 110,
    walk: 1.7,
    run: 4.2,
    range: 18,
    reaction: 0.6,
    burst: 4,
    wobble: 2.4,
    pause: 1.2,
  },
  hazmat: {
    kind: "hazmat",
    name: "Schutzanzug",
    look: "hazmat",
    weapon: "shotgun",
    hp: 150,
    walk: 1.9,
    run: 4.9,
    range: 6,
    reaction: 0.6,
    burst: 1,
    wobble: 0.8,
    pause: 1.3,
  },
  heavy: {
    kind: "heavy",
    name: "Raketenschütze",
    look: "hazmat",
    weapon: "rocket",
    hp: 180,
    walk: 1.5,
    run: 3.6,
    range: 20,
    reaction: 1.1,
    burst: 1,
    wobble: 6,
    pause: 2.6,
  },
};

/** Every difficulty's numbers. */
export const DIFFICULTY: Readonly<Record<Difficulty, DifficultySpec>> = {
  easy: { hp: 0.75, reaction: 1.6, wobble: 1.6, sight: 22, drop: 0.6 },
  normal: { hp: 1, reaction: 1, wobble: 1.15, sight: 28, drop: 0.4 },
  hard: { hp: 1.25, reaction: 0.7, wobble: 0.85, sight: 34, drop: 0.25 },
};

/** The difficulties, easiest first. */
export const DIFFICULTIES: readonly Difficulty[] = ["easy", "normal", "hard"];
