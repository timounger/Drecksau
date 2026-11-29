/**
 * Who has lost and who has won: conquest, domination of the strategic
 * points, the relics and the monument - each only when switched on.
 *
 * @module
 * @remarks
 * Checked once per second. A player is out when conquest is on and it has
 * lost every town centre (or, with "all", every building and unit). A team
 * wins when it is the last one standing, or when it has held the points,
 * all relics or a finished monument for the hold time.
 */
import { forUnitsNear } from "./cache";
import { UNITS } from "./config/units";
import { POINT_CAPTURE, POINT_RADIUS } from "./config/world";
import { emit, GAIA, isEnemy } from "./entities";
import type { Game, GameOver, Player } from "./types";

/**
 * Checks defeat and victory, once per second.
 *
 * @param game - the game
 */
export function stepVictory(game: Game): void {
  if (game.over === null) {
    capturePoints(game);
    for (const player of game.players) {
      if (!player.defeated && isBeaten(game, player)) {
        defeat(game, player);
      }
    }
    const teams = new Set(
      game.players.filter((p) => !p.defeated).map((p) => p.team),
    );
    const victory = game.settings.victory;
    let over: GameOver | null = null;
    // A game that began without enemies (the tutorial) has no conquest end.
    const rivals = new Set(game.settings.players.map((p) => p.team)).size > 1;
    if (teams.size <= 1 && rivals) {
      over = {
        team: teams.size === 1 ? [...teams][0] : -1,
        reason: "conquest",
        at: game.time,
      };
    }
    if (over === null && victory.domination) {
      over = hold(game, "domination", pointsTeam(game), "domination");
    }
    if (over === null && victory.relics) {
      over = hold(game, "relics", relicsTeam(game), "relics");
    }
    if (over === null && victory.monument) {
      over = hold(game, "monument", monumentTeam(game), "monument");
    }
    const limit = (game.settings.timeLimit ?? 0) * SECONDS_PER_MINUTE;
    if (over === null && limit > 0 && game.time >= limit) {
      over = { team: bestTeam(game), reason: "score", at: game.time };
    }
    if (
      over !== null &&
      (game.settings.mode !== "campaign" || over.reason === "score")
    ) {
      game.over = over;
    } else if (over !== null && over.reason === "conquest") {
      game.over = over;
    }
  }
}

/**
 * Marks a player as beaten and removes what is left of it.
 *
 * @param game - the game
 * @param player - the player
 */
export function defeat(game: Game, player: Player): void {
  player.defeated = true;
  for (const unit of game.units) {
    if (unit.owner === player.id) {
      unit.hp = 0;
    }
  }
  emit(game, { type: "defeated", owner: player.id });
}

/**
 * Whether a player has lost everything that counts.
 *
 * @param game - the game
 * @param player - the player
 * @returns true when beaten
 */
function isBeaten(game: Game, player: Player): boolean {
  const conquest = game.settings.victory.conquest;
  let beaten = false;
  if (conquest === "towns") {
    const towns = game.buildings.some(
      (b) => b.owner === player.id && b.kind === "townCenter",
    );
    // Without a town centre a player can still found one with villagers;
    // it is beaten only once neither is left.
    const villagers = game.units.some(
      (u) => u.owner === player.id && UNITS[u.kind].tags.includes("villager"),
    );
    beaten = !towns && !villagers;
    if (!towns && villagers) {
      const canFound = player.age >= 1;
      beaten = !canFound;
    }
  } else if (conquest === "all") {
    const units = game.units.some(
      (u) => u.owner === player.id && UNITS[u.kind].pop > 0,
    );
    const buildings = game.buildings.some(
      (b) => b.owner === player.id && b.kind !== "wall" && b.kind !== "gate",
    );
    beaten = !units && !buildings;
  }
  return beaten;
}

/**
 * Keeps count of how long one team has held a lead.
 *
 * @param game - the game
 * @param kind - which victory
 * @param team - the team leading, -1 for none
 * @param reason - the reason if it wins
 * @returns the end of the game, or null
 */
function hold(
  game: Game,
  kind: "domination" | "relics" | "monument",
  team: number,
  reason: GameOver["reason"],
): GameOver | null {
  const record = game.holds[kind];
  let over: GameOver | null = null;
  if (team < 0) {
    record.team = -1;
    record.since = game.time;
  } else if (record.team !== team) {
    record.team = team;
    record.since = game.time;
  } else if (game.time - record.since >= game.settings.victory.holdSeconds) {
    over = { team, reason, at: game.time };
  }
  return over;
}

/**
 * The team owning every strategic point, or -1.
 *
 * @param game - the game
 * @returns the team
 */
function pointsTeam(game: Game): number {
  const owners = game.points.map((point) =>
    point.owner >= 0 ? game.players[point.owner].team : -1,
  );
  return owners.length > 0 &&
    owners.every((team) => team >= 0 && team === owners[0])
    ? owners[0]
    : -1;
}

/**
 * The team keeping every relic in its monasteries, or -1.
 *
 * @param game - the game
 * @returns the team
 */
function relicsTeam(game: Game): number {
  const teams = game.relics.map((relic) => {
    const keeper = game.buildings.find((b) => b.id === relic.keeper);
    return keeper === undefined ? -1 : game.players[keeper.owner].team;
  });
  return teams.length > 0 &&
    teams.every((team) => team >= 0 && team === teams[0])
    ? teams[0]
    : -1;
}

/**
 * The team of the first finished monument, or -1.
 *
 * @param game - the game
 * @returns the team
 */
function monumentTeam(game: Game): number {
  const monument = game.buildings.find(
    (b) => b.kind === "monument" && b.complete,
  );
  return monument === undefined ? -1 : game.players[monument.owner].team;
}

/**
 * Units near a strategic point take it when no enemy is near.
 *
 * @param game - the game
 */
function capturePoints(game: Game): void {
  for (const point of game.points) {
    const present = new Set<number>();
    forUnitsNear(
      game,
      point.x + 1 / 2,
      point.y + 1 / 2,
      POINT_RADIUS,
      (unit) => {
        if (
          unit.owner !== GAIA &&
          UNITS[unit.kind].pass !== "water" &&
          UNITS[unit.kind].tags.length > 0
        ) {
          present.add(unit.owner);
        }
      },
    );
    const players = [...present];
    const contested = players.some((a) =>
      players.some((b) => isEnemy(game, a, b)),
    );
    const taker = players.length > 0 && !contested ? players[0] : -1;
    if (taker >= 0 && (point.owner < 0 || isEnemy(game, taker, point.owner))) {
      if (point.taker !== taker) {
        point.taker = taker;
        point.capture = 0;
      }
      point.capture += 1 / POINT_CAPTURE;
      if (point.capture >= 1) {
        point.owner = taker;
        point.capture = 0;
        point.taker = -1;
        emit(game, { type: "point", owner: taker, id: point.id });
      }
    } else if (taker < 0 && !contested) {
      point.capture = Math.max(0, point.capture - 1 / POINT_CAPTURE);
    }
  }
}

/** Seconds per minute, for the time limit. */
const SECONDS_PER_MINUTE = 60;

/** Score weights: per resource gathered, kill, razed building, technology, age and living unit. */
const SCORE = {
  gathered: 0.1,
  kill: 10,
  razed: 25,
  tech: 20,
  age: 100,
  unit: 2,
} as const;

/**
 * A player's score: economy, fights won, progress and what it has left.
 *
 * @param game - the game
 * @param player - the player id
 * @returns the score
 */
export function scoreOf(game: Game, player: number): number {
  const p = game.players[player];
  const gathered = Object.values(p.stats.gathered).reduce(
    (sum, value) => sum + value,
    0,
  );
  return Math.round(
    gathered * SCORE.gathered +
      p.stats.killed * SCORE.kill +
      p.stats.razed * SCORE.razed +
      p.stats.researched * SCORE.tech +
      p.age * SCORE.age +
      p.popUsed * SCORE.unit,
  );
}

/**
 * The team with the highest summed score of its players still in the game.
 *
 * @param game - the game
 * @returns the team
 */
function bestTeam(game: Game): number {
  const totals = new Map<number, number>();
  for (const p of game.players) {
    if (!p.defeated) {
      totals.set(p.team, (totals.get(p.team) ?? 0) + scoreOf(game, p.id));
    }
  }
  let best = -1;
  let bestScore = -Infinity;
  for (const [team, score] of [...totals].sort((a, b) => a[0] - b[0])) {
    if (score > bestScore) {
      bestScore = score;
      best = team;
    }
  }
  return best;
}
