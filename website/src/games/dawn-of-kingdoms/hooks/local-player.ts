/**
 * Which player sits at this screen: always 0 in a game against the
 * computer, the seat taken in an online game.
 *
 * @module
 */

/** The local player's id. */
let current = 0;

/**
 * The local player's id.
 *
 * @returns the player id
 */
export function localPlayer(): number {
  return current;
}

/**
 * Sets who sits at this screen.
 *
 * @param id - the player id
 */
export function setLocalPlayer(id: number): void {
  current = id;
}
