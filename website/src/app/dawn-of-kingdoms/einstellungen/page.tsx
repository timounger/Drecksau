/**
 * Dawn of Kingdoms - Einstellungen page.
 *
 * @module
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { DokSettingsView } from "@/games/dawn-of-kingdoms/components/settings-view";

export const metadata: Metadata = {
  title: "Dawn of Kingdoms - Einstellungen",
  description: "Grafikstufe, Lautstärke und Kamera in Dawn of Kingdoms.",
};

/**
 * Renders the page.
 *
 * @returns the page element
 */
export default function Page(): ReactElement {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <DokSettingsView />
    </main>
  );
}
