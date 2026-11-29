/**
 * Morale (optional, switched on in the setup): soldiers near leaders and
 * strongholds keep their nerve, outnumbered or badly hurt ones lose it and
 * may flee to the nearest town centre until they have gathered themselves.
 *
 * @module
 * @remarks
 * Worked out once per second from what stands around each soldier, so it
 * is deterministic like everything else. Morale also scales the damage a
 * unit deals (see {@link moraleFactor}).
 */
import { forUnitsNear } from "./cache";
import { UNITS } from "./config/units";
import { emit, isAlly, isEnemy } from "./entities";
import { halt } from "./movement";
import { unitStats } from "./stats";
import type { Game, Unit } from "./types";

/** How far a soldier looks around for friends and foes, tiles. */
const LOOK = 6;

/** Leaders lift the spirit within this many tiles, strongholds within more. */
const LEADER_RANGE = 5;
const FORT_RANGE = 8;

/** Changes per second. */
const OUTNUMBERED = -0.12;
const WOUNDED = -0.1;
const LEADER = 0.08;
const FORT = 0.08;
const CALM = 0.05;

/** Foes per friend from which a soldier feels outnumbered. */
const ODDS = 1.5;

/** Below this share of hit points a soldier counts as badly hurt. */
const HURT = 0.35;

/** A soldier flees below this morale and stops fleeing above that. */
const BREAK = 0.25;
const RALLY = 0.6;

/** Least damage factor at no morale (full damage at full morale). */
const LOWEST_DAMAGE = 0.7;

/** Units that lead others. */
const LEADERS = new Set(["bannerKnight", "knight", "heavyCavalry"]);

/** Buildings that steady those near them. */
const STRONGHOLDS = new Set(["castle", "townCenter", "tower"]);

/**
 * Updates morale, once per second, when it is switched on.
 *
 * @param game - the game
 */
export function stepMorale(game: Game): void {
  if (game.settings.morale === true) {
    for (const unit of game.units) {
      const info = UNITS[unit.kind];
      if (
        unit.hp > 0 &&
        unit.aboard < 0 &&
        unit.owner >= 0 &&
        info.tags.includes("military") &&
        !info.tags.includes("siege")
      ) {
        update(game, unit);
      }
    }
  }
}

/**
 * The damage factor of a unit's morale.
 *
 * @param game - the game
 * @param unit - the attacker
 * @returns 1 without morale, else between {@link LOWEST_DAMAGE} and 1
 */
export function moraleFactor(game: Game, unit: Unit): number {
  return game.settings.morale === true
    ? LOWEST_DAMAGE + (1 - LOWEST_DAMAGE) * unit.morale
    : 1;
}

/**
 * Works out one soldier's morale and whether it flees.
 *
 * @param game - the game
 * @param unit - the soldier
 */
function update(game: Game, unit: Unit): void {
  let friends = 1;
  let foes = 0;
  let leader = false;
  forUnitsNear(game, unit.x, unit.y, LOOK, (other) => {
    if (other !== unit && UNITS[other.kind].tags.includes("military")) {
      if (isAlly(game, unit.owner, other.owner)) {
        friends += 1;
        const d = Math.hypot(other.x - unit.x, other.y - unit.y);
        leader = leader || (LEADERS.has(other.kind) && d <= LEADER_RANGE);
      } else if (isEnemy(game, unit.owner, other.owner) && other.owner >= 0) {
        foes += 1;
      }
    }
  });
  const fort = game.buildings.some(
    (b) =>
      b.owner === unit.owner &&
      b.complete &&
      STRONGHOLDS.has(b.kind) &&
      Math.hypot(b.x + b.w / 2 - unit.x, b.y + b.h / 2 - unit.y) <= FORT_RANGE,
  );
  let change = 0;
  if (foes > friends * ODDS) {
    change += OUTNUMBERED;
  }
  if (unit.hp < unitStats(game, unit.owner, unit.kind).hp * HURT) {
    change += WOUNDED;
  }
  if (leader) {
    change += LEADER;
  }
  if (fort) {
    change += FORT;
  }
  if (foes === 0) {
    change += CALM;
  }
  unit.morale = Math.max(0, Math.min(1, unit.morale + change));
  if (!unit.routing && unit.morale < BREAK) {
    flee(game, unit);
  } else if (unit.routing && unit.morale >= RALLY) {
    unit.routing = false;
    unit.order = { type: "idle" };
    halt(unit);
  }
}

/**
 * Sends a soldier who lost heart to the nearest own town centre.
 *
 * @param game - the game
 * @param unit - the soldier
 */
function flee(game: Game, unit: Unit): void {
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const b of game.buildings) {
    if (b.owner === unit.owner && b.kind === "townCenter") {
      const d = Math.hypot(b.x - unit.x, b.y - unit.y);
      if (d < bestD) {
        bestD = d;
        best = { x: b.x + b.w / 2, y: b.y + b.h + 1 };
      }
    }
  }
  if (best !== null) {
    unit.routing = true;
    unit.resume = null;
    unit.order = { type: "move", x: best.x, y: best.y, attack: false };
    emit(game, { type: "rout", owner: unit.owner, x: unit.x, y: unit.y });
  }
}
