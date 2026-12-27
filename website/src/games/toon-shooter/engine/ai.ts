/**
 * What the enemies do: patrol, notice, call for help, fight from their
 * favourite distance, duck behind cover when it hurts, and search where the
 * player was last seen.
 *
 * @module
 * @remarks
 * Every enemy is a small state machine ({@link Mind}). Seeing needs a free
 * line, a short enough distance and - until it is alarmed - the player in
 * front of it. Walking has no path finding: an enemy heads straight for where
 * it wants to be, slides along what it bumps into, and when it makes no
 * headway it turns off to one side for a moment. On strips of open ground
 * between props that is enough, and it never gets stuck for long.
 */
import { clearLine, pushOut } from "./collision";
import { ACTOR_RADIUS, emit, fireBullets, launchRocket, roll } from "./combat";
import { DIFFICULTY, ENEMIES } from "./enemies";
import { WEAPONS } from "./weapons";
import type { Enemy, GameState } from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- distances, angles,
   times and rates of the enemies' behaviour, tuned by playing */

/** How far to either side an unalarmed enemy sees, radians from ahead. */
const VIEW_CONE = 1.2;

/** Within this distance an enemy notices the player from any side. */
const FEEL_RANGE = 6;

/** How much farther an alarmed enemy sees: it is looking out for you. */
const ALERT_SIGHT = 1.6;

/** How fast an enemy turns, radians per second. */
const TURN_RATE = 5;

/** How close to a point counts as there. */
const ARRIVED = 0.7;

/** How far an alarmed enemy's call reaches. */
const CALL_RANGE = 15;

/** How long an enemy keeps fighting without seeing anything. */
const LOSE_AFTER = 1.5;

/** How long it searches before it goes back to its round. */
const GIVE_UP = 9;

/** How long it stays down in cover, seconds, before it comes out again. */
const COVER_STAY = 2.2;

/** Rest after leaving cover, before it may take cover again. */
const COVER_REST = 7;

/** How far it runs for cover at most. */
const COVER_REACH = 14;

/** Gap between a cover and the spot behind it. */
const COVER_GAP = 0.9;

/** How far off its aim it may be and still fire, radians. */
const FIRE_CONE = 0.3;

/** Below this headway a step counts as stuck. */
const STUCK_SHARE = 0.3;

/** How long being stuck lasts before it turns off. */
const STUCK_AFTER = 0.35;

/** How long a turn-off lasts. */
const DETOUR_TIME = 0.9;

/** How far it turns off. */
const DETOUR_ANGLE = 1.25;

/** How far the barrel sits from the middle of the body. */
const MUZZLE = 0.6;

/** Gap kept between two enemies. */
const PERSONAL_SPACE = ACTOR_RADIUS * 2.2;

/**
 * Lets every enemy think and move for one step.
 *
 * @param state - the game
 * @param dt - seconds
 */
export function stepEnemies(state: GameState, dt: number): void {
  for (const enemy of state.enemies) {
    if (enemy.mind === "dead") {
      enemy.deadFor += dt;
      enemy.pose = "dead";
    } else {
      think(state, enemy, dt);
    }
  }
  keepApart(state);
}

/** One enemy's step. */
function think(state: GameState, enemy: Enemy, dt: number): void {
  const spec = ENEMIES[enemy.kind];
  const level = DIFFICULTY[state.difficulty];
  const p = state.player;
  enemy.cooldown -= dt;
  enemy.stagger = Math.max(0, enemy.stagger - dt);
  enemy.coverRest -= dt;
  enemy.sinceShot += dt;
  enemy.moving = false;
  enemy.running = false;
  if (enemy.reloading > 0) {
    enemy.reloading -= dt;
    if (enemy.reloading <= 0) {
      enemy.mag = WEAPONS[enemy.weapon].magazine;
    }
  }

  const dx = p.x - enemy.x;
  const dz = p.z - enemy.z;
  const dist = Math.hypot(dx, dz);
  const alarmed = enemy.mind !== "patrol";
  const ahead = Math.abs(angleDiff(Math.atan2(dx, dz), enemy.yaw)) < VIEW_CONE;
  const sees =
    p.hp > 0 &&
    dist < level.sight * (alarmed ? ALERT_SIGHT : 1) &&
    (alarmed || ahead || dist < FEEL_RANGE) &&
    clearLine(state.colliders, enemy.x, enemy.z, p.x, p.z);
  enemy.sees = sees;
  if (sees) {
    enemy.last.x = p.x;
    enemy.last.z = p.z;
    enemy.lostFor = 0;
    enemy.spotted += dt;
    if (enemy.mind === "patrol" || enemy.mind === "search") {
      enemy.mind = "fight";
    }
    if (!enemy.calledOut) {
      enemy.calledOut = true;
      emit(state, "alert", enemy.x, enemy.z).who = enemy.index;
      callOut(state, enemy);
    }
  } else {
    enemy.spotted = Math.max(0, enemy.spotted - dt);
    enemy.lostFor += dt;
  }
  if (enemy.wantsCover) {
    enemy.wantsCover = false;
    if (enemy.coverRest <= 0 && findCover(state, enemy)) {
      enemy.mind = "cover";
      enemy.wait = -1;
    }
  }

  switch (enemy.mind) {
    case "patrol":
      patrol(state, enemy, spec.walk, dt);
      break;
    case "search":
      search(state, enemy, spec.run, dt);
      break;
    case "fight":
      fight(state, enemy, dist, dt);
      break;
    case "cover":
      takeCover(state, enemy, spec.run, dt);
      break;
    default:
      break;
  }
  enemy.pose = poseOf(enemy);
}

/** Walks the round between the patrol points, pausing at each. */
function patrol(
  state: GameState,
  enemy: Enemy,
  speed: number,
  dt: number,
): void {
  const goal = enemy.patrol[enemy.patrolAt];
  if (enemy.wait > 0) {
    enemy.wait -= dt;
  } else if (Math.hypot(goal.x - enemy.x, goal.z - enemy.z) < ARRIVED) {
    enemy.wait = 1.5 + roll(state) * 2;
    enemy.patrolAt = (enemy.patrolAt + 1) % enemy.patrol.length;
  } else {
    walkTo(state, enemy, goal.x, goal.z, speed, dt);
  }
}

/** Runs to where the player was last noticed and looks around there. */
function search(
  state: GameState,
  enemy: Enemy,
  speed: number,
  dt: number,
): void {
  if (enemy.lostFor > GIVE_UP) {
    enemy.mind = "patrol";
    enemy.calledOut = false;
    enemy.wait = 0;
  } else if (
    Math.hypot(enemy.last.x - enemy.x, enemy.last.z - enemy.z) >
    ARRIVED * 2
  ) {
    walkTo(state, enemy, enemy.last.x, enemy.last.z, speed, dt);
    enemy.running = true;
  } else {
    // Looking around, slowly.
    enemy.yaw += dt * 1.2;
  }
}

/** Fights: keeps its favourite distance, sidesteps, fires in bursts. */
function fight(state: GameState, enemy: Enemy, dist: number, dt: number): void {
  const spec = ENEMIES[enemy.kind];
  const p = state.player;
  if (!enemy.sees && enemy.lostFor > LOSE_AFTER) {
    enemy.mind = "search";
  } else if (!enemy.sees) {
    walkTo(state, enemy, enemy.last.x, enemy.last.z, spec.run, dt);
    enemy.running = true;
  } else {
    const aim = Math.atan2(p.x - enemy.x, p.z - enemy.z);
    turnTowards(enemy, aim, dt);
    enemy.strafeFor -= dt;
    if (enemy.strafeFor <= 0) {
      enemy.strafeFor = 1.2 + roll(state) * 1.8;
      enemy.strafe = roll(state) < 0.5 ? -1 : 1;
    }
    const fx = Math.sin(aim);
    const fz = Math.cos(aim);
    let mx = -fz * enemy.strafe * 0.6;
    let mz = fx * enemy.strafe * 0.6;
    if (dist > spec.range + 3) {
      mx = fx;
      mz = fz;
    } else if (dist < spec.range - 3) {
      mx = -fx * 0.8;
      mz = -fz * 0.8;
    }
    if (enemy.stagger <= 0) {
      move(state, enemy, mx, mz, spec.walk * 1.3, dt);
    }
    shoot(state, enemy, aim);
  }
}

/** Runs behind the chosen cover and stays down a while. */
function takeCover(
  state: GameState,
  enemy: Enemy,
  speed: number,
  dt: number,
): void {
  const far = Math.hypot(enemy.cover.x - enemy.x, enemy.cover.z - enemy.z);
  if (enemy.wait < 0 && far > ARRIVED) {
    walkTo(state, enemy, enemy.cover.x, enemy.cover.z, speed, dt);
    enemy.running = true;
    if (enemy.stuck > 2) {
      enemy.wait = 0;
    }
  } else if (enemy.wait < 0) {
    enemy.wait = COVER_STAY + roll(state) * 1.5;
  } else {
    enemy.wait -= dt;
    turnTowards(
      enemy,
      Math.atan2(enemy.last.x - enemy.x, enemy.last.z - enemy.z),
      dt,
    );
    if (enemy.wait <= 0) {
      enemy.mind = "fight";
      enemy.coverRest = COVER_REST;
      enemy.lostFor = 0;
    }
  }
}

/** Fires when it is ready and facing the player. */
function shoot(state: GameState, enemy: Enemy, aim: number): void {
  const spec = ENEMIES[enemy.kind];
  const level = DIFFICULTY[state.difficulty];
  const weapon = WEAPONS[enemy.weapon];
  const ready =
    enemy.spotted >= spec.reaction * level.reaction &&
    enemy.cooldown <= 0 &&
    enemy.reloading <= 0 &&
    enemy.stagger <= 0 &&
    Math.abs(angleDiff(aim, enemy.yaw)) < FIRE_CONE;
  if (ready) {
    const p = state.player;
    // A moving target is harder to hit.
    const wobble =
      spec.wobble * level.wobble * (p.moving ? 1.5 : 1) + (p.running ? 1 : 0);
    const mx = enemy.x + Math.sin(enemy.yaw) * MUZZLE;
    const mz = enemy.z + Math.cos(enemy.yaw) * MUZZLE;
    if (enemy.weapon === "rocket") {
      launchRocket(state, enemy.index, mx, mz, aim, wobble);
    } else {
      fireBullets(state, enemy.index, mx, mz, aim, enemy.weapon, wobble);
    }
    enemy.sinceShot = 0;
    enemy.mag--;
    enemy.burst--;
    enemy.cooldown = weapon.interval * 1.6;
    if (enemy.burst <= 0) {
      enemy.burst = spec.burst;
      enemy.cooldown = spec.pause * (0.8 + roll(state) * 0.6);
    }
    if (enemy.mag <= 0) {
      enemy.reloading = weapon.reload * 1.2;
    }
  }
}

/**
 * Lets the enemies within earshot hear a shot of the player's.
 *
 * @param state - the game
 * @param reach - how far the shot is heard
 */
export function hearShot(state: GameState, reach: number): void {
  const p = state.player;
  for (const enemy of state.enemies) {
    const near = Math.hypot(enemy.x - p.x, enemy.z - p.z) < reach;
    if (near && (enemy.mind === "patrol" || enemy.mind === "search")) {
      enemy.mind = "search";
      enemy.last.x = p.x;
      enemy.last.z = p.z;
      enemy.lostFor = 0;
    }
  }
}

/** Alarms the comrades within earshot. */
function callOut(state: GameState, enemy: Enemy): void {
  for (const other of state.enemies) {
    const near = Math.hypot(other.x - enemy.x, other.z - enemy.z) < CALL_RANGE;
    if (other !== enemy && near && other.mind === "patrol") {
      other.mind = "search";
      other.last.x = enemy.last.x;
      other.last.z = enemy.last.z;
      other.lostFor = 0;
    }
  }
}

/**
 * Picks the nearest spot hidden from the player behind something solid.
 *
 * @returns whether one was found; it is written into the enemy's cover
 */
function findCover(state: GameState, enemy: Enemy): boolean {
  const p = state.player;
  let best = COVER_REACH;
  let found = false;
  for (const c of state.colliders) {
    if (c.active && c.blocksShots && c !== state.gate) {
      let ux = c.x - p.x;
      let uz = c.z - p.z;
      const len = Math.hypot(ux, uz) || 1;
      ux /= len;
      uz /= len;
      const extent =
        c.shape === "circle"
          ? c.hx
          : Math.abs(ux * c.cos - uz * c.sin) * c.hx +
            Math.abs(ux * c.sin + uz * c.cos) * c.hz;
      const sx = c.x + ux * (extent + COVER_GAP);
      const sz = c.z + uz * (extent + COVER_GAP);
      const d = Math.hypot(sx - enemy.x, sz - enemy.z);
      if (
        d < best &&
        Math.abs(sx) < state.level.halfWidth &&
        !clearLine(state.colliders, p.x, p.z, sx, sz) &&
        !takenByOther(state, enemy, sx, sz)
      ) {
        best = d;
        enemy.cover.x = sx;
        enemy.cover.z = sz;
        found = true;
      }
    }
  }
  return found;
}

/** Whether another enemy already hides at a spot. */
function takenByOther(
  state: GameState,
  enemy: Enemy,
  x: number,
  z: number,
): boolean {
  let taken = false;
  for (const other of state.enemies) {
    if (
      other !== enemy &&
      other.mind === "cover" &&
      Math.hypot(other.cover.x - x, other.cover.z - z) < 1.5
    ) {
      taken = true;
    }
  }
  return taken;
}

/** Heads for a point, facing the way it walks. */
function walkTo(
  state: GameState,
  enemy: Enemy,
  x: number,
  z: number,
  speed: number,
  dt: number,
): void {
  let heading = Math.atan2(x - enemy.x, z - enemy.z);
  if (enemy.detourFor > 0) {
    enemy.detourFor -= dt;
    heading += enemy.detour;
  }
  turnTowards(enemy, heading, dt);
  if (enemy.stagger <= 0) {
    move(state, enemy, Math.sin(heading), Math.cos(heading), speed, dt);
  }
}

/** Moves along a direction, sliding along walls and noticing being stuck. */
function move(
  state: GameState,
  enemy: Enemy,
  dx: number,
  dz: number,
  speed: number,
  dt: number,
): void {
  const wanted = speed * dt * Math.min(1, Math.hypot(dx, dz));
  const fromX = enemy.x;
  const fromZ = enemy.z;
  enemy.x += dx * speed * dt;
  enemy.z += dz * speed * dt;
  pushOut(state.colliders, enemy, ACTOR_RADIUS);
  const level = state.level;
  enemy.x = Math.max(-level.halfWidth, Math.min(level.halfWidth, enemy.x));
  enemy.z = Math.max(0.5, Math.min(level.exit.z - 1.2, enemy.z));
  const made = Math.hypot(enemy.x - fromX, enemy.z - fromZ);
  enemy.moving = wanted > 0;
  if (wanted > 0 && made < wanted * STUCK_SHARE) {
    enemy.stuck += dt;
    if (enemy.stuck > STUCK_AFTER && enemy.detourFor <= 0) {
      enemy.detour = (roll(state) < 0.5 ? -1 : 1) * DETOUR_ANGLE;
      enemy.detourFor = DETOUR_TIME;
    }
  } else {
    enemy.stuck = Math.max(0, enemy.stuck - dt);
  }
}

/** Turns towards an angle at the turning rate. */
function turnTowards(enemy: Enemy, target: number, dt: number): void {
  const diff = angleDiff(target, enemy.yaw);
  const most = TURN_RATE * dt;
  enemy.yaw += Math.max(-most, Math.min(most, diff));
}

/** Keeps enemies from walking into each other and into the player. */
function keepApart(state: GameState): void {
  const list = state.enemies;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.mind !== "dead") {
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (b.mind !== "dead" && d < PERSONAL_SPACE && d > 0) {
          const push = (PERSONAL_SPACE - d) / 2 / d;
          a.x -= dx * push;
          a.z -= dz * push;
          b.x += dx * push;
          b.z += dz * push;
        }
      }
      const p = state.player;
      const dx = a.x - p.x;
      const dz = a.z - p.z;
      const d = Math.hypot(dx, dz);
      if (p.hp > 0 && d < PERSONAL_SPACE && d > 0) {
        a.x = p.x + (dx / d) * PERSONAL_SPACE;
        a.z = p.z + (dz / d) * PERSONAL_SPACE;
      }
    }
  }
}

/** Which animation an enemy shows. */
function poseOf(enemy: Enemy): Enemy["pose"] {
  let pose: Enemy["pose"] = "idle";
  if (enemy.stagger > 0) {
    pose = "hit";
  } else if (enemy.mind === "cover" && enemy.wait >= 0) {
    pose = "duck";
  } else if (enemy.moving && enemy.sinceShot < 0.5) {
    pose = enemy.running ? "runShoot" : "walkShoot";
  } else if (enemy.moving) {
    pose = enemy.running ? "run" : "walk";
  } else if (enemy.mind === "fight") {
    pose = "aim";
  }
  return pose;
}

/**
 * The shortest turn from one angle to another.
 *
 * @param target - where to turn to
 * @param from - where it faces now
 * @returns the signed difference, within half a turn
 */
export function angleDiff(target: number, from: number): number {
  let d = (target - from) % (Math.PI * 2);
  if (d > Math.PI) {
    d -= Math.PI * 2;
  } else if (d < -Math.PI) {
    d += Math.PI * 2;
  }
  return d;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
