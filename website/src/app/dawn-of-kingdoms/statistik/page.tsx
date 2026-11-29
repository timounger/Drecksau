/**
 * Dawn of Kingdoms statistics page.
 *
 * @module
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { StatsView } from "@/components/stats-view";

export const metadata: Metadata = {
  title: "Dawn of Kingdoms - Statistik",
  description: "Partien, Siege und Spielzeit in Dawn of Kingdoms.",
};

/**
 * Renders the statistics page.
 *
 * @returns the page element
 */
export default function DawnOfKingdomsStatistikPage(): ReactElement {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <StatsView gameId="dawn-of-kingdoms" />
    </main>
  );
}
