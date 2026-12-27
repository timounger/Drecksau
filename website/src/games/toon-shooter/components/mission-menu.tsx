/**
 * Choosing a mission and the difficulty, with the mouse settings and the
 * controls at hand.
 *
 * @module
 */
"use client";

import { useSyncExternalStore, type ReactElement } from "react";
import { DIFFICULTIES } from "@/games/toon-shooter/engine/enemies";
import { LEVELS } from "@/games/toon-shooter/engine/levels";
import type { Difficulty } from "@/games/toon-shooter/engine/types";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";
import {
  SENSITIVITY_MAX,
  SENSITIVITY_MIN,
  difficultySetting,
  invertSetting,
  progressSetting,
  sensitivitySetting,
} from "@/games/toon-shooter/settings/preferences";
import { shooterStatsStore } from "@/games/toon-shooter/stats/shooter-stats";
import type { StoredValue } from "@/lib/storage/stored-value";
import { clock } from "./hud";

/** Steps of the sensitivity slider. */
const SENSITIVITY_STEP = 0.1;

/** Props of {@link MissionMenu}. */
export type MissionMenuProps = {
  /** A mission was chosen. */
  readonly onStart: (levelIndex: number, difficulty: Difficulty) => void;
};

/**
 * Renders the mission choice.
 *
 * @param props - what to do with the choice
 * @returns the menu
 */
export function MissionMenu({ onStart }: MissionMenuProps): ReactElement {
  const difficulty = useStored(difficultySetting);
  const progress = useStored(progressSetting);
  const sensitivity = useStored(sensitivitySetting);
  const inverted = useStored(invertSetting);
  const stats = useStored(shooterStatsStore);

  return (
    <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-slate-900/95 to-emerald-950/95 p-4 text-white sm:p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <section>
          <h2 className="mb-2 text-lg font-bold">{T.missions}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {LEVELS.map((level, index) => {
              const open = index <= progress;
              const best = stats.bestTimes[level.id];
              return (
                <button
                  key={level.id}
                  type="button"
                  disabled={!open}
                  data-testid={`ts-mission-${index}`}
                  onClick={() => onStart(index, difficulty)}
                  className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-white/15 bg-white/10 p-3 text-left hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    borderTop: `4px solid ${level.palette.grass}`,
                  }}
                >
                  <span className="text-xs uppercase tracking-wide text-white/60">
                    {T.mission(index + 1)}
                  </span>
                  <span className="text-base font-bold">{level.name}</span>
                  <span className="text-sm text-white/80">
                    {open ? level.briefing : T.locked}
                  </span>
                  {best !== undefined && (
                    <span className="text-xs text-amber-300">
                      {T.bestTime}: {clock(best)}
                    </span>
                  )}
                  {open && (
                    <span className="mt-1 self-start rounded-lg bg-amber-500 px-3 py-1 text-sm font-semibold text-black">
                      {T.start}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">{T.difficulty}:</span>
          <div
            role="radiogroup"
            aria-label={T.difficulty}
            className="flex gap-1.5"
          >
            {DIFFICULTIES.map((level) => (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={level === difficulty}
                data-testid={`ts-difficulty-${level}`}
                onClick={() => difficultySetting.save(level)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                  level === difficulty
                    ? "border-amber-400 bg-amber-500 text-black"
                    : "border-white/30 hover:bg-white/10"
                }`}
              >
                {T.difficulties[level]}
              </button>
            ))}
          </div>
          <span className="text-sm text-white/70">
            {T.difficultyHints[difficulty]}
          </span>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 text-sm">
            <label className="flex items-center gap-3">
              <span>{T.sensitivity}</span>
              <input
                type="range"
                min={SENSITIVITY_MIN}
                max={SENSITIVITY_MAX}
                step={SENSITIVITY_STEP}
                value={sensitivity}
                onChange={(event) =>
                  sensitivitySetting.save(Number(event.target.value))
                }
                className="flex-1 accent-amber-500"
              />
              <span className="w-8 tabular-nums">
                {sensitivity.toLocaleString("de-DE")}
              </span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={inverted}
                onChange={(event) => invertSetting.save(event.target.checked)}
                className="accent-amber-500"
              />
              {T.invert}
            </label>
          </div>
          <div className="text-sm">
            <h3 className="mb-1 font-semibold">{T.controlsTitle}</h3>
            <ul className="list-disc pl-5 text-white/80">
              {T.controls.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Reads a remembered value without breaking hydration. */
function useStored<V>(store: StoredValue<V>): V {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}
