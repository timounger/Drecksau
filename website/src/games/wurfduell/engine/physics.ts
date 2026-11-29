/**
 * Flying a throw and pushing a fighter: gravity, air drag, wind, the hit and
 * the knockback, the slide on the platform and the fall.
 *
 * @module
 * @remarks
 * A pure function of the throw and the field, stepped at a fixed rate, so the
 * same throw always lands in the same place and pushes the target exactly as
 * far. The referee uses it to decide what happened; every screen uses it
 * again to draw the flight and the target's slide, step by step, exactly as
 * it was decided - the picture never animates anything the physics did not
 * do.
 *
 * **The projectile** starts at the thrower's hand with a speed set by the
 * power, the fighter's strength and the special. Each step gravity pulls it
 * down and the air brakes it with the square of its speed through the air -
 * which the wind moves - divided by its mass, so a light snowball drifts and a
 * cannonball barely notices. Every step is cut into four sub-steps for the
 * collision test, so even the fastest throw cannot slip through a head.
 *
 * **The hit** pushes the target back with a speed that grows with the
 * projectile's mass and speed, the target's weakness and the special, and
 * shrinks with the target's mass. The target then slides back on the
 * platform, braked by friction (much less on ice), tumbles through the air if
 * the push was hard, and falls as soon as the centre of its body is past the
 * edge.
 */
import {
  MIN_BACK,
  OUT_X,
  OUT_Y,
  PLATFORM_DEPTH,
  PLATFORM_HEIGHT,
  WIND_SPEED_PER_STEP,
  backEdgeX,
  facing,
  frontEdgeX,
  handOf,
  hitboxOf,
  worldX,
  type Hitbox,
} from "./arena";
import type {
  CharacterDef,
  GuardKind,
  HitKind,
  ImpactKind,
  ItemDef,
  SpecialDef,
  ThrowInput,
} from "./types";

/** Simulation steps per second. */
export const STEPS_PER_SECOND = 120;

/** Gravity, m/s². */
export const GRAVITY = 9.81;

/** The gentlest and the strongest throw, before strength and special. */
export const SPEED_MIN = 5;
export const SPEED_MAX = 18;

/** The flattest and the steepest angle a throw may have, in degrees. */
export const ANGLE_MIN = -10;
export const ANGLE_MAX = 85;

/* eslint-disable @typescript-eslint/no-magic-numbers -- the physics tuning:
   times in seconds, speeds in m/s and plain factors */

/** Collision sub-steps per step. */
const SUBSTEPS = 4;

/** The longest a projectile may fly before it is called off. */
const MAX_FLIGHT_STEPS = 9 * STEPS_PER_SECOND;

/** The longest the whole throw, slide and fall included, may take. */
const MAX_TRACE_STEPS = 14 * STEPS_PER_SECOND;

/** Turns momentum per kilogram of target into knockback speed. */
export const KNOCK_SCALE = 21;

/** How much more a fully weakened fighter is pushed: 1 + this at 100 %. */
export const WEAK_GAIN = 1.6;

/** How much more a head hit pushes, and how much more it weakens. */
export const HEAD_KNOCK = 1.25;
export const HEAD_WEAKEN = 1.5;

/** The share of the next push the roots take away. */
export const ROOTS_FACTOR = 0.45;

/** Friction on a platform, as a deceleration in m/s², and on ice. */
export const FRICTION = 5;
export const ICE_FRICTION = 1.8;

/** The impact speed at which a throw weakens fully. */
const FULL_WEAKEN_SPEED = 14;

/** The share of the weakness a slow throw still adds. */
const SLOW_WEAKEN = 0.55;

/** Above this knockback the target is lifted and tumbles. */
const TUMBLE_SPEED = 3.4;
/** How much of the excess knockback lifts the target. */
const TUMBLE_LIFT = 0.45;

/** How far below the platform a fighter is beyond saving. */
const FALL_COMMIT = 0.3;

/** The ninja's hop: how far forward and how fast upwards. */
export const HOP_DISTANCE = 1.2;
const HOP_UP = 2.6;

/** The acrobat's leap: how close the throw must come and how fast she jumps. */
export const LEAP_TRIGGER = 2.6;
const LEAP_UP = 5.9;

/** The inventor's bomb: how far it pushes and how hard. */
export const BLAST_RADIUS = 1.7;
const BLAST_FORCE = 1.3;
const BLAST_DIRECT = 1.15;

/** How strongly a roared-at throw wobbles: degrees and power either way. */
export const WOBBLE_ANGLE = 7;
export const WOBBLE_POWER = 0.12;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** One step's length in seconds. */
const DT = 1 / STEPS_PER_SECOND;

/** One sub-step's length. */
const SUB_DT = DT / SUBSTEPS;

/** Degrees in half a turn. */
const HALF_TURN_DEGREES = 180;

/** A whole, for percentages. */
const PERCENT = 100;

/** Everything one throw depends on. */
export type ThrowSetup = {
  /** The seat throwing. */
  readonly seat: number;
  readonly thrower: CharacterDef;
  readonly target: CharacterDef;
  /** The throw as it leaves the hand. */
  readonly input: ThrowInput;
  /** What is thrown. */
  readonly item: ItemDef;
  /** The special used with it, or null. */
  readonly special: SpecialDef | null;
  /** Wind in steps; positive blows towards the right. */
  readonly wind: number;
  /** Where the thrower stands. */
  readonly throwerBack: number;
  /** Where the target stands, how weak they are and what they armed. */
  readonly targetBack: number;
  readonly targetWeakness: number;
  readonly targetGuard: GuardKind | null;
  /** Whether the target stands on ice. */
  readonly targetIced: boolean;
};

/** A whole throw from release until everything is still again. */
export type ThrowTrace = {
  readonly item: ItemDef;
  /** The projectile's positions, x and y pairs, one step apart from 0. */
  readonly points: readonly number[];
  /** Where and how it came down. */
  readonly end: ImpactKind;
  readonly endStep: number;
  readonly impactX: number;
  readonly impactY: number;
  /** How it hit the target, or null. */
  readonly hit: HitKind | null;
  /** Weakness points added. */
  readonly weaken: number;
  /** Knockback speed, m/s. */
  readonly knock: number;
  /** The target's feet, x and y pairs, one step apart from 0. */
  readonly target: readonly number[];
  /** Whether the target fell, and from which step it was beyond saving. */
  readonly fell: boolean;
  readonly fellStep: number | null;
  /** The defence that went off, and when. */
  readonly dodge: GuardKind | null;
  readonly dodgeStep: number | null;
  /** Where the target stands afterwards. */
  readonly finalBack: number;
  /** The step everything has come to rest. */
  readonly steps: number;
};

/** The projectile while simulating. */
type Projectile = { x: number; y: number; vx: number; vy: number };

/** The target while simulating, in its own platform's terms. */
type Body = {
  back: number;
  /** Feet above the platform top (negative while falling). */
  lift: number;
  /** Speed backwards, away from the front edge. */
  vb: number;
  vy: number;
};

/**
 * Flies one throw to the end, with the target's reaction.
 *
 * @param setup - the throw and the field
 * @returns the paths of the projectile and the target, and what happened
 */
export function traceThrow(setup: ThrowSetup): ThrowTrace {
  const targetSeat = 1 - setup.seat;
  const gravity = GRAVITY * (setup.special?.gravityFactor ?? 1);
  const air = setup.special?.noWind === true ? 0 : windAir(setup.wind);
  const p = launch(setup);
  const body: Body = { back: setup.targetBack, lift: 0, vb: 0, vy: 0 };
  const points: number[] = [p.x, p.y];
  const target: number[] = [];
  let end: ImpactKind | null = null;
  let endStep = 0;
  let impactX = p.x;
  let impactY = p.y;
  let hit: HitKind | null = null;
  let weaken = 0;
  let knock = 0;
  let fellStep: number | null = null;
  let dodge: GuardKind | null = null;
  let dodgeStep: number | null = null;
  let leapt = false;

  if (setup.targetGuard === "hop") {
    const distance = Math.max(0, Math.min(HOP_DISTANCE, body.back - MIN_BACK));
    body.vy = HOP_UP;
    body.vb = -distance / ((2 * HOP_UP) / GRAVITY);
    dodge = "hop";
    dodgeStep = 0;
  }
  target.push(worldX(targetSeat, body.back), PLATFORM_HEIGHT + body.lift);

  let step = 0;
  let resting = false;
  while (step < MAX_TRACE_STEPS && !(end !== null && resting)) {
    step += 1;
    resting = moveBody(body, setup.targetIced);
    if (fellStep === null && body.lift < -FALL_COMMIT) {
      fellStep = step;
    }
    if (end === null) {
      const box = hitboxOf(
        setup.target,
        worldX(targetSeat, body.back),
        PLATFORM_HEIGHT + body.lift,
      );
      if (
        setup.targetGuard === "leap" &&
        !leapt &&
        body.lift === 0 &&
        approaching(p, box.x)
      ) {
        leapt = true;
        body.vy = LEAP_UP;
        dodge = "leap";
        dodgeStep = step;
      }
      const landed = fly(p, setup.item, gravity, air, box, step);
      points.push(p.x, p.y);
      if (landed !== null) {
        end = landed;
        endStep = step;
        impactX = p.x;
        impactY = p.y;
        const push = pushOf(setup, landed, p, box);
        hit = push.hit;
        weaken = push.weaken;
        knock = push.knock;
        if (push.knock !== 0) {
          kick(body, push.knock);
          resting = false;
        }
      }
    }
    target.push(worldX(targetSeat, body.back), PLATFORM_HEIGHT + body.lift);
  }

  return {
    item: setup.item,
    points,
    end: end ?? "out",
    endStep: end === null ? step : endStep,
    impactX,
    impactY,
    hit,
    weaken,
    knock,
    target,
    fell: fellStep !== null,
    fellStep,
    dodge,
    dodgeStep,
    finalBack: body.back,
    steps: step,
  };
}

/**
 * The first stretch of a throw's path, for aiming.
 *
 * @param setup - the throw being aimed
 * @param share - how much of the flight to show, 0 to 1
 * @returns the positions, as x, y pairs
 * @remarks
 * Windless as a rule: the wind is the part a player has to judge. Defences
 * are left out too - the picture shows where the throw goes, not what the
 * opponent will do about it.
 */
export function previewPath(
  setup: ThrowSetup,
  share: number,
): readonly number[] {
  const trace = traceThrow({ ...setup, wind: 0, targetGuard: null });
  const keep =
    Math.max(2, Math.round((trace.endStep + 1) * Math.min(1, share))) * 2;
  return trace.points.slice(0, keep);
}

/**
 * How fast a throw leaves the hand.
 *
 * @param thrower - who throws
 * @param power - 0 to 1
 * @param special - the special used with it, if any
 * @returns the speed in m/s
 */
export function speedOf(
  thrower: CharacterDef,
  power: number,
  special: SpecialDef | null,
): number {
  const clamped = Math.min(1, Math.max(0, power));
  return (
    (SPEED_MIN + clamped * (SPEED_MAX - SPEED_MIN)) *
    thrower.strength *
    (special?.speedFactor ?? 1)
  );
}

/**
 * Keeps an angle inside what a throw may have.
 *
 * @param angle - degrees, as asked for
 * @returns the angle, clamped
 */
export function clampAngle(angle: number): number {
  return Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, angle));
}

/**
 * The speed of the air for a wind.
 *
 * @param wind - in steps
 * @returns m/s, positive towards the right
 */
export function windAir(wind: number): number {
  return wind * WIND_SPEED_PER_STEP;
}

/**
 * The multiplier a fighter's weakness puts on every push.
 *
 * @param weakness - 0 to 100
 * @returns 1 at no weakness, 1 + {@link WEAK_GAIN} at full
 */
export function weaknessFactor(weakness: number): number {
  return 1 + (Math.min(PERCENT, Math.max(0, weakness)) / PERCENT) * WEAK_GAIN;
}

/** Where the projectile leaves the hand and how fast. */
function launch(setup: ThrowSetup): Projectile {
  const hand = handOf(setup.seat, setup.throwerBack, setup.thrower);
  const angle = (clampAngle(setup.input.angle) * Math.PI) / HALF_TURN_DEGREES;
  const speed = speedOf(setup.thrower, setup.input.power, setup.special);
  return {
    x: hand.x,
    y: hand.y,
    vx: facing(setup.seat) * speed * Math.cos(angle),
    vy: speed * Math.sin(angle),
  };
}

/**
 * Moves the projectile on by one step, sub-step by sub-step.
 *
 * @returns where it came down in this step, or null while it flies on
 */
function fly(
  p: Projectile,
  item: ItemDef,
  gravity: number,
  air: number,
  box: Hitbox,
  step: number,
): ImpactKind | null {
  let landed: ImpactKind | null = null;
  for (let sub = 0; sub < SUBSTEPS && landed === null; sub++) {
    const rx = p.vx - air;
    const speed = Math.sqrt(rx * rx + p.vy * p.vy);
    p.vx += -item.drag * speed * rx * SUB_DT;
    p.vy += (-item.drag * speed * p.vy - gravity) * SUB_DT;
    p.x += p.vx * SUB_DT;
    p.y += p.vy * SUB_DT;
    landed = touches(p, item.radius, box);
  }
  if (landed === null && step >= MAX_FLIGHT_STEPS) {
    landed = "out";
  }
  return landed;
}

/** What the projectile touches where it is now, if anything. */
function touches(p: Projectile, r: number, box: Hitbox): ImpactKind | null {
  let result: ImpactKind | null = null;
  const headGap = Math.sqrt(
    (p.x - box.x) * (p.x - box.x) + (p.y - box.headY) * (p.y - box.headY),
  );
  const nearY = Math.min(box.bodyHigh, Math.max(box.bodyLow, p.y));
  const bodyGap = Math.sqrt(
    (p.x - box.x) * (p.x - box.x) + (p.y - nearY) * (p.y - nearY),
  );
  if (headGap < r + box.headRadius) {
    result = "head";
  } else if (bodyGap < r + box.bodyRadius) {
    result = "body";
  } else if (onFortress(p, r, 0) || onFortress(p, r, 1)) {
    result = p.y >= PLATFORM_HEIGHT ? "platform" : "wall";
  } else if (p.y - r <= 0) {
    result = "ground";
  } else if (Math.abs(p.x) > OUT_X || p.y < OUT_Y) {
    result = "out";
  }
  return result;
}

/** Whether the projectile touches a fortress: its platform or its walls. */
function onFortress(p: Projectile, r: number, seat: number): boolean {
  const a = frontEdgeX(seat);
  const b = backEdgeX(seat);
  return (
    p.x + r > Math.min(a, b) &&
    p.x - r < Math.max(a, b) &&
    p.y - r < PLATFORM_HEIGHT
  );
}

/** Whether the projectile is close and still coming towards a target. */
function approaching(p: Projectile, x: number): boolean {
  return Math.abs(x - p.x) < LEAP_TRIGGER && (x - p.x) * p.vx > 0;
}

/** How hard a landing pushes the target, and how much it weakens them. */
function pushOf(
  setup: ThrowSetup,
  landed: ImpactKind,
  p: Projectile,
  box: Hitbox,
): { hit: HitKind | null; weaken: number; knock: number } {
  const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  const direct = landed === "head" || landed === "body";
  let hit: HitKind | null = direct ? landed : null;
  let share = direct ? 1 : 0;
  // The away direction: positive pushes the target back off its platform.
  let away = 1;
  if (setup.item.look === "blast") {
    const centreY = (box.bodyLow + box.bodyHigh) / 2;
    const dx = box.x - p.x;
    const dy = centreY - p.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (direct) {
      share = BLAST_DIRECT;
    } else if (distance < BLAST_RADIUS && landed !== "out") {
      hit = "blast";
      share = (1 - distance / BLAST_RADIUS) * BLAST_FORCE;
      away = dx * facing(setup.seat) >= 0 ? 1 : -1;
    }
  }
  const head = landed === "head";
  const knock =
    ((KNOCK_SCALE * setup.item.mass * speed) / setup.target.mass) *
    share *
    weaknessFactor(setup.targetWeakness) *
    (head ? HEAD_KNOCK : 1) *
    (setup.special?.knockFactor ?? 1) *
    (setup.targetGuard === "roots" ? ROOTS_FACTOR : 1) *
    away;
  const weaken =
    hit === null
      ? 0
      : Math.round(
          setup.item.weaken *
            (SLOW_WEAKEN +
              (1 - SLOW_WEAKEN) * Math.min(1, speed / FULL_WEAKEN_SPEED)) *
            Math.min(1, share) *
            (head ? HEAD_WEAKEN : 1) *
            (setup.special?.weakenFactor ?? 1),
        );
  return { hit, weaken, knock: hit === null ? 0 : knock };
}

/** Gives the target the push of a hit. */
function kick(body: Body, knock: number): void {
  body.vb += knock;
  const excess = Math.abs(knock) - TUMBLE_SPEED;
  if (excess > 0) {
    body.vy = Math.max(body.vy, excess * TUMBLE_LIFT);
  }
}

/**
 * Moves the target on by one step: flying, sliding, standing or falling.
 *
 * @returns whether it is at rest
 */
function moveBody(body: Body, iced: boolean): boolean {
  const supported = body.back >= 0 && body.back <= PLATFORM_DEPTH;
  const onFloor = body.lift <= -PLATFORM_HEIGHT;
  const airborne = body.lift > 0 || body.vy > 0 || !supported;
  let resting = false;
  if (onFloor) {
    body.lift = -PLATFORM_HEIGHT;
    body.vb = 0;
    body.vy = 0;
    resting = true;
  } else if (airborne) {
    body.vy -= GRAVITY * DT;
    body.lift += body.vy * DT;
    body.back += body.vb * DT;
    const under = body.back >= 0 && body.back <= PLATFORM_DEPTH;
    if (under && body.lift <= 0 && body.lift > -FALL_COMMIT) {
      body.lift = 0;
      body.vy = 0;
    }
  } else {
    const brake = (iced ? ICE_FRICTION : FRICTION) * DT;
    body.vb =
      body.vb > 0 ? Math.max(0, body.vb - brake) : Math.min(0, body.vb + brake);
    body.back += body.vb * DT;
    resting = body.vb === 0;
  }
  return resting;
}
