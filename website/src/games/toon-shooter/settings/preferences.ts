/**
 * What ToonShooter remembers between visits: the difficulty, the sound, the
 * mouse, and how far the campaign has come.
 *
 * @module
 * @remarks
 * Kept as stored values so React reads them without breaking hydration - the
 * page is prerendered, and the first render must match the HTML that was made
 * without any storage at all.
 */
import { DIFFICULTIES } from "@/games/toon-shooter/engine/enemies";
import { LEVELS } from "@/games/toon-shooter/engine/levels";
import type { Difficulty } from "@/games/toon-shooter/engine/types";
import { storageKey } from "@/lib/storage/local-store";
import {
  createStoredValue,
  type StoredValue,
} from "@/lib/storage/stored-value";

/** Schema version of these small values. */
const VERSION = 1;

/** Slowest mouse setting. */
export const SENSITIVITY_MIN = 0.3;

/** Fastest mouse setting. */
export const SENSITIVITY_MAX = 3;

/** How difficult the missions are. */
export const difficultySetting: StoredValue<Difficulty> = createStoredValue(
  storageKey("toon-shooter", "difficulty"),
  VERSION,
  "normal" as Difficulty,
  (value): value is Difficulty => DIFFICULTIES.includes(value as Difficulty),
);

/** Whether the game's sounds are off. */
export const mutedSetting: StoredValue<boolean> = createStoredValue(
  storageKey("toon-shooter", "muted"),
  VERSION,
  false,
  (value): value is boolean => typeof value === "boolean",
);

/** How fast the mouse turns the view, 1 being normal. */
export const sensitivitySetting: StoredValue<number> = createStoredValue(
  storageKey("toon-shooter", "sensitivity"),
  VERSION,
  1,
  (value): value is number =>
    typeof value === "number" &&
    value >= SENSITIVITY_MIN &&
    value <= SENSITIVITY_MAX,
);

/** Whether moving the mouse up looks down. */
export const invertSetting: StoredValue<boolean> = createStoredValue(
  storageKey("toon-shooter", "invert"),
  VERSION,
  false,
  (value): value is boolean => typeof value === "boolean",
);

/**
 * How many missions have been won, in a row from the first.
 *
 * @remarks
 * The next one is open to play; all after it stay locked until then.
 */
export const progressSetting: StoredValue<number> = createStoredValue(
  storageKey("toon-shooter", "progress"),
  VERSION,
  0,
  (value): value is number =>
    Number.isInteger(value) &&
    (value as number) >= 0 &&
    (value as number) <= LEVELS.length,
);
