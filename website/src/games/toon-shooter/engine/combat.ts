/**
 * Shots, rockets, blasts and what they do: shared by the soldier and the
 * enemies.
 *
 * @module
 * @remarks
 * Bullets are rays, worked out the moment they leave the barrel: the nearest
 * of wall, actor and barrel along the ray takes the hit. Rockets fly and burst
 * on whatever they touch first. A blast hurts everyone within its radius who
 * is not behind something solid, and lights every barrel it reaches, which go
 * up a moment later - that delay is what makes a row of barrels go off one
 * after the other.
 */
import { castRay, clearLine, rayCircle } from "./collision";
import { DIFFICULTY } from "./enemies";
import { nextSeed, unitOf } from "./random";
import { ENEMY_DAMAGE, WEAPONS } from "./weapons";
import type {
  Enemy,
  EventType,
  GameEvent,
  GameState,
  PickupKind,
  WeaponId,
} from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- sizes, delays and
   factors of the fight, tuned by playing */

/** How wide an actor is to bullets and walls. */
export const ACTOR_RADIUS = 0.45;

/** How wide a barrel is. */
export const BARREL_RADIUS = 0.42;

/** Who set off a blast when it was a barrel. */
export const BARREL_OWNER = -2;

/** Who the player is, wherever an actor index is asked for. */
export const PLAYER = -1;

/** A barrel's health. */
export const BARREL_HP = 20;

/** How far a barrel's blast reaches. */
const BARREL_BLAST = 5;

/** What a barrel's blast does at its middle. */
const BARREL_DAMAGE = 130;

/** Seconds between a barrel being lit and going up. */
const BARREL_FUSE = 0.18;

/** How much of the blast at its middle is still felt at its edge. */
const BLAST_EDGE = 0.3;

/** What the player's own blasts do to the player. */
const SELF_BLAST = 0.5;

/** What a barrel's blast does to the player. */
const BARREL_TO_PLAYER = 0.55;

/** Seconds a hit makes an actor flinch. */
const STAGGER = 0.3;

/** A rocket's lifetime, seconds. */
const ROCKET_LIFE = 3;

/** Health a first-aid kit gives back. */
export const HEALTH_KIT = 40;

/** The player's full health. */
export const PLAYER_HP = 100;

/** Below this share of their health, enemies look for cover when hit. */
const COVER_BELOW = 0.6;

/** Chance a hit sends a healthy enemy into cover. */
const COVER_CHANCE = 0.3;

/** How far enemies hear their comrades go down. */
const HEAR_FALL = 16;

/** The pickup kinds, so an event can name one by number. */
export const PICKUP_KINDS: readonly PickupKind[] = [
  "health",
  "ammo",
  "key",
  "pistol",
  "smg",
  "shotgun",
  "rifle",
  "sniper",
  "rocket",
];

/**
 * Draws a random number from the game's generator.
 *
 * @param state - the game, whose seed moves on
 * @returns a number in [0, 1)
 */
export function roll(state: GameState): number {
  state.seed = nextSeed(state.seed);
  return unitOf(state.seed);
}

/**
 * Reports an event, reusing the pool's objects.
 *
 * @param state - the game
 * @param type - what happened
 * @param x - where
 * @param z - where
 * @returns the event, to fill in further
 */
export function emit(
  state: GameState,
  type: EventType,
  x: number,
  z: number,
): GameEvent {
  // A full pool overwrites its last event rather than allocating.
  const at = Math.min(state.eventCount, state.events.length - 1);
  state.eventCount = at + 1;
  const event = state.events[at];
  event.type = type;
  event.x = x;
  event.z = z;
  event.toX = x;
  event.toZ = z;
  event.who = PLAYER;
  event.weapon = "pistol";
  event.hit = 0;
  event.first = true;
  return event;
}

/**
 * Fires one shot of bullets from a point in a direction.
 *
 * @param state - the game
 * @param shooter - -1 for the player, else the enemy's index
 * @param ox - the muzzle
 * @param oz - the muzzle
 * @param yaw - the aim, radians
 * @param weapon - what is fired
 * @param wobble - factor on the weapon's spread
 * @returns whether any bullet hit an actor
 */
export function fireBullets(
  state: GameState,
  shooter: number,
  ox: number,
  oz: number,
  yaw: number,
  weapon: WeaponId,
  wobble: number,
): boolean {
  const spec = WEAPONS[weapon];
  let anyHit = false;
  for (let p = 0; p < spec.pellets; p++) {
    const angle = yaw + (roll(state) * 2 - 1) * spec.spread * wobble;
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    let best = castRay(state.colliders, ox, oz, dx, dz, spec.range, true);
    let hit = best < spec.range ? 1 : 0;
    let target: Enemy | null = null;
    let hitsPlayer = false;
    let barrel = -1;
    if (shooter === PLAYER) {
      for (const enemy of state.enemies) {
        if (enemy.mind !== "dead") {
          const d = rayCircle(ox, oz, dx, dz, enemy.x, enemy.z, ACTOR_RADIUS);
          if (d < best) {
            best = d;
            target = enemy;
            hit = 2;
          }
        }
      }
    } else if (state.player.hp > 0) {
      const p2 = state.player;
      const d = rayCircle(ox, oz, dx, dz, p2.x, p2.z, ACTOR_RADIUS);
      if (d < best) {
        best = d;
        hitsPlayer = true;
        hit = 2;
      }
    }
    for (let b = 0; b < state.barrels.length; b++) {
      const it = state.barrels[b];
      if (!it.burst) {
        const d = rayCircle(ox, oz, dx, dz, it.x, it.z, BARREL_RADIUS);
        if (d < best) {
          best = d;
          barrel = b;
          target = null;
          hitsPlayer = false;
          hit = 3;
        }
      }
    }
    const event = emit(state, "shot", ox, oz);
    event.toX = ox + dx * best;
    event.toZ = oz + dz * best;
    event.who = shooter;
    event.weapon = weapon;
    event.hit = hit;
    // Only the first pellet of a spread makes the shot's sound.
    event.first = p === 0;
    if (target !== null) {
      damageEnemy(state, target, spec.damage, ox, oz);
      anyHit = true;
    } else if (hitsPlayer) {
      damagePlayer(state, spec.damage * ENEMY_DAMAGE[state.difficulty]);
    } else if (barrel >= 0) {
      damageBarrel(state, barrel, spec.damage);
    }
  }
  return anyHit;
}

/**
 * Sends a rocket on its way.
 *
 * @param state - the game
 * @param shooter - -1 for the player, else the enemy's index
 * @param ox - the muzzle
 * @param oz - the muzzle
 * @param yaw - the aim, radians
 * @param wobble - factor on the weapon's spread
 */
export function launchRocket(
  state: GameState,
  shooter: number,
  ox: number,
  oz: number,
  yaw: number,
  wobble: number,
): void {
  const spec = WEAPONS.rocket;
  const angle = yaw + (roll(state) * 2 - 1) * spec.spread * wobble;
  const rocket = state.rockets.find((r) => !r.active);
  if (rocket !== undefined) {
    rocket.active = true;
    rocket.x = ox;
    rocket.z = oz;
    rocket.dx = Math.sin(angle);
    rocket.dz = Math.cos(angle);
    rocket.life = ROCKET_LIFE;
    rocket.owner = shooter;
  }
  const event = emit(state, "shot", ox, oz);
  event.who = shooter;
  event.weapon = "rocket";
}

/**
 * Moves every rocket on and bursts those that touch something.
 *
 * @param state - the game
 * @param dt - seconds
 */
export function stepRockets(state: GameState, dt: number): void {
  const speed = WEAPONS.rocket.speed;
  for (const r of state.rockets) {
    if (r.active) {
      const travel = speed * dt;
      let best = castRay(state.colliders, r.x, r.z, r.dx, r.dz, travel, true);
      let burst = best < travel;
      for (const enemy of state.enemies) {
        if (enemy.mind !== "dead" && enemy.index !== r.owner) {
          const d = rayCircle(
            r.x,
            r.z,
            r.dx,
            r.dz,
            enemy.x,
            enemy.z,
            ACTOR_RADIUS,
          );
          if (d < best && r.owner === PLAYER) {
            best = d;
            burst = true;
          }
        }
      }
      if (r.owner !== PLAYER && state.player.hp > 0) {
        const p = state.player;
        const d = rayCircle(r.x, r.z, r.dx, r.dz, p.x, p.z, ACTOR_RADIUS);
        if (d < best) {
          best = d;
          burst = true;
        }
      }
      for (const barrel of state.barrels) {
        if (!barrel.burst) {
          const d = rayCircle(
            r.x,
            r.z,
            r.dx,
            r.dz,
            barrel.x,
            barrel.z,
            BARREL_RADIUS,
          );
          if (d < best) {
            best = d;
            burst = true;
          }
        }
      }
      r.x += r.dx * Math.min(best, travel);
      r.z += r.dz * Math.min(best, travel);
      r.life -= dt;
      if (burst || r.life <= 0) {
        r.active = false;
        // Burst a hair short of the wall, so the blast is not inside it.
        explode(
          state,
          r.x - r.dx * 0.3,
          r.z - r.dz * 0.3,
          WEAPONS.rocket.blast,
          WEAPONS.rocket.damage,
          r.owner,
        );
      }
    }
  }
}

/**
 * Lets lit barrels burn down and go up.
 *
 * @param state - the game
 * @param dt - seconds
 */
export function stepBarrels(state: GameState, dt: number): void {
  for (let b = 0; b < state.barrels.length; b++) {
    const barrel = state.barrels[b];
    if (!barrel.burst && barrel.fuse >= 0) {
      barrel.fuse -= dt;
      if (barrel.fuse < 0) {
        burstBarrel(state, b);
      }
    }
  }
}

/**
 * A blast: hurts everyone near who is not behind cover, and lights barrels.
 *
 * @param state - the game
 * @param x - its middle
 * @param z - its middle
 * @param radius - how far it reaches
 * @param damage - what it does at its middle
 * @param owner - who set it off: -1 player, -2 a barrel, else an enemy
 */
export function explode(
  state: GameState,
  x: number,
  z: number,
  radius: number,
  damage: number,
  owner: number,
): void {
  const event = emit(state, "explosion", x, z);
  event.toX = radius;
  event.who = owner;
  for (const enemy of state.enemies) {
    const share = blastShare(state, x, z, enemy.x, enemy.z, radius);
    if (enemy.mind !== "dead" && share > 0) {
      damageEnemy(state, enemy, damage * share, x, z);
    }
  }
  const p = state.player;
  const share = blastShare(state, x, z, p.x, p.z, radius);
  if (p.hp > 0 && share > 0) {
    let factor = ENEMY_DAMAGE[state.difficulty];
    if (owner === PLAYER) {
      factor = SELF_BLAST;
    } else if (owner === BARREL_OWNER) {
      factor = BARREL_TO_PLAYER;
    }
    damagePlayer(state, damage * share * factor);
  }
  for (const barrel of state.barrels) {
    const d = Math.hypot(barrel.x - x, barrel.z - z);
    if (!barrel.burst && barrel.fuse < 0 && d < radius) {
      barrel.fuse = BARREL_FUSE;
    }
  }
}

/**
 * Hurts an enemy, and fells it when its health is gone.
 *
 * @param state - the game
 * @param enemy - who is hit
 * @param amount - how much
 * @param fromX - where the hit came from
 * @param fromZ - where the hit came from
 */
export function damageEnemy(
  state: GameState,
  enemy: Enemy,
  amount: number,
  fromX: number,
  fromZ: number,
): void {
  enemy.hp -= amount;
  enemy.stagger = STAGGER;
  const event = emit(
    state,
    enemy.hp <= 0 ? "enemyDown" : "enemyHit",
    enemy.x,
    enemy.z,
  );
  event.who = enemy.index;
  if (enemy.hp <= 0) {
    fell(state, enemy);
  } else {
    // Being hit is the loudest way to learn where the player is.
    enemy.last.x = fromX;
    enemy.last.z = fromZ;
    if (enemy.mind === "patrol" || enemy.mind === "search") {
      enemy.mind = "fight";
      enemy.spotted = Math.max(enemy.spotted, 0);
    }
    if (
      enemy.coverRest <= 0 &&
      (enemy.hp < enemy.maxHp * COVER_BELOW || roll(state) < COVER_CHANCE)
    ) {
      enemy.wantsCover = true;
    }
  }
}

/**
 * Hurts the player.
 *
 * @param state - the game
 * @param amount - how much
 */
export function damagePlayer(state: GameState, amount: number): void {
  const p = state.player;
  p.hp = Math.max(0, p.hp - amount);
  p.sinceHurt = 0;
  p.stagger = STAGGER;
  const event = emit(state, "hurt", p.x, p.z);
  event.toX = amount;
}

/**
 * Adds a pickup where something fell, in a free slot of the pool.
 *
 * @param state - the game
 * @param kind - what it is
 * @param x - where
 * @param z - where
 */
export function dropPickup(
  state: GameState,
  kind: PickupKind,
  x: number,
  z: number,
): void {
  const slot = state.pickups.find((p) => !p.active);
  if (slot !== undefined) {
    slot.kind = kind;
    slot.x = x;
    slot.z = z;
    slot.active = true;
  }
}

/** How much of a blast reaches a point: 0 outside it or behind cover. */
function blastShare(
  state: GameState,
  x: number,
  z: number,
  tx: number,
  tz: number,
  radius: number,
): number {
  const d = Math.hypot(tx - x, tz - z);
  let share = 0;
  if (d < radius + ACTOR_RADIUS && clearLine(state.colliders, x, z, tx, tz)) {
    share = 1 - (1 - BLAST_EDGE) * Math.min(1, d / radius);
  }
  return share;
}

/** A barrel takes a bullet. */
function damageBarrel(state: GameState, index: number, amount: number): void {
  const barrel = state.barrels[index];
  barrel.hp -= amount;
  if (barrel.hp <= 0) {
    burstBarrel(state, index);
  }
}

/** A barrel goes up. */
function burstBarrel(state: GameState, index: number): void {
  const barrel = state.barrels[index];
  if (!barrel.burst) {
    barrel.burst = true;
    barrel.collider.active = false;
    explode(
      state,
      barrel.x,
      barrel.z,
      BARREL_BLAST,
      BARREL_DAMAGE,
      BARREL_OWNER,
    );
  }
}

/** An enemy falls: the key and maybe ammo drop, and its comrades hear it. */
function fell(state: GameState, enemy: Enemy): void {
  enemy.mind = "dead";
  enemy.hp = 0;
  enemy.deadFor = 0;
  enemy.moving = false;
  state.kills++;
  if (enemy.carriesKey) {
    enemy.carriesKey = false;
    dropPickup(state, "key", enemy.x, enemy.z);
    emit(state, "keyDrop", enemy.x, enemy.z);
  } else if (roll(state) < DIFFICULTY[state.difficulty].drop) {
    dropPickup(state, "ammo", enemy.x + 0.6, enemy.z);
  }
  for (const other of state.enemies) {
    const near = Math.hypot(other.x - enemy.x, other.z - enemy.z) < HEAR_FALL;
    if (other.mind === "patrol" && near) {
      other.mind = "search";
      other.last.x = state.player.x;
      other.last.z = state.player.z;
      other.lostFor = 0;
    }
  }
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
