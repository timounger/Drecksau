/**
 * Dawn of Kingdoms on screen: the menus, or the 3D map with the screen
 * laid over it - the top bar, the bottom panel, the minimap, messages,
 * windows, the tutorial guide, the pause menu and the end of the game.
 *
 * @module
 */
"use client";

import {
  useCallback,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { GameHeader } from "@/components/game-header";
import { useDok } from "@/games/dawn-of-kingdoms/hooks/use-dok";
import { DOK_RULES } from "@/games/dawn-of-kingdoms/i18n/rules";
import {
  BUILDING_NAMES,
  TEXTS as T,
} from "@/games/dawn-of-kingdoms/i18n/texts";
import { useFullscreen } from "@/lib/screen/use-fullscreen";
import { BottomPanel, Messages, Minimap, TopBar } from "./hud";
import { CampaignMenu, LoadMenu, MainMenu, SkirmishSetup } from "./menus";
import { EndScreen, OpenWindow, PauseMenu, TutorialPanel } from "./windows";
import { OnlineLobby } from "./online-lobby";
import { OnlinePanel } from "./online-panel";
import "./dok.css";

/* eslint-disable @typescript-eslint/no-magic-numbers -- tooltip placement in pixels */

/** Offset of a tooltip from the pointer, pixels. */
const TIP_OFFSET = 14;

/**
 * Renders the game.
 *
 * @returns the screen
 */
export function DokGame(): ReactElement {
  const { state, canvasRef, stageRef, viewRef, gridRef } = useDok();
  const frameRef = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(frameRef);
  const [tip, setTip] = useState<{
    content: ReactNode;
    x: number;
    y: number;
    owner: string;
  } | null>(null);
  // A tooltip belongs to the buttons of one selection; when it changes,
  // the button is gone and so is its tooltip.
  const owner = `${state.phase}|${state.selection.join(",")}|${state.selectedBuildings.join(",")}`;
  const showTip = useCallback(
    (content: ReactNode | null, x = 0, y = 0) => {
      setTip(content === null ? null : { content, x, y, owner });
    },
    [owner],
  );
  const playing = state.phase === "play" && state.game !== null;
  let menu: ReactElement | null = null;
  switch (state.phase) {
    case "menu":
      menu = <MainMenu state={state} />;
      break;
    case "setup":
      menu = <SkirmishSetup state={state} />;
      break;
    case "campaign":
      menu = <CampaignMenu state={state} />;
      break;
    case "load":
      menu = <LoadMenu state={state} />;
      break;
    case "online":
      menu = (
        <OnlineLobby
          onStart={state.startOnline}
          onBack={() => state.setPhase("menu")}
          resume={state.lobbyResume}
        />
      );
      break;
    case "play":
      break;
  }
  return (
    <div className="flex flex-1 flex-col">
      <GameHeader rules={DOK_RULES} title={T.title} subtitle={T.tagline}>
        {playing && (
          <button
            type="button"
            className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
            onClick={fullscreen.toggle}
          >
            {fullscreen.active ? "Vollbild aus" : "Vollbild"}
          </button>
        )}
      </GameHeader>
      {menu !== null && (
        <div className="dok-root flex-1 bg-[radial-gradient(ellipse_at_top,#4b3a26,#1d150d)] pb-8">
          {menu}
        </div>
      )}
      {playing && (
        <div
          ref={frameRef}
          className="dok-root relative h-[calc(100dvh-4.5rem)] min-h-[420px] w-full overflow-hidden bg-black select-none"
          data-testid="dok-stage-frame"
        >
          <div
            ref={stageRef}
            className="absolute inset-0 touch-none"
            data-testid="dok-stage"
          >
            <canvas
              key={state.canvasKey}
              ref={canvasRef}
              className="block h-full w-full"
              data-testid="dok-canvas"
            />
          </div>
          {state.box !== null && (
            <div
              className="dok-box"
              style={{
                left: Math.min(state.box.x0, state.box.x1),
                top: Math.min(state.box.y0, state.box.y1),
                width: Math.abs(state.box.x1 - state.box.x0),
                height: Math.abs(state.box.y1 - state.box.y0),
              }}
            />
          )}
          <div className="pointer-events-none absolute inset-0 flex flex-col">
            <TopBar state={state} tip={showTip} />
            <div className="relative flex flex-1 justify-between gap-2 p-2">
              <div className="flex flex-col gap-2">
                <TutorialPanel state={state} />
                <OnlinePanel state={state} />
                {state.placing !== null && (
                  <div
                    className="dok-panel px-3 py-1 text-sm"
                    data-testid="dok-placing"
                  >
                    {BUILDING_NAMES[state.placing]} setzen:{" "}
                    {state.placing === "wall"
                      ? "Maus gedrückt ziehen"
                      : "Linksklick"}{" "}
                    - Rechtsklick oder Esc bricht ab, Umschalt setzt mehrere.
                  </div>
                )}
                {state.mode !== "normal" && (
                  <div className="dok-panel px-3 py-1 text-sm">
                    {state.mode === "attackMove" ? T.attackMove : T.patrol}:
                    Ziel anklicken
                  </div>
                )}
              </div>
              <Messages state={state} />
            </div>
            <div className="flex items-end gap-2 p-2">
              <div className="min-w-0 flex-1">
                <BottomPanel state={state} gridRef={gridRef} tip={showTip} />
              </div>
              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  className="dok-btn pointer-events-auto text-xs"
                  aria-pressed={state.boxMode}
                  onClick={() => state.setBoxMode(!state.boxMode)}
                >
                  {T.selectAll}
                </button>
                <Minimap state={state} viewRef={viewRef} />
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="pointer-events-auto">
              {state.menuOpen ? (
                <PauseMenu state={state} />
              ) : state.game?.over !== null ? (
                <EndScreen state={state} />
              ) : (
                <OpenWindow state={state} />
              )}
            </div>
          </div>
          {(state.loading || state.noWebgl) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-lg">
              {state.noWebgl ? T.noWebgl : T.loading}
            </div>
          )}
          {state.paused && !state.menuOpen && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 dok-panel px-4 py-1 dok-display">
              {T.pause}
            </div>
          )}
          {tip !== null && tip.owner === owner && (
            <div
              className="dok-tip"
              style={{
                position: "fixed",
                left: Math.min(tip.x + TIP_OFFSET, window.innerWidth - 300),
                top: Math.max(8, tip.y - 90),
              }}
            >
              {tip.content}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
