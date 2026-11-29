/**
 * Fighting: attack orders, damage with armour and counter bonuses,
 * projectiles that fly before they hit, towers and town centres that shoot
 * by themselves, and what happens when something falls.
 *
 * @module
 * @remarks
 * Damage is `attack + bonus against the target's tags - armour`, never
 * below one. Arrows, bolts and stones fly for a real time and only hurt
 * where they land: a target that has run on by then is missed - unless
 * the shooter's side knows ballistics, whose shots follow their target.
 */
import { forUnitsNear } from "./cache";
import { BUILDINGS } from "./config/buildings";
import {
  CHARGE_BONUS,
  CHARGE_REST,
  HIGH_GROUND,
  MISS_DISTANCE,
  PROJECTILE_SPEED,
  UNITS,
  type UnitInfo,
} from "./config/units";
import { NODE_AMOUNT, TERRAINS, TICK } from "./config/world";
import {
  approachPoint,
  approachTile,
  faceTo,
  findNode,
  gatherOrder,
} from "./economy";
import {
  addNode,
  buildingById,
  distanceToBuilding,
  emit,
  GAIA,
  isEnemy,
  removeBuilding,
  unitById,
} from "./entities";
import { moraleFactor } from "./morale";
import { halt, travel } from "./movement";
import { clampTile } from "./pathfinding";
import { buildingStats, modsOf, unitStats } from "./stats";
import type {
  AttackType,
  Building,
  Game,
  Order,
  Projectile,
  ProjectileKind,
  Unit,
  UnitTag,
} from "./types";

/** Reach of a melee blow beyond both bodies, tiles. */
const MELEE_REACH = 0.35;

/** Owner of a target that is gone. */
const NOBODY = -2;

/** Reach of a melee blow on a building, from its edge. */
const WALL_REACH = 0.75;

/** How close to its walking point a melee attacker stops. */
const STOP = 0.2;

/** A ranged unit fires from a little inside its range. */
const RANGE_SLACK = 0.1;

/** Seconds between alarms of one player. */
const ALARM_GAP = 10;

/** Steps between two looks for a target of an idle unit. */
export const SCAN_STEPS = 4;

/** A defending unit chases no further than this from its post. */
const DEFEND_CHASE = 8;

/** Deer run this far from what frightens them. */
const FLEE = 4;

/** Game time of each player's last alarm. */
const lastAlarm = new Map<string, number>();

/** Something that can be hit. */
type Target = { readonly unit: Unit } | { readonly building: Building };

/**
 * Finds what an id stands for.
 *
 * @param game - the game
 * @param id - unit or building id
 * @returns the target, or null when gone
 */
export function targetOf(game: Game, id: number): Target | null {
  const unit = unitById(game, id);
  const building = unit === undefined ? buildingById(game, id) : undefined;
  let result: Target | null = null;
  if (unit !== undefined && unit.aboard < 0) {
    result = { unit };
  } else if (building !== undefined && building.hp > 0) {
    result = { building };
  }
  return result;
}

/**
 * Whether a unit kind can attack anything at all.
 *
 * @param info - the unit's numbers
 * @returns true for fighters
 */
export function canAttack(info: UnitInfo): boolean {
  return info.attack > 0 && info.heal === 0;
}

/**
 * Runs one step of an attack order.
 *
 * @param game - the game
 * @param unit - the attacker
 * @param order - its order
 */
export function stepAttack(
  game: Game,
  unit: Unit,
  order: Extract<Order, { type: "attack" }>,
): void {
  const target = targetOf(game, order.target);
  const stats = unitStats(game, unit.owner, unit.kind);
  const owner =
    target === null
      ? NOBODY
      : "unit" in target
        ? target.unit.owner
        : target.building.owner;
  const valid =
    target !== null &&
    canAttack(stats) &&
    (isEnemy(game, unit.owner, owner) ||
      (unit.owner === GAIA && owner !== GAIA)) &&
    !(stats.buildingsOnly && "unit" in target);
  if (!valid || target === null) {
    lostTarget(game, unit);
  } else {
    const tx = "unit" in target ? target.unit.x : 0;
    const ty = "unit" in target ? target.unit.y : 0;
    const distance =
      "unit" in target
        ? Math.hypot(tx - unit.x, ty - unit.y) -
          stats.radius -
          UNITS[target.unit.kind].radius
        : distanceToBuilding(target.building, unit.x, unit.y) - stats.radius;
    const reach =
      stats.range > 0
        ? stats.range
        : "unit" in target
          ? MELEE_REACH
          : WALL_REACH;
    const leash =
      unit.stance === "defensive" &&
      Math.hypot(unit.x - unit.homeX, unit.y - unit.homeY) > DEFEND_CHASE;
    if (distance <= reach && distance >= stats.minRange) {
      halt(unit);
      const aimX =
        "unit" in target
          ? tx
          : approachPoint(target.building, unit.x, unit.y).x;
      const aimY =
        "unit" in target
          ? ty
          : approachPoint(target.building, unit.x, unit.y).y;
      faceTo(unit, aimX, aimY);
      unit.act = "attack";
      const charged = unit.calm >= CHARGE_REST;
      unit.calm = 0;
      if (unit.cooldown <= 0) {
        strike(game, unit, stats, target, charged);
        unit.cooldown = stats.reload;
      }
    } else if (unit.stance === "hold" || leash) {
      unit.order = { type: "idle" };
      if (leash) {
        unit.order = {
          type: "move",
          x: unit.homeX,
          y: unit.homeY,
          attack: false,
        };
      }
    } else if (distance < stats.minRange) {
      // Too close for a siege engine: back off a little.
      const away =
        Math.hypot(unit.x - (tx || unit.x), unit.y - (ty || unit.y)) || 1;
      travel(
        game,
        unit,
        unit.x + ((unit.x - tx) / away) * 2,
        unit.y + ((unit.y - ty) / away) * 2,
        1 / 2,
      );
    } else {
      const point =
        "unit" in target
          ? { x: tx, y: ty }
          : stats.range > 0
            ? approachPoint(target.building, unit.x, unit.y)
            : approachTile(game, target.building, unit);
      const state = travel(
        game,
        unit,
        point.x,
        point.y,
        stats.range > 0 ? reach - RANGE_SLACK : STOP,
      );
      if (state === "failed") {
        lostTarget(game, unit);
      }
    }
  }
}

/**
 * The target is gone: look for the next one near, take up a resumed
 * order, or stand.
 *
 * @param game - the game
 * @param unit - the attacker
 */
function lostTarget(game: Game, unit: Unit): void {
  const info = UNITS[unit.kind];
  let next: Order = { type: "idle" };
  if (info.tags.includes("villager")) {
    const carcass = findNode(game, "food", unit.x, unit.y, 2, false);
    if (carcass !== undefined && carcass.kind === "carcass") {
      next = gatherOrder(carcass);
    } else if (unit.resume !== null) {
      next = unit.resume;
      unit.resume = null;
    }
  } else {
    const found = acquire(
      game,
      unit,
      unitStats(game, unit.owner, unit.kind).sight,
    );
    if (found !== null) {
      next = { type: "attack", target: found };
    } else if (unit.resume !== null) {
      next = unit.resume;
      unit.resume = null;
    }
  }
  unit.order = next;
  if (next.type === "idle") {
    halt(unit);
  }
}

/**
 * The nearest enemy a unit sees, units first and buildings after.
 *
 * @param game - the game
 * @param unit - who looks
 * @param radius - how far
 * @returns the target id, or null
 */
export function acquire(game: Game, unit: Unit, radius: number): number | null {
  const stats = unitStats(game, unit.owner, unit.kind);
  let best: number | null = null;
  let bestD = Infinity;
  if (!stats.buildingsOnly && canAttack(stats)) {
    forUnitsNear(game, unit.x, unit.y, radius, (other) => {
      const hostile =
        unit.owner === GAIA
          ? other.owner !== GAIA
          : isEnemy(game, unit.owner, other.owner) &&
            (other.owner !== GAIA || other.kind === "wolf");
      const reachable =
        UNITS[other.kind].pass === "water"
          ? stats.range > 0 || stats.pass === "water"
          : stats.pass !== "water" || stats.range > 0;
      if (hostile && reachable) {
        const d = Math.hypot(other.x - unit.x, other.y - unit.y);
        if (d < bestD && d >= stats.minRange) {
          bestD = d;
          best = other.id;
        }
      }
    });
  }
  if (
    best === null &&
    canAttack(stats) &&
    unit.owner !== GAIA &&
    (stats.buildingsOnly ||
      stats.tags.includes("siege") ||
      stats.tags.includes("military"))
  ) {
    for (const building of game.buildings) {
      if (isEnemy(game, unit.owner, building.owner)) {
        const d = distanceToBuilding(building, unit.x, unit.y);
        if (d <= radius && d < bestD) {
          bestD = d;
          best = building.id;
        }
      }
    }
  }
  return best;
}

/**
 * One blow or shot.
 *
 * @param game - the game
 * @param unit - the attacker
 * @param stats - its numbers
 * @param target - what it attacks
 * @param charged - true for the first blow after a rest (banner knights)
 */
function strike(
  game: Game,
  unit: Unit,
  stats: UnitInfo,
  target: Target,
  charged: boolean,
): void {
  let attack = stats.attack * moraleFactor(game, unit);
  if (unit.kind === "bannerKnight" && charged) {
    attack += CHARGE_BONUS;
  }
  if (
    stats.range > 0 &&
    TERRAINS[game.map.terrain[clampTile(game.map.n, unit.x, unit.y)]].high
  ) {
    const below =
      "unit" in target
        ? !TERRAINS[
            game.map.terrain[
              clampTile(game.map.n, target.unit.x, target.unit.y)
            ]
          ].high
        : true;
    attack = below ? attack * HIGH_GROUND : attack;
  }
  if (stats.projectile !== null) {
    const toX =
      "unit" in target
        ? target.unit.x
        : target.building.x + target.building.w / 2;
    const toY =
      "unit" in target
        ? target.unit.y
        : target.building.y + target.building.h / 2;
    const player = game.players[unit.owner];
    fire(game, {
      kind: stats.projectile,
      owner: unit.owner,
      source: unit.kind,
      fromX: unit.x,
      fromY: unit.y,
      toX,
      toY,
      target: "unit" in target ? target.unit.id : target.building.id,
      damage: attack,
      type: stats.type,
      area: stats.area,
      tracking: player !== undefined && modsOf(player).tracking,
      bonus: stats.bonus,
    });
  } else if ("unit" in target) {
    hurtUnit(
      game,
      target.unit,
      attack,
      stats.type,
      stats.bonus,
      unit.owner,
      unit,
    );
    emit(game, {
      type: "hit",
      x: target.unit.x,
      y: target.unit.y,
      kind: "melee",
      owner: unit.owner,
    });
  } else {
    hurtBuilding(
      game,
      target.building,
      attack,
      stats.type,
      stats.bonus,
      unit.owner,
    );
    emit(game, {
      type: "hit",
      x: unit.x,
      y: unit.y,
      kind: "building",
      owner: unit.owner,
    });
  }
}

/**
 * Launches a projectile.
 *
 * @param game - the game
 * @param shot - everything but id and timing
 */
function fire(
  game: Game,
  shot: Omit<Projectile, "id" | "t" | "duration">,
): void {
  const distance = Math.hypot(shot.toX - shot.fromX, shot.toY - shot.fromY);
  const duration = Math.max(TICK * 2, distance / PROJECTILE_SPEED[shot.kind]);
  game.projectiles.push({ ...shot, id: game.nextId, t: 0, duration });
  game.nextId += 1;
}

/**
 * The damage of a hit on a unit.
 *
 * @param attack - the attack value
 * @param type - blade or missile
 * @param bonus - bonuses by tag
 * @param target - the target's numbers
 * @returns the damage, at least one
 */
export function damageToUnit(
  attack: number,
  type: AttackType,
  bonus: Partial<Record<UnitTag | "building", number>>,
  target: UnitInfo,
): number {
  let extra = 0;
  for (const tag of target.tags) {
    extra += bonus[tag] ?? 0;
  }
  const armor = type === "melee" ? target.meleeArmor : target.pierceArmor;
  return Math.max(1, attack + extra - armor);
}

/**
 * Hurts a unit, killing it at zero.
 *
 * @param game - the game
 * @param unit - the victim
 * @param attack - attack value
 * @param type - blade or missile
 * @param bonus - bonuses by tag
 * @param by - the attacking player
 * @param attacker - the attacking unit, if close enough to strike back at
 */
export function hurtUnit(
  game: Game,
  unit: Unit,
  attack: number,
  type: AttackType,
  bonus: Partial<Record<UnitTag | "building", number>>,
  by: number,
  attacker: Unit | null,
): void {
  if (unit.hp > 0) {
    const stats = unitStats(game, unit.owner, unit.kind);
    unit.hp -= damageToUnit(attack, type, bonus, stats);
    unit.calm = 0;
    alarm(game, unit.owner, unit.x, unit.y, false);
    if (unit.hp <= 0) {
      kill(game, unit, by);
    } else if (attacker !== null) {
      react(game, unit, attacker);
    }
  }
}

/**
 * How a unit answers being hit.
 *
 * @param game - the game
 * @param unit - the victim
 * @param attacker - who hit it
 */
function react(game: Game, unit: Unit, attacker: Unit): void {
  const stats = unitStats(game, unit.owner, unit.kind);
  if (unit.kind === "deer") {
    flee(game, unit, attacker.x, attacker.y);
  } else if (
    unit.order.type === "idle" &&
    canAttack(stats) &&
    unit.stance !== "passive" &&
    !stats.buildingsOnly
  ) {
    unit.order = { type: "attack", target: attacker.id };
  } else if (unit.kind === "wolf" && unit.order.type !== "attack") {
    unit.order = { type: "attack", target: attacker.id };
  }
}

/**
 * Sends a deer running away from a point.
 *
 * @param game - the game
 * @param unit - the deer
 * @param x - what it runs from, x
 * @param y - and y
 */
export function flee(game: Game, unit: Unit, x: number, y: number): void {
  const dx = unit.x - x;
  const dy = unit.y - y;
  const length = Math.hypot(dx, dy) || 1;
  const n = game.map.n;
  const gx = Math.max(1, Math.min(n - 2, unit.x + (dx / length) * FLEE));
  const gy = Math.max(1, Math.min(n - 2, unit.y + (dy / length) * FLEE));
  unit.order = { type: "move", x: gx, y: gy, attack: false };
}

/**
 * Hurts a building, destroying it at zero.
 *
 * @param game - the game
 * @param building - the building
 * @param attack - attack value
 * @param type - blade or missile
 * @param bonus - bonuses (the "building" one counts)
 * @param by - the attacking player
 */
export function hurtBuilding(
  game: Game,
  building: Building,
  attack: number,
  type: AttackType,
  bonus: Partial<Record<UnitTag | "building", number>>,
  by: number,
): void {
  if (building.hp > 0) {
    const stats = buildingStats(game, building.owner, building.kind);
    const armor = type === "melee" ? stats.meleeArmor : stats.pierceArmor;
    building.hp -= Math.max(1, attack + (bonus.building ?? 0) - armor);
    alarm(
      game,
      building.owner,
      building.x + building.w / 2,
      building.y + building.h / 2,
      building.kind === "townCenter",
    );
    if (building.hp <= 0) {
      const player = game.players[by];
      if (player !== undefined) {
        player.stats.razed += 1;
      }
      removeBuilding(game, building, true);
    }
  }
}

/**
 * Raises an alarm for a player, at most every few seconds.
 *
 * @param game - the game
 * @param owner - the player under attack
 * @param x - where
 * @param y - where
 * @param town - true when a town centre is hit
 */
function alarm(
  game: Game,
  owner: number,
  x: number,
  y: number,
  town: boolean,
): void {
  if (owner >= 0) {
    const key = `${game.seed}|${owner}`;
    const last = lastAlarm.get(key) ?? -Infinity;
    if (game.time - last >= ALARM_GAP || last > game.time) {
      lastAlarm.set(key, game.time);
      emit(game, { type: "alarm", owner, x, y, town });
    }
  }
}

/**
 * A unit falls.
 *
 * @param game - the game
 * @param unit - the unit
 * @param by - the player who killed it
 */
function kill(game: Game, unit: Unit, by: number): void {
  unit.hp = 0;
  emit(game, {
    type: "died",
    kind: unit.kind,
    owner: unit.owner,
    x: unit.x,
    y: unit.y,
    fx: unit.fx,
    fy: unit.fy,
  });
  const owner = game.players[unit.owner];
  const killer = game.players[by];
  if (owner !== undefined) {
    owner.stats.lost += 1;
  }
  if (killer !== undefined && (unit.owner !== GAIA || unit.kind === "wolf")) {
    killer.stats.killed += 1;
  }
  if (unit.relic >= 0) {
    const relic = game.relics.find((item) => item.id === unit.relic);
    if (relic !== undefined) {
      relic.carrier = -1;
      relic.x = unit.x;
      relic.y = unit.y;
    }
  }
  if (unit.kind === "deer") {
    addNode(game, "carcass", unit.x, unit.y, NODE_AMOUNT.carcass, 0);
  }
}

/**
 * Moves every projectile on and lets those that arrive hit.
 *
 * @param game - the game
 */
export function stepProjectiles(game: Game): void {
  const landed: Projectile[] = [];
  for (const shot of game.projectiles) {
    shot.t += TICK;
    const target = targetOf(game, shot.target);
    if (shot.tracking && target !== null && "unit" in target) {
      shot.toX = target.unit.x;
      shot.toY = target.unit.y;
    }
    if (shot.t >= shot.duration) {
      landed.push(shot);
      land(game, shot, target);
    }
  }
  if (landed.length > 0) {
    game.projectiles = game.projectiles.filter(
      (shot) => !landed.includes(shot),
    );
  }
}

/**
 * A projectile arrives.
 *
 * @param game - the game
 * @param shot - the projectile
 * @param target - what it was aimed at, if still there
 */
function land(game: Game, shot: Projectile, target: Target | null): void {
  emit(game, {
    type: "hit",
    x: shot.toX,
    y: shot.toY,
    kind: shot.kind,
    owner: shot.owner,
  });
  if (shot.area > 0) {
    forUnitsNear(game, shot.toX, shot.toY, shot.area, (unit) => {
      if (isEnemy(game, shot.owner, unit.owner)) {
        hurtUnit(
          game,
          unit,
          shot.damage,
          shot.type,
          shot.bonus,
          shot.owner,
          null,
        );
      }
    });
    for (const building of [...game.buildings]) {
      if (
        isEnemy(game, shot.owner, building.owner) &&
        distanceToBuilding(building, shot.toX, shot.toY) <= shot.area
      ) {
        hurtBuilding(
          game,
          building,
          shot.damage,
          shot.type,
          shot.bonus,
          shot.owner,
        );
      }
    }
  } else if (target !== null && "unit" in target) {
    const miss = Math.hypot(target.unit.x - shot.toX, target.unit.y - shot.toY);
    if (miss <= MISS_DISTANCE || shot.tracking) {
      const shooter = game.units.find(
        (unit) =>
          unit.owner === shot.owner &&
          unit.kind === shot.source &&
          unit.order.type === "attack" &&
          unit.order.target === shot.target,
      );
      hurtUnit(
        game,
        target.unit,
        shot.damage,
        shot.type,
        shot.bonus,
        shot.owner,
        shooter ?? null,
      );
    }
  } else if (target !== null) {
    hurtBuilding(
      game,
      target.building,
      shot.damage,
      shot.type,
      shot.bonus,
      shot.owner,
    );
  }
}

/**
 * Towers, town centres, castles and anything with arrows shoot at the
 * nearest enemy in range.
 *
 * @param game - the game
 */
export function stepBuildingFire(game: Game): void {
  for (const building of game.buildings) {
    if (building.complete && building.owner >= 0) {
      const stats = buildingStats(game, building.owner, building.kind);
      if (stats.arrows > 0) {
        building.cooldown -= TICK;
        if (building.cooldown <= 0) {
          const cx = building.x + building.w / 2;
          const cy = building.y + building.h / 2;
          let best = null as Unit | null;
          let bestD = Infinity;
          forUnitsNear(game, cx, cy, stats.range + building.w / 2, (unit) => {
            if (
              isEnemy(game, building.owner, unit.owner) &&
              unit.kind !== "deer"
            ) {
              const d = distanceToBuilding(building, unit.x, unit.y);
              if (d <= stats.range && d < bestD) {
                bestD = d;
                best = unit;
              }
            }
          });
          const target: Unit | null = best;
          if (target !== null) {
            const player = game.players[building.owner];
            const count = Math.round(stats.arrows);
            for (let k = 0; k < count; k += 1) {
              fire(game, {
                kind: "arrow" satisfies ProjectileKind,
                owner: building.owner,
                source: building.kind,
                fromX: cx,
                fromY: cy,
                toX: target.x,
                toY: target.y,
                target: target.id,
                damage: stats.attack,
                type: "pierce",
                area: 0,
                tracking: player !== undefined && modsOf(player).tracking,
                bonus: {},
              });
            }
            building.cooldown = stats.reload;
          } else {
            building.cooldown = 1 / 2;
          }
        }
      }
    }
  }
}

/**
 * Whether a building kind shoots.
 *
 * @param kind - the building kind
 * @returns true when it has arrows
 */
export function shoots(kind: Building["kind"]): boolean {
  return BUILDINGS[kind].arrows > 0;
}
