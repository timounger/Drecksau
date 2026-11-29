/**
 * A whole game of Dawn of Kingdoms: setting one up on a fresh map and the
 * fixed simulation step that runs every system in a set order.
 *
 * @module
 * @remarks
 * Deterministic and independent of the frame rate: time only moves in
 * steps of {@link TICK}, all chance comes from the game's own random
 * state, and players only act through commands. The same seed, settings
 * and commands at the same steps give the same game on every machine
 * running the same engine - what lockstep multiplayer needs.
 */
import { createAi } from "./ai";
import { stepAi } from "./ai";
import { cacheOf } from "./cache";
import { stepBuildingFire, stepProjectiles } from "./combat";
import { CIVS } from "./config/civs";
import { BUILDINGS } from "./config/buildings";
import {
  MAP_TILES,
  MARKET_START_PRICE,
  SAVE_VERSION,
  START_RES,
  START_VILLAGERS,
  TICK,
  TICKS_PER_SECOND,
} from "./config/world";
import { stepDiplomacy } from "./diplomacy";
import { stepEconomySecond } from "./economy";
import {
  addBuilding,
  addNode,
  addUnit,
  countPopulation,
  GAIA,
  sweepDead,
} from "./entities";
import { stepFog } from "./fog";
import { generateMap } from "./map-gen";
import { setupMission, stepMission } from "./missions";
import { stepMorale } from "./morale";
import { stepUnits } from "./orders";
import { nearestFree } from "./pathfinding";
import { stepProduction } from "./production";
import { stepVictory } from "./victory";
import type { Game, GameSettings, Player, Relation } from "./types";

export { TICK };

/** Mixed into the seed so the game's chance differs from the map's. */
const RNG_SALT = 0x2545;

/** Look variants of resource nodes. */
const LOOKS = 4;

/** Primes that spread the look variants. */
const LOOK_X = 7;
const LOOK_Y = 3;

/**
 * The look variant of a node at a tile.
 *
 * @param x - tile x
 * @param y - tile y
 * @returns the variant
 */
function lookOf(x: number, y: number): number {
  return Math.abs(Math.floor(x) * LOOK_X + Math.floor(y) * LOOK_Y) % LOOKS;
}

/** Events kept when nobody drains them (headless runs). */
const EVENT_LIMIT = 600;

/** Relics on every map. */
const RELICS = 4;

/** Strategic points when domination counts. */
const POINTS = 3;

/** Seconds between the first thoughts of the computer players. */
const THINK_STAGGER = 0.35;

/** Player names when none are given. */
const NAMES: readonly string[] = [
  "Du",
  "Graf Arnulf",
  "Fürstin Hedwig",
  "Herzog Konrad",
  "Gräfin Irmgard",
  "Markgraf Otwin",
  "Äbtissin Reinhild",
  "Burgvogt Ekbert",
];

/**
 * Starts a new game.
 *
 * @param seed - the map and game seed
 * @param settings - mode, map, players and victory
 * @returns the game
 */
export function createGame(seed: number, settings: GameSettings): Game {
  const n = MAP_TILES[settings.mapSize];
  const generated = generateMap({
    seed,
    n,
    type: settings.mapType,
    players: settings.players.length,
    resources: settings.resources,
    relics: RELICS,
    points: settings.victory.domination ? POINTS : 0,
  });
  const players: Player[] = settings.players.map((setup, index) => {
    const relations: Relation[] = settings.players.map((other, k) =>
      k === index || other.team === setup.team ? "ally" : "war",
    );
    return {
      id: index,
      name:
        setup.name !== undefined && setup.name !== ""
          ? setup.name
          : setup.human
            ? NAMES[0]
            : NAMES[index % NAMES.length],
      civ: setup.civ,
      color: setup.color ?? index,
      team: setup.team,
      human: setup.human,
      res: { ...START_RES },
      age: 0,
      techs: [],
      popCap: 0,
      popUsed: 0,
      stats: {
        gathered: { food: 0, wood: 0, gold: 0, stone: 0 },
        trained: 0,
        lost: 0,
        killed: 0,
        built: 0,
        razed: 0,
        researched: 0,
      },
      defeated: false,
      explored: new Uint8Array(n * n).fill(settings.revealed ? 1 : 0),
      visible: new Uint8Array(n * n),
      memory: [],
      modVersion: 0,
      ai: setup.human
        ? null
        : createAi(
            setup.personality,
            setup.difficulty,
            1 + index * THINK_STAGGER,
          ),
      relations,
      agreements: [],
    };
  });
  const game: Game = {
    version: SAVE_VERSION,
    seed,
    rng: seed ^ RNG_SALT,
    tick: 0,
    time: 0,
    settings,
    map: {
      n,
      terrain: generated.terrain,
      starts: generated.starts,
      stumps: new Uint8Array(n * n),
    },
    players,
    units: [],
    buildings: [],
    nodes: [],
    relics: [],
    points: [],
    projectiles: [],
    nextId: 1,
    navVersion: 0,
    prices: {
      food: MARKET_START_PRICE,
      wood: MARKET_START_PRICE,
      stone: MARKET_START_PRICE,
    },
    offers: [],
    holds: {
      domination: { team: -1, since: 0 },
      relics: { team: -1, since: 0 },
      monument: { team: -1, since: 0 },
    },
    mission: { done: [], failed: [], fired: [] },
    over: null,
    events: [],
  };
  cacheOf(game);
  for (const node of generated.nodes) {
    addNode(
      game,
      node.kind,
      node.x,
      node.y,
      node.amount,
      lookOf(node.x, node.y),
    );
  }
  players.forEach((player, index) => {
    const start = generated.starts[index];
    addBuilding(game, "townCenter", player.id, start.x, start.y, true);
    const size = BUILDINGS.townCenter.size;
    for (let k = 0; k < START_VILLAGERS; k += 1) {
      placeUnit(game, "villager", player.id, start.x + k, start.y + size + 1);
    }
    placeUnit(game, "scout", player.id, start.x + size + 1, start.y + size / 2);
  });
  for (const spot of generated.deer) {
    const deer = placeUnit(game, "deer", GAIA, spot.x + 1 / 2, spot.y + 1 / 2);
    deer.homeX = deer.x;
    deer.homeY = deer.y;
  }
  for (const spot of generated.wolves) {
    const wolf = placeUnit(game, "wolf", GAIA, spot.x + 1 / 2, spot.y + 1 / 2);
    wolf.homeX = wolf.x;
    wolf.homeY = wolf.y;
  }
  for (const spot of generated.relics) {
    game.relics.push({
      id: game.nextId,
      x: spot.x + 1 / 2,
      y: spot.y + 1 / 2,
      carrier: -1,
      keeper: -1,
    });
    game.nextId += 1;
  }
  for (const spot of generated.points) {
    game.points.push({
      id: game.nextId,
      x: spot.x,
      y: spot.y,
      owner: -1,
      capture: 0,
      taker: -1,
    });
    game.nextId += 1;
  }
  setupMission(game);
  countPopulation(game);
  stepFog(game, true);
  return game;
}

/**
 * Adds a unit on the nearest free tile to a point.
 *
 * @param game - the game
 * @param kind - the unit kind
 * @param owner - the player or gaia
 * @param x - wanted x
 * @param y - wanted y
 * @returns the unit
 */
export function placeUnit(
  game: Game,
  kind: Parameters<typeof addUnit>[1],
  owner: number,
  x: number,
  y: number,
): ReturnType<typeof addUnit> {
  const n = game.map.n;
  const pass =
    kind === "fishingBoat" ||
    kind === "warGalley" ||
    kind === "transportShip" ||
    kind === "tradeShip" ||
    kind === "heavyWarship"
      ? "water"
      : "land";
  const tile = nearestFree(game, x, y, pass, owner);
  const tx = tile >= 0 ? (tile % n) + 1 / 2 : x;
  const ty = tile >= 0 ? Math.floor(tile / n) + 1 / 2 : y;
  return addUnit(game, kind, owner, tx, ty);
}

/**
 * Advances the game by one fixed step.
 *
 * @param game - the game
 */
export function stepGame(game: Game): void {
  if (game.over === null) {
    game.tick += 1;
    game.time = game.tick / TICKS_PER_SECOND;
    const second = game.tick % TICKS_PER_SECOND === 0;
    countPopulation(game);
    stepUnits(game);
    stepProjectiles(game);
    stepBuildingFire(game);
    stepProduction(game);
    stepFog(game, false);
    if (second) {
      stepEconomySecond(game);
      stepMorale(game);
      stepDiplomacy(game);
      stepVictory(game);
    }
    stepAi(game);
    stepMission(game);
    sweepDead(game);
    if (game.events.length > EVENT_LIMIT) {
      game.events.splice(0, game.events.length - EVENT_LIMIT);
    }
  }
}

/**
 * Runs the game for a span of game time.
 *
 * @param game - the game
 * @param seconds - game seconds
 */
export function runFor(game: Game, seconds: number): void {
  const steps = Math.round(seconds * TICKS_PER_SECOND);
  for (let i = 0; i < steps && game.over === null; i += 1) {
    stepGame(game);
  }
}

/**
 * The civilisation info of a player, for the screens.
 *
 * @param game - the game
 * @param player - the player id
 * @returns its civilisation entry
 */
export function civOf(
  game: Game,
  player: number,
): (typeof CIVS)[keyof typeof CIVS] {
  return CIVS[game.players[player].civ];
}
