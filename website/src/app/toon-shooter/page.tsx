/**
 * ToonShooter game page.
 *
 * @module
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ToonShooterGame } from "@/games/toon-shooter/components/toon-shooter-game";

export const metadata: Metadata = {
  title: "ToonShooter",
  description:
    "Actionspiel in 3D aus der Schulterperspektive: drei Einsätze durch Wald, Schrottplatz und Chemiewerk - Gegner ausschalten, Schlüssel holen und durchs Tor entkommen.",
};

/**
 * Renders the ToonShooter game page.
 *
 * @returns the page element
 */
export default function ToonShooterPage(): ReactElement {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <ToonShooterGame />
    </main>
  );
}
