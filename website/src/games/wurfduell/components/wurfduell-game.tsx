/**
 * Wurfduell on this device: choosing the way to play and the fighters, the
 * field and the end of the match.
 *
 * @module
 * @remarks
 * Two ways to play here - against the computer, or two players at one device
 * who hand it over between turns - chosen above the fighter cards. Online is
 * the button in the header, the same as in every online game of the
 * collection.
 */
"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from "react";
import { GameHeader } from "@/components/game-header";
import { DIFFICULTIES } from "@/games/wurfduell/engine/ai";
import type { CharacterId, DuelGame } from "@/games/wurfduell/engine/types";
import {
  createSoundPlayer,
  type SoundPlayer,
} from "@/games/wurfduell/audio/sounds";
import {
  useWurfduell,
  type LocalDuel,
} from "@/games/wurfduell/hooks/use-wurfduell";
import { WURFDUELL_RULES } from "@/games/wurfduell/i18n/rules";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import {
  bestOfSetting,
  difficultySetting,
  lastCharacterSetting,
  modeSetting,
  mutedSetting,
  secondCharacterSetting,
  windSetting,
  type LocalMode,
} from "@/games/wurfduell/settings/preferences";
import type { StoredValue } from "@/lib/storage/stored-value";
import { ArenaView } from "./arena-view";
import { CharacterPicker } from "./character-picker";
import { SEAT_COLORS } from "./hud";
import { MatchOverPanel } from "./match-over-panel";

/** The ways to play here, in button order. */
const MODES: readonly LocalMode[] = ["computer", "hotseat"];

/** The computer's seat. */
const COMPUTER = 1;

/**
 * Renders the game on this device.
 *
 * @returns the screen
 */
export function WurfduellGame(): ReactElement {
  const difficulty = useStored(difficultySetting);
  const mode = useStored(modeSetting);
  const bestOf = useStored(bestOfSetting);
  const windOn = useStored(windSetting);
  const names = useMemo(
    () =>
      mode === "computer"
        ? [T.you, `${T.computer} (${T.difficulties[difficulty]})`]
        : [T.player(1), T.player(2)],
    [difficulty, mode],
  );
  const rules = useMemo(() => ({ bestOf, windOn }), [bestOf, windOn]);
  const duel = useWurfduell(mode, names, difficulty, rules);
  const sound = useGameSound();
  const game = duel.game;
  const picking = game === null || game.phase === "pick";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4">
      <GameHeader rules={WURFDUELL_RULES} title={T.title} subtitle={T.tagline}>
        {game !== null && (
          <button
            type="button"
            data-testid="wd-new-match"
            onClick={duel.reset}
            className="cursor-pointer rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {T.newMatch}
          </button>
        )}
        <Link
          href="/wurfduell/online"
          data-testid="wd-online-link"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {T.online}
        </Link>
        <Link
          href="/wurfduell/einstellungen"
          data-testid="wd-settings-link"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {T.settings}
        </Link>
        <Link
          href="/wurfduell/statistik"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {T.statistics}
        </Link>
      </GameHeader>
      {picking ? (
        <LocalPick
          game={game}
          mode={mode}
          names={names}
          difficulty={difficulty}
          onPick={(seat, character) => {
            sound.resume();
            duel.pick(seat, character);
          }}
          sound={sound}
        />
      ) : (
        <LocalField
          game={game}
          names={names}
          duel={duel}
          sound={sound}
          mode={mode}
        />
      )}
    </div>
  );
}

/**
 * The sound player, following the stored switch.
 *
 * @returns the player for this screen
 */
export function useGameSound(): SoundPlayer {
  const sound = useMemo(() => createSoundPlayer(true), []);
  const muted = useStored(mutedSetting);
  useEffect(() => {
    sound.setMuted(muted);
  }, [muted, sound]);
  return sound;
}

/** Reads a remembered value without breaking hydration. */
function useStored<V>(store: StoredValue<V>): V {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}

/** Choosing the way to play and the fighters, one player after the other. */
function LocalPick({
  game,
  mode,
  names,
  difficulty,
  onPick,
  sound,
}: {
  readonly game: DuelGame | null;
  readonly mode: LocalMode;
  readonly names: readonly string[];
  readonly difficulty: (typeof DIFFICULTIES)[number];
  readonly onPick: (seat: number, character: CharacterId) => void;
  readonly sound: SoundPlayer;
}): ReactElement {
  const firstRemembered = useStored(lastCharacterSetting);
  const secondRemembered = useStored(secondCharacterSetting);
  const [chosen, setChosen] = useState<(CharacterId | null)[]>([null, null]);
  const seat = game !== null && game.players[0].character !== null ? 1 : 0;
  const store = seat === 0 ? lastCharacterSetting : secondCharacterSetting;
  const selected =
    chosen[seat] ?? (seat === 0 ? firstRemembered : secondRemembered);
  const confirm = useCallback(() => {
    sound.play("pick");
    store.save(selected);
    onPick(seat, selected);
  }, [onPick, seat, selected, sound, store]);

  return (
    <div className="flex flex-col gap-4">
      {game === null && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-white/60 p-3 dark:border-zinc-800 dark:bg-zinc-900/40">
          <span className="text-sm font-semibold">{T.modeTitle}:</span>
          <div
            role="radiogroup"
            aria-label={T.modeTitle}
            className="flex flex-wrap gap-1.5"
          >
            {MODES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={option === mode}
                data-testid={`wd-mode-${option}`}
                onClick={() => modeSetting.save(option)}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-semibold ${
                  option === mode
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                }`}
              >
                {T.modes[option]}
              </button>
            ))}
          </div>
          {mode === "computer" && (
            <div
              role="radiogroup"
              aria-label={T.difficultyTitle}
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="text-sm">{T.difficulty}</span>
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={level === difficulty}
                  data-testid={`wd-difficulty-${level}`}
                  onClick={() => difficultySetting.save(level)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    level === difficulty
                      ? "border-amber-500 bg-amber-500 text-white"
                      : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  }`}
                >
                  {T.difficulties[level]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <CharacterPicker
        title={
          mode === "hotseat" ? T.pickTitleFor(names[seat] ?? "") : T.pickTitle
        }
        accent={SEAT_COLORS[seat]}
        selected={selected}
        onSelect={(id) => {
          sound.play("pick");
          setChosen((now) => now.map((c, i) => (i === seat ? id : c)));
        }}
        onConfirm={confirm}
      />
    </div>
  );
}

/** The field, and the end-of-match panel over it. */
function LocalField({
  game,
  names,
  duel,
  sound,
  mode,
}: {
  readonly game: DuelGame;
  readonly names: readonly string[];
  readonly duel: LocalDuel;
  readonly sound: SoundPlayer;
  readonly mode: LocalMode;
}): ReactElement {
  const over = game.phase === "over" && duel.settled;
  return (
    <ArenaView
      game={game}
      names={names}
      controlSeats={duel.seats}
      onThrow={duel.throwFor}
      sound={sound}
      onSettled={duel.settle}
      onResign={duel.resign}
      handover={mode === "hotseat"}
      computerSeat={mode === "computer" ? COMPUTER : null}
      overlay={
        over ? (
          <MatchOverPanel
            game={game}
            names={names}
            viewer={mode === "computer" ? 0 : null}
            onPlayAgain={duel.playAgain}
            playAgainLabel={T.playAgain}
            onChangeFighters={duel.changeFighters}
          />
        ) : null
      }
    />
  );
}
