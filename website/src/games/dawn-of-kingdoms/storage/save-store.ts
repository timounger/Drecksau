/**
 * Where saved games live: an automatic save and three slots, in this
 * browser's storage.
 *
 * @module
 * @remarks
 * The game itself is kept as the save text from `engine/save.ts`, which
 * carries its own version; this layer adds when it was saved and a short
 * description for the menu.
 */
import {
  readStored,
  removeStored,
  storageKey,
  writeStored,
} from "@/lib/storage/local-store";

/** Schema version of the stored envelope. */
const VERSION = 1;

/** Slots for saving by hand. */
export const SLOTS = 3;

/** A stored game. */
export type SavedGame = {
  readonly savedAt: number;
  /** What the menu shows: mode, map and game time. */
  readonly label: string;
  /** The save text of the engine. */
  readonly data: string;
};

/**
 * Reads a save.
 *
 * @param slot - 0 for the automatic save, else 1 to {@link SLOTS}
 * @returns it, or null
 */
export function loadSave(slot: number): SavedGame | null {
  return readStored(keyOf(slot), VERSION, isSavedGame);
}

/**
 * Writes a save.
 *
 * @param slot - 0 for the automatic save, else 1 to {@link SLOTS}
 * @param saved - the game
 * @returns true when stored
 */
export function writeSave(slot: number, saved: SavedGame): boolean {
  return writeStored(keyOf(slot), VERSION, saved);
}

/**
 * Forgets a save.
 *
 * @param slot - the slot
 */
export function clearSave(slot: number): void {
  removeStored(keyOf(slot));
}

/**
 * The storage key of a slot.
 *
 * @param slot - the slot
 * @returns the key
 */
function keyOf(slot: number): string {
  return storageKey(
    "dawn-of-kingdoms",
    slot === 0 ? "autosave" : `save-${slot}`,
  );
}

/**
 * Whether a stored value is a saved game.
 *
 * @param value - the value
 * @returns true for a save
 */
function isSavedGame(value: unknown): value is SavedGame {
  const saved = value as Partial<SavedGame> | null;
  return (
    saved !== null &&
    typeof saved === "object" &&
    typeof saved.savedAt === "number" &&
    typeof saved.label === "string" &&
    typeof saved.data === "string"
  );
}
