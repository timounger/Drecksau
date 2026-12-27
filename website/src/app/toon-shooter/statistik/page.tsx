/**
 * ToonShooter statistics page.
 *
 * @module
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { StatsView } from "@/components/stats-view";
import { ShooterStatsView } from "@/games/toon-shooter/components/shooter-stats-view";

export const metadata: Metadata = {
  title: "ToonShooter - Statistik",
  description:
    "Einsätze, Siege, besiegte Gegner, Trefferquote und Bestzeiten in ToonShooter.",
};

/**
 * Renders the ToonShooter statistics page.
 *
 * @returns the page element
 */
export default function ToonShooterStatistikPage(): ReactElement {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <StatsView gameId="toon-shooter" />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-4">
        <ShooterStatsView />
      </div>
    </main>
  );
}
