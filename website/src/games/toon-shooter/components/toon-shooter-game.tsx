/**
 * The ToonShooter screen: the mission choice, the 3D view with its HUD, the
 * touch controls, pause and the end of a mission.
 *
 * @module
 */
"use client";

import Link from "next/link";
import {
  useRef,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import { GameHeader } from "@/components/game-header";
import { GameResultOverlay } from "@/components/game-result-overlay";
import { LEVELS } from "@/games/toon-shooter/engine/levels";
import {
  useToonShooter,
  type Result,
} from "@/games/toon-shooter/hooks/use-toon-shooter";
import { TOON_SHOOTER_RULES } from "@/games/toon-shooter/i18n/rules";
import { TOON_SHOOTER_TEXTS as T } from "@/games/toon-shooter/i18n/texts";
import { mutedSetting } from "@/games/toon-shooter/settings/preferences";
import { formatPercent } from "@/i18n/format";
import { ShooterHud, clock } from "./hud";
import { MissionMenu } from "./mission-menu";
import { TouchControls } from "./touch-controls";

/** A whole, in percent. */
const PERCENT = 100;

/** The media query of a finger rather than a mouse. */
const COARSE = "(pointer: coarse)";

/**
 * Renders the game.
 *
 * @returns the screen
 */
export function ToonShooterGame(): ReactElement {
  const {
    screen,
    run,
    loaded,
    hud,
    toast,
    paused,
    fresh,
    result,
    canvasRef,
    crosshairRef,
    controls,
    start,
    restart,
    toMenu,
    setPaused,
    enter,
  } = useToonShooter();
  const muted = useSyncExternalStore(
    mutedSetting.subscribe,
    mutedSetting.getSnapshot,
    mutedSetting.getServerSnapshot,
  );
  const touch = useSyncExternalStore(subscribeCoarse, isCoarse, () => false);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const playing = screen === "playing" && run !== null;
  const showClick = playing && paused && fresh && result === null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4">
      <GameHeader
        rules={TOON_SHOOTER_RULES}
        title={T.title}
        subtitle={
          run === null
            ? T.tagline
            : `${T.mission(run.levelIndex + 1)}: ${LEVELS[run.levelIndex].name} - ${T.difficulties[run.difficulty]}`
        }
      >
        <button
          type="button"
          data-testid="ts-mute"
          onClick={() => mutedSetting.save(!muted)}
          className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {muted ? T.soundOff : T.soundOn}
        </button>
        {playing && (
          <button
            type="button"
            onClick={() => {
              void areaRef.current
                ?.requestFullscreen?.()
                .catch(() => undefined);
            }}
            className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {T.fullscreen}
          </button>
        )}
        <Link
          href="/toon-shooter/statistik"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {T.statistics}
        </Link>
      </GameHeader>

      <div
        ref={areaRef}
        data-testid="ts-area"
        className="relative h-[calc(100dvh-7rem)] max-h-[820px] min-h-[300px] w-full overflow-hidden rounded-2xl bg-slate-900"
      >
        {run !== null && (
          <canvas
            key={run.id}
            ref={canvasRef}
            data-testid="ts-canvas"
            className="absolute inset-0 block h-full w-full cursor-crosshair"
          />
        )}
        {playing && hud !== null && (
          <ShooterHud hud={hud} toast={toast} crosshairRef={crosshairRef} />
        )}
        {playing && touch && !paused && result === null && (
          <TouchControls controls={controls} onPause={() => setPaused(true)} />
        )}
        {showClick && (
          <Panel>
            <button
              type="button"
              data-testid="ts-enter"
              onClick={enter}
              className="cursor-pointer rounded-xl bg-amber-500 px-6 py-3 text-lg font-bold text-black hover:bg-amber-400"
            >
              {T.clickToPlay}
            </button>
            <p className="text-sm text-white/80">{T.clickHint}</p>
          </Panel>
        )}
        {playing && paused && !fresh && result === null && (
          <Panel>
            <h2 className="text-2xl font-bold">{T.paused}</h2>
            <div className="flex flex-wrap justify-center gap-2">
              <PanelButton primary onClick={enter} testId="ts-resume">
                {T.resume}
              </PanelButton>
              <PanelButton onClick={restart}>{T.restart}</PanelButton>
              <PanelButton onClick={toMenu}>{T.toMenu}</PanelButton>
            </div>
          </Panel>
        )}
        {result !== null && (
          <ResultPanel
            result={result}
            onNext={(levelIndex) => {
              if (run !== null) {
                start(levelIndex, run.difficulty);
              }
            }}
            onRestart={restart}
            onMenu={toMenu}
          />
        )}
        {screen === "menu" && <MissionMenu onStart={start} />}
        {screen === "loading" && (
          <Panel>
            <p className="text-lg font-semibold">{T.loading}</p>
            <div className="h-2 w-64 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.round(loaded * PERCENT)}%` }}
              />
            </div>
          </Panel>
        )}
        {(screen === "error" || screen === "nogl") && (
          <Panel>
            <p className="max-w-md text-center">
              {screen === "error" ? T.loadFailed : T.noWebGl}
            </p>
            <PanelButton onClick={toMenu}>{T.toMenu}</PanelButton>
          </Panel>
        )}
        <GameResultOverlay
          outcome={result === null ? null : result.won ? "won" : "lost"}
          words={T.resultWords}
        />
      </div>
    </div>
  );
}

/** The end of a mission: time, felled enemies, accuracy and what next. */
function ResultPanel({
  result,
  onNext,
  onRestart,
  onMenu,
}: {
  readonly result: Result;
  readonly onNext: (levelIndex: number) => void;
  readonly onRestart: () => void;
  readonly onMenu: () => void;
}): ReactElement {
  const last = result.levelIndex + 1 >= LEVELS.length;
  return (
    <Panel>
      <h2 data-testid="ts-result" className="text-3xl font-bold">
        {result.won ? T.won : T.lost}
      </h2>
      {result.won && last && <p className="text-amber-300">{T.campaignDone}</p>}
      <dl className="grid grid-cols-3 gap-4 text-center">
        <div>
          <dt className="text-xs text-white/70">{T.resultTime}</dt>
          <dd className="text-xl font-bold tabular-nums">
            {clock(result.seconds)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-white/70">{T.resultKills}</dt>
          <dd className="text-xl font-bold tabular-nums">{result.kills}</dd>
        </div>
        <div>
          <dt className="text-xs text-white/70">{T.resultAccuracy}</dt>
          <dd className="text-xl font-bold tabular-nums">
            {result.shots === 0
              ? "-"
              : formatPercent(result.hits / result.shots)}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap justify-center gap-2">
        {result.won && !last && (
          <PanelButton
            primary
            onClick={() => onNext(result.levelIndex + 1)}
            testId="ts-next"
          >
            {T.nextMission}
          </PanelButton>
        )}
        <PanelButton
          primary={!result.won}
          onClick={onRestart}
          testId="ts-restart"
        >
          {T.restart}
        </PanelButton>
        <PanelButton onClick={onMenu}>{T.toMenu}</PanelButton>
      </div>
    </Panel>
  );
}

/** A dark panel in the middle of the view. */
function Panel({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/55 p-4 text-white">
      {children}
    </div>
  );
}

/** A button on a panel. */
function PanelButton({
  children,
  onClick,
  primary = false,
  testId,
}: {
  readonly children: ReactNode;
  readonly onClick: () => void;
  readonly primary?: boolean;
  readonly testId?: string;
}): ReactElement {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`cursor-pointer rounded-xl px-5 py-2.5 font-semibold ${
        primary
          ? "bg-amber-500 text-black hover:bg-amber-400"
          : "border border-white/40 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

/** Listens for the pointer kind changing. */
function subscribeCoarse(onChange: () => void): () => void {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the main pointer is a finger. */
function isCoarse(): boolean {
  return window.matchMedia(COARSE).matches;
}
