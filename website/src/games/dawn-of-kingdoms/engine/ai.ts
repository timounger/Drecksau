/**
 * The computer players: they gather, train villagers, build, research,
 * advance the ages, scout, defend, attack and besiege - with nothing but
 * the commands a human has, under the same rules and the same fog.
 *
 * @module
 * @remarks
 * Each computer player thinks every few seconds (its difficulty decides
 * how often) and in turn with the others, so the work is spread over the
 * steps. Its personality sets what it aims for: villagers per age, the
 * buildings it wants, its army, when and how hard it attacks.
 */
import {
  DEFEND_RADIUS,
  DIFFICULTIES,
  HOME_GUARD,
  PERSONALITIES,
  RETREAT_SHARE,
} from "./config/ai";
import { BUILDINGS } from "./config/buildings";
import { CIVS } from "./config/civs";
import { TECH_IDS, TECHS } from "./config/techs";
import { UNITS } from "./config/units";
import { AGES, RESOURCES } from "./config/world";
import { applyCommand } from "./commands";
import { buildRefusal, placementRefusal } from "./construction";
import { strength } from "./diplomacy";
import { targetOf } from "./combat";
import { findNode } from "./economy";
import { cacheOf } from "./cache";
import {
  buildingById,
  distanceToBuilding,
  isEnemy,
  queuedPop,
  unitById,
} from "./entities";
import { ageRefusal, researchRefusal, trainRefusal } from "./production";
import { buildingCost, unitCost } from "./stats";
import type {
  AiState,
  Amounts,
  Building,
  BuildingKind,
  Cost,
  Game,
  Player,
  ResourceKind,
  Unit,
  UnitKind,
  UnitTag,
} from "./types";

/** What a computer player knows about itself while it thinks. */
type Context = {
  readonly game: Game;
  readonly player: Player;
  readonly ai: AiState;
  readonly towns: Building[];
  readonly buildings: Building[];
  readonly villagers: Unit[];
  readonly army: Unit[];
  readonly monks: Unit[];
  readonly boats: Unit[];
  readonly scouts: Unit[];
  /** Resources kept back for the next age. */
  readonly reserve: Amounts;
  readonly home: { readonly x: number; readonly y: number };
};

/** How far from home the computer builds, tiles. */
const BUILD_RADIUS = 20;

/** Free ring around buildings it places, so paths stay open. */
const MARGIN = 1;

/** How far it looks for resources from home, tiles. */
const RESOURCE_RADIUS = 34;

/** A drop site counts as near a resource within this many tiles. */
const DROP_NEAR = 7;

/** Gatherers of a resource from which a drop site beside it pays. */
const DROP_FROM = 3;

/** Spare population that triggers a new house, plus some per age. */
const HOUSE_SLACK = 4;
const HOUSE_PER_AGE = 2;

/** Target value: only defended targets known, wait for siege or numbers. */
const HOLD = -2;

/** A wave this big storms defended buildings even without siege. */
const BIG_ARMY = 14;

/** Tiles beyond a defence's range that still count as under its arrows. */
const COVER_MARGIN = 2;

/** Raiders prefer villagers by this many tiles over buildings. */
const RAID_PREFERENCE = 6;

/** Units of a wave the AI wants before setting out, at least. */
const WAVE_MIN = 3;

/** Seconds between thoughts about diplomacy. */
const DIPLOMACY_EVERY = 120;

/** A computer player asks for peace below this share of an enemy's strength. */
const WEAK_SHARE = 0.4;

/** Market: sell a resource above this, buy one below that. */
const MARKET_HIGH = 1200;
const MARKET_LOW = 150;

/** Below this much gold the market is used to make more. */
const GOLD_LOW = 200;

/** Stock of a resource kept before it is sold for gold. */
const GOLD_SELL_FROM = 350;

/** Monks kept for healing. */
const HEALERS = 2;

/** Fishing boats wanted when there is water. */
const BOATS = 4;

/** Units sent to take a strategic point. */
const POINT_GROUP = 4;

/** Steps between two looks of the AI at a strategic point. */
const SECONDS_PER_MINUTE = 60;

/**
 * Lets every computer player think whose turn it is.
 *
 * @param game - the game
 */
export function stepAi(game: Game): void {
  for (const player of game.players) {
    const ai = player.ai;
    if (ai !== null && !player.defeated && game.time >= ai.nextThink) {
      ai.nextThink = game.time + DIFFICULTIES[ai.difficulty].think;
      think(game, player, ai);
    }
  }
}

/**
 * A fresh memory for a computer player.
 *
 * @param personality - how it plays
 * @param difficulty - how well
 * @param offset - seconds before its first thought, to spread players
 * @returns the state
 */
export function createAi(
  personality: AiState["personality"],
  difficulty: AiState["difficulty"],
  offset: number,
): AiState {
  return {
    personality,
    difficulty,
    nextThink: offset,
    wave: [],
    waveStart: 0,
    waveTarget: -1,
    nextAttack: 0,
    scoutLeg: 0,
    attacks: 0,
    seen: {},
    lastBuildFail: -1,
  };
}

/**
 * One thinking step of a computer player.
 *
 * @param game - the game
 * @param player - the player
 * @param ai - its memory
 */
function think(game: Game, player: Player, ai: AiState): void {
  const ctx = context(game, player, ai);
  if (ctx.towns.length > 0 || ctx.villagers.length > 0) {
    economy(ctx);
    tendSites(ctx);
    houses(ctx);
    dropSites(ctx);
    buildPlan(ctx);
    ages(ctx);
    researchSome(ctx);
    trainArmy(ctx);
    navy(ctx);
  }
  look(ctx);
  scout(ctx);
  const threat = defend(ctx);
  if (!threat) {
    attack(ctx);
    points(ctx);
  }
  relics(ctx);
  market(ctx);
  diplomacy(ctx);
}

/**
 * Gathers what the player has.
 *
 * @param game - the game
 * @param player - the player
 * @param ai - its memory
 * @returns the context
 */
function context(game: Game, player: Player, ai: AiState): Context {
  const buildings = game.buildings.filter((b) => b.owner === player.id);
  const towns = buildings.filter((b) => b.kind === "townCenter" && b.complete);
  const mine = game.units.filter((u) => u.owner === player.id && u.hp > 0);
  const villagers = mine.filter((u) => UNITS[u.kind].tags.includes("villager"));
  const army = mine.filter(
    (u) =>
      UNITS[u.kind].tags.includes("military") &&
      u.kind !== "scout" &&
      UNITS[u.kind].pass !== "water",
  );
  const town = towns[0] ?? buildings[0];
  const home =
    town !== undefined
      ? { x: town.x + town.w / 2, y: town.y + town.h / 2 }
      : { x: villagers[0]?.x ?? 0, y: villagers[0]?.y ?? 0 };
  const reserve: Amounts = { food: 0, wood: 0, gold: 0, stone: 0 };
  const next = AGES[player.age + 1];
  const personality = PERSONALITIES[ai.personality];
  const wanted =
    personality.villagers[player.age] * DIFFICULTIES[ai.difficulty].villagers;
  const ready =
    next !== undefined &&
    new Set(
      buildings
        .filter((b) => b.complete && next.counts.includes(b.kind))
        .map((b) => b.kind),
    ).size >= next.needs;
  if (
    next !== undefined &&
    ready &&
    villagers.length >= wanted * (2 / (2 + 1))
  ) {
    for (const res of RESOURCES) {
      reserve[res] = next.cost[res] ?? 0;
    }
  }
  return {
    game,
    player,
    ai,
    towns,
    buildings,
    villagers,
    army,
    monks: mine.filter((u) => u.kind === "monk"),
    boats: mine.filter((u) => u.kind === "fishingBoat"),
    scouts: mine.filter((u) => u.kind === "scout"),
    reserve,
    home,
  };
}

/**
 * Whether a price can be paid while keeping the reserve.
 *
 * @param ctx - the context
 * @param cost - the price
 * @returns true when affordable
 */
function affords(ctx: Context, cost: Cost): boolean {
  return RESOURCES.every(
    (res) =>
      (cost[res] ?? 0) <= ctx.player.res[res] - ctx.reserve[res] ||
      (cost[res] ?? 0) === 0,
  );
}

/**
 * Villagers: train them and set the idle ones to work.
 *
 * @param ctx - the context
 */
function economy(ctx: Context): void {
  const { game, player, ai } = ctx;
  const personality = PERSONALITIES[ai.personality];
  const difficulty = DIFFICULTIES[ai.difficulty];
  const wanted = Math.round(
    personality.villagers[player.age] * difficulty.villagers,
  );
  let queued = 0;
  for (const town of ctx.towns) {
    queued += town.queue.filter((item) => item.what === "villager").length;
  }
  for (const town of ctx.towns) {
    const inQueue = town.queue.filter(
      (item) => item.what === "villager",
    ).length;
    if (
      ctx.villagers.length + queued < wanted &&
      inQueue < 2 &&
      trainRefusal(game, town, "villager") === null
    ) {
      applyCommand(game, {
        type: "train",
        player: player.id,
        building: town.id,
        unit: "villager",
      });
      queued += 1;
    }
  }
  const idle = ctx.villagers.filter((u) => u.order.type === "idle");
  const counts: Record<ResourceKind, number> = {
    food: 0,
    wood: 0,
    gold: 0,
    stone: 0,
  };
  for (const villager of ctx.villagers) {
    if (villager.order.type === "gather") {
      counts[villager.order.res] += 1;
    } else if (villager.order.type === "farm") {
      counts.food += 1;
    }
  }
  const split = personality.split[player.age];
  for (const villager of idle.slice(0, difficulty.assign)) {
    const total = ctx.villagers.length;
    let best: ResourceKind = "wood";
    let need = -Infinity;
    for (const res of RESOURCES) {
      const deficit = split[res] * total - counts[res];
      if (deficit > need) {
        need = deficit;
        best = res;
      }
    }
    if (!assign(ctx, villager, best)) {
      assign(ctx, villager, best === "wood" ? "gold" : "wood");
    }
    counts[best] += 1;
  }
  rebalance(ctx, counts, split);
}

/**
 * Moves one villager from the most crowded resource to the scarcest.
 *
 * @param ctx - the context
 * @param counts - gatherers per resource
 * @param split - the wanted shares
 */
function rebalance(
  ctx: Context,
  counts: Record<ResourceKind, number>,
  split: Readonly<Record<ResourceKind, number>>,
): void {
  const total = ctx.villagers.length;
  let most: ResourceKind = "food";
  let least: ResourceKind = "wood";
  let over = -Infinity;
  let under = Infinity;
  for (const res of RESOURCES) {
    const diff = counts[res] - split[res] * total;
    if (diff > over) {
      over = diff;
      most = res;
    }
    if (diff < under) {
      under = diff;
      least = res;
    }
  }
  if (over >= REBALANCE && under <= -REBALANCE && most !== least) {
    const mover = ctx.villagers.find(
      (u) =>
        u.order.type === "gather" && u.order.res === most && u.carried === 0,
    );
    if (mover !== undefined) {
      assign(ctx, mover, least);
    }
  }
}

/** Villagers too many on one resource before one is moved. */
const REBALANCE = 1.5;

/**
 * Sets one villager to gather a resource.
 *
 * @param ctx - the context
 * @param villager - the villager
 * @param res - what to gather
 * @returns true when it got a task
 */
function assign(ctx: Context, villager: Unit, res: ResourceKind): boolean {
  const { game, player } = ctx;
  let done = false;
  if (res === "food") {
    const farm = ctx.buildings.find(
      (b) =>
        b.kind === "farm" &&
        b.complete &&
        (b.food > 0 || b.autoReseed) &&
        !game.units.some(
          (u) => u.order.type === "farm" && u.order.farm === b.id,
        ),
    );
    if (farm !== undefined) {
      done =
        applyCommand(game, {
          type: "work",
          player: player.id,
          units: [villager.id],
          building: farm.id,
        }) === null;
    }
  }
  if (!done) {
    const drops = ctx.buildings.filter(
      (b) =>
        b.complete &&
        BUILDINGS[b.kind].drop.includes(res) &&
        b.kind !== "harbour",
    );
    let node = undefined as ReturnType<typeof findNode>;
    for (const drop of drops) {
      if (node === undefined) {
        node = findNode(
          game,
          res,
          drop.x + drop.w / 2,
          drop.y + drop.h / 2,
          DROP_NEAR + 2,
          false,
        );
      }
    }
    node =
      node ??
      findNode(game, res, ctx.home.x, ctx.home.y, RESOURCE_RADIUS, false);
    if (
      node !== undefined &&
      player.explored[Math.floor(node.y) * game.map.n + Math.floor(node.x)] ===
        1
    ) {
      done =
        applyCommand(game, {
          type: "gather",
          player: player.id,
          units: [villager.id],
          node: node.id,
        }) === null;
    }
  }
  if (
    !done &&
    res === "food" &&
    buildRefusal(game, player.id, "farm") === null
  ) {
    const near =
      ctx.buildings.find((b) => b.kind === "mill" && b.complete) ??
      ctx.towns[0];
    if (near !== undefined) {
      const spot = findSpot(
        ctx,
        "farm",
        near.x + near.w / 2,
        near.y + near.h / 2,
        0,
      );
      if (spot !== null) {
        done =
          applyCommand(game, {
            type: "place",
            player: player.id,
            units: [villager.id],
            kind: "farm",
            x: spot.x,
            y: spot.y,
          }) === null;
      }
    }
  }
  return done;
}

/**
 * Sends a builder to every site nobody works on (a builder may have died
 * or been called away).
 *
 * @param ctx - the context
 */
function tendSites(ctx: Context): void {
  const { game, player } = ctx;
  let sent = 0;
  for (const site of ctx.buildings) {
    const tended = ctx.villagers.some(
      (u) =>
        (u.order.type === "build" || u.order.type === "repair") &&
        u.order.site === site.id,
    );
    if (!site.complete && !tended && sent < 2) {
      const crew = pickBuilders(ctx, 1, site.x, site.y);
      if (crew.length > 0) {
        applyCommand(game, {
          type: "work",
          player: player.id,
          units: [crew[0].id],
          building: site.id,
        });
        sent += 1;
      }
    }
  }
}

/**
 * Builds houses before the room runs out.
 *
 * @param ctx - the context
 */
function houses(ctx: Context): void {
  const { game, player } = ctx;
  const slack = player.popCap - player.popUsed - queuedPop(game, player.id);
  const building = ctx.buildings.some((b) => b.kind === "house" && !b.complete);
  if (
    slack < HOUSE_SLACK + player.age * HOUSE_PER_AGE &&
    player.popCap < AGE_POP_CAP &&
    !building
  ) {
    // Near home first; once that is built up, beside the other buildings.
    let placed = construct(ctx, "house", ctx.home.x, ctx.home.y, 1);
    for (const anchor of ctx.buildings) {
      if (!placed && anchor.kind !== "farm" && anchor.kind !== "wall") {
        placed = construct(ctx, "house", anchor.x, anchor.y, 1);
      }
    }
  }
}

/** Housing above which no more houses are wanted. */
const AGE_POP_CAP = 200;

/**
 * Lumber camps and storehouses beside the resources being worked.
 *
 * @param ctx - the context
 */
function dropSites(ctx: Context): void {
  const { game } = ctx;
  const pairs: readonly [ResourceKind, BuildingKind][] = [
    ["wood", "lumberCamp"],
    ["gold", "storehouse"],
    ["stone", "storehouse"],
  ];
  for (const [res, kind] of pairs) {
    const workers = ctx.villagers.filter(
      (u) => u.order.type === "gather" && u.order.res === res,
    );
    if (
      workers.length >= DROP_FROM &&
      !ctx.buildings.some((b) => b.kind === kind && !b.complete)
    ) {
      const node = findNode(
        game,
        res,
        workers[0].x,
        workers[0].y,
        DROP_NEAR,
        false,
      );
      const covered =
        node === undefined ||
        ctx.buildings.some(
          (b) =>
            BUILDINGS[b.kind].drop.includes(res) &&
            b.kind !== "harbour" &&
            distanceToBuilding(b, node.x, node.y) <= DROP_NEAR,
        );
      if (!covered && node !== undefined) {
        construct(ctx, kind, node.x, node.y, 1, workers[0]);
      }
    }
  }
}

/**
 * The personality's build plan, one building at a time.
 *
 * @param ctx - the context
 */
function buildPlan(ctx: Context): void {
  const { game, player, ai } = ctx;
  const plan = PERSONALITIES[ai.personality].plan;
  const busy = ctx.buildings.some(
    (b) =>
      !b.complete &&
      b.kind !== "house" &&
      b.kind !== "farm" &&
      b.kind !== "wall",
  );
  if (!busy) {
    let placed = false;
    for (const entry of plan) {
      const count = ctx.buildings.filter((b) => b.kind === entry.kind).length;
      if (
        !placed &&
        count < entry.count &&
        buildRefusal(game, player.id, entry.kind) === null &&
        affords(ctx, buildingCost(player, entry.kind))
      ) {
        let x = ctx.home.x;
        let y = ctx.home.y;
        if (entry.kind === "mill") {
          const berries = findNode(
            game,
            "food",
            ctx.home.x,
            ctx.home.y,
            DROP_NEAR * 2,
            false,
          );
          x = berries?.x ?? x;
          y = berries?.y ?? y;
        } else if (entry.kind === "lumberCamp" || entry.kind === "storehouse") {
          const node = findNode(
            game,
            entry.kind === "lumberCamp" ? "wood" : "gold",
            ctx.home.x,
            ctx.home.y,
            RESOURCE_RADIUS,
            false,
          );
          x = node?.x ?? x;
          y = node?.y ?? y;
        }
        placed = construct(
          ctx,
          entry.kind,
          x,
          y,
          entry.kind === "castle" ? 2 + 2 : 2,
        );
      }
    }
    const towers = ctx.buildings.filter((b) => b.kind === "tower").length;
    const wantTowers = PERSONALITIES[ai.personality].towers;
    if (
      !placed &&
      player.age >= 1 &&
      towers < wantTowers &&
      affords(ctx, buildingCost(player, "tower"))
    ) {
      const angle = (towers / Math.max(1, wantTowers)) * Math.PI * 2;
      const reach = 7;
      construct(
        ctx,
        "tower",
        ctx.home.x + Math.cos(angle) * reach,
        ctx.home.y + Math.sin(angle) * reach,
        1,
      );
    }
    if (
      !placed &&
      game.settings.victory.monument &&
      player.age >= AGES.length - 1
    ) {
      if (
        !ctx.buildings.some((b) => b.kind === "monument") &&
        buildRefusal(game, player.id, "monument") === null
      ) {
        construct(ctx, "monument", ctx.home.x, ctx.home.y, 2 + 2 + 2);
      }
    }
  }
}

/**
 * Places a building near a point and sends builders.
 *
 * @param ctx - the context
 * @param kind - what to build
 * @param x - near x
 * @param y - near y
 * @param builders - how many villagers to send
 * @param first - a villager to prefer
 * @returns true when the site was placed
 */
function construct(
  ctx: Context,
  kind: BuildingKind,
  x: number,
  y: number,
  builders: number,
  first?: Unit,
): boolean {
  const { game, player } = ctx;
  let placed = false;
  if (
    buildRefusal(game, player.id, kind) === null &&
    ctx.villagers.length > 0
  ) {
    const spot = findSpot(
      ctx,
      kind,
      x,
      y,
      kind === "wall" || kind === "farm" ? 0 : MARGIN,
    );
    if (spot !== null) {
      const crew = pickBuilders(ctx, builders, spot.x, spot.y, first);
      placed =
        applyCommand(game, {
          type: "place",
          player: player.id,
          units: crew.map((u) => u.id),
          kind,
          x: spot.x,
          y: spot.y,
        }) === null;
    }
  }
  return placed;
}

/**
 * Villagers to build something: the idle first, then wood gatherers.
 *
 * @param ctx - the context
 * @param count - how many
 * @param x - site x
 * @param y - site y
 * @param first - a villager to prefer
 * @returns the builders
 */
function pickBuilders(
  ctx: Context,
  count: number,
  x: number,
  y: number,
  first?: Unit,
): Unit[] {
  const rank = (u: Unit) => {
    let score = Math.hypot(u.x - x, u.y - y);
    if (u.order.type === "idle") {
      score -= DROP_NEAR * 2 * 2;
    } else if (u.order.type === "build") {
      score += RESOURCE_RADIUS * 2;
    } else if (u.order.type === "gather" && u.order.res === "wood") {
      score -= DROP_NEAR;
    }
    return score;
  };
  const sorted = [...ctx.villagers].sort(
    (a, b) => rank(a) - rank(b) || a.id - b.id,
  );
  const crew =
    first !== undefined
      ? [first, ...sorted.filter((u) => u !== first)]
      : sorted;
  return crew.slice(0, count);
}

/**
 * A free place for a building, searched in rings around a point.
 *
 * @param ctx - the context
 * @param kind - the building
 * @param x - around x
 * @param y - around y
 * @param margin - free tiles wanted around it
 * @returns the top-left tile, or null
 */
function findSpot(
  ctx: Context,
  kind: BuildingKind,
  x: number,
  y: number,
  margin: number,
): { x: number; y: number } | null {
  const { game, player } = ctx;
  const n = game.map.n;
  const cache = cacheOf(game);
  const size = BUILDINGS[kind].size;
  const cx = Math.round(x - size / 2);
  const cy = Math.round(y - size / 2);
  let found: { x: number; y: number } | null = null;
  for (let ring = 1; ring <= BUILD_RADIUS && found === null; ring += 1) {
    for (let dy = -ring; dy <= ring && found === null; dy += 1) {
      for (let dx = -ring; dx <= ring && found === null; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === ring) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (placementRefusal(game, player.id, kind, tx, ty) === null) {
            let clear = true;
            for (
              let my = ty - margin;
              my < ty + size + margin && clear;
              my += 1
            ) {
              for (
                let mx = tx - margin;
                mx < tx + size + margin && clear;
                mx += 1
              ) {
                const inside =
                  mx >= tx && my >= ty && mx < tx + size && my < ty + size;
                if (!inside && mx >= 0 && my >= 0 && mx < n && my < n) {
                  const other = cache.buildingAt[my * n + mx];
                  clear =
                    other === 0 ||
                    (kind === "farm" &&
                      cache.buildings.get(other)?.kind === "farm");
                }
              }
            }
            if (clear) {
              found = { x: tx, y: ty };
            }
          }
        }
      }
    }
  }
  return found;
}

/**
 * Advances the age when the economy is ready.
 *
 * @param ctx - the context
 */
function ages(ctx: Context): void {
  const { game, player, ai } = ctx;
  const wanted =
    PERSONALITIES[ai.personality].villagers[player.age] *
    DIFFICULTIES[ai.difficulty].villagers;
  const town = ctx.towns.find((t) => ageRefusal(game, t) === null);
  if (town !== undefined && ctx.villagers.length >= wanted * (2 / (2 + 1))) {
    applyCommand(game, { type: "ageUp", player: player.id, building: town.id });
  }
}

/**
 * Researches one technology when there is enough to spare.
 *
 * @param ctx - the context
 */
function researchSome(ctx: Context): void {
  const { game, player, ai } = ctx;
  if (DIFFICULTIES[ai.difficulty].research) {
    const share = PERSONALITIES[ai.personality].research;
    let done = false;
    for (const pass of ["economy", "military", "civil"] as const) {
      for (const id of TECH_IDS) {
        const tech = TECHS[id];
        if (
          !done &&
          tech.kind === pass &&
          (pass === "economy" || game.time % (1 / share) < 1 || share > 1 / 2)
        ) {
          const at = ctx.buildings.find(
            (b) => b.kind === tech.at && b.complete && b.queue.length === 0,
          );
          if (
            at !== undefined &&
            researchRefusal(game, at, id) === null &&
            affords(ctx, tech.cost)
          ) {
            done =
              applyCommand(game, {
                type: "research",
                player: player.id,
                building: at.id,
                tech: id,
              }) === null;
          }
        }
      }
    }
  }
}

/**
 * Trains the personality's army, adapted to what the enemy fields.
 *
 * @param ctx - the context
 */
function trainArmy(ctx: Context): void {
  const { game, player, ai } = ctx;
  const weights: Partial<Record<UnitKind, number>> = {
    ...PERSONALITIES[ai.personality].army,
  };
  const unique = CIVS[player.civ].unique;
  weights[unique] = (weights[unique] ?? 0) + 2 + 1;
  if (DIFFICULTIES[ai.difficulty].counters) {
    const seen = ai.seen;
    const total =
      Object.values(seen).reduce((sum, value) => sum + (value ?? 0), 0) || 1;
    const share = (tag: UnitTag) => (seen[tag] ?? 0) / total;
    const boost = (kinds: readonly UnitKind[], by: number) => {
      for (const kind of kinds) {
        weights[kind] = (weights[kind] ?? 0) + by;
      }
    };
    boost(["spearman", "pikeman", "duneRider"], share("cavalry") * 2 * 2 * 2);
    boost(
      ["knight", "lightCavalry", "scout", "heavyCavalry", "eliteCavalry"],
      share("archer") * 2 * 2 * 2,
    );
    boost(["archer", "crossbowman", "eliteArcher"], share("spear") * 2 * 2 * 2);
  }
  if (player.age >= 2) {
    weights.ram = (weights.ram ?? 0) + 1;
  }
  for (const building of ctx.buildings) {
    if (
      building.complete &&
      building.queue.length < 2 &&
      BUILDINGS[building.kind].group === "military"
    ) {
      const options = (Object.entries(weights) as [UnitKind, number][])
        .filter(
          ([kind, weight]) =>
            weight > 0 &&
            UNITS[kind].at === building.kind &&
            trainRefusal(game, building, kind) === null &&
            affords(ctx, unitCost(player, kind)),
        )
        .sort((a, b) => b[1] - a[1]);
      if (options.length > 0) {
        // Pick by weight, turning through the options with time.
        const index =
          Math.floor(game.time / DIFFICULTIES[ai.difficulty].think) %
          Math.min(options.length, 2 + 1);
        applyCommand(game, {
          type: "train",
          player: player.id,
          building: building.id,
          unit: options[index][0],
        });
      }
    }
  }
}

/**
 * A harbour and fishing boats where there is water.
 *
 * @param ctx - the context
 */
function navy(ctx: Context): void {
  const { game, player } = ctx;
  const harbour = ctx.buildings.find((b) => b.kind === "harbour");
  if (harbour === undefined) {
    const fish = findNode(
      game,
      "food",
      ctx.home.x,
      ctx.home.y,
      BUILD_RADIUS,
      true,
    );
    if (
      fish !== undefined &&
      player.age >= 1 &&
      ctx.villagers.length > (2 + 2) * 2 * 2 &&
      affords(ctx, buildingCost(player, "harbour"))
    ) {
      construct(ctx, "harbour", fish.x, fish.y, 2);
    }
  } else if (
    harbour.complete &&
    ctx.boats.length < BOATS &&
    harbour.queue.length === 0 &&
    affords(ctx, unitCost(player, "fishingBoat"))
  ) {
    applyCommand(game, {
      type: "train",
      player: player.id,
      building: harbour.id,
      unit: "fishingBoat",
    });
  }
  for (const boat of ctx.boats) {
    if (boat.order.type === "idle") {
      const fish = findNode(
        game,
        "food",
        boat.x,
        boat.y,
        RESOURCE_RADIUS,
        true,
      );
      if (fish !== undefined) {
        applyCommand(game, {
          type: "gather",
          player: player.id,
          units: [boat.id],
          node: fish.id,
        });
      }
    }
  }
}

/**
 * Counts what enemy units the player sees, for its counters.
 *
 * @param ctx - the context
 */
function look(ctx: Context): void {
  const { game, player, ai } = ctx;
  const n = game.map.n;
  const seen: Partial<Record<UnitTag, number>> = {};
  for (const unit of game.units) {
    if (
      unit.owner >= 0 &&
      isEnemy(game, player.id, unit.owner) &&
      player.visible[Math.floor(unit.y) * n + Math.floor(unit.x)] === 1
    ) {
      for (const tag of UNITS[unit.kind].tags) {
        seen[tag] = (seen[tag] ?? 0) + 1;
      }
    }
  }
  // Remember a little of what was seen before.
  for (const [tag, count] of Object.entries(ai.seen) as [UnitTag, number][]) {
    seen[tag] = (seen[tag] ?? 0) + count / 2;
  }
  ai.seen = seen;
}

/**
 * The scout rides round the map to find the enemy.
 *
 * @param ctx - the context
 */
function scout(ctx: Context): void {
  const { game, player, ai } = ctx;
  const n = game.map.n;
  const route = [
    ...game.map.starts.map((s) => ({ x: s.x + 2, y: s.y + 2 })),
    { x: n / 2, y: n / 2 },
  ];
  for (const unit of ctx.scouts) {
    if (unit.order.type === "idle") {
      if (unit.stance !== "passive") {
        applyCommand(game, {
          type: "stance",
          player: player.id,
          units: [unit.id],
          stance: "passive",
        });
      }
      ai.scoutLeg = (ai.scoutLeg + 1) % route.length;
      const leg = route[ai.scoutLeg];
      const far = Math.hypot(leg.x - ctx.home.x, leg.y - ctx.home.y) > 2 + 2;
      if (far) {
        applyCommand(game, {
          type: "move",
          player: player.id,
          units: [unit.id],
          x: leg.x,
          y: leg.y,
          attack: false,
          formation: null,
        });
      }
    }
  }
}

/**
 * Meets enemies near home with every soldier not out on an attack.
 *
 * @param ctx - the context
 * @returns true when the home is under attack
 */
function defend(ctx: Context): boolean {
  const { game, player, ai } = ctx;
  const n = game.map.n;
  let threat: Unit | null = null;
  for (const unit of game.units) {
    if (
      threat === null &&
      unit.owner >= 0 &&
      isEnemy(game, player.id, unit.owner) &&
      UNITS[unit.kind].pop > 0
    ) {
      if (player.visible[Math.floor(unit.y) * n + Math.floor(unit.x)] === 1) {
        if (
          ctx.buildings.some(
            (b) => distanceToBuilding(b, unit.x, unit.y) <= DEFEND_RADIUS,
          )
        ) {
          threat = unit;
        }
      }
    }
  }
  const found: Unit | null = threat;
  if (found !== null) {
    const defenders = ctx.army.filter(
      (u) => !ai.wave.includes(u.id) && u.order.type !== "attack",
    );
    if (defenders.length > 0) {
      applyCommand(game, {
        type: "move",
        player: player.id,
        units: defenders.map((u) => u.id),
        x: found.x,
        y: found.y,
        attack: true,
        formation: null,
      });
    }
  }
  return found !== null;
}

/**
 * Sends out and leads attack waves.
 *
 * @param ctx - the context
 */
function attack(ctx: Context): void {
  const { game, player, ai } = ctx;
  const personality = PERSONALITIES[ai.personality];
  const difficulty = DIFFICULTIES[ai.difficulty];
  ai.wave = ai.wave.filter((id) => unitById(game, id) !== undefined);
  const waveUnits = ai.wave
    .map((id) => unitById(game, id))
    .filter((u): u is Unit => u !== undefined);
  if (waveUnits.length > 0) {
    const now = waveUnits.reduce((sum, u) => sum + u.hp, 0);
    if (now < ai.waveStart * RETREAT_SHARE) {
      applyCommand(game, {
        type: "retreat",
        player: player.id,
        units: ai.wave,
      });
      ai.wave = [];
      ai.waveTarget = -1;
      ai.nextAttack = game.time + personality.attackGap;
    } else {
      const target = targetOf(game, ai.waveTarget);
      const cx = waveUnits.reduce((sum, u) => sum + u.x, 0) / waveUnits.length;
      const cy = waveUnits.reduce((sum, u) => sum + u.y, 0) / waveUnits.length;
      const owner =
        target === null
          ? -1
          : "unit" in target
            ? target.unit.owner
            : target.building.owner;
      // Raids look again every time: villagers run and new ones show up.
      if (
        target === null ||
        "unit" in target ||
        !isEnemy(game, player.id, owner)
      ) {
        ai.waveTarget = chooseTarget(
          ctx,
          cx,
          cy,
          waveUnits.some((u) => UNITS[u.kind].tags.includes("siege")),
          waveUnits.length,
        );
      }
      if (ai.waveTarget === HOLD) {
        // Only defended targets and too few to storm them: home, and wait.
        applyCommand(game, {
          type: "retreat",
          player: player.id,
          units: ai.wave,
        });
        ai.wave = [];
        ai.waveTarget = -1;
        ai.nextAttack = game.time + personality.attackGap / 2;
      } else {
        sendWave(ctx, waveUnits);
      }
    }
  } else {
    ai.wave = [];
    const size = Math.max(
      WAVE_MIN,
      Math.round(personality.wave[player.age] * difficulty.wave),
    );
    const free = ctx.army.filter(
      (u) => u.order.type === "idle" || u.order.type === "move",
    );
    const ready =
      game.time >= personality.firstAttack * difficulty.delay &&
      game.time >= ai.nextAttack;
    if (ready && free.length >= size + HOME_GUARD) {
      const out = free.slice(0, free.length - HOME_GUARD);
      ai.wave = out.map((u) => u.id);
      ai.waveStart = out.reduce((sum, u) => sum + u.hp, 0);
      ai.attacks += 1;
      ai.nextAttack = game.time + personality.attackGap;
      ai.waveTarget = chooseTarget(
        ctx,
        ctx.home.x,
        ctx.home.y,
        out.some((u) => UNITS[u.kind].tags.includes("siege")),
        out.length,
      );
      if (ai.waveTarget === HOLD) {
        ai.wave = [];
        ai.waveTarget = -1;
        ai.nextAttack = game.time + personality.attackGap / 2;
      } else {
        sendWave(ctx, out);
      }
    }
  }
}

/**
 * Points the wave at its target, or at the unexplored starts.
 *
 * @param ctx - the context
 * @param units - the wave
 */
function sendWave(ctx: Context, units: Unit[]): void {
  const { game, player, ai } = ctx;
  const found = targetOf(game, ai.waveTarget);
  const raid = found !== null && "unit" in found;
  const target =
    found !== null && "building" in found ? found.building : undefined;
  // On a raid everybody follows the quarry; otherwise only the idle get orders.
  const idle = units.filter(
    (u) =>
      (raid && u.order.type !== "attack") ||
      u.order.type === "idle" ||
      (u.order.type === "move" && !u.order.attack),
  );
  if (idle.length > 0 && found !== null && "unit" in found) {
    applyCommand(game, {
      type: "move",
      player: player.id,
      units: idle.filter((u) => !UNITS[u.kind].buildingsOnly).map((u) => u.id),
      x: found.unit.x,
      y: found.unit.y,
      attack: true,
      formation: null,
    });
  } else if (idle.length > 0) {
    if (target !== undefined) {
      const siege = idle.filter(
        (u) =>
          UNITS[u.kind].buildingsOnly ||
          UNITS[u.kind].bonus.building !== undefined,
      );
      const rest = idle.filter((u) => !siege.includes(u));
      if (siege.length > 0) {
        applyCommand(game, {
          type: "attack",
          player: player.id,
          units: siege.map((u) => u.id),
          target: target.id,
        });
      }
      if (rest.length > 0) {
        applyCommand(game, {
          type: "move",
          player: player.id,
          units: rest.map((u) => u.id),
          x: target.x + target.w / 2,
          y: target.y + target.h / 2,
          attack: true,
          formation: "block",
        });
      }
    } else {
      const n = game.map.n;
      const unknown = game.map.starts
        .map((s) => ({ x: s.x + 2, y: s.y + 2 }))
        .filter(
          (s) =>
            player.explored[Math.floor(s.y) * n + Math.floor(s.x)] === 0 ||
            Math.hypot(s.x - ctx.home.x, s.y - ctx.home.y) > BUILD_RADIUS,
        );
      const goal = unknown[ai.attacks % Math.max(1, unknown.length)] ?? {
        x: n / 2,
        y: n / 2,
      };
      applyCommand(game, {
        type: "move",
        player: player.id,
        units: idle.map((u) => u.id),
        x: goal.x,
        y: goal.y,
        attack: true,
        formation: "block",
      });
    }
  }
}

/**
 * The best known target: enemy villagers or buildings out of reach of
 * enemy arrows first; strongholds only with siege or a big army.
 *
 * @param ctx - the context
 * @param x - the army's x
 * @param y - the army's y
 * @param siege - true when siege comes along
 * @param size - how many units the army has
 * @returns a unit or building id, -1 when nothing is known, {@link HOLD}
 *   when only defended targets are known and the army is too weak
 */
function chooseTarget(
  ctx: Context,
  x: number,
  y: number,
  siege: boolean,
  size: number,
): number {
  const { game, player, ai } = ctx;
  const n = game.map.n;
  const defences = player.memory.filter(
    (m) => BUILDINGS[m.kind].arrows > 0 && isEnemy(game, player.id, m.owner),
  );
  const covered = (px: number, py: number) =>
    defences.some((m) => {
      const size2 = BUILDINGS[m.kind].size;
      const cx = Math.max(m.x, Math.min(m.x + size2, px));
      const cy = Math.max(m.y, Math.min(m.y + size2, py));
      return (
        Math.hypot(px - cx, py - cy) <= BUILDINGS[m.kind].range + COVER_MARGIN
      );
    });
  let best = -1;
  let bestScore = Infinity;
  // Raiders go for the gatherers first.
  if (ai.personality === "aggressive" || !siege) {
    for (const unit of game.units) {
      const seen =
        player.visible[Math.floor(unit.y) * n + Math.floor(unit.x)] === 1;
      if (
        seen &&
        unit.owner >= 0 &&
        isEnemy(game, player.id, unit.owner) &&
        UNITS[unit.kind].tags.includes("villager") &&
        !covered(unit.x, unit.y)
      ) {
        const d = Math.hypot(unit.x - x, unit.y - y) - RAID_PREFERENCE;
        if (d < bestScore) {
          bestScore = d;
          best = unit.id;
        }
      }
    }
  }
  let fallback = -1;
  let fallbackScore = Infinity;
  for (const memory of player.memory) {
    const building = buildingById(game, memory.id);
    if (
      building !== undefined &&
      isEnemy(game, player.id, building.owner) &&
      building.kind !== "wall"
    ) {
      const d = Math.hypot(building.x - x, building.y - y);
      const defended = covered(
        building.x + building.w / 2,
        building.y + building.h / 2,
      );
      const score =
        d - (building.kind === "townCenter" && siege ? BUILD_RADIUS : 0);
      if ((!defended || siege) && score < bestScore) {
        bestScore = score;
        best = building.id;
      } else if (defended && score < fallbackScore) {
        fallbackScore = score;
        fallback = building.id;
      }
    }
  }
  if (best < 0 && fallback >= 0) {
    best = size >= BIG_ARMY ? fallback : HOLD;
  }
  return best;
}
/**
 * Takes the strategic points when domination counts.
 *
 * @param ctx - the context
 */
function points(ctx: Context): void {
  const { game, player, ai } = ctx;
  if (game.settings.victory.domination && game.points.length > 0) {
    const free = ctx.army.filter(
      (u) => !ai.wave.includes(u.id) && u.order.type === "idle",
    );
    const open = game.points.filter(
      (p) => p.owner < 0 || isEnemy(game, player.id, p.owner),
    );
    if (free.length >= POINT_GROUP && open.length > 0) {
      const target =
        open[Math.floor(game.time / SECONDS_PER_MINUTE) % open.length];
      applyCommand(game, {
        type: "move",
        player: player.id,
        units: free.slice(0, POINT_GROUP).map((u) => u.id),
        x: target.x + 1 / 2,
        y: target.y + 1 / 2,
        attack: true,
        formation: "block",
      });
    }
  }
}

/**
 * Monks: kept for healing, and sent for relics when they count.
 *
 * @param ctx - the context
 */
function relics(ctx: Context): void {
  const { game, player } = ctx;
  const monastery = ctx.buildings.find(
    (b) => b.kind === "monastery" && b.complete,
  );
  if (monastery !== undefined) {
    const n = game.map.n;
    const wanted =
      (game.settings.victory.relics ? game.relics.length : 0) + HEALERS;
    if (
      ctx.monks.length < wanted &&
      monastery.queue.length === 0 &&
      affords(ctx, unitCost(player, "monk"))
    ) {
      applyCommand(game, {
        type: "train",
        player: player.id,
        building: monastery.id,
        unit: "monk",
      });
    }
    const loose = game.relics.filter(
      (r) =>
        r.keeper < 0 &&
        r.carrier < 0 &&
        player.explored[Math.floor(r.y) * n + Math.floor(r.x)] === 1,
    );
    const idle = ctx.monks.filter((m) => m.order.type === "idle");
    loose.forEach((relic, index) => {
      const monk = idle[index];
      const taken = game.units.some(
        (u) =>
          u.owner === player.id &&
          u.order.type === "relic" &&
          u.order.relic === relic.id,
      );
      if (monk !== undefined && !taken) {
        applyCommand(game, {
          type: "pickRelic",
          player: player.id,
          units: [monk.id],
          relic: relic.id,
        });
      }
    });
  }
}

/**
 * Evens out a glut at the market.
 *
 * @param ctx - the context
 */
function market(ctx: Context): void {
  const { game, player } = ctx;
  if (ctx.buildings.some((b) => b.kind === "market" && b.complete)) {
    for (const res of ["food", "wood", "stone"] as const) {
      if (player.res[res] > MARKET_HIGH) {
        applyCommand(game, {
          type: "market",
          player: player.id,
          action: "sell",
          res,
        });
      } else if (
        player.res[res] < MARKET_LOW &&
        player.res.gold > MARKET_HIGH
      ) {
        applyCommand(game, {
          type: "market",
          player: player.id,
          action: "buy",
          res,
        });
      }
    }
    // Short of gold - most of all once the mines are empty - the market
    // turns the richest other stock into gold: farms never run dry.
    if (player.res.gold < GOLD_LOW) {
      const richest = (["food", "wood", "stone"] as const).reduce((a, b) =>
        player.res[b] > player.res[a] ? b : a,
      );
      if (player.res[richest] > GOLD_SELL_FROM + ctx.reserve[richest]) {
        applyCommand(game, {
          type: "market",
          player: player.id,
          action: "sell",
          res: richest,
        });
      }
    }
  }
}
/**
 * Asks the strongest enemy for peace when losing badly.
 *
 * @param ctx - the context
 */
function diplomacy(ctx: Context): void {
  const { game, player } = ctx;
  const due =
    Math.floor(game.time / DIPLOMACY_EVERY) !==
    Math.floor(
      (game.time - DIFFICULTIES[ctx.ai.difficulty].think) / DIPLOMACY_EVERY,
    );
  if (due && ctx.ai.personality !== "aggressive") {
    const mine = strength(game, player.id);
    const enemies = game.players.filter(
      (p) => !p.defeated && isEnemy(game, player.id, p.id),
    );
    const strongest = enemies.sort(
      (a, b) => strength(game, b.id) - strength(game, a.id),
    )[0];
    if (
      strongest !== undefined &&
      mine < strength(game, strongest.id) * WEAK_SHARE &&
      !game.offers.some((o) => o.from === player.id)
    ) {
      applyCommand(game, {
        type: "diplomacy",
        player: player.id,
        other: strongest.id,
        action: "peace",
        offer: -1,
      });
    }
  }
}
