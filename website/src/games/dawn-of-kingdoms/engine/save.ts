/**
 * Saving and loading: a whole game as text and back, exactly as it was -
 * map, units with their orders and paths, buildings with their queues,
 * resources, ages, technologies, fog, AI memory and victory state.
 *
 * @module
 * @remarks
 * The game is plain data, so a save is its JSON with the typed arrays of
 * the map and the fog packed as base64. Lookups and sight are rebuilt
 * after loading. Saves carry a version; one of another version is refused
 * rather than half read.
 */
import { dropCache } from "./cache";
import { SAVE_VERSION } from "./config/world";
import { countPopulation } from "./entities";
import type { Game } from "./types";

/** Marker of a packed byte array in the JSON. */
const BYTES = "$bytes";

/** The base64 alphabet. */
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Bits per base64 digit and per byte. */
const DIGIT_BITS = 6;
const BYTE_BITS = 8;
const DIGIT_MASK = 63;
const BYTE_MASK = 255;
const BUFFER_MASK = 0xffffff;

/**
 * Turns a game into save text.
 *
 * @param game - the game
 * @returns the text
 */
export function toSave(game: Game): string {
  return JSON.stringify({ ...game, events: [] }, (key, value: unknown) => {
    let result: unknown = value;
    if (value instanceof Uint8Array) {
      result = { [BYTES]: encode(value) };
    }
    return result;
  });
}

/**
 * Reads a game back from save text.
 *
 * @param text - the save
 * @returns the game, or null when the text is not a save of this version
 */
export function fromSave(text: string): Game | null {
  let game: Game | null = null;
  try {
    const parsed = JSON.parse(text, (_key, value: unknown) => {
      let result: unknown = value;
      if (value !== null && typeof value === "object" && BYTES in value) {
        result = decode(String((value as Record<string, unknown>)[BYTES]));
      }
      return result;
    }) as Game;
    if (
      parsed !== null &&
      typeof parsed === "object" &&
      parsed.version === SAVE_VERSION &&
      parsed.map !== undefined
    ) {
      parsed.events = [];
      // Saves from before morale: everyone in good heart.
      for (const unit of parsed.units) {
        unit.morale = unit.morale ?? 1;
        unit.routing = unit.routing ?? false;
      }
      game = parsed;
      dropCache(game);
      countPopulation(game);
    }
  } catch {
    game = null;
  }
  return game;
}

/**
 * A short fingerprint of the state, for checking that two games agree.
 *
 * @param game - the game
 * @returns the hash as hex text
 */
export function checksum(game: Game): string {
  const text = toSave(game);
  let hash = FNV_OFFSET;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), FNV_PRIME) >>> 0;
  }
  return hash.toString(HEX);
}

/** FNV-1a constants and the radix of the fingerprint. */
const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const HEX = 16;

/**
 * Bytes as base64.
 *
 * @param bytes - the bytes
 * @returns the text
 */
function encode(bytes: Uint8Array): string {
  const out: string[] = [];
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = ((buffer << BYTE_BITS) | byte) & BUFFER_MASK;
    bits += BYTE_BITS;
    while (bits >= DIGIT_BITS) {
      bits -= DIGIT_BITS;
      out.push(ALPHABET[(buffer >> bits) & DIGIT_MASK]);
    }
  }
  if (bits > 0) {
    out.push(ALPHABET[(buffer << (DIGIT_BITS - bits)) & DIGIT_MASK]);
  }
  return `${bytes.length}:${out.join("")}`;
}

/**
 * Base64 back to bytes.
 *
 * @param text - the text from {@link encode}
 * @returns the bytes
 */
function decode(text: string): Uint8Array {
  const colon = text.indexOf(":");
  const length = Number(text.slice(0, colon));
  const bytes = new Uint8Array(length);
  let buffer = 0;
  let bits = 0;
  let at = 0;
  for (let i = colon + 1; i < text.length && at < length; i += 1) {
    buffer = ((buffer << DIGIT_BITS) | ALPHABET.indexOf(text[i])) & BUFFER_MASK;
    bits += DIGIT_BITS;
    if (bits >= BYTE_BITS) {
      bits -= BYTE_BITS;
      bytes[at] = (buffer >> bits) & BYTE_MASK;
      at += 1;
    }
  }
  return bytes;
}
