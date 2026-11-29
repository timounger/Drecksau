/**
 * What an online game shows on top of the map: whom it waits for, a
 * pause by another player, a desync with the way to resync, and chat.
 *
 * @module
 */
"use client";

import { useState, type ReactElement } from "react";
import type { DokState } from "@/games/dawn-of-kingdoms/hooks/use-dok";

/** Longest chat line. */
const CHAT_MAX = 120;

/** Chat lines shown. */
const CHAT_SHOWN = 6;

/**
 * The online overlay, or nothing offline.
 *
 * @param props - the screen state
 * @returns the overlay
 */
export function OnlinePanel({
  state,
}: {
  readonly state: DokState;
}): ReactElement | null {
  const [text, setText] = useState("");
  const online = state.online;
  let panel: ReactElement | null = null;
  if (online !== null) {
    panel = (
      <div
        className="pointer-events-auto flex w-[min(22rem,90vw)] flex-col gap-1 text-sm"
        data-testid="dok-online-panel"
      >
        {online.waiting.length > 0 && (
          <div className="dok-panel px-3 py-1" data-testid="dok-online-waiting">
            Warte auf {online.waiting.join(", ")} ...
          </div>
        )}
        {online.pausedBy !== null && (
          <div className="dok-panel px-3 py-1">
            Pausiert von {online.pausedBy}
          </div>
        )}
        {online.desync && (
          <div className="dok-panel px-3 py-1" data-testid="dok-online-desync">
            Die Spielstände weichen voneinander ab.
            <button
              type="button"
              className="dok-btn ml-2"
              onClick={state.requestResync}
            >
              Neu synchronisieren
            </button>
          </div>
        )}
        <div className="dok-panel p-2">
          <div
            className="max-h-28 overflow-y-auto text-xs"
            data-testid="dok-online-chat"
          >
            {online.chat.slice(-CHAT_SHOWN).map((line) => (
              <div key={line.id}>
                <b>{line.name}:</b> {line.text}
              </div>
            ))}
          </div>
          <form
            className="mt-1 flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (text.trim() !== "") {
                state.sendChat(text.trim());
                setText("");
              }
            }}
          >
            <input
              className="dok-select flex-1 text-xs"
              data-testid="dok-online-chat-input"
              value={text}
              maxLength={CHAT_MAX}
              placeholder="Nachricht"
              onChange={(e) => setText(e.target.value)}
            />
            <button type="submit" className="dok-btn text-xs">
              Senden
            </button>
          </form>
        </div>
      </div>
    );
  }
  return panel;
}
