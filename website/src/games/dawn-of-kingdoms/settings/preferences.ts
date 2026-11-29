/**
 * The player's preferences for Dawn of Kingdoms: graphics level,
 * volumes and edge scrolling, kept in this browser.
 *
 * @module
 */
import { readStored, storageKey, writeStored } from "@/lib/storage/local-store";
import type { Quality } from "@/games/dawn-of-kingdoms/render/quality";

/** The preferences. */
export type Preferences = {
  readonly quality: Quality;
  /** Effects and voices, 0 to 1. */
  readonly volume: number;
  /** Music and ambience, 0 to 1. */
  readonly music: number;
  readonly edgeScroll: boolean;
  /** Q and E turn by quarter turns instead of smoothly while held. */
  readonly snapRotation: boolean;
};

/** Where they are kept and in which version. */
const KEY = storageKey("dawn-of-kingdoms", "preferences");
const VERSION = 1;

/** Preferences before anything was chosen. */
export const DEFAULT_PREFERENCES: Preferences = {
  quality: "medium",
  volume: 0.7,
  music: 0.5,
  edgeScroll: true,
  snapRotation: false,
};

/**
 * Whether stored data are some object of preferences, however old.
 *
 * @param value - what was stored
 * @returns true for an object
 */
function isStoredObject(value: unknown): value is Partial<Preferences> {
  return value !== null && typeof value === "object";
}

/**
 * Reads the preferences. Each stored value that is still valid is kept;
 * what is missing or broken - a setting added later, like the quarter-turn
 * camera - takes its default, so an update never throws the rest away.
 *
 * @returns the preferences
 */
export function loadPreferences(): Preferences {
  const stored = readStored(KEY, VERSION, isStoredObject) ?? {};
  const pick = <K extends keyof Preferences>(
    key: K,
    valid: (v: unknown) => boolean,
  ): Preferences[K] =>
    valid(stored[key])
      ? (stored[key] as Preferences[K])
      : DEFAULT_PREFERENCES[key];
  const volume = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  const flag = (v: unknown) => typeof v === "boolean";
  return {
    quality: pick(
      "quality",
      (v) => v === "low" || v === "medium" || v === "high",
    ),
    volume: pick("volume", volume),
    music: pick("music", volume),
    edgeScroll: pick("edgeScroll", flag),
    snapRotation: pick("snapRotation", flag),
  };
}
/**
 * Stores the preferences.
 *
 * @param preferences - the new preferences
 */
export function savePreferences(preferences: Preferences): void {
  writeStored(KEY, VERSION, preferences);
  cached = preferences;
  for (const listener of listeners) {
    listener();
  }
}

/** The preferences as last read, for the external store. */
let cached: Preferences | null = null;

/** Who listens for changes. */
const listeners = new Set<() => void>();

/**
 * Listens for changes (for useSyncExternalStore).
 *
 * @param listener - called on every change
 * @returns a function that stops listening
 */
export function subscribePreferences(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The current preferences, read once and then kept.
 *
 * @returns the preferences
 */
export function preferencesSnapshot(): Preferences {
  cached = cached ?? loadPreferences();
  return cached;
}

/**
 * The preferences during server rendering.
 *
 * @returns the defaults
 */
export function serverPreferences(): Preferences {
  return DEFAULT_PREFERENCES;
}
