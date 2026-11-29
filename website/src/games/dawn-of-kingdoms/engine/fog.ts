/**
 * Fog of war: what each player has explored, sees right now and
 * remembers of the buildings it has seen.
 *
 * @module
 * @remarks
 * Sight is worked out every few steps, one player per step in turn, from
 * precomputed discs. Allies share what they see. Enemy buildings stay
 * on the map as they were last seen until their place is seen again.
 * The computer players use the same fog: they only attack what they have
 * found.
 */
import { BUILDINGS } from "./config/buildings";
import { UNITS } from "./config/units";
import { isAlly } from "./entities";
import { buildingStats, unitStats } from "./stats";
import type { Game, Memory, Player } from "./types";

/** Steps between two sight updates of one player. */
export const FOG_STEPS = 4;

/** Sight of a building under construction. */
const SITE_SIGHT = 2;

/** Discs of tile offsets by radius. */
const DISCS = new Map<number, Int16Array>();

/** Sight of each player alone, before allies are added, and its step. */
const OWN = new WeakMap<Player, { tick: number; grid: Uint8Array }>();

/**
 * Updates the sight of the players whose turn it is.
 *
 * @param game - the game
 * @param all - true to update every player now
 */
export function stepFog(game: Game, all: boolean): void {
  for (const player of game.players) {
    if (all || (game.tick + player.id) % FOG_STEPS === 0) {
      shareSight(game, player);
      remember(game, player);
    }
  }
}

/**
 * Whether a player sees a tile now.
 *
 * @param game - the game
 * @param player - the player
 * @param x - tile x
 * @param y - tile y
 * @returns true when visible
 */
export function sees(
  game: Game,
  player: Player,
  x: number,
  y: number,
): boolean {
  const n = game.map.n;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  return (
    game.settings.revealed ||
    (tx >= 0 &&
      ty >= 0 &&
      tx < n &&
      ty < n &&
      player.visible[ty * n + tx] === 1)
  );
}

/**
 * What a player's own units and buildings see, worked out once per step.
 *
 * @param game - the game
 * @param player - the player
 * @returns the sight grid
 */
function ownSight(game: Game, player: Player): Uint8Array {
  const n = game.map.n;
  let entry = OWN.get(player);
  if (entry === undefined || entry.grid.length !== n * n) {
    entry = { tick: -1, grid: new Uint8Array(n * n) };
    OWN.set(player, entry);
  }
  const own = entry.grid;
  const fresh = entry.tick === game.tick;
  entry.tick = game.tick;
  if (!fresh) {
    own.fill(0);
    for (const unit of game.units) {
      if (unit.owner === player.id && unit.hp > 0 && unit.aboard < 0) {
        const sight =
          UNITS[unit.kind] === undefined
            ? 0
            : unitStats(game, unit.owner, unit.kind).sight;
        stamp(own, n, unit.x, unit.y, sight);
      }
    }
    for (const building of game.buildings) {
      if (building.owner === player.id) {
        const sight = building.complete
          ? buildingStats(game, building.owner, building.kind).sight
          : SITE_SIGHT;
        stamp(
          own,
          n,
          building.x + building.w / 2,
          building.y + building.h / 2,
          sight + building.w / 2,
        );
      }
    }
  }
  return own;
}

/**
 * Combines a player's own sight with its allies' and marks explored land.
 *
 * @param game - the game
 * @param player - the player
 */
function shareSight(game: Game, player: Player): void {
  const visible = player.visible;
  visible.fill(0);
  for (const other of game.players) {
    if (isAlly(game, player.id, other.id) && !other.defeated) {
      const sight = ownSight(game, other);
      for (let i = 0; i < visible.length; i += 1) {
        visible[i] |= sight[i];
      }
    }
  }
  for (let i = 0; i < visible.length; i += 1) {
    player.explored[i] |= visible[i];
  }
}

/**
 * Updates what a player remembers of enemy buildings.
 *
 * @param game - the game
 * @param player - the player
 */
function remember(game: Game, player: Player): void {
  const n = game.map.n;
  const kept: Memory[] = [];
  const known = new Set<number>();
  for (const memory of player.memory) {
    const size = BUILDINGS[memory.kind].size;
    let seen = false;
    for (let y = memory.y; y < memory.y + size && !seen; y += 1) {
      for (let x = memory.x; x < memory.x + size && !seen; x += 1) {
        seen = player.visible[y * n + x] === 1;
      }
    }
    // Seen again: it is replaced by what is there now (below), or forgotten.
    if (!seen) {
      kept.push(memory);
      known.add(memory.id);
    }
  }
  for (const building of game.buildings) {
    if (!isAlly(game, player.id, building.owner) && !known.has(building.id)) {
      let seen = false;
      for (let y = building.y; y < building.y + building.h && !seen; y += 1) {
        for (let x = building.x; x < building.x + building.w && !seen; x += 1) {
          seen = player.visible[y * n + x] === 1;
        }
      }
      if (seen) {
        kept.push({
          id: building.id,
          kind: building.kind,
          owner: building.owner,
          x: building.x,
          y: building.y,
          complete: building.complete,
        });
      }
    }
  }
  player.memory = kept;
}

/**
 * Marks a disc of tiles as seen.
 *
 * @param grid - the sight grid
 * @param n - map edge
 * @param x - centre x
 * @param y - centre y
 * @param radius - radius, tiles
 */
function stamp(
  grid: Uint8Array,
  n: number,
  x: number,
  y: number,
  radius: number,
): void {
  const r = Math.max(1, Math.round(radius));
  const disc = discOf(r);
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  for (let k = 0; k < disc.length; k += 2) {
    const tx = cx + disc[k];
    const ty = cy + disc[k + 1];
    if (tx >= 0 && ty >= 0 && tx < n && ty < n) {
      grid[ty * n + tx] = 1;
    }
  }
}

/**
 * The tile offsets within a radius, made once per radius.
 *
 * @param r - the radius
 * @returns pairs of x and y offsets
 */
function discOf(r: number): Int16Array {
  let disc = DISCS.get(r);
  if (disc === undefined) {
    const offsets: number[] = [];
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (dx * dx + dy * dy <= r * r + r) {
          offsets.push(dx, dy);
        }
      }
    }
    disc = Int16Array.from(offsets);
    DISCS.set(r, disc);
  }
  return disc;
}
