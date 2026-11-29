/**
 * Dawn of Kingdoms settings: graphics level, effect and music volume, and
 * scrolling at the screen edge.
 *
 * @module
 */
"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactElement } from "react";
import { TEXTS as T } from "@/games/dawn-of-kingdoms/i18n/texts";
import type { Quality } from "@/games/dawn-of-kingdoms/render/quality";
import {
  preferencesSnapshot,
  savePreferences,
  serverPreferences,
  subscribePreferences,
  type Preferences,
} from "@/games/dawn-of-kingdoms/settings/preferences";

/* eslint-disable @typescript-eslint/no-magic-numbers -- volume steps and percentages */

/** Volume steps offered. */
const VOLUMES: readonly number[] = [0, 0.25, 0.5, 0.75, 1];

/** Names of the graphics levels with what they do. */
const QUALITY_TEXT: Readonly<Record<Quality, string>> = {
  low: "Niedrig - ohne Schatten, für schwache Geräte",
  medium: "Mittel - Schatten und bewegtes Wasser",
  high: "Hoch - feine Schatten, Glühen von Feuer, Umgebungsverdeckung",
};

/**
 * Renders the settings page.
 *
 * @returns the page element
 */
export function DokSettingsView(): ReactElement {
  const prefs = useSyncExternalStore(
    subscribePreferences,
    preferencesSnapshot,
    serverPreferences,
  );
  const change = (next: Preferences) => {
    savePreferences(next);
  };
  const chip = (active: boolean) =>
    `cursor-pointer rounded-lg border px-3 py-1.5 text-sm ${active ? "border-amber-600 bg-amber-100 dark:bg-amber-900/40" : "border-zinc-300 dark:border-zinc-700"}`;
  return (
    <div
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 p-4"
      data-testid="dok-settings"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dawn of Kingdoms - {T.settings}</h1>
        <Link
          href="/dawn-of-kingdoms"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
        >
          Zum Spiel
        </Link>
      </header>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{T.quality}</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(QUALITY_TEXT) as Quality[]).map((q) => (
            <button
              key={q}
              type="button"
              className={chip(prefs.quality === q)}
              onClick={() => change({ ...prefs, quality: q })}
            >
              {QUALITY_TEXT[q]}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500">
          Gilt ab dem nächsten gestarteten oder geladenen Spiel.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{T.volume}</h2>
        <div className="flex flex-wrap gap-2">
          {VOLUMES.map((v) => (
            <button
              key={v}
              type="button"
              className={chip(prefs.volume === v)}
              onClick={() => change({ ...prefs, volume: v })}
            >
              {Math.round(v * 100)} %
            </button>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{T.music}</h2>
        <div className="flex flex-wrap gap-2">
          {VOLUMES.map((v) => (
            <button
              key={v}
              type="button"
              className={chip(prefs.music === v)}
              onClick={() => change({ ...prefs, music: v })}
            >
              {Math.round(v * 100)} %
            </button>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">{T.edgeScroll}</h2>
        <div className="flex gap-2">
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              className={chip(prefs.edgeScroll === on)}
              onClick={() => change({ ...prefs, edgeScroll: on })}
            >
              {on ? "An" : "Aus"}
            </button>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Kamera drehen</h2>
        <div className="flex flex-wrap gap-2">
          {[false, true].map((snap) => (
            <button
              key={String(snap)}
              type="button"
              className={chip(prefs.snapRotation === snap)}
              onClick={() => change({ ...prefs, snapRotation: snap })}
            >
              {snap
                ? "In 90-Grad-Schritten (Q/E je Druck)"
                : "Frei (Q/E halten, mittlere Maustaste oder Alt ziehen)"}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
