/**
 * The heads-up display over the map: the top bar with resources,
 * population, age and time, the bottom panel with the selection, its
 * actions, the build menu, research and the queue, the minimap and the
 * messages.
 *
 * @module
 */
"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { localPlayer } from "@/games/dawn-of-kingdoms/hooks/local-player";
import {
  AGES,
  RESOURCES,
  TERRAINS,
} from "@/games/dawn-of-kingdoms/engine/config/world";
import {
  BUILDINGS,
  BUILDING_KINDS,
} from "@/games/dawn-of-kingdoms/engine/config/buildings";
import { PLAYER_CSS } from "@/games/dawn-of-kingdoms/engine/config/civs";
import { TECHS, TECH_IDS } from "@/games/dawn-of-kingdoms/engine/config/techs";
import { UNITS } from "@/games/dawn-of-kingdoms/engine/config/units";
import { buildRefusal } from "@/games/dawn-of-kingdoms/engine/construction";
import {
  buildingById,
  currentKind,
  isAlly,
  unitById,
} from "@/games/dawn-of-kingdoms/engine/entities";
import {
  ageRefusal,
  researchRefusal,
  trainRefusal,
} from "@/games/dawn-of-kingdoms/engine/production";
import {
  buildingCost,
  buildingStats,
  unitCost,
  unitStats,
} from "@/games/dawn-of-kingdoms/engine/stats";
import type {
  Building,
  Cost,
  FormationKind,
  Game,
  Stance,
  Unit,
  UnitKind,
} from "@/games/dawn-of-kingdoms/engine/types";
import { clipToSquare } from "@/games/dawn-of-kingdoms/render/clip";
import {
  GRID_KEYS,
  SPEEDS,
  type DokRefs,
  type DokState,
} from "@/games/dawn-of-kingdoms/hooks/use-dok";
import {
  AGE_NAMES,
  BUILDING_NAMES,
  BUILDING_ROLES,
  FORMATION_NAMES,
  REFUSAL_TEXTS,
  RESOURCE_NAMES,
  STANCE_NAMES,
  TASK_NAMES,
  TECH_TEXTS,
  TEXTS as T,
  UNIT_NAMES,
  UNIT_ROLES,
} from "@/games/dawn-of-kingdoms/i18n/texts";

/* eslint-disable @typescript-eslint/no-magic-numbers -- HUD layout: percentages, minimap colours and pixel sizes */

/** Shows a tooltip (null hides it). */
export type ShowTip = (
  content: ReactNode | null,
  x?: number,
  y?: number,
) => void;

/** One action button. */
type Action = {
  readonly id: string;
  readonly label: string;
  readonly cost?: Cost;
  /** Why it would be refused right now, null when it would work. */
  readonly locked: string | null;
  /** True when it cannot even be tried (wrong age, missing building). */
  readonly blocked?: boolean;
  readonly tip: ReactNode;
  readonly run: () => void;
  readonly pressed?: boolean;
};

/** Short resource marks for costs. */
const MARKS: Readonly<Record<string, string>> = {
  food: "N",
  wood: "H",
  gold: "G",
  stone: "S",
};

/** Colours of the resource marks. */
const RES_CSS: Readonly<Record<string, string>> = {
  food: "#e07a5a",
  wood: "#c08a50",
  gold: "#f0cf5a",
  stone: "#c9c5bb",
};

/** Seconds per minute, for the clock. */
const MINUTE = 60;

/** Digits of the clock. */
const PAD = 2;

/**
 * A price in short words.
 *
 * @param cost - the price
 * @returns e.g. "60 N 20 G"
 */
export function costText(cost: Cost): string {
  return RESOURCES.filter((res) => (cost[res] ?? 0) > 0)
    .map((res) => `${cost[res]} ${MARKS[res]}`)
    .join(" ");
}

/**
 * A price with resource names, for tooltips.
 *
 * @param cost - the price
 * @returns the description
 */
function costWords(cost: Cost): string {
  const parts = RESOURCES.filter((res) => (cost[res] ?? 0) > 0).map(
    (res) => `${cost[res]} ${RESOURCE_NAMES[res]}`,
  );
  return parts.length > 0 ? parts.join(", ") : "kostenlos";
}

/**
 * The top bar.
 *
 * @param props - the state and the tooltip
 * @returns the bar
 */
export function TopBar({
  state,
  tip,
}: {
  readonly state: DokState;
  readonly tip: ShowTip;
}): ReactElement | null {
  const game = state.game;
  let bar: ReactElement | null = null;
  if (game !== null) {
    const me = game.players[localPlayer()];
    const idle = game.units.filter(
      (u) =>
        u.owner === localPlayer() &&
        UNITS[u.kind].tags.includes("villager") &&
        u.order.type === "idle",
    );
    const aging = game.buildings.flatMap((b) =>
      b.owner === localPlayer() ? b.queue.filter((q) => q.type === "age") : [],
    )[0];
    const minutes = Math.floor(game.time / MINUTE);
    const seconds = Math.floor(game.time % MINUTE);
    const full = me.popUsed >= me.popCap;
    const hasMarket = game.buildings.some(
      (b) => b.owner === localPlayer() && b.kind === "market" && b.complete,
    );
    bar = (
      <div
        className="dok-stone flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 text-sm"
        data-testid="dok-topbar"
      >
        {RESOURCES.map((res) => (
          <span
            key={res}
            className="flex items-center gap-1 tabular-nums"
            data-testid={`dok-res-${res}`}
            onMouseEnter={(e) =>
              tip(
                `${RESOURCE_NAMES[res]}: ${Math.floor(me.res[res])} im Lager, ${Math.floor(me.stats.gathered[res])} gesammelt`,
                e.clientX,
                e.clientY,
              )
            }
            onMouseLeave={() => tip(null)}
          >
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ background: RES_CSS[res] }}
            />
            <span className="hidden sm:inline">{RESOURCE_NAMES[res]}</span>{" "}
            {Math.floor(me.res[res])}
          </span>
        ))}
        <span
          className={`tabular-nums ${full ? "text-[var(--dok-bad)]" : ""}`}
          data-testid="dok-pop"
          onMouseEnter={(e) =>
            tip(
              `${T.population}: ${me.popUsed} von ${me.popCap}. Häuser, Stadtzentren und Burgen geben Wohnraum.`,
              e.clientX,
              e.clientY,
            )
          }
          onMouseLeave={() => tip(null)}
        >
          {T.population} {me.popUsed}/{me.popCap}
        </span>
        <span data-testid="dok-age" className="dok-display">
          {AGE_NAMES[me.age]}
          {aging !== undefined
            ? ` > ${AGE_NAMES[me.age + 1]} ${Math.round((aging.done / aging.total) * 100)} %`
            : ""}
        </span>
        <span className="tabular-nums">
          {String(minutes).padStart(PAD, "0")}:
          {String(seconds).padStart(PAD, "0")}
        </span>
        <button
          type="button"
          className="dok-btn"
          data-testid="dok-idle"
          disabled={idle.length === 0}
          onClick={() => {
            const next = idle[0];
            if (next !== undefined) {
              state.select([next.id], []);
              state.lookAt(next.x, next.y);
            }
          }}
          onMouseEnter={(e) => tip(`${T.idle} (Taste .)`, e.clientX, e.clientY)}
          onMouseLeave={() => tip(null)}
        >
          Untätig: {idle.length}
        </button>
        <span className="ml-auto flex flex-wrap items-center gap-1">
          {game.settings.mode === "campaign" && (
            <button
              type="button"
              className="dok-btn"
              onClick={() =>
                state.setWindow(
                  state.window === "objectives" ? null : "objectives",
                )
              }
            >
              {T.objectives}
            </button>
          )}
          <button
            type="button"
            className="dok-btn"
            data-testid="dok-techs-open"
            onClick={() =>
              state.setWindow(state.window === "techs" ? null : "techs")
            }
          >
            {T.techTree}
          </button>
          <button
            type="button"
            className="dok-btn"
            data-testid="dok-diplomacy-open"
            onClick={() =>
              state.setWindow(state.window === "diplomacy" ? null : "diplomacy")
            }
          >
            {T.diplomacy}
          </button>
          <button
            type="button"
            className="dok-btn"
            disabled={!hasMarket}
            onClick={() =>
              state.setWindow(state.window === "market" ? null : "market")
            }
            onMouseEnter={(e) =>
              tip(
                hasMarket ? T.market : "Baue zuerst einen Markt.",
                e.clientX,
                e.clientY,
              )
            }
            onMouseLeave={() => tip(null)}
          >
            {T.market}
          </button>
          <button
            type="button"
            className="dok-btn"
            onClick={() =>
              state.setWindow(state.window === "help" ? null : "help")
            }
          >
            {T.help}
          </button>
          <select
            className="dok-select text-xs"
            disabled={state.online !== null}
            aria-label={T.speedLabel}
            value={state.speed}
            onChange={(e) => state.setSpeed(Number(e.target.value))}
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
          <button
            type="button"
            className="dok-btn"
            data-testid="dok-pause"
            aria-pressed={state.paused}
            onClick={() => state.setPaused(!state.paused)}
          >
            {state.paused ? T.resume : T.pause}
          </button>
          <button
            type="button"
            className="dok-btn"
            data-testid="dok-menu"
            onClick={() => state.setMenuOpen(true)}
          >
            Menü
          </button>
          <span className="text-xs opacity-70" data-testid="dok-fps">
            {state.fps} {T.fps}
          </span>
        </span>
      </div>
    );
  }
  return bar;
}

/**
 * The bottom panel: selection on the left, actions on the right.
 *
 * @param props - the state and the tooltip
 * @returns the panel
 */
export function BottomPanel({
  state,
  gridRef,
  tip,
}: {
  readonly state: DokState;
  readonly gridRef: DokRefs["gridRef"];
  readonly tip: ShowTip;
}): ReactElement | null {
  const game = state.game;
  const [group, setGroup] = useState<"economy" | "military" | "culture" | null>(
    null,
  );
  const units =
    game === null
      ? []
      : state.selection
          .map((id) => unitById(game, id))
          .filter((u): u is Unit => u !== undefined);
  const buildings =
    game === null
      ? []
      : state.selectedBuildings
          .map((id) => buildingById(game, id))
          .filter((b): b is Building => b !== undefined);
  const actions =
    game === null
      ? []
      : actionsFor(game, state, units, buildings, group, setGroup);
  // Hotkeys for the grid.
  useEffect(() => {
    const map = gridRef.current;
    map.clear();
    actions.forEach((action, index) => {
      const key = GRID_KEYS[index];
      if (key !== undefined && action.blocked !== true) {
        map.set(key, action.run);
      }
    });
  });
  let panel: ReactElement | null = null;
  if (game !== null) {
    panel = (
      <div
        className="dok-panel flex flex-col gap-2 p-2 sm:flex-row"
        data-testid="dok-panel"
      >
        <div className="min-w-0 flex-1 text-sm">
          {units.length > 0 ? (
            <UnitInfo game={game} units={units} state={state} />
          ) : buildings.length > 0 ? (
            <BuildingInfo
              game={game}
              buildings={buildings}
              state={state}
              tip={tip}
            />
          ) : (
            <p className="opacity-70">
              Nichts ausgewählt. Linksklick wählt, Rahmen ziehen wählt mehrere,
              Rechtsklick gibt Befehle.
            </p>
          )}
        </div>
        <div
          className="flex max-w-full flex-wrap content-start gap-1 sm:max-w-[30rem]"
          data-testid="dok-actions"
        >
          {actions.map((action, index) => (
            <button
              key={action.id}
              type="button"
              className="dok-tile"
              data-testid={`dok-act-${action.id}`}
              data-locked={action.locked !== null}
              aria-disabled={action.blocked === true}
              aria-pressed={action.pressed === true}
              onClick={() => {
                if (action.blocked !== true) {
                  action.run();
                }
              }}
              onMouseEnter={(e) =>
                tip(
                  <div>
                    <div className="font-bold">{action.label}</div>
                    <div>{action.tip}</div>
                    {action.cost !== undefined && (
                      <div>Kosten: {costWords(action.cost)}</div>
                    )}
                    {action.locked !== null && (
                      <div className="font-bold text-red-800">
                        {action.locked}
                      </div>
                    )}
                    {GRID_KEYS[index] !== undefined && (
                      <div className="opacity-70">
                        Taste {GRID_KEYS[index].toUpperCase()}
                      </div>
                    )}
                  </div>,
                  e.clientX,
                  e.clientY,
                )
              }
              onMouseLeave={() => tip(null)}
            >
              {GRID_KEYS[index] !== undefined && (
                <span className="dok-key">{GRID_KEYS[index]}</span>
              )}
              <span className="block pt-1">{action.label}</span>
              {action.cost !== undefined && (
                <span className="dok-cost">{costText(action.cost)}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return panel;
}

/**
 * What the selected units are.
 *
 * @param props - game, units and state
 * @returns the info
 */
function UnitInfo({
  game,
  units,
  state,
}: {
  readonly game: Game;
  readonly units: readonly Unit[];
  readonly state: DokState;
}): ReactElement {
  const first = units[0];
  const stats = unitStats(game, first.owner, first.kind);
  const owner = game.players[first.owner];
  const counts = new Map<UnitKind, number>();
  for (const unit of units) {
    counts.set(unit.kind, (counts.get(unit.kind) ?? 0) + 1);
  }
  const task = TASK_NAMES[first.order.type] ?? first.order.type;
  const detail =
    first.order.type === "gather"
      ? ` (${RESOURCE_NAMES[first.order.res]})`
      : "";
  return (
    <div data-testid="dok-unit-info">
      <div className="dok-display text-base">
        {UNIT_NAMES[first.kind]}
        {units.length > 1 ? ` und ${units.length - 1} weitere` : ""}
        <span
          className="ml-2 text-xs"
          style={{
            color: owner !== undefined ? PLAYER_CSS[owner.color] : "#bbb",
          }}
        >
          {owner?.name ?? "Wildnis"}
        </span>
      </div>
      <div className="dok-bar my-1 w-48">
        <div
          style={{ width: `${Math.max(0, (first.hp / stats.hp) * 100)}%` }}
        />
      </div>
      <div className="grid grid-cols-2 gap-x-3 text-xs sm:grid-cols-3">
        <span>
          {T.hp}: {Math.ceil(first.hp)}/{Math.round(stats.hp)}
        </span>
        <span>
          {T.attack}: {Math.round(stats.attack * 10) / 10}
          {stats.range > 0 ? ` (${T.range} ${Math.round(stats.range)})` : ""}
        </span>
        <span>
          {T.armor}: {Math.round(stats.meleeArmor)}/
          {Math.round(stats.pierceArmor)}
        </span>
        <span>
          {T.speed}: {Math.round(stats.speed * 10) / 10}
        </span>
        <span>
          {T.sightRadius}: {Math.round(stats.sight)}
        </span>
        <span>
          {T.task}: {task}
          {detail}
        </span>
        {first.carried > 0 && first.carry !== null && (
          <span>
            {T.carrying}: {Math.floor(first.carried)}{" "}
            {RESOURCE_NAMES[first.carry]}
          </span>
        )}
        {first.cargo.length > 0 && (
          <span>
            An Bord: {first.cargo.length}/{stats.capacity}
          </span>
        )}
        {first.owner === localPlayer() && stats.tags.includes("military") && (
          <span>
            {T.stance}: {STANCE_NAMES[first.stance]}
          </span>
        )}
        {game.settings.morale === true && stats.tags.includes("military") && (
          <span>
            Moral: {Math.round(first.morale * 100)} %
            {first.routing ? " (flieht)" : ""}
          </span>
        )}
      </div>
      <p className="mt-1 text-xs opacity-75">{UNIT_ROLES[first.kind]}</p>
      {counts.size > 1 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {[...counts].map(([kind, count]) => (
            <button
              key={kind}
              type="button"
              className="dok-btn text-xs"
              onClick={() =>
                state.select(
                  units.filter((u) => u.kind === kind).map((u) => u.id),
                  [],
                )
              }
            >
              {UNIT_NAMES[kind]} x{count}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * What the selected building is and makes.
 *
 * @param props - game, buildings, state and tooltip
 * @returns the info
 */
function BuildingInfo({
  game,
  buildings,
  state,
  tip,
}: {
  readonly game: Game;
  readonly buildings: readonly Building[];
  readonly state: DokState;
  readonly tip: ShowTip;
}): ReactElement {
  const b = buildings[0];
  const stats = buildingStats(game, b.owner, b.kind);
  const owner = game.players[b.owner];
  const mine = b.owner === localPlayer();
  return (
    <div data-testid="dok-building-info">
      <div className="dok-display text-base">
        {BUILDING_NAMES[b.kind]}
        {buildings.length > 1 ? ` (${buildings.length})` : ""}
        <span
          className="ml-2 text-xs"
          style={{
            color: owner !== undefined ? PLAYER_CSS[owner.color] : "#bbb",
          }}
        >
          {owner?.name}
        </span>
      </div>
      <div className="dok-bar my-1 w-48">
        <div style={{ width: `${Math.max(0, (b.hp / stats.hp) * 100)}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-x-3 text-xs">
        <span>
          {T.hp}: {Math.ceil(b.hp)}/{stats.hp}
        </span>
        <span>
          {T.armor}: {Math.round(stats.meleeArmor)}/
          {Math.round(stats.pierceArmor)}
        </span>
        {!b.complete && (
          <span>
            {T.progress}: {Math.round(b.progress * 100)} %
          </span>
        )}
        {stats.arrows > 0 && (
          <span>
            {T.attack}: {Math.round(stats.attack)} x{Math.round(stats.arrows)},{" "}
            {T.range} {Math.round(stats.range)}
          </span>
        )}
        {b.kind === "farm" && (
          <span>
            {T.food}: {Math.floor(b.food)}
          </span>
        )}
        {b.kind === "monastery" && (
          <span>
            {T.relicsHeld}: {b.relics.length}
          </span>
        )}
        {BUILDINGS[b.kind].pop > 0 && (
          <span>Wohnraum: {BUILDINGS[b.kind].pop}</span>
        )}
      </div>
      <p className="mt-1 text-xs opacity-75">{BUILDING_ROLES[b.kind]}</p>
      {mine && b.queue.length > 0 && (
        <div
          className="mt-1 flex flex-wrap items-center gap-1"
          data-testid="dok-queue"
        >
          <span className="text-xs">{T.queue}:</span>
          {b.queue.map((item, index) => {
            const name =
              item.type === "unit"
                ? UNIT_NAMES[item.what as UnitKind]
                : item.type === "tech"
                  ? TECH_TEXTS[item.what]?.name
                  : AGE_NAMES[Number(item.what)];
            return (
              <button
                key={`${item.what}${index}`}
                type="button"
                className="dok-btn text-xs"
                data-testid={`dok-queue-${index}`}
                onClick={() =>
                  state.issue({
                    type: "cancel",
                    player: localPlayer(),
                    building: b.id,
                    index,
                  })
                }
                onMouseEnter={(e) =>
                  tip(
                    `${name}: ${Math.round((item.done / item.total) * 100)} %${item.blocked !== null ? ` - ${T.waiting}: ${REFUSAL_TEXTS[item.blocked]}` : ""}. Klick bricht ab und erstattet ${costWords(item.paid)}.`,
                    e.clientX,
                    e.clientY,
                  )
                }
                onMouseLeave={() => tip(null)}
              >
                {name}{" "}
                {index === 0
                  ? `${Math.round((item.done / item.total) * 100)}%`
                  : ""}{" "}
                x
              </button>
            );
          })}
          {b.queue[0]?.blocked != null && (
            <span className="text-xs text-[var(--dok-bad)]">
              {REFUSAL_TEXTS[b.queue[0].blocked]}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The action buttons for the selection.
 *
 * @param game - the game
 * @param state - the screen state
 * @param units - selected units
 * @param buildings - selected buildings
 * @param group - open build menu group
 * @param setGroup - opens a build menu group
 * @returns the actions
 */
function actionsFor(
  game: Game,
  state: DokState,
  units: readonly Unit[],
  buildings: readonly Building[],
  group: "economy" | "military" | "culture" | null,
  setGroup: (group: "economy" | "military" | "culture" | null) => void,
): Action[] {
  const me = game.players[localPlayer()];
  const own = units.filter((u) => u.owner === localPlayer());
  const actions: Action[] = [];
  const ids = own.map((u) => u.id);
  if (own.length > 0) {
    const villagers = own.some((u) => UNITS[u.kind].tags.includes("villager"));
    if (villagers) {
      if (group === null) {
        for (const g of ["economy", "military", "culture"] as const) {
          actions.push({
            id: `group-${g}`,
            label: `${T.build}: ${T[g]}`,
            locked: null,
            tip: "Gebäude dieser Gruppe",
            run: () => setGroup(g),
          });
        }
      } else {
        for (const kind of BUILDING_KINDS.filter(
          (k) => BUILDINGS[k].group === group,
        )) {
          const refusal = buildRefusal(game, localPlayer(), kind);
          const cost = buildingCost(me, kind);
          actions.push({
            id: `build-${kind}`,
            label: BUILDING_NAMES[kind],
            cost,
            locked: refusal === null ? null : REFUSAL_TEXTS[refusal],
            blocked: refusal !== null && !isMoney(refusal),
            tip: `${BUILDING_ROLES[kind]} Bauzeit ${BUILDINGS[kind].time} s.${BUILDINGS[kind].age > me.age ? ` Ab ${AGE_NAMES[BUILDINGS[kind].age]}.` : ""}${BUILDINGS[kind].requires.length > 0 ? ` Braucht: ${BUILDINGS[kind].requires.map((r) => BUILDING_NAMES[r]).join(", ")}.` : ""}`,
            run: () => {
              state.setPlacing(kind);
              setGroup(null);
            },
          });
        }
        actions.push({
          id: "group-back",
          label: T.back,
          locked: null,
          tip: "Zurück",
          run: () => setGroup(null),
        });
      }
    }
    const military = own.some((u) => UNITS[u.kind].tags.includes("military"));
    actions.push({
      id: "stop",
      label: `${T.stop}`,
      locked: null,
      tip: "Bricht alle Befehle ab (Taste X).",
      run: () =>
        state.issue({ type: "stop", player: localPlayer(), units: ids }),
    });
    if (military) {
      actions.push({
        id: "attackMove",
        label: T.attackMove,
        locked: null,
        tip: "Nächster Klick: hinmarschieren und alles bekämpfen (Taste V).",
        pressed: state.mode === "attackMove",
        run: () => state.setMode("attackMove"),
      });
      actions.push({
        id: "patrol",
        label: T.patrol,
        locked: null,
        tip: "Nächster Klick: zwischen hier und dem Punkt patrouillieren (Taste P).",
        pressed: state.mode === "patrol",
        run: () => state.setMode("patrol"),
      });
      actions.push({
        id: "retreat",
        label: T.retreat,
        locked: null,
        tip: "Zurück zum nächsten Stadtzentrum (Taste R).",
        run: () =>
          state.issue({ type: "retreat", player: localPlayer(), units: ids }),
      });
      const stances: Stance[] = ["aggressive", "defensive", "hold", "passive"];
      const stance = own[0].stance;
      const next = stances[(stances.indexOf(stance) + 1) % stances.length];
      actions.push({
        id: "stance",
        label: `${T.stance}: ${STANCE_NAMES[stance]}`,
        locked: null,
        tip: `Klick: ${STANCE_NAMES[next]}`,
        run: () =>
          state.issue({
            type: "stance",
            player: localPlayer(),
            units: ids,
            stance: next,
          }),
      });
      const forms: FormationKind[] = [
        "block",
        "line",
        "wedge",
        "loose",
        "defensive",
      ];
      const nextForm =
        forms[(forms.indexOf(state.formation) + 1) % forms.length];
      actions.push({
        id: "formation",
        label: `${T.formation}: ${FORMATION_NAMES[state.formation]}`,
        locked: null,
        tip: `Formation beim nächsten Marsch. Klick: ${FORMATION_NAMES[nextForm]}`,
        run: () => state.setFormation(nextForm),
      });
    }
    const carrier = own.find((u) => u.cargo.length > 0);
    if (carrier !== undefined) {
      actions.push({
        id: "unload",
        label: T.unload,
        locked: null,
        tip: "Rechtsklick auf Land lädt dort aus; dieser Knopf lädt hier aus.",
        run: () =>
          state.issue({
            type: "unload",
            player: localPlayer(),
            carrier: carrier.id,
            x: carrier.x,
            y: carrier.y,
          }),
      });
    }
    actions.push({
      id: "delete",
      label: T.deleteUnit,
      locked: null,
      tip: "Entlässt die Auswahl (Entf).",
      run: () => state.issue({ type: "delete", player: localPlayer(), ids }),
    });
  } else if (buildings.length > 0 && buildings[0].owner === localPlayer()) {
    const b = buildings[0];
    const info = BUILDINGS[b.kind];
    if (b.complete) {
      const trainable = info.trains.filter(
        (kind) => UNITS[kind].civ === null || UNITS[kind].civ === me.civ,
      );
      const shownKinds = new Set<UnitKind>();
      for (const kind of trainable) {
        const actual = currentKind(me, kind);
        if (!shownKinds.has(actual) && trainable.includes(actual)) {
          shownKinds.add(actual);
          const refusal = trainRefusal(game, b, actual);
          actions.push({
            id: `train-${actual}`,
            label: UNIT_NAMES[actual],
            cost: unitCost(me, actual),
            locked: refusal === null ? null : REFUSAL_TEXTS[refusal],
            blocked:
              refusal !== null &&
              !isMoney(refusal) &&
              refusal !== "pop" &&
              refusal !== "queueFull",
            tip: `${UNIT_ROLES[actual]} ${UNITS[actual].time} s, Bevölkerung ${UNITS[actual].pop}.${UNITS[actual].age > me.age ? ` Ab ${AGE_NAMES[UNITS[actual].age]}.` : ""}`,
            run: () => {
              for (const target of buildings.filter((x) => x.kind === b.kind)) {
                state.issue({
                  type: "train",
                  player: localPlayer(),
                  building: target.id,
                  unit: actual,
                });
              }
            },
          });
        }
      }
      if (b.kind === "townCenter" && me.age < AGES.length - 1) {
        const refusal = ageRefusal(game, b);
        const next = AGES[me.age + 1];
        actions.push({
          id: "ageUp",
          label: `${AGE_NAMES[me.age + 1]}`,
          cost: next.cost,
          locked: refusal === null ? null : REFUSAL_TEXTS[refusal],
          blocked: refusal !== null && !isMoney(refusal),
          tip: `Zum nächsten Zeitalter (${next.time} s). Braucht ${next.needs} verschiedene dieser Gebäude: ${next.counts.map((k) => BUILDING_NAMES[k]).join(", ")}.`,
          run: () =>
            state.issue({
              type: "ageUp",
              player: localPlayer(),
              building: b.id,
            }),
        });
      }
      for (const id of TECH_IDS.filter(
        (t) =>
          TECHS[t].at === b.kind &&
          (TECHS[t].civ === null || TECHS[t].civ === me.civ) &&
          !me.techs.includes(t),
      )) {
        const refusal = researchRefusal(game, b, id);
        const tech = TECHS[id];
        actions.push({
          id: `tech-${id}`,
          label: TECH_TEXTS[id]?.name ?? id,
          cost: tech.cost,
          locked: refusal === null ? null : REFUSAL_TEXTS[refusal],
          blocked: refusal !== null && !isMoney(refusal),
          tip: `${TECH_TEXTS[id]?.effect ?? ""} ${tech.time} s.${tech.age > me.age ? ` Ab ${AGE_NAMES[tech.age]}.` : ""}${tech.requires.length > 0 ? ` Braucht: ${tech.requires.map((r) => TECH_TEXTS[r]?.name).join(", ")}.` : ""}`,
          run: () =>
            state.issue({
              type: "research",
              player: localPlayer(),
              building: b.id,
              tech: id,
            }),
        });
      }
      if (b.kind === "farm") {
        actions.push({
          id: "reseed",
          label: b.autoReseed ? T.autoReseed : T.reseed,
          locked: null,
          pressed: b.autoReseed,
          tip: "Ein leeres Feld wird für 60 Holz neu besät. Klick schaltet das automatische Besäen um.",
          run: () =>
            state.issue({
              type: "reseed",
              player: localPlayer(),
              farm: b.id,
              auto: !b.autoReseed,
            }),
        });
      }
      if (b.kind === "gate") {
        actions.push({
          id: "gate",
          label: b.locked ? T.gateOpen : T.gateLock,
          locked: null,
          pressed: b.locked,
          tip: "Ein verriegeltes Tor lässt niemanden durch.",
          run: () =>
            state.issue({
              type: "gate",
              player: localPlayer(),
              gate: b.id,
              locked: !b.locked,
            }),
        });
      }
      if (b.kind === "market") {
        actions.push({
          id: "market",
          label: T.market,
          locked: null,
          tip: "Rohstoffe kaufen und verkaufen.",
          run: () => state.setWindow("market"),
        });
      }
    }
    actions.push({
      id: "delete",
      label: T.delete,
      locked: null,
      tip: b.complete
        ? "Reißt das Gebäude ab."
        : "Bricht den Bau ab und erstattet den Rest.",
      run: () =>
        state.issue({
          type: "delete",
          player: localPlayer(),
          ids: buildings.map((x) => x.id),
        }),
    });
  }
  return actions;
}

/**
 * Whether a refusal is only about money (the button stays usable to see
 * the reason when pressed).
 *
 * @param refusal - the refusal
 * @returns true for missing resources
 */
function isMoney(refusal: string): boolean {
  return (
    refusal === "food" ||
    refusal === "wood" ||
    refusal === "gold" ||
    refusal === "stone"
  );
}

/**
 * The minimap: the whole map, own units, enemies in sight, the fog and
 * the camera's frame. A click moves the camera there, a right click
 * orders the selection there.
 *
 * @param props - the state
 * @returns the minimap
 */
export function Minimap({
  state,
  viewRef,
}: {
  readonly state: DokState;
  readonly viewRef: DokRefs["viewRef"];
}): ReactElement | null {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const base = useRef<ImageData | null>(null);
  const game = state.game;
  const size = 176;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (canvas !== null && ctx !== null && ctx !== undefined && game !== null) {
      const n = game.map.n;
      if (base.current === null || base.current.width !== n) {
        base.current = new ImageData(n, n);
      }
      const image = base.current;
      const me = game.players[localPlayer()];
      for (let i = 0; i < n * n; i += 1) {
        const color = TERRAINS[game.map.terrain[i]].color;
        const shade =
          game.settings.revealed || me.visible[i] === 1
            ? 1
            : me.explored[i] === 1
              ? 0.5
              : 0;
        image.data[i * 4] = ((color >> 16) & 255) * shade;
        image.data[i * 4 + 1] = ((color >> 8) & 255) * shade;
        image.data[i * 4 + 2] = (color & 255) * shade;
        image.data[i * 4 + 3] = 255;
      }
      for (const node of game.nodes) {
        const i = Math.floor(node.y) * n + Math.floor(node.x);
        if (me.explored[i] === 1 && node.kind !== "fish") {
          const tint =
            node.kind === "tree"
              ? [40, 80, 30]
              : node.kind === "gold"
                ? [230, 200, 60]
                : node.kind === "berries"
                  ? [190, 60, 80]
                  : [170, 170, 165];
          image.data[i * 4] = tint[0];
          image.data[i * 4 + 1] = tint[1];
          image.data[i * 4 + 2] = tint[2];
        }
      }
      const off = new OffscreenCanvas(n, n);
      const offCtx = off.getContext("2d");
      offCtx?.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(off, 0, 0, size, size);
      const scale = size / n;
      for (const b of game.buildings) {
        const seen =
          isAlly(game, localPlayer(), b.owner) ||
          me.visible[b.y * n + b.x] === 1 ||
          game.settings.revealed;
        if (seen) {
          ctx.fillStyle = PLAYER_CSS[game.players[b.owner]?.color ?? 0];
          ctx.fillRect(
            b.x * scale,
            b.y * scale,
            Math.max(2, b.w * scale),
            Math.max(2, b.h * scale),
          );
        }
      }
      for (const memory of me.memory) {
        if (
          !game.buildings.some(
            (b) => b.id === memory.id && me.visible[b.y * n + b.x] === 1,
          )
        ) {
          ctx.fillStyle = PLAYER_CSS[game.players[memory.owner]?.color ?? 0];
          ctx.globalAlpha = 0.6;
          ctx.fillRect(
            memory.x * scale,
            memory.y * scale,
            Math.max(2, BUILDINGS[memory.kind].size * scale),
            Math.max(2, BUILDINGS[memory.kind].size * scale),
          );
          ctx.globalAlpha = 1;
        }
      }
      for (const unit of game.units) {
        const tile = Math.floor(unit.y) * n + Math.floor(unit.x);
        const seen =
          unit.owner >= 0 &&
          (isAlly(game, localPlayer(), unit.owner) ||
            me.visible[tile] === 1 ||
            game.settings.revealed);
        if (seen && unit.aboard < 0) {
          ctx.fillStyle = PLAYER_CSS[game.players[unit.owner].color];
          ctx.fillRect(unit.x * scale - 1, unit.y * scale - 1, 2, 2);
        }
      }
      for (const point of game.points) {
        ctx.strokeStyle =
          point.owner >= 0
            ? PLAYER_CSS[game.players[point.owner].color]
            : "#fff";
        ctx.strokeRect(point.x * scale - 2, point.y * scale - 2, 2 + 2, 2 + 2);
      }
      const corners = clipToSquare(viewRef.current?.corners() ?? [], n);
      if (corners.length > 0) {
        ctx.strokeStyle = "#ffffff";
        ctx.beginPath();
        corners.forEach((c, k) => {
          const x = c.x * scale;
          const y = c.y * scale;
          if (k === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.closePath();
        ctx.stroke();
      }
    }
  }, [game, state.version, viewRef]);
  const at = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const n = game?.map.n ?? 1;
    return {
      x: ((event.clientX - rect.left) / rect.width) * n,
      y: ((event.clientY - rect.top) / rect.height) * n,
    };
  };
  return game === null ? null : (
    <div className="dok-panel p-1.5" data-testid="dok-minimap">
      <canvas
        ref={ref}
        width={size}
        height={size}
        className="block h-[132px] w-[132px] cursor-pointer sm:h-[176px] sm:w-[176px]"
        onClick={(event) => {
          const p = at(event);
          state.lookAt(p.x, p.y);
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          const p = at(event);
          if (state.selection.length > 0) {
            state.issue({
              type: "move",
              player: localPlayer(),
              units: state.selection,
              x: p.x,
              y: p.y,
              attack: state.mode === "attackMove",
              formation: state.formation,
            });
          }
        }}
      />
    </div>
  );
}

/**
 * The messages on the right.
 *
 * @param props - the state
 * @returns the list
 */
export function Messages({
  state,
}: {
  readonly state: DokState;
}): ReactElement {
  return (
    <div
      className="pointer-events-none flex flex-col items-end gap-1"
      data-testid="dok-messages"
    >
      {state.messages.map((m) => (
        <div
          key={m.id}
          className="dok-msg"
          data-level={m.level}
          onClick={() => {
            if (m.at !== null) {
              state.lookAt(m.at.x, m.at.y);
            }
            state.dismiss(m.id);
          }}
        >
          {m.text}
        </div>
      ))}
    </div>
  );
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
