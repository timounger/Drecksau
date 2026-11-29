/**
 * Small still pictures of a fighter and of a thrown thing, for the selection
 * cards, the HUD and the statistics.
 *
 * @module
 * @remarks
 * Rendered once from the 3D models of the field (see the render3d portraits
 * module), so the card shows exactly the fighter that will stand on the
 * fortress. three.js is loaded for that on demand - only the Wurfduell pages
 * ever ask for these pictures. Until they are ready, and where WebGL is not
 * available, a coloured badge with the initial stands in.
 */
"use client";

import { useEffect, useState, type ReactElement } from "react";
import { characterById, ITEMS } from "@/games/wurfduell/engine/characters";
import type { CharacterId, ItemId } from "@/games/wurfduell/engine/types";
import type { Portraits } from "@/games/wurfduell/render3d/portraits";

/** The pictures, once rendered, shared by every card. */
let ready: Portraits | null = null;
/** The rendering under way, if any. */
let pending: Promise<Portraits | null> | null = null;

/**
 * Every picture, rendered the first time any card asks.
 *
 * @returns the pictures, or null while they are being made or without WebGL
 */
export function usePortraits(): Portraits | null {
  const [pictures, setPictures] = useState<Portraits | null>(ready);
  useEffect(() => {
    let live = true;
    if (ready === null) {
      pending ??= import("@/games/wurfduell/render3d/portraits")
        .then(({ renderPortraits }) => renderPortraits())
        .catch(() => null);
      void pending.then((made) => {
        ready = made;
        if (live) {
          setPictures(made);
        }
      });
    }
    return () => {
      live = false;
    };
  }, []);
  return pictures;
}

/**
 * A fighter standing still.
 *
 * @param props - who, and which way they face
 * @returns the picture
 */
export function FighterPortrait({
  character,
  facing = 1,
  className,
}: {
  readonly character: CharacterId;
  readonly facing?: number;
  readonly className?: string;
}): ReactElement {
  const pictures = usePortraits();
  const def = characterById(character);
  const url = pictures?.fighters[character] ?? null;
  return url === null ? (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center rounded-full text-lg font-black text-white ${className ?? ""}`}
      style={{ backgroundColor: def.color }}
    >
      {def.name.split(" ").pop()?.charAt(0)}
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- a data URL rendered in the browser, not a file next could optimise
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain ${facing < 0 ? "-scale-x-100" : ""} ${className ?? ""}`}
    />
  );
}

/**
 * A thrown thing, as an icon.
 *
 * @param props - which item
 * @returns the picture
 */
export function ItemIcon({
  item,
  className,
}: {
  readonly item: ItemId;
  readonly className?: string;
}): ReactElement {
  const pictures = usePortraits();
  const url = pictures?.items[item] ?? null;
  return url === null ? (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full ${className ?? ""}`}
      style={{ backgroundColor: ITEMS[item].color }}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- a data URL rendered in the browser
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain ${className ?? ""}`}
    />
  );
}
