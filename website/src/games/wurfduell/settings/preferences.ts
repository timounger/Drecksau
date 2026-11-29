/**
 * What Wurfduell remembers between visits: the settings page (difficulty,
 * rounds, wind, sound, camera, aiming dots, graphics), the way of playing and
 * the fighters last chosen.
 *
 * @module
 * @remarks
 * Kept as stored values so React reads them without breaking hydration - the
 * page is prerendered, and the first render must match the HTML that was made
 * without any storage at all.
 */
import { DIFFICULTIES, type Difficulty } from "@/games/wurfduell/engine/ai";
import { CHARACTER_IDS } from "@/games/wurfduell/engine/characters";
import {
  BEST_OF_CHOICES,
  DEFAULT_BEST_OF,
} from "@/games/wurfduell/engine/game";
import type { CharacterId } from "@/games/wurfduell/engine/types";
import type { QualityChoice } from "@/games/wurfduell/render3d/quality";
import { storageKey } from "@/lib/storage/local-store";
import {
  createStoredValue,
  type StoredValue,
} from "@/lib/storage/stored-value";

/** Schema version of these small values. */
const VERSION = 1;

/** Whether the game's sounds are off. */
export const mutedSetting: StoredValue<boolean> = createStoredValue(
  storageKey("wurfduell", "muted"),
  VERSION,
  false,
  (value): value is boolean => typeof value === "boolean",
);

/** How good the computer is. */
export const difficultySetting: StoredValue<Difficulty> = createStoredValue(
  storageKey("wurfduell", "difficulty"),
  VERSION,
  "mittel" as Difficulty,
  (value): value is Difficulty => DIFFICULTIES.includes(value as Difficulty),
);

/** How many rounds a match has: best of 1, 3 or 5. */
export const bestOfSetting: StoredValue<number> = createStoredValue(
  storageKey("wurfduell", "best-of"),
  VERSION,
  DEFAULT_BEST_OF,
  (value): value is number => BEST_OF_CHOICES.includes(value as number),
);

/** Whether the wind blows. */
export const windSetting: StoredValue<boolean> = createStoredValue(
  storageKey("wurfduell", "wind"),
  VERSION,
  true,
  (value): value is boolean => typeof value === "boolean",
);

/** The two ways to play on this device. */
export type LocalMode = "computer" | "hotseat";

/** Against the computer, or two players at one device. */
export const modeSetting: StoredValue<LocalMode> = createStoredValue(
  storageKey("wurfduell", "mode"),
  VERSION,
  "computer" as LocalMode,
  (value): value is LocalMode => value === "computer" || value === "hotseat",
);

/** The fighter chosen last time, offered first next time. */
export const lastCharacterSetting: StoredValue<CharacterId> = createStoredValue(
  storageKey("wurfduell", "last-character"),
  VERSION,
  "koch" as CharacterId,
  (value): value is CharacterId => CHARACTER_IDS.includes(value as CharacterId),
);

/** The second player's fighter last time, at a shared device. */
export const secondCharacterSetting: StoredValue<CharacterId> =
  createStoredValue(
    storageKey("wurfduell", "second-character"),
    VERSION,
    "ritter" as CharacterId,
    (value): value is CharacterId =>
      CHARACTER_IDS.includes(value as CharacterId),
  );

/** How the camera behaves. */
export type CameraMode = "follow" | "overview";

/** Whether the camera follows the throw or shows the whole field. */
export const cameraSetting: StoredValue<CameraMode> = createStoredValue(
  storageKey("wurfduell", "camera"),
  VERSION,
  "follow" as CameraMode,
  (value): value is CameraMode => value === "follow" || value === "overview",
);

/** Whether the dotted start of the arc is shown while aiming. */
export const aimDotsSetting: StoredValue<boolean> = createStoredValue(
  storageKey("wurfduell", "aim-dots"),
  VERSION,
  true,
  (value): value is boolean => typeof value === "boolean",
);

/** How much the 3D view draws. */
export const qualitySetting: StoredValue<QualityChoice> = createStoredValue(
  storageKey("wurfduell", "quality"),
  VERSION,
  "auto" as QualityChoice,
  (value): value is QualityChoice =>
    value === "auto" || value === "low" || value === "high",
);
