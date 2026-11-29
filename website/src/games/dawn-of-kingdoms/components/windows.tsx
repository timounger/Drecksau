/**
 * The windows over the map: diplomacy, market, the technology overview,
 * mission goals, controls, the pause menu with saving and loading, the
 * tutorial guide and the end of the game.
 *
 * @module
 */
"use client";

import type { ReactElement, ReactNode } from "react";
import { localPlayer } from "@/games/dawn-of-kingdoms/hooks/local-player";
import { PLAYER_CSS } from "@/games/dawn-of-kingdoms/engine/config/civs";
import { TECHS, TECH_IDS } from "@/games/dawn-of-kingdoms/engine/config/techs";
import {
  MARKET_LOT,
  RESOURCES,
} from "@/games/dawn-of-kingdoms/engine/config/world";
import { marketQuote } from "@/games/dawn-of-kingdoms/engine/economy";
import { missionById } from "@/games/dawn-of-kingdoms/engine/missions";
import { isQueued } from "@/games/dawn-of-kingdoms/engine/production";
import { scoreOf } from "@/games/dawn-of-kingdoms/engine/victory";
import { TUTORIAL_STEPS } from "@/games/dawn-of-kingdoms/engine/tutorial";
import type { Game } from "@/games/dawn-of-kingdoms/engine/types";
import { type DokState } from "@/games/dawn-of-kingdoms/hooks/use-dok";
import {
  AGE_NAMES,
  BUILDING_NAMES,
  CIV_TEXTS,
  MISSION_TEXTS,
  PERSONALITY_NAMES,
  RESOURCE_NAMES,
  TECH_TEXTS,
  TEXTS as T,
  TUTORIAL_TEXTS,
} from "@/games/dawn-of-kingdoms/i18n/texts";
import { loadSave, SLOTS } from "@/games/dawn-of-kingdoms/storage/save-store";
import { HOTKEYS } from "@/games/dawn-of-kingdoms/i18n/rules";

/* eslint-disable @typescript-eslint/no-magic-numbers -- seconds per minute and percentages */

/**
 * A parchment window with a title and a close button.
 *
 * @param props - title, close handler and content
 * @returns the window
 */
function Sheet({
  title,
  onClose,
  children,
  testId,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly testId: string;
}): ReactElement {
  return (
    <div
      className="dok-parchment max-h-[70vh] w-[min(36rem,94vw)] overflow-y-auto p-4"
      data-testid={testId}
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="dok-display text-lg font-bold">{title}</h2>
        <button type="button" className="dok-btn-parch" onClick={onClose}>
          x
        </button>
      </div>
      {children}
    </div>
  );
}

/**
 * The open window, if any.
 *
 * @param props - the state
 * @returns the window
 */
export function OpenWindow({
  state,
}: {
  readonly state: DokState;
}): ReactElement | null {
  const game = state.game;
  const close = () => state.setWindow(null);
  let content: ReactElement | null = null;
  if (game !== null) {
    switch (state.window) {
      case "diplomacy":
        content = <Diplomacy game={game} state={state} onClose={close} />;
        break;
      case "market":
        content = <Market game={game} state={state} onClose={close} />;
        break;
      case "techs":
        content = <Techs game={game} onClose={close} />;
        break;
      case "objectives":
        content = <Objectives game={game} onClose={close} />;
        break;
      case "help":
        content = (
          <Sheet title={T.help} onClose={close} testId="dok-help">
            <ul className="list-disc pl-5 text-sm">
              {HOTKEYS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Sheet>
        );
        break;
      case null:
        break;
    }
  }
  return content;
}

/**
 * Diplomacy with every other player.
 *
 * @param props - game, state and close handler
 * @returns the window
 */
function Diplomacy({
  game,
  state,
  onClose,
}: {
  readonly game: Game;
  readonly state: DokState;
  readonly onClose: () => void;
}): ReactElement {
  const me = game.players[localPlayer()];
  const offers = game.offers.filter((o) => o.to === localPlayer());
  const words = {
    war: T.relationWar,
    peace: T.relationPeace,
    ally: T.relationAlly,
  } as const;
  return (
    <Sheet title={T.diplomacy} onClose={onClose} testId="dok-diplomacy">
      {offers.map((offer) => (
        <div
          key={offer.id}
          className="mb-2 rounded border border-amber-800 p-2 text-sm"
        >
          {game.players[offer.from].name} {T.offerFrom}{" "}
          {offer.kind === "peace"
            ? T.relationPeace
            : offer.kind === "ally"
              ? "Bündnis"
              : "Handelsabkommen"}
          <span className="ml-2 inline-flex gap-1">
            <button
              type="button"
              className="dok-btn-parch"
              onClick={() =>
                state.issue({
                  type: "diplomacy",
                  player: localPlayer(),
                  other: offer.from,
                  action: "accept",
                  offer: offer.id,
                })
              }
            >
              {T.accept}
            </button>
            <button
              type="button"
              className="dok-btn-parch"
              onClick={() =>
                state.issue({
                  type: "diplomacy",
                  player: localPlayer(),
                  other: offer.from,
                  action: "decline",
                  offer: offer.id,
                })
              }
            >
              {T.decline}
            </button>
          </span>
        </div>
      ))}
      <table className="w-full text-sm">
        <tbody>
          {game.players
            .filter((p) => p.id !== localPlayer())
            .map((p) => (
              <tr key={p.id} className="border-b border-amber-900/30 align-top">
                <td className="py-1 pr-2">
                  <span
                    className="mr-1 inline-block h-3 w-3 rounded-sm"
                    style={{ background: PLAYER_CSS[p.color] }}
                  />
                  <b>{p.name}</b>
                  <div className="text-xs">
                    {CIV_TEXTS[p.civ].name}
                    {p.ai !== null
                      ? `, ${PERSONALITY_NAMES[p.ai.personality]}`
                      : ""}
                    {p.defeated ? " - besiegt" : ""}
                  </div>
                </td>
                <td className="py-1 pr-2">
                  {words[me.relations[p.id]]}
                  {me.agreements.includes(p.id) ? ", Handel" : ""}
                </td>
                <td className="py-1">
                  {!p.defeated && (
                    <div className="flex flex-wrap gap-1">
                      {me.relations[p.id] !== "war" && (
                        <button
                          type="button"
                          className="dok-btn-parch text-xs"
                          onClick={() =>
                            state.issue({
                              type: "diplomacy",
                              player: localPlayer(),
                              other: p.id,
                              action: "war",
                              offer: -1,
                            })
                          }
                        >
                          {T.war}
                        </button>
                      )}
                      {me.relations[p.id] === "war" && (
                        <button
                          type="button"
                          className="dok-btn-parch text-xs"
                          onClick={() =>
                            state.issue({
                              type: "diplomacy",
                              player: localPlayer(),
                              other: p.id,
                              action: "peace",
                              offer: -1,
                            })
                          }
                        >
                          {T.peace}
                        </button>
                      )}
                      {me.relations[p.id] === "peace" && (
                        <button
                          type="button"
                          className="dok-btn-parch text-xs"
                          onClick={() =>
                            state.issue({
                              type: "diplomacy",
                              player: localPlayer(),
                              other: p.id,
                              action: "ally",
                              offer: -1,
                            })
                          }
                        >
                          {T.ally}
                        </button>
                      )}
                      {me.relations[p.id] !== "war" &&
                        !me.agreements.includes(p.id) && (
                          <button
                            type="button"
                            className="dok-btn-parch text-xs"
                            onClick={() =>
                              state.issue({
                                type: "diplomacy",
                                player: localPlayer(),
                                other: p.id,
                                action: "trade",
                                offer: -1,
                              })
                            }
                          >
                            {T.trade}
                          </button>
                        )}
                      {RESOURCES.map((res) => (
                        <button
                          key={res}
                          type="button"
                          className="dok-btn-parch text-xs"
                          onClick={() =>
                            state.issue({
                              type: "tribute",
                              player: localPlayer(),
                              other: p.id,
                              res,
                              amount: MARKET_LOT,
                            })
                          }
                        >
                          {T.tribute} {RESOURCE_NAMES[res]}
                        </button>
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs">
        Krieg wirkt sofort. Frieden, Bündnis und Handel muss die Gegenseite
        annehmen. Verbündete teilen ihre Sicht; Handelsschiffe bringen bei
        Handelspartnern 25 % mehr Gold.
      </p>
    </Sheet>
  );
}

/**
 * The market: buy and sell with prices that follow supply and demand.
 *
 * @param props - game, state and close handler
 * @returns the window
 */
function Market({
  game,
  state,
  onClose,
}: {
  readonly game: Game;
  readonly state: DokState;
  readonly onClose: () => void;
}): ReactElement {
  const me = game.players[localPlayer()];
  return (
    <Sheet title={T.market} onClose={onClose} testId="dok-market">
      <p className="mb-2 text-sm">
        Jeder Handel bewegt {MARKET_LOT} Einheiten. Kaufen treibt den Preis,
        Verkaufen drückt ihn; mit der Zeit kehrt er zurück.
      </p>
      {(["food", "wood", "stone"] as const).map((res) => (
        <div key={res} className="mb-1 flex items-center gap-2 text-sm">
          <span className="w-20">{RESOURCE_NAMES[res]}</span>
          <button
            type="button"
            className="dok-btn-parch"
            data-testid={`dok-buy-${res}`}
            onClick={() =>
              state.issue({
                type: "market",
                player: localPlayer(),
                action: "buy",
                res,
              })
            }
          >
            {T.buy} ({marketQuote(game, me, "buy", res)} Gold)
          </button>
          <button
            type="button"
            className="dok-btn-parch"
            data-testid={`dok-sell-${res}`}
            onClick={() =>
              state.issue({
                type: "market",
                player: localPlayer(),
                action: "sell",
                res,
              })
            }
          >
            {T.sell} (+{marketQuote(game, me, "sell", res)} Gold)
          </button>
        </div>
      ))}
    </Sheet>
  );
}

/**
 * Every technology, grouped by building, with its state.
 *
 * @param props - game and close handler
 * @returns the window
 */
function Techs({
  game,
  onClose,
}: {
  readonly game: Game;
  readonly onClose: () => void;
}): ReactElement {
  const me = game.players[localPlayer()];
  const byBuilding = new Map<string, string[]>();
  for (const id of TECH_IDS) {
    const tech = TECHS[id];
    if (tech.civ === null || tech.civ === me.civ) {
      const list = byBuilding.get(tech.at) ?? [];
      list.push(id);
      byBuilding.set(tech.at, list);
    }
  }
  return (
    <Sheet title={T.techTree} onClose={onClose} testId="dok-techs">
      {[...byBuilding].map(([at, ids]) => (
        <div key={at} className="mb-2">
          <h3 className="font-bold">
            {BUILDING_NAMES[at as keyof typeof BUILDING_NAMES]}
          </h3>
          <ul className="text-xs">
            {ids.map((id) => {
              const tech = TECHS[id];
              const done = me.techs.includes(id);
              const queued = isQueued(game, localPlayer(), id);
              return (
                <li key={id} className={done ? "font-bold text-green-900" : ""}>
                  {done ? "[x] " : queued ? "[...] " : "[ ] "}
                  {TECH_TEXTS[id]?.name} ({AGE_NAMES[tech.age]}):{" "}
                  {TECH_TEXTS[id]?.effect}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Sheet>
  );
}

/**
 * The goals of the mission and the victory holds.
 *
 * @param props - game and close handler
 * @returns the window
 */
function Objectives({
  game,
  onClose,
}: {
  readonly game: Game;
  readonly onClose: () => void;
}): ReactElement {
  const mission = missionById(game.settings.mission);
  const texts = MISSION_TEXTS[game.settings.mission];
  return (
    <Sheet
      title={texts?.title ?? T.objectives}
      onClose={onClose}
      testId="dok-objectives"
    >
      <p className="mb-2 text-sm italic">{texts?.story}</p>
      <ul className="text-sm">
        {mission?.goals.map((goal) => {
          const done = game.mission.done.includes(goal.id);
          const failed = game.mission.failed.includes(goal.id);
          return (
            <li
              key={goal.id}
              className={done ? "text-green-900" : failed ? "text-red-900" : ""}
            >
              {done ? "[x] " : failed ? "[!] " : "[ ] "}
              {texts?.goals[goal.id] ?? goal.id}
            </li>
          );
        })}
      </ul>
      {texts !== undefined && <p className="mt-2 text-xs">{texts.challenge}</p>}
    </Sheet>
  );
}

/**
 * The pause menu: go on, save, load, give up, leave.
 *
 * @param props - the state
 * @returns the menu
 */
export function PauseMenu({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  return (
    <div
      className="dok-parchment w-[min(24rem,94vw)] p-4"
      data-testid="dok-pause-menu"
    >
      <h2 className="dok-display mb-3 text-xl font-bold">{T.pause}</h2>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          className="dok-btn-parch"
          onClick={() => state.setMenuOpen(false)}
        >
          {T.resume}
        </button>
        {Array.from({ length: SLOTS }, (_, k) => k + 1).map((slot) => {
          const saved = loadSave(slot);
          return (
            <div key={slot} className="flex gap-2">
              <button
                type="button"
                className="dok-btn-parch flex-1"
                data-testid={`dok-save-${slot}`}
                onClick={() => {
                  state.saveTo(slot);
                  state.setMenuOpen(false);
                }}
              >
                {T.save} - {T.slot} {slot}
              </button>
              <button
                type="button"
                className="dok-btn-parch flex-1"
                data-testid={`dok-load-${slot}`}
                disabled={saved === null}
                onClick={() => state.loadFrom(slot)}
              >
                {T.load} {saved !== null ? `(${saved.label})` : `(${T.empty})`}
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="dok-btn-parch"
          onClick={() => {
            state.issue({ type: "surrender", player: localPlayer() });
            state.setMenuOpen(false);
          }}
        >
          {T.surrender}
        </button>
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-to-menu"
          onClick={state.toMenu}
        >
          {T.quit}
        </button>
      </div>
    </div>
  );
}

/**
 * The end of the game with everybody's numbers.
 *
 * @param props - the state
 * @returns the screen
 */
export function EndScreen({
  state,
}: {
  readonly state: DokState;
}): ReactElement | null {
  const game = state.game;
  let screen: ReactElement | null = null;
  if (game !== null && game.over !== null) {
    const won =
      game.over.team >= 0 &&
      game.over.team === game.players[localPlayer()].team;
    const reason = {
      conquest: "Eroberung",
      domination: "Herrschaft",
      relics: "Reliquien",
      monument: "Monument",
      mission: "Mission erfüllt",
      failed: "Mission gescheitert",
      surrender: "Aufgabe",
      score: "Punktwertung nach Zeitlimit",
    }[game.over.reason];
    screen = (
      <div
        className="dok-parchment w-[min(40rem,94vw)] p-5"
        data-testid="dok-end"
      >
        <h2
          className="dok-display text-2xl font-bold"
          data-testid="dok-end-title"
        >
          {won ? T.victoryTitle : T.defeatTitle}
        </h2>
        <p className="mb-3 text-sm">
          {reason} nach {Math.floor(game.time / 60)} Minuten.
        </p>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left">
              <th>{T.players}</th>
              <th>{T.age}</th>
              <th>{T.gathered}</th>
              <th>{T.trained}</th>
              <th>{T.killed}</th>
              <th>{T.lost}</th>
              <th>{T.built}</th>
              <th>{T.razed}</th>
              <th>{T.techs}</th>
              <th>Punkte</th>
            </tr>
          </thead>
          <tbody>
            {game.players.map((p) => (
              <tr key={p.id}>
                <td
                  style={{ color: PLAYER_CSS[p.color] }}
                  className="font-bold"
                >
                  {p.name}
                </td>
                <td>{AGE_NAMES[p.age]}</td>
                <td>
                  {Math.floor(
                    Object.values(p.stats.gathered).reduce((a, b) => a + b, 0),
                  )}
                </td>
                <td>{p.stats.trained}</td>
                <td>{p.stats.killed}</td>
                <td>{p.stats.lost}</td>
                <td>{p.stats.built}</td>
                <td>{p.stats.razed}</td>
                <td>{p.stats.researched}</td>
                <td>{scoreOf(game, p.id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex gap-2">
          {state.online !== null && (
            <button
              type="button"
              className="dok-btn-parch font-bold"
              data-testid="dok-end-lobby"
              onClick={state.backToLobby}
            >
              Zurück in die Lobby (Revanche)
            </button>
          )}
          <button
            type="button"
            className="dok-btn-parch"
            data-testid="dok-end-menu"
            onClick={state.toMenu}
          >
            {T.quit}
          </button>
        </div>
      </div>
    );
  }
  return screen;
}

/**
 * The tutorial guide: the current step and what to do.
 *
 * @param props - the state
 * @returns the guide, or null outside the tutorial
 */
export function TutorialPanel({
  state,
}: {
  readonly state: DokState;
}): ReactElement | null {
  const step = state.tutorial;
  let panel: ReactElement | null = null;
  if (step >= 0) {
    const id = step < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[step].id : "done";
    const text = TUTORIAL_TEXTS[id];
    panel = (
      <div
        className="dok-parchment w-[min(22rem,90vw)] p-3 text-sm"
        data-testid="dok-tutorial"
      >
        <div className="text-xs opacity-70">
          {T.tutorial} {Math.min(step + 1, TUTORIAL_STEPS.length)}/
          {TUTORIAL_STEPS.length}
        </div>
        <h3 className="dok-display font-bold" data-testid="dok-tutorial-title">
          {text.title}
        </h3>
        <p>{text.text}</p>
        <button
          type="button"
          className="dok-btn-parch mt-2 text-xs"
          onClick={state.endTutorial}
        >
          {T.tutorialSkip}
        </button>
      </div>
    );
  }
  return panel;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
