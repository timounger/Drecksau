/**
 * The selection screen: twelve fighter cards with what each throws, their
 * weight, throwing strength and size, and their one special; the details
 * open on hovering (or on the first tap).
 *
 * @module
 */
"use client";

import type { ReactElement, ReactNode } from "react";
import {
  CHARACTERS,
  ITEMS,
  characterById,
  specialOf,
} from "@/games/wurfduell/engine/characters";
import type { CharacterId } from "@/games/wurfduell/engine/types";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import { FighterPortrait, ItemIcon } from "./portraits";

/** A whole, for a share as a CSS percentage. */
const PERCENT = 100;

/** The ranges of the stats, for the length of the mini bars. */
const MASSES = CHARACTERS.map((character) => character.mass);
const STRENGTHS = CHARACTERS.map((character) => character.strength);
const SIZES = CHARACTERS.map((character) => character.size * character.bulk);

/** Keeps a range of one value from dividing by nought. */
const TINY = 1e-6;

/** The shortest a stat bar is drawn, as a share. */
const BAR_FLOOR = 0.15;

/** Props of {@link CharacterPicker}. */
export type CharacterPickerProps = {
  readonly title: string;
  /** The card currently marked. */
  readonly selected: CharacterId;
  readonly onSelect: (id: CharacterId) => void;
  readonly onConfirm: () => void;
  /** Shown beside the title, e.g. the opponent's choice. */
  readonly aside?: ReactNode;
  /** Off while waiting, so a choice cannot be sent twice. */
  readonly disabled?: boolean;
  /** The accent of the player choosing. */
  readonly accent?: string;
};

/**
 * Renders the fighter cards and the button that takes one.
 *
 * @param props - what is marked and what to do with it
 * @returns the picker
 */
export function CharacterPicker({
  title,
  selected,
  onSelect,
  onConfirm,
  aside = null,
  disabled = false,
  accent = "#f59e0b",
}: CharacterPickerProps): ReactElement {
  return (
    <section className="flex flex-col gap-3" data-testid="wd-picker">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          data-testid="wd-pick-title"
          className="text-lg font-bold"
          style={{ color: accent }}
        >
          {title}
        </h2>
        {aside}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {CHARACTERS.map((character) => {
          const active = character.id === selected;
          const special = specialOf(character);
          return (
            <div key={character.id} className="group relative">
              <button
                type="button"
                data-testid={`wd-pick-${character.id}`}
                aria-pressed={active}
                disabled={disabled}
                onClick={() => onSelect(character.id)}
                onDoubleClick={onConfirm}
                className={`flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center transition disabled:cursor-default ${
                  active
                    ? "bg-amber-50 shadow-md dark:bg-amber-950/40"
                    : "border-zinc-200 bg-white/70 hover:border-amber-300 dark:border-zinc-800 dark:bg-zinc-900/50"
                }`}
                style={active ? { borderColor: accent } : undefined}
              >
                <FighterPortrait
                  character={character.id}
                  className="h-24 w-20"
                />
                <span className="text-sm font-bold">{character.name}</span>
                <span className="text-xs text-zinc-500 italic dark:text-zinc-400">
                  {character.motto}
                </span>
                <span className="flex items-center gap-1 text-xs font-medium">
                  <ItemIcon item={character.item} className="h-6 w-6" />
                  {ITEMS[character.item].name}
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
                  <span aria-hidden="true">{special.icon}</span>
                  {special.name}
                </span>
                <Stats id={character.id} />
                {/* Without a mouse there is no hovering: the first tap
                    chooses the card and opens its details right in it. */}
                {active && (
                  <span
                    data-testid="wd-pick-details-touch"
                    className="hidden text-left [@media(hover:none)]:block"
                  >
                    <Details id={character.id} />
                  </span>
                )}
              </button>
              <div
                role="tooltip"
                data-testid={`wd-pick-details-${character.id}`}
                className="pointer-events-none absolute top-full left-1/2 z-30 mt-1 hidden w-72 -translate-x-1/2 rounded-2xl border border-amber-300 bg-white p-3 text-left shadow-xl dark:border-amber-800 dark:bg-zinc-900 [@media(hover:hover)]:group-hover:block"
              >
                <Details id={character.id} />
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        data-testid="wd-pick-confirm"
        disabled={disabled}
        onClick={onConfirm}
        className="cursor-pointer self-center rounded-xl px-6 py-3 text-base font-bold text-white shadow hover:brightness-110 disabled:cursor-default disabled:opacity-50"
        style={{ backgroundColor: accent }}
      >
        {T.pickConfirm}
      </button>
    </section>
  );
}

/** Three small bars: weight, throwing strength and size. */
function Stats({ id }: { readonly id: CharacterId }): ReactElement {
  const c = characterById(id);
  return (
    <span className="flex w-full flex-col gap-0.5 px-1 text-[0.65rem] font-semibold">
      <Bar label={T.statMass} value={c.mass} range={MASSES} />
      <Bar label={T.statStrength} value={c.strength} range={STRENGTHS} />
      <Bar label={T.statSize} value={c.size * c.bulk} range={SIZES} />
    </span>
  );
}

/** One stat bar, scaled between the smallest and the largest fighter. */
function Bar({
  label,
  value,
  range,
}: {
  readonly label: string;
  readonly value: number;
  readonly range: readonly number[];
}): ReactElement {
  const low = Math.min(...range);
  const high = Math.max(...range);
  const share =
    BAR_FLOOR + ((value - low) / Math.max(TINY, high - low)) * (1 - BAR_FLOOR);
  return (
    <span className="flex items-center gap-1">
      <span className="w-16 text-left text-zinc-500">{label}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
        <span
          className="block h-full rounded-full bg-sky-500"
          style={{ width: `${share * PERCENT}%` }}
        />
      </span>
    </span>
  );
}

/** What a fighter can do: the quirk, the numbers and the special. */
function Details({ id }: { readonly id: CharacterId }): ReactElement {
  const character = characterById(id);
  const special = specialOf(character);
  return (
    <span className="flex flex-col gap-1 text-xs text-zinc-600 dark:text-zinc-300">
      <span className="font-semibold">{character.quirk}</span>
      <span>
        {T.statMass}: {T.kilograms(character.mass)} · {T.throws}:{" "}
        {ITEMS[character.item].name}
      </span>
      <span className="font-semibold text-zinc-800 dark:text-zinc-100">
        {T.special}: {special.icon} {special.name}
      </span>
      <span>{special.description}</span>
    </span>
  );
}
