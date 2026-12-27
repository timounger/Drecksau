/**
 * ToonShooter's own numbers: enemies felled, shots and hits, missions won and
 * the best time on each mission.
 *
 * @module
 * @remarks
 * The shared statistics count missions, wins and play time for every game.
 * What only a shooter has lives here, in a card of its own on the statistics
 * page.
 */
import { storageKey } from "@/lib/storage/local-store";
import {
  createStoredValue,
  type StoredValue,
} from "@/lib/storage/stored-value";

/** What is counted. */
export type ShooterStats = {
  readonly kills: number;
  readonly shots: number;
  readonly hits: number;
  readonly missionsWon: number;
  /** Times the soldier fell. */
  readonly deaths: number;
  /** Fastest win per mission id, in seconds. */
  readonly bestTimes: Readonly<Record<string, number>>;
};

/** Nothing played yet. */
export const EMPTY_SHOOTER_STATS: ShooterStats = {
  kills: 0,
  shots: 0,
  hits: 0,
  missionsWon: 0,
  deaths: 0,
  bestTimes: {},
};

/** Schema version of the stored numbers. */
const VERSION = 1;

/** The stored numbers, readable by React. */
export const shooterStatsStore: StoredValue<ShooterStats> = createStoredValue(
  storageKey("toon-shooter", "shooter-stats"),
  VERSION,
  EMPTY_SHOOTER_STATS,
  isShooterStats,
);

/** One finished mission, as it is counted. */
export type MissionResult = {
  readonly levelId: string;
  readonly won: boolean;
  readonly seconds: number;
  readonly kills: number;
  readonly shots: number;
  readonly hits: number;
};

/**
 * Counts one finished mission.
 *
 * @param stats - the numbers so far
 * @param result - how it went
 * @returns the updated numbers
 */
export function withMission(
  stats: ShooterStats,
  result: MissionResult,
): ShooterStats {
  const best = stats.bestTimes[result.levelId];
  const faster = result.won && (best === undefined || result.seconds < best);
  return {
    kills: stats.kills + result.kills,
    shots: stats.shots + result.shots,
    hits: stats.hits + result.hits,
    missionsWon: stats.missionsWon + (result.won ? 1 : 0),
    deaths: stats.deaths + (result.won ? 0 : 1),
    bestTimes: faster
      ? { ...stats.bestTimes, [result.levelId]: result.seconds }
      : stats.bestTimes,
  };
}

/**
 * Updates the stored numbers.
 *
 * @param change - what to do to them
 */
export function updateShooterStats(
  change: (stats: ShooterStats) => ShooterStats,
): void {
  shooterStatsStore.save(change(shooterStatsStore.load()));
}

/** Whether a stored value still has the shape of the numbers. */
function isShooterStats(value: unknown): value is ShooterStats {
  const stats = value as ShooterStats;
  return (
    typeof value === "object" &&
    value !== null &&
    [
      stats.kills,
      stats.shots,
      stats.hits,
      stats.missionsWon,
      stats.deaths,
    ].every((n) => Number.isInteger(n) && n >= 0) &&
    typeof stats.bestTimes === "object" &&
    stats.bestTimes !== null
  );
}
