/**
 * The heads-up display over the 3D field: both fighters' panels with
 * weakness, special meter and rounds won, the round, the turn count and the
 * wind, and the angle and power while aiming.
 *
 * @module
 * @remarks
 * Plain HTML over the canvas, so the text stays sharp on every screen and can
 * be read by tests. It never takes a click - the pointer goes through to the
 * field, where the throw is pulled.
 */
"use client";

import type { ReactElement } from "react";
import { characterById, specialOf } from "@/games/wurfduell/engine/characters";
import type { DuelGame } from "@/games/wurfduell/engine/types";
import type { HudFighter, HudState } from "@/games/wurfduell/hooks/use-arena";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import { FighterPortrait } from "./portraits";

/** Each seat's colour: blue on the left, orange on the right. */
export const SEAT_COLORS: readonly string[] = ["#2f6fdb", "#f97316"];

/** A whole, for CSS percentages. */
const PERCENT = 100;

/** Weakness from which the bar turns orange, and red. */
const WARN_WEAKNESS = 40;
const DANGER_WEAKNESS = 70;

/** Props of {@link Hud}. */
export type HudProps = {
  readonly game: DuelGame;
  readonly names: readonly string[];
  readonly hud: HudState;
  /** The aim while somebody here is aiming, or null. */
  readonly aim: { readonly angle: number; readonly power: number } | null;
};

/**
 * Renders the display over the field.
 *
 * @param props - the match, the numbers of the moment and the aim
 * @returns the overlay
 */
export function Hud({ game, names, hud, aim }: HudProps): ReactElement {
  const active = game.phase === "throw" && !hud.flying ? game.turn : null;
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-1.5 sm:p-3">
      <div className="flex items-start justify-between gap-1.5 sm:gap-3">
        <Panel
          game={game}
          seat={0}
          name={names[0] ?? ""}
          shown={hud.fighters[0]}
          active={active === 0}
        />
        <Middle game={game} hud={hud} />
        <Panel
          game={game}
          seat={1}
          name={names[1] ?? ""}
          shown={hud.fighters[1]}
          active={active === 1}
        />
      </div>
      {hud.banner !== null && (
        <p
          data-testid="wd-banner"
          className="self-center rounded-2xl bg-black/55 px-6 py-2 text-3xl font-black text-white shadow-lg sm:text-5xl"
        >
          {hud.banner}
        </p>
      )}
      {aim !== null ? (
        <div
          data-testid="wd-aim"
          className="flex items-center gap-2 self-center rounded-xl bg-black/55 px-3 py-1.5 text-xs font-semibold text-white tabular-nums sm:text-sm"
        >
          <span data-testid="wd-angle">{T.angle(aim.angle)}</span>
          <span className="h-2.5 w-24 overflow-hidden rounded-full bg-white/25 sm:w-36">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${aim.power * PERCENT}%`,
                background: "linear-gradient(90deg, #4ade80, #facc15, #ef4444)",
              }}
            />
          </span>
          <span data-testid="wd-power">{T.power(aim.power)}</span>
        </div>
      ) : (
        <span />
      )}
    </div>
  );
}

/** One fighter's panel. */
function Panel({
  game,
  seat,
  name,
  shown,
  active,
}: {
  readonly game: DuelGame;
  readonly seat: number;
  readonly name: string;
  readonly shown: HudFighter;
  readonly active: boolean;
}): ReactElement {
  const player = game.players[seat];
  const def =
    player.character === null ? null : characterById(player.character);
  const special = def === null ? null : specialOf(def);
  const need = Math.floor(game.bestOf / 2) + 1;
  const tone =
    shown.weakness >= DANGER_WEAKNESS
      ? "#ef4444"
      : shown.weakness >= WARN_WEAKNESS
        ? "#f59e0b"
        : "#22c55e";
  return (
    <div
      data-testid={`wd-panel-${seat}`}
      data-active={active}
      className={`flex w-[42%] max-w-72 min-w-0 flex-col gap-1 rounded-xl bg-white/85 p-1.5 text-zinc-900 shadow-md backdrop-blur transition sm:p-2 ${
        active ? "ring-4" : "opacity-90"
      } ${seat === 1 ? "items-end text-right" : ""}`}
      style={{ ["--tw-ring-color" as string]: SEAT_COLORS[seat] }}
    >
      <div
        className={`flex w-full items-center gap-1.5 ${seat === 1 ? "flex-row-reverse" : ""}`}
      >
        {player.character !== null && (
          <FighterPortrait
            character={player.character}
            facing={seat === 0 ? 1 : -1}
            className="h-9 w-8 shrink-0 sm:h-12 sm:w-10"
          />
        )}
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-xs font-black sm:text-sm"
            style={{ color: SEAT_COLORS[seat] }}
          >
            {name}
          </p>
          <p className="truncate text-[0.65rem] text-zinc-600 sm:text-xs">
            {def?.name}
          </p>
        </div>
        <span
          className="flex gap-0.5"
          aria-label={T.rounds(shown.roundWins, need)}
        >
          {Array.from({ length: need }, (_, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full border border-zinc-500"
              style={{
                backgroundColor:
                  i < shown.roundWins ? SEAT_COLORS[seat] : "transparent",
              }}
            />
          ))}
        </span>
      </div>
      <div className="w-full">
        <div
          className={`flex justify-between text-[0.6rem] font-semibold sm:text-[0.7rem] ${seat === 1 ? "flex-row-reverse" : ""}`}
        >
          <span>{T.weakness}</span>
          <span data-testid={`wd-weakness-${seat}`} className="tabular-nums">
            {shown.weakness} %
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-300 sm:h-2.5">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${seat === 1 ? "ml-auto" : ""}`}
            style={{ width: `${shown.weakness}%`, backgroundColor: tone }}
          />
        </div>
      </div>
      {special !== null && (
        <div
          className={`flex w-full items-center gap-1 text-[0.6rem] sm:text-[0.7rem] ${seat === 1 ? "flex-row-reverse" : ""}`}
        >
          <span aria-hidden="true">{special.icon}</span>
          <span className="flex flex-1 gap-0.5">
            {Array.from({ length: special.charge }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${i < shown.meter ? (shown.ready ? "animate-pulse bg-violet-500" : "bg-violet-400") : "bg-zinc-300"}`}
              />
            ))}
          </span>
          <span
            data-testid={`wd-meter-${seat}`}
            className={`font-bold ${shown.ready ? "text-violet-700" : "text-zinc-500"}`}
          >
            {shown.ready ? T.specialReady : `${shown.meter}/${special.charge}`}
          </span>
        </div>
      )}
      <Chips shown={shown} seat={seat} />
    </div>
  );
}

/** What lingers on a fighter: an armed defence, ice, a wobble. */
function Chips({
  shown,
  seat,
}: {
  readonly shown: HudFighter;
  readonly seat: number;
}): ReactElement | null {
  const chips: { key: string; text: string; tone: string }[] = [];
  if (shown.guard !== null) {
    chips.push({
      key: "guard",
      text: T.guards[shown.guard],
      tone: "bg-violet-600",
    });
  }
  if (shown.iced) {
    chips.push({ key: "ice", text: T.iced, tone: "bg-sky-500" });
  }
  if (shown.shaky) {
    chips.push({ key: "shaky", text: T.shaky, tone: "bg-orange-500" });
  }
  return chips.length === 0 ? null : (
    <div
      className={`flex flex-wrap gap-1 ${seat === 1 ? "justify-end" : ""}`}
      data-testid={`wd-chips-${seat}`}
    >
      {chips.map((chip) => (
        <span
          key={chip.key}
          className={`rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold text-white sm:text-[0.65rem] ${chip.tone}`}
        >
          {chip.text}
        </span>
      ))}
    </div>
  );
}

/** The round, the turn count and the wind. */
function Middle({
  game,
  hud,
}: {
  readonly game: DuelGame;
  readonly hud: HudState;
}): ReactElement {
  const wind = hud.wind;
  let windText: string = T.windOff;
  if (game.windOn) {
    windText = wind === 0 ? T.windCalm : `${Math.abs(wind)}`;
  }
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <p
        data-testid="wd-round"
        className="rounded-lg bg-black/55 px-2 py-0.5 text-[0.65rem] font-bold whitespace-nowrap text-white sm:text-sm"
      >
        {T.roundOf(hud.round, game.bestOf)}
      </p>
      <p
        data-testid="wd-turn-count"
        className="rounded-lg bg-black/40 px-2 py-0.5 text-[0.6rem] font-semibold text-white sm:text-xs"
      >
        {T.turnCount(hud.turnNumber)}
      </p>
      <p
        data-testid="wd-wind"
        className="flex items-center gap-1 rounded-lg bg-black/40 px-2 py-0.5 text-[0.6rem] font-semibold whitespace-nowrap text-white sm:text-xs"
      >
        {T.wind}
        {game.windOn && wind < 0 && (
          <span aria-hidden="true">
            {"←".repeat(Math.ceil(Math.abs(wind) / 2))}
          </span>
        )}
        <span>{windText}</span>
        {game.windOn && wind > 0 && (
          <span aria-hidden="true">{"→".repeat(Math.ceil(wind / 2))}</span>
        )}
      </p>
    </div>
  );
}
