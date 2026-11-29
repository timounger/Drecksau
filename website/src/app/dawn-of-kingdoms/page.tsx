/**
 * Dawn of Kingdoms game page.
 *
 * @module
 */
import type { Metadata } from "next";
import { Cinzel } from "next/font/google";
import type { ReactElement } from "react";
import { DokGame } from "@/games/dawn-of-kingdoms/components/dok-game";

/** The engraved capitals of the game's headings, loaded only on this page. */
const display = Cinzel({
  variable: "--font-dok-display",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Dawn of Kingdoms",
  description:
    "Mittelalterliche Echtzeit-Strategie in 3D: Rohstoffe sammeln, Städte bauen, durch vier Zeitalter aufsteigen und mit Heeren gegen KI-Königreiche kämpfen.",
};

/**
 * Renders the Dawn of Kingdoms page.
 *
 * @returns the page element
 */
export default function DawnOfKingdomsPage(): ReactElement {
  return (
    <main
      className={`${display.variable} flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950`}
    >
      <DokGame />
    </main>
  );
}
