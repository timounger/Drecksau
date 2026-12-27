/**
 * The ToonShooter-only numbers, shown under the shared statistics.
 *
 * @module
 */
"use client";

import { useSyncExternalStore, type ReactElement } from "react";
import { LEVELS } from "@/games/toon-shooter/engine/levels";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";
import {
  EMPTY_SHOOTER_STATS,
  shooterStatsStore,
} from "@/games/toon-shooter/stats/shooter-stats";
import { STATS_TEXTS } from "@/i18n/collection-texts";
import { formatPercent } from "@/i18n/format";
import { clock } from "./hud";

/**
 * Renders the shooting numbers.
 *
 * @returns the card element
 */
export function ShooterStatsView(): ReactElement {
  const stats = useSyncExternalStore(
    shooterStatsStore.subscribe,
    shooterStatsStore.getSnapshot,
    shooterStatsStore.getServerSnapshot,
  );
  const empty =
    stats.shots === 0 && stats.missionsWon === 0 && stats.deaths === 0;

  const reset = () => {
    if (window.confirm(STATS_TEXTS.resetConfirm)) {
      shooterStatsStore.save(EMPTY_SHOOTER_STATS);
    }
  };

  return (
    <section
      data-testid="stats-toon-shooter"
      className="rounded-2xl border border-zinc-200 bg-white/60 p-4 dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      <header className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{T.statsTitle}</h2>
        <button
          type="button"
          disabled={empty}
          onClick={reset}
          className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-100 disabled:cursor-default disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {STATS_TEXTS.reset}
        </button>
      </header>
      {empty ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {STATS_TEXTS.nothingYet}
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          <Metric label={T.statKills} value={String(stats.kills)} />
          <Metric label={T.statShots} value={String(stats.shots)} />
          <Metric
            label={T.statAccuracy}
            value={
              stats.shots === 0
                ? STATS_TEXTS.noValue
                : formatPercent(stats.hits / stats.shots)
            }
          />
          <Metric label={T.statWon} value={String(stats.missionsWon)} />
          <Metric label={T.statDeaths} value={String(stats.deaths)} />
          {LEVELS.map((level) => {
            const best = stats.bestTimes[level.id];
            return (
              <Metric
                key={level.id}
                label={T.statBest(level.name)}
                value={best === undefined ? STATS_TEXTS.noValue : clock(best)}
              />
            );
          })}
        </dl>
      )}
    </section>
  );
}

/** One labelled number. */
function Metric({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}): ReactElement {
  return (
    <div>
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
