/**
 * The panel over the field once a match is decided: who won and how, the
 * rounds and the score at this table, and the way on - another match, other
 * fighters, or back to the collection.
 *
 * @module
 * @remarks
 * It lies over the lower part of the field, so the 3D fighters stay in sight
 * behind it: the winner cheering on the fortress, the loser sitting dazed in
 * the mud.
 */
"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import type { DuelGame } from "@/games/wurfduell/engine/types";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import { SEAT_COLORS } from "./hud";

/** Props of {@link MatchOverPanel}. */
export type MatchOverPanelProps = {
  readonly game: DuelGame;
  readonly names: readonly string[];
  /** The seat looking at it, or null at a shared device. */
  readonly viewer: number | null;
  /** Another match with the same fighters (or a rematch online). */
  readonly onPlayAgain: () => void;
  readonly playAgainLabel: string;
  /** Disables that button while waiting for the other side. */
  readonly waiting?: boolean;
  /** Back to the fighter choice, if offered here. */
  readonly onChangeFighters?: () => void;
  /** Leaves a room, if there is one. */
  readonly onLeave?: () => void;
  readonly leaveLabel?: string;
  /** One more line, e.g. that the opponent wants a rematch. */
  readonly note?: string | null;
};

/**
 * Renders the end of a match.
 *
 * @param props - the match and the buttons
 * @returns the panel
 */
export function MatchOverPanel({
  game,
  names,
  viewer,
  onPlayAgain,
  playAgainLabel,
  waiting = false,
  onChangeFighters,
  onLeave,
  leaveLabel,
  note = null,
}: MatchOverPanelProps): ReactElement {
  const winner = game.winner ?? 0;
  let title = T.winnerIs(names[winner] ?? "");
  if (viewer !== null) {
    const lost = game.endReason === "resign" ? T.resignedTitle : T.lostTitle;
    title = viewer === winner ? T.wonTitle : lost;
  }
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 flex justify-center p-2 sm:p-4">
      <div
        data-testid="wd-over"
        className="flex w-full max-w-xl flex-col items-center gap-1.5 rounded-2xl bg-white/95 p-3 text-center text-zinc-900 shadow-xl sm:gap-2 sm:p-4"
      >
        <p
          className="text-2xl font-black sm:text-3xl"
          data-testid="wd-over-title"
          style={{ color: SEAT_COLORS[winner] }}
        >
          {title}
        </p>
        <p className="text-sm text-zinc-600">
          {T.winnerIs(names[winner] ?? "")}{" "}
          {game.endReason === "resign" ? T.byResign : T.byFall}
        </p>
        <p
          className="text-sm font-semibold tabular-nums"
          data-testid="wd-rounds"
        >
          {T.rounds(game.players[0].roundWins, game.players[1].roundWins)}
          {" · "}
          {T.scoreLabel}: {names[0]}{" "}
          <span data-testid="wd-score">
            {T.score(game.players[0].wins, game.players[1].wins)}
          </span>{" "}
          {names[1]}
        </p>
        {note !== null && (
          <p className="text-sm font-medium text-amber-700">{note}</p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            data-testid="wd-play-again"
            disabled={waiting}
            onClick={onPlayAgain}
            className="cursor-pointer rounded-xl bg-amber-500 px-4 py-2 font-bold text-white hover:bg-amber-600 disabled:cursor-default disabled:opacity-60"
          >
            {playAgainLabel}
          </button>
          {onChangeFighters !== undefined && (
            <button
              type="button"
              data-testid="wd-change-fighters"
              onClick={onChangeFighters}
              className="cursor-pointer rounded-xl border border-zinc-300 px-4 py-2 text-sm font-semibold hover:bg-zinc-100"
            >
              {T.changeFighters}
            </button>
          )}
          {onLeave !== undefined && (
            <button
              type="button"
              data-testid="wd-leave"
              onClick={onLeave}
              className="cursor-pointer rounded-xl border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100"
            >
              {leaveLabel}
            </button>
          )}
          <Link
            href="/"
            data-testid="wd-to-collection"
            className="rounded-xl border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100"
          >
            {T.backToCollection}
          </Link>
        </div>
      </div>
    </div>
  );
}
