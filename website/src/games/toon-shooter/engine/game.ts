/**
 * One mission of ToonShooter: setting it up and running it step by step.
 *
 * @module
 * @remarks
 * {@link createGame} lays out a mission; {@link stepGame} moves it on by a
 * fraction of a second with the input of that moment. The step changes the
 * state in place and reports what happened as events (shots, hits, blasts,
 * pickups) for the view and the sound to pick up; nothing else leaves it.
 * Given the same seed and the same input, a mission plays out the same.
 */
import { hearShot, stepEnemies } from "./ai";
import { castRay, pushOut, rayCircle } from "./collision";
import {
  ACTOR_RADIUS,
  BARREL_HP,
  BARREL_RADIUS,
  HEALTH_KIT,
  PICKUP_KINDS,
  PLAYER,
  PLAYER_HP,
  emit,
  fireBullets,
  launchRocket,
  stepBarrels,
  stepRockets,
} from "./combat";
import { DIFFICULTY, ENEMIES } from "./enemies";
import { LEVELS, missionProps } from "./levels";
import { colliderOf } from "./props";
import { REGEN_CAP, WEAPONS, WEAPON_IDS } from "./weapons";
import type {
  Collider,
  Difficulty,
  Enemy,
  GameEvent,
  GameState,
  InputFrame,
  Pickup,
  Player,
  Pose,
  Rocket,
  WeaponId,
  WeaponLoad,
} from "./types";

/* eslint-disable @typescript-eslint/no-magic-numbers -- speeds, sizes and
   times of the soldier, tuned by playing */

/** Walking speed, metres per second. */
const WALK = 5;

/** Sprinting speed. */
const SPRINT = 8.2;

/** Share of the speed left when walking backwards. */
const BACKWARDS = 0.7;

/** Upward speed at the start of a jump. */
const JUMP = 6.2;

/** Gravity on a jump. */
const GRAVITY = 18;

/** How far beside the soldier the camera looks over the shoulder. */
export const SHOULDER = 0.75;

/** How far ahead of the body the barrel is. */
const MUZZLE = 0.65;

/** How close one has to come to pick something up. */
const PICKUP_REACH = 1.3;

/** How close to the gate the key opens it. */
const GATE_REACH = 5;

/** How far past the gate counts as out. */
const OUT_PAST = 1.6;

/** Half the width of the gate. */
const GATE_HALF = 2.4;

/** Most events one step may report. */
const EVENT_POOL = 96;

/** Most rockets in flight at once. */
const ROCKET_POOL = 12;

/** Spare pickup slots for what fallen enemies leave. */
const SPARE_PICKUPS = 4;

/** Seconds a weapon switch takes before it can fire. */
const SWITCH_TIME = 0.3;

/** Seconds a shot keeps the soldier in the aiming pose. */
const AIM_HOLD = 0.6;

/** How far a shot is heard. */
const SHOT_HEARD = 30;

/** Quiet seconds before the soldier starts to heal by himself. */
const REGEN_AFTER = 5;

/** How fast he heals then, health per second. */
const REGEN_RATE = 4;

/** The longest step taken in one go; longer ones are cut up. */
const MAX_STEP = 1 / 30;

/**
 * Lays out a mission.
 *
 * @param levelIndex - which mission, from 0
 * @param difficulty - how hard
 * @param seed - turns the random numbers; the same seed plays the same
 * @returns the fresh game
 */
export function createGame(
  levelIndex: number,
  difficulty: Difficulty,
  seed = 1,
): GameState {
  const level = LEVELS[levelIndex];
  const props = missionProps(level);
  const colliders: Collider[] = [];
  for (const prop of props) {
    const collider = colliderOf(prop);
    if (collider !== null) {
      colliders.push(collider);
    }
  }
  const gate: Collider = {
    shape: "box",
    x: level.exit.x,
    z: level.exit.z,
    hx: GATE_HALF,
    hz: 0.4,
    cos: 1,
    sin: 0,
    blocksShots: true,
    active: true,
  };
  colliders.push(gate);
  const barrels = level.barrels.map((at) => {
    const collider: Collider = {
      shape: "circle",
      x: at.x,
      z: at.z,
      hx: BARREL_RADIUS,
      hz: BARREL_RADIUS,
      cos: 1,
      sin: 0,
      // Bullets hit the barrel itself, not its collider.
      blocksShots: false,
      active: true,
    };
    colliders.push(collider);
    return {
      x: at.x,
      z: at.z,
      hp: BARREL_HP,
      burst: false,
      fuse: -1,
      collider,
    };
  });
  const pickups: Pickup[] = level.pickups.map((p) => ({
    kind: p.kind,
    x: p.x,
    z: p.z,
    active: true,
  }));
  for (let i = 0; i < level.enemies.length + SPARE_PICKUPS; i++) {
    pickups.push({ kind: "ammo", x: 0, z: 0, active: false });
  }
  const events: GameEvent[] = [];
  for (let i = 0; i < EVENT_POOL; i++) {
    events.push({
      type: "shot",
      x: 0,
      z: 0,
      toX: 0,
      toZ: 0,
      who: PLAYER,
      weapon: "pistol",
      hit: 0,
      first: true,
    });
  }
  const rockets: Rocket[] = [];
  for (let i = 0; i < ROCKET_POOL; i++) {
    rockets.push({
      active: false,
      x: 0,
      z: 0,
      y: 0,
      dx: 0,
      dz: 1,
      life: 0,
      owner: PLAYER,
    });
  }
  return {
    level,
    levelIndex,
    difficulty,
    seed,
    phase: "playing",
    time: 0,
    player: createPlayer(level.start.x, level.start.z, level.loadout),
    enemies: level.enemies.map((placed, index) =>
      createEnemy(placed, index, difficulty),
    ),
    props,
    colliders,
    gate,
    gateOpen: false,
    gateOpenFor: 0,
    rockets,
    barrels,
    pickups,
    events,
    eventCount: 0,
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    overFor: 0,
  };
}

/**
 * Moves the mission on.
 *
 * @param state - the game, changed in place
 * @param input - what the player does right now
 * @param dt - seconds since the last step
 */
export function stepGame(
  state: GameState,
  input: InputFrame,
  dt: number,
): void {
  state.eventCount = 0;
  let left = dt;
  while (left > 0) {
    const part = Math.min(left, MAX_STEP);
    stepOnce(state, input, part);
    left -= part;
    // The one-shot wishes only count for the first part.
    input.select = null;
    input.cycle = 0;
    input.swap = false;
    input.reload = false;
    input.jump = false;
  }
}

/**
 * How many enemies are still standing.
 *
 * @param state - the game
 * @returns their number
 */
export function enemiesLeft(state: GameState): number {
  let count = 0;
  for (const enemy of state.enemies) {
    if (enemy.mind !== "dead") {
      count++;
    }
  }
  return count;
}

/**
 * How far the camera's line reaches before it meets something.
 *
 * @param state - the game
 * @param yaw - where the camera looks
 * @returns the distance along the line from beside the soldier's shoulder
 * @remarks
 * The camera looks over the right shoulder, so its line runs beside the
 * soldier. Aiming the barrel at the point that line hits is what makes the
 * crosshair honest; the view draws the crosshair at the same point.
 */
export function aimReach(state: GameState, yaw: number): number {
  const p = state.player;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const ox = p.x - fz * SHOULDER;
  const oz = p.z + fx * SHOULDER;
  let best = castRay(
    state.colliders,
    ox,
    oz,
    fx,
    fz,
    WEAPONS[p.weapon].range,
    true,
  );
  for (const enemy of state.enemies) {
    if (enemy.mind !== "dead") {
      best = Math.min(
        best,
        rayCircle(ox, oz, fx, fz, enemy.x, enemy.z, ACTOR_RADIUS),
      );
    }
  }
  for (const barrel of state.barrels) {
    if (!barrel.burst) {
      best = Math.min(
        best,
        rayCircle(ox, oz, fx, fz, barrel.x, barrel.z, BARREL_RADIUS),
      );
    }
  }
  return best;
}

/**
 * Where the soldier's shot goes: at the point the camera's line meets.
 *
 * @param state - the game
 * @param yaw - where the camera looks
 * @returns the aim, radians, from the muzzle
 */
export function aimFrom(state: GameState, yaw: number): number {
  const p = state.player;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const best = aimReach(state, yaw);
  let result = yaw;
  // Very near points would swing the barrel sideways; aim straight then.
  if (best > 2) {
    const tx = p.x - fz * SHOULDER + fx * best;
    const tz = p.z + fx * SHOULDER + fz * best;
    result = Math.atan2(tx - (p.x + fx * MUZZLE), tz - (p.z + fz * MUZZLE));
  }
  return result;
}

/** One part of a step. */
function stepOnce(state: GameState, input: InputFrame, dt: number): void {
  if (state.phase === "playing") {
    state.time += dt;
    stepPlayer(state, input, dt);
    stepEnemies(state, dt);
    stepRockets(state, dt);
    stepBarrels(state, dt);
    collect(state);
    checkGate(state);
    if (state.player.hp <= 0) {
      state.phase = "lost";
      state.player.pose = "dead";
      emit(state, "lost", state.player.x, state.player.z);
    }
  } else {
    state.overFor += dt;
    if (state.phase === "lost") {
      state.player.deadFor += dt;
    }
    for (const enemy of state.enemies) {
      if (enemy.mind === "dead") {
        enemy.deadFor += dt;
      } else {
        enemy.moving = false;
        enemy.pose = state.phase === "lost" ? "cheer" : "idle";
      }
    }
  }
  if (state.gateOpen) {
    state.gateOpenFor += dt;
  }
}

/** The soldier's step: weapons, moving, jumping and shooting. */
function stepPlayer(state: GameState, input: InputFrame, dt: number): void {
  const p = state.player;
  p.cooldown -= dt;
  p.sinceShot += dt;
  p.sinceHurt += dt;
  p.stagger = Math.max(0, p.stagger - dt);
  p.yaw = input.yaw;
  const cap = REGEN_CAP[state.difficulty];
  if (p.sinceHurt > REGEN_AFTER && p.hp < cap) {
    p.hp = Math.min(cap, p.hp + REGEN_RATE * dt);
  }
  switchWeapon(state, input);
  reload(state, input, dt);

  const fx = Math.sin(p.yaw);
  const fz = Math.cos(p.yaw);
  let wx = -fz * input.moveX + fx * input.moveZ;
  let wz = fx * input.moveX + fz * input.moveZ;
  const amount = Math.hypot(wx, wz);
  if (amount > 1) {
    wx /= amount;
    wz /= amount;
  }
  p.running = input.sprint && input.moveZ > 0 && !input.fire;
  let speed = p.running ? SPRINT : WALK;
  if (input.moveZ < 0) {
    speed *= BACKWARDS;
  }
  p.moving = amount > 0.1;
  p.x += wx * speed * dt;
  p.z += wz * speed * dt;
  pushOut(state.colliders, p, ACTOR_RADIUS);
  const level = state.level;
  p.x = Math.max(-level.halfWidth, Math.min(level.halfWidth, p.x));
  p.z = Math.max(0.5, Math.min(level.length - 0.5, p.z));

  if (input.jump && p.hop === 0) {
    p.hopSpeed = JUMP;
  }
  if (p.hop > 0 || p.hopSpeed > 0) {
    p.hop += p.hopSpeed * dt;
    p.hopSpeed -= GRAVITY * dt;
    if (p.hop <= 0) {
      p.hop = 0;
      p.hopSpeed = 0;
    }
  }

  pullTrigger(state, input);
  p.triggerWas = input.fire;
  p.pose = playerPose(p);
}

/** Switches weapon by number, by stepping, or back to the last one. */
function switchWeapon(state: GameState, input: InputFrame): void {
  const p = state.player;
  let want: WeaponId | null = input.select;
  if (input.swap) {
    want = p.previous;
  }
  if (input.cycle !== 0) {
    const at = WEAPON_IDS.indexOf(p.weapon);
    for (let i = 1; i < WEAPON_IDS.length && want === null; i++) {
      const next =
        WEAPON_IDS[
          (at + i * input.cycle + WEAPON_IDS.length) % WEAPON_IDS.length
        ];
      if (p.loads[next].owned) {
        want = next;
      }
    }
  }
  if (want !== null && want !== p.weapon && p.loads[want].owned) {
    p.previous = p.weapon;
    p.weapon = want;
    p.reloading = 0;
    p.cooldown = SWITCH_TIME;
    const event = emit(state, "switch", p.x, p.z);
    event.weapon = want;
  }
}

/** Starts and finishes reloading. */
function reload(state: GameState, input: InputFrame, dt: number): void {
  const p = state.player;
  const load = p.loads[p.weapon];
  const spec = WEAPONS[p.weapon];
  if (p.reloading > 0) {
    p.reloading -= dt;
    if (p.reloading <= 0) {
      p.reloading = 0;
      const moved = Math.min(spec.magazine - load.mag, load.reserve);
      load.mag += moved;
      load.reserve -= moved;
    }
  } else if (
    (input.reload || load.mag === 0) &&
    load.mag < spec.magazine &&
    load.reserve > 0
  ) {
    p.reloading = spec.reload;
    const event = emit(state, "reload", p.x, p.z);
    event.weapon = p.weapon;
  }
}

/** Fires when the trigger asks for it and the weapon is ready. */
function pullTrigger(state: GameState, input: InputFrame): void {
  const p = state.player;
  const spec = WEAPONS[p.weapon];
  const load = p.loads[p.weapon];
  const wants = input.fire && (spec.automatic || !p.triggerWas);
  if (wants && p.cooldown <= 0 && p.reloading <= 0) {
    if (load.mag > 0) {
      load.mag--;
      p.cooldown = spec.interval;
      p.sinceShot = 0;
      state.shotsFired++;
      hearShot(state, SHOT_HEARD);
      const aim = aimFrom(state, p.yaw);
      const mx = p.x + Math.sin(aim) * MUZZLE;
      const mz = p.z + Math.cos(aim) * MUZZLE;
      // Running and jumping shake the aim.
      const wobble = 1 + (p.moving ? 0.6 : 0) + (p.hop > 0 ? 1.5 : 0);
      if (p.weapon === "rocket") {
        launchRocket(state, PLAYER, mx, mz, aim, wobble);
      } else if (fireBullets(state, PLAYER, mx, mz, aim, p.weapon, wobble)) {
        state.shotsHit++;
      }
    } else if (load.reserve === 0) {
      p.cooldown = SWITCH_TIME;
      emit(state, "empty", p.x, p.z);
    }
  }
}

/** Picks up whatever the soldier walks over. */
function collect(state: GameState): void {
  const p = state.player;
  for (const item of state.pickups) {
    if (item.active && Math.hypot(item.x - p.x, item.z - p.z) < PICKUP_REACH) {
      let taken = true;
      switch (item.kind) {
        case "health":
          taken = p.hp < PLAYER_HP;
          p.hp = Math.min(PLAYER_HP, p.hp + (taken ? HEALTH_KIT : 0));
          break;
        case "ammo":
          taken = fillAmmo(p);
          break;
        case "key":
          p.hasKey = true;
          break;
        default:
          taken = takeWeapon(p, item.kind);
          break;
      }
      if (taken) {
        item.active = false;
        const event = emit(state, "pickup", item.x, item.z);
        event.who = PICKUP_KINDS.indexOf(item.kind);
      }
    }
  }
}

/** An ammo box: rounds for every weapon owned. Whether any were taken. */
function fillAmmo(p: Player): boolean {
  let taken = false;
  for (const id of WEAPON_IDS) {
    const load = p.loads[id];
    const room = WEAPONS[id].reserveMax - load.reserve;
    if (load.owned && room > 0) {
      load.reserve += Math.min(room, WEAPONS[id].boxRounds);
      taken = true;
    }
  }
  return taken;
}

/** A weapon lying around: owned from now, or its rounds when owned already. */
function takeWeapon(p: Player, id: WeaponId): boolean {
  const load = p.loads[id];
  const spec = WEAPONS[id];
  const room = spec.reserveMax - load.reserve;
  const taken = !load.owned || room > 0;
  if (!load.owned) {
    load.owned = true;
    load.mag = spec.magazine;
    load.reserve = spec.pickupRounds;
    // A new weapon is taken in hand straight away.
    p.previous = p.weapon;
    p.weapon = id;
    p.reloading = 0;
  } else {
    load.reserve += Math.min(room, spec.pickupRounds);
  }
  return taken;
}

/** Opens the gate for the key, and ends the mission once through it. */
function checkGate(state: GameState): void {
  const p = state.player;
  const exit = state.level.exit;
  if (
    !state.gateOpen &&
    p.hasKey &&
    Math.hypot(exit.x - p.x, exit.z - p.z) < GATE_REACH
  ) {
    state.gateOpen = true;
    state.gate.active = false;
    emit(state, "gateOpen", exit.x, exit.z);
  }
  if (state.gateOpen && p.z > exit.z + OUT_PAST) {
    state.phase = "won";
    p.pose = "cheer";
    p.moving = false;
    emit(state, "won", p.x, p.z);
  }
}

/** The soldier's animation. */
function playerPose(p: Player): Pose {
  let pose: Pose = "idle";
  if (p.hop > 0) {
    pose = "jump";
  } else if (p.stagger > 0 && !p.moving) {
    pose = "hit";
  } else if (p.moving && p.running) {
    pose = "run";
  } else if (p.moving) {
    pose = p.sinceShot < AIM_HOLD ? "walkShoot" : "walk";
  } else if (p.sinceShot < AIM_HOLD) {
    pose = "aim";
  }
  return pose;
}

/** A fresh soldier with the pistol and the mission's loadout. */
function createPlayer(
  x: number,
  z: number,
  loadout: readonly WeaponId[],
): Player {
  const loads = {} as Record<WeaponId, WeaponLoad>;
  for (const id of WEAPON_IDS) {
    const spec = WEAPONS[id];
    const owned = id === "pistol" || loadout.includes(id);
    loads[id] = {
      owned,
      mag: owned ? spec.magazine : 0,
      reserve: owned ? spec.pickupRounds * 2 : 0,
    };
  }
  return {
    x,
    z,
    hop: 0,
    hopSpeed: 0,
    yaw: 0,
    hp: PLAYER_HP,
    weapon: loadout[0] ?? "pistol",
    previous: "pistol",
    loads,
    cooldown: 0,
    reloading: 0,
    triggerWas: false,
    sinceShot: 10,
    sinceHurt: 10,
    stagger: 0,
    hasKey: false,
    moving: false,
    running: false,
    pose: "idle",
    deadFor: 0,
  };
}

/** One enemy as the level places it, made as strong as the difficulty says. */
function createEnemy(
  placed: (typeof LEVELS)[number]["enemies"][number],
  index: number,
  difficulty: Difficulty,
): Enemy {
  const spec = ENEMIES[placed.kind];
  const hp = Math.round(spec.hp * DIFFICULTY[difficulty].hp);
  const first = placed.patrol[1] ?? placed.patrol[0];
  return {
    index,
    kind: placed.kind,
    look: spec.look,
    weapon: spec.weapon,
    x: placed.x,
    z: placed.z,
    yaw: Math.atan2(first.x - placed.x, first.z - placed.z),
    hp,
    maxHp: hp,
    mind: "patrol",
    patrol: placed.patrol,
    patrolAt: 1 % placed.patrol.length,
    wait: index * 0.4,
    last: { x: placed.x, z: placed.z },
    sees: false,
    spotted: 0,
    lostFor: 0,
    cooldown: 0,
    burst: spec.burst,
    mag: WEAPONS[spec.weapon].magazine,
    reloading: 0,
    cover: { x: placed.x, z: placed.z },
    coverRest: 0,
    strafe: index % 2 === 0 ? 1 : -1,
    strafeFor: 0,
    detour: 0,
    detourFor: 0,
    stuck: 0,
    stagger: 0,
    wantsCover: false,
    calledOut: false,
    sinceShot: 10,
    moving: false,
    running: false,
    pose: "idle",
    carriesKey: placed.carriesKey,
    deadFor: 0,
  };
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
