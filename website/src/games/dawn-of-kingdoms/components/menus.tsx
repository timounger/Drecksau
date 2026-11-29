/**
 * The menus before a game: the main menu, the skirmish setup, the
 * campaign and loading a saved game.
 *
 * @module
 */
"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactElement } from "react";
import { RUNNING_KEY } from "./online-lobby";
import {
  CIV_IDS,
  PLAYER_CSS,
} from "@/games/dawn-of-kingdoms/engine/config/civs";
import {
  HOLD_CHOICES,
  MAX_PLAYERS,
} from "@/games/dawn-of-kingdoms/engine/config/world";
import { MISSIONS } from "@/games/dawn-of-kingdoms/engine/missions";
import type {
  CivId,
  Difficulty,
  GameSettings,
  MapSize,
  MapType,
  Personality,
  PlayerSetup,
  ResourceLevel,
  VictorySettings,
} from "@/games/dawn-of-kingdoms/engine/types";
import type { DokState } from "@/games/dawn-of-kingdoms/hooks/use-dok";
import {
  CIV_TEXTS,
  DIFFICULTY_NAMES,
  MAP_SIZE_NAMES,
  MAP_TYPE_NAMES,
  MISSION_TEXTS,
  PERSONALITY_NAMES,
  RESOURCE_LEVEL_NAMES,
  TEXTS as T,
} from "@/games/dawn-of-kingdoms/i18n/texts";
import { loadSave, SLOTS } from "@/games/dawn-of-kingdoms/storage/save-store";

/* eslint-disable @typescript-eslint/no-magic-numbers -- seconds per minute in the hold time labels */

/** Largest map seed offered. */
const SEED_MAX = 999999;

/**
 * The main menu.
 *
 * @param props - the state
 * @returns the menu
 */
export function MainMenu({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  const auto = loadSave(0);
  const running = useSyncExternalStore(noChange, runningRoom, noRoom);
  return (
    <div
      className="dok-parchment mx-auto mt-6 w-[min(30rem,94vw)] p-6 text-center"
      data-testid="dok-main-menu"
    >
      <h1 className="dok-display text-3xl font-bold">{T.title}</h1>
      <p className="mb-5 text-sm italic">{T.tagline}</p>
      <div className="flex flex-col gap-2">
        {auto !== null && (
          <button
            type="button"
            className="dok-btn-parch"
            data-testid="dok-continue"
            onClick={() => state.loadFrom(0)}
          >
            {T.continue} ({auto.label})
          </button>
        )}
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-new-skirmish"
          onClick={() => state.setPhase("setup")}
        >
          {T.newSkirmish}
        </button>
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-online"
          onClick={() => state.setPhase("online")}
        >
          {running !== ""
            ? `Laufende Online-Partie (${running}) wieder betreten`
            : "Mehrspieler (online)"}
        </button>
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-campaign"
          onClick={() => state.setPhase("campaign")}
        >
          {T.campaign}
        </button>
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-tutorial-start"
          onClick={state.startTutorial}
        >
          {T.tutorial}
        </button>
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-load-menu"
          onClick={() => state.setPhase("load")}
        >
          {T.load}
        </button>
        <Link className="dok-btn-parch" href="/dawn-of-kingdoms/einstellungen">
          {T.settings}
        </Link>
      </div>
    </div>
  );
}

/**
 * The skirmish setup.
 *
 * @param props - the state
 * @returns the setup screen
 */
export function SkirmishSetup({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  const [mapType, setMapType] = useState<MapType>("continent");
  const [mapSize, setMapSize] = useState<MapSize>("small");
  const [resources, setResources] = useState<ResourceLevel>("normal");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * SEED_MAX));
  const [revealed, setRevealed] = useState(false);
  const [morale, setMorale] = useState(false);
  const [timeLimit, setTimeLimit] = useState(0);
  const [victory, setVictory] = useState<VictorySettings>({
    conquest: "towns",
    domination: false,
    relics: false,
    monument: false,
    holdSeconds: HOLD_CHOICES[1],
  });
  const [players, setPlayers] = useState<PlayerSetup[]>([
    {
      civ: "west",
      team: 1,
      human: true,
      personality: "balanced",
      difficulty: "normal",
    },
    {
      civ: "north",
      team: 2,
      human: false,
      personality: "balanced",
      difficulty: "normal",
    },
  ]);
  const max = MAX_PLAYERS[mapSize];
  const update = (index: number, change: Partial<PlayerSetup>) => {
    setPlayers((list) =>
      list.map((p, k) => (k === index ? { ...p, ...change } : p)),
    );
  };
  const begin = () => {
    const settings: GameSettings = {
      mode: "skirmish",
      mapType,
      mapSize,
      resources,
      players: players.slice(0, max),
      victory,
      mission: "",
      revealed,
      morale,
      timeLimit,
    };
    state.start(settings, seed);
  };
  return (
    <div
      className="dok-parchment mx-auto mt-4 w-[min(48rem,96vw)] p-5 text-sm"
      data-testid="dok-setup"
    >
      <h2 className="dok-display mb-3 text-2xl font-bold">{T.newSkirmish}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="flex flex-col">
          {T.mapType}
          <select
            className="dok-select"
            data-testid="dok-map-type"
            value={mapType}
            onChange={(e) => setMapType(e.target.value as MapType)}
          >
            {(Object.keys(MAP_TYPE_NAMES) as MapType[]).map((k) => (
              <option key={k} value={k}>
                {MAP_TYPE_NAMES[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col">
          {T.mapSize}
          <select
            className="dok-select"
            data-testid="dok-map-size"
            value={mapSize}
            onChange={(e) => setMapSize(e.target.value as MapSize)}
          >
            {(Object.keys(MAP_SIZE_NAMES) as MapSize[]).map((k) => (
              <option key={k} value={k}>
                {MAP_SIZE_NAMES[k]} (bis {MAX_PLAYERS[k]} Spieler)
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col">
          {T.resources}
          <select
            className="dok-select"
            value={resources}
            onChange={(e) => setResources(e.target.value as ResourceLevel)}
          >
            {(Object.keys(RESOURCE_LEVEL_NAMES) as ResourceLevel[]).map((k) => (
              <option key={k} value={k}>
                {RESOURCE_LEVEL_NAMES[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col">
          {T.seed}
          <span className="flex gap-1">
            <input
              className="dok-select w-full"
              type="number"
              min={0}
              max={SEED_MAX}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
            />
            <button
              type="button"
              className="dok-btn-parch"
              onClick={() => setSeed(Math.floor(Math.random() * SEED_MAX))}
            >
              {T.random}
            </button>
          </span>
        </label>
        <label className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            checked={revealed}
            onChange={(e) => setRevealed(e.target.checked)}
          />{" "}
          {T.revealed}
        </label>
      </div>
      <h3 className="mt-4 font-bold">{T.players}</h3>
      <div className="flex flex-col gap-1" data-testid="dok-players">
        {players.slice(0, max).map((p, index) => (
          <div
            key={index}
            className="flex flex-wrap items-center gap-1 rounded border border-amber-900/30 p-1"
          >
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ background: PLAYER_CSS[index] }}
            />
            <span className="w-8 font-bold">{p.human ? T.you : T.ai}</span>
            <select
              className="dok-select"
              aria-label={T.civ}
              value={p.civ}
              onChange={(e) => update(index, { civ: e.target.value as CivId })}
            >
              {CIV_IDS.map((c) => (
                <option key={c} value={c}>
                  {CIV_TEXTS[c].name}
                </option>
              ))}
            </select>
            <select
              className="dok-select"
              aria-label={T.team}
              value={p.team}
              onChange={(e) => update(index, { team: Number(e.target.value) })}
            >
              {Array.from({ length: max }, (_, k) => k + 1).map((t) => (
                <option key={t} value={t}>
                  {T.team} {t}
                </option>
              ))}
            </select>
            {!p.human && (
              <>
                <select
                  className="dok-select"
                  aria-label={T.personality}
                  value={p.personality}
                  onChange={(e) =>
                    update(index, {
                      personality: e.target.value as Personality,
                    })
                  }
                >
                  {(Object.keys(PERSONALITY_NAMES) as Personality[]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {PERSONALITY_NAMES[k]}
                      </option>
                    ),
                  )}
                </select>
                <select
                  className="dok-select"
                  aria-label={T.difficulty}
                  value={p.difficulty}
                  onChange={(e) =>
                    update(index, { difficulty: e.target.value as Difficulty })
                  }
                >
                  {(Object.keys(DIFFICULTY_NAMES) as Difficulty[]).map((k) => (
                    <option key={k} value={k}>
                      {DIFFICULTY_NAMES[k]}
                    </option>
                  ))}
                </select>
                {players.length > 2 && (
                  <button
                    type="button"
                    className="dok-btn-parch text-xs"
                    onClick={() =>
                      setPlayers((list) => list.filter((_, k) => k !== index))
                    }
                  >
                    {T.remove}
                  </button>
                )}
              </>
            )}
          </div>
        ))}
        {players.length < max && (
          <button
            type="button"
            className="dok-btn-parch self-start"
            data-testid="dok-add-ai"
            onClick={() =>
              setPlayers((list) => [
                ...list,
                {
                  civ: CIV_IDS[list.length % CIV_IDS.length],
                  team: list.length + 1,
                  human: false,
                  personality: "balanced",
                  difficulty: "normal",
                },
              ])
            }
          >
            {T.addAi}
          </button>
        )}
      </div>
      <p className="mt-1 text-xs">
        {CIV_TEXTS[players[0].civ].style}{" "}
        {CIV_TEXTS[players[0].civ].bonus.join("; ")}.
      </p>
      <h3 className="mt-4 font-bold">{T.victory}</h3>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        <label className="flex items-center gap-2">
          {T.conquest}
          <select
            className="dok-select"
            value={victory.conquest}
            onChange={(e) =>
              setVictory({
                ...victory,
                conquest: e.target.value as VictorySettings["conquest"],
              })
            }
          >
            <option value="towns">{T.conquestTowns}</option>
            <option value="all">{T.conquestAll}</option>
            <option value="off">{T.conquestOff}</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          {T.holdTime}
          <select
            className="dok-select"
            value={victory.holdSeconds}
            onChange={(e) =>
              setVictory({ ...victory, holdSeconds: Number(e.target.value) })
            }
          >
            {HOLD_CHOICES.map((s) => (
              <option key={s} value={s}>
                {s / 60} min
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={victory.domination}
            onChange={(e) =>
              setVictory({ ...victory, domination: e.target.checked })
            }
          />{" "}
          {T.domination}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={victory.relics}
            onChange={(e) =>
              setVictory({ ...victory, relics: e.target.checked })
            }
          />{" "}
          {T.relicsVictory}
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={victory.monument}
            onChange={(e) =>
              setVictory({ ...victory, monument: e.target.checked })
            }
          />{" "}
          {T.monumentVictory}
        </label>
        <label className="flex items-center gap-2">
          Zeitlimit (Punktwertung)
          <select
            className="dok-select"
            value={timeLimit}
            onChange={(e) => setTimeLimit(Number(e.target.value))}
          >
            {[0, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "Aus" : `${m} min`}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            data-testid="dok-morale"
            checked={morale}
            onChange={(e) => setMorale(e.target.checked)}
          />{" "}
          Moral (Einheiten können fliehen)
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          className="dok-btn-parch"
          onClick={() => state.setPhase("menu")}
        >
          {T.back}
        </button>
        <button
          type="button"
          className="dok-btn-parch font-bold"
          data-testid="dok-start"
          onClick={begin}
        >
          {T.start}
        </button>
      </div>
    </div>
  );
}

/**
 * The campaign: the missions with story and goals.
 *
 * @param props - the state
 * @returns the screen
 */
export function CampaignMenu({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  return (
    <div
      className="mx-auto mt-4 flex w-[min(48rem,96vw)] flex-col gap-3"
      data-testid="dok-campaign-menu"
    >
      {MISSIONS.map((mission) => {
        const text = MISSION_TEXTS[mission.id];
        return (
          <div key={mission.id} className="dok-parchment p-4 text-sm">
            <h3 className="dok-display text-lg font-bold">{text.title}</h3>
            <p className="italic">{text.story}</p>
            <p className="mt-1 text-xs">{text.challenge}</p>
            <ul className="mt-1 list-disc pl-5 text-xs">
              {mission.goals.map((goal) => (
                <li key={goal.id}>{text.goals[goal.id]}</li>
              ))}
            </ul>
            <button
              type="button"
              className="dok-btn-parch mt-2"
              data-testid={`dok-mission-${mission.id}`}
              onClick={() => state.startMission(mission.id)}
            >
              {T.missionStart}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        className="dok-btn-parch self-start"
        onClick={() => state.setPhase("menu")}
      >
        {T.back}
      </button>
    </div>
  );
}

/**
 * Loading a saved game.
 *
 * @param props - the state
 * @returns the screen
 */
export function LoadMenu({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="dok-parchment mx-auto mt-6 w-[min(30rem,94vw)] p-5 text-sm"
      data-testid="dok-load"
    >
      <h2 className="dok-display mb-3 text-xl font-bold">{T.load}</h2>
      <div className="flex flex-col gap-2">
        {Array.from({ length: SLOTS + 1 }, (_, k) => k).map((slot) => {
          const saved = loadSave(slot);
          return (
            <button
              key={slot}
              type="button"
              className="dok-btn-parch text-left"
              disabled={saved === null}
              data-testid={`dok-load-slot-${slot}`}
              onClick={() => setFailed(!state.loadFrom(slot))}
            >
              {slot === 0 ? T.autosave : `${T.slot} ${slot}`}:{" "}
              {saved === null
                ? T.empty
                : `${saved.label}, ${new Date(saved.savedAt).toLocaleString("de-DE")}`}
            </button>
          );
        })}
      </div>
      {failed && (
        <p className="mt-2 text-red-900">
          Dieser Spielstand kann nicht gelesen werden.
        </p>
      )}
      <button
        type="button"
        className="dok-btn-parch mt-3"
        onClick={() => state.setPhase("menu")}
      >
        {T.back}
      </button>
    </div>
  );
}

/**
 * No subscription: the running room only changes between page loads.
 *
 * @returns a function that does nothing
 */
function noChange(): () => void {
  return () => undefined;
}

/**
 * The code of the online match this tab was in, if any.
 *
 * @returns the room code, or an empty string
 */
function runningRoom(): string {
  let code = "";
  try {
    code = window.sessionStorage.getItem(RUNNING_KEY) ?? "";
  } catch {
    code = "";
  }
  return code;
}

/**
 * No running room while rendering on the server.
 *
 * @returns an empty string
 */
function noRoom(): string {
  return "";
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
