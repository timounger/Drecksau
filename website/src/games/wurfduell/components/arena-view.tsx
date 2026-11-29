/**
 * The field and everything around it: the 3D canvas with the HUD over it, the
 * line saying whose turn it is, the hand-over prompt between two players at
 * one device, and the special button.
 *
 * @module
 * @remarks
 * Shared by every mode. The owner hands in the match and says which seats
 * this screen throws for - against the computer the left one, at a shared
 * device both, online its own.
 */
"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "react";
import { characterById, specialOf } from "@/games/wurfduell/engine/characters";
import { specialReady } from "@/games/wurfduell/engine/game";
import type { DuelGame, ThrowInput } from "@/games/wurfduell/engine/types";
import type { SoundPlayer } from "@/games/wurfduell/audio/sounds";
import { useArena, type Arena } from "@/games/wurfduell/hooks/use-arena";
import { WURFDUELL_TEXTS as T } from "@/games/wurfduell/i18n/texts";
import { useFullscreen } from "@/lib/screen/use-fullscreen";
import {
  aimDotsSetting,
  cameraSetting,
  qualitySetting,
} from "@/games/wurfduell/settings/preferences";
import type { StoredValue } from "@/lib/storage/stored-value";
import { Hud, SEAT_COLORS } from "./hud";
import { FighterPortrait } from "./portraits";

/** Props of {@link ArenaView}. */
export type ArenaViewProps = {
  readonly game: DuelGame;
  readonly names: readonly string[];
  /** The seats this screen throws for. */
  readonly controlSeats: readonly number[];
  readonly onThrow: (input: ThrowInput) => void;
  readonly sound: SoundPlayer;
  /** Told whenever a throw's animation has finished. */
  readonly onSettled?: (throwId: number) => void;
  /** Gives up the match for this screen's player. */
  readonly onResign?: () => void;
  /** Whether two players share this device and hand it over between turns. */
  readonly handover?: boolean;
  /** Whether the opponent is the computer, for the status line. */
  readonly computerSeat?: number | null;
  /** Something laid over the field - the end-of-match panel. */
  readonly overlay?: ReactNode;
  /** Something beside the status line - an online turn clock. */
  readonly extra?: ReactNode;
};

/**
 * Renders the field and its controls.
 *
 * @param props - the match and what this screen may do
 * @returns the arena
 */
export function ArenaView({
  game,
  names,
  controlSeats,
  onThrow,
  sound,
  onSettled,
  onResign,
  handover = false,
  computerSeat = null,
  overlay,
  extra,
}: ArenaViewProps): ReactElement {
  const cameraMode = useStored(cameraSetting);
  const aimDots = useStored(aimDotsSetting);
  const quality = useStored(qualitySetting);
  const currentId = game.lastThrow?.id ?? 0;

  const { canvasRef, pointer, ...arena } = useArena({
    game,
    controlSeats,
    onThrow,
    sound,
    cameraMode,
    aimDots,
    quality,
    handover,
  });
  const stageRef = useRef<HTMLDivElement>(null);
  const fullscreen = useFullscreen(stageRef);

  const settledId = arena.settledId;
  useEffect(() => {
    onSettled?.(settledId);
  }, [onSettled, settledId]);

  const seat = game.turn;
  const animating = settledId !== currentId;
  let status: string = T.turnOf(names[seat] ?? "");
  if (game.phase === "over") {
    status = T.winnerIs(names[game.winner ?? 0] ?? "");
  } else if (animating) {
    status = T.watching;
  } else if (arena.canAim && controlSeats.length === 1) {
    status = T.yourTurn;
  } else if (computerSeat === seat) {
    status = T.computerAims;
  }
  const autoNote = !animating && game.lastThrow?.auto === true;
  const onTurn = game.players[seat]?.character ?? null;
  const showTurn = game.phase === "throw" && !animating;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p
          data-testid="wd-status"
          data-seat={showTurn ? seat : ""}
          className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-base font-black text-white shadow sm:text-lg"
          style={{
            backgroundColor: showTurn
              ? SEAT_COLORS[seat]
              : game.phase === "over"
                ? "#16a34a"
                : "#52525b",
          }}
        >
          {showTurn && onTurn !== null && (
            <FighterPortrait
              character={onTurn}
              facing={seat === 0 ? 1 : -1}
              className="h-8 w-7"
            />
          )}
          {status}
        </p>
        <div className="flex items-center gap-2">
          {extra}
          {fullscreen.supported && (
            <button
              type="button"
              onClick={fullscreen.toggle}
              className="cursor-pointer rounded-lg border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {fullscreen.active ? T.fullscreenExit : T.fullscreen}
            </button>
          )}
        </div>
      </div>
      {autoNote && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {T.autoThrow}
        </p>
      )}

      <div
        ref={stageRef}
        className="game-fullscreen relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-zinc-300 bg-sky-200 shadow-sm select-none sm:aspect-[16/9] dark:border-zinc-700"
      >
        <canvas
          // A new light or graphics level gets a fresh canvas: a WebGL context
          // that was given back cannot be used again.
          key={`${game.scenery}-${quality}`}
          ref={canvasRef}
          data-testid="wd-canvas"
          {...pointer}
          className={`absolute inset-0 block h-full w-full touch-none ${
            arena.canAim ? "cursor-crosshair" : "cursor-default"
          }`}
        />
        <Hud
          game={game}
          names={names}
          hud={arena.hud}
          aim={arena.canAim ? { angle: arena.angle, power: arena.power } : null}
        />
        {arena.noGl && (
          <p className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-xl bg-white/90 p-4 text-center text-sm font-semibold text-zinc-800">
            {T.noGl}
          </p>
        )}
        {arena.waitingHand && (
          <Handover
            name={names[seat] ?? ""}
            seat={seat}
            onGo={arena.takeHand}
          />
        )}
        {overlay}
        {fullscreen.active && (
          <button
            type="button"
            onClick={fullscreen.toggle}
            className="absolute top-3 right-3 z-50 cursor-pointer rounded-lg bg-black/60 px-3 py-1.5 text-sm font-medium text-white"
          >
            {T.fullscreenExit}
          </button>
        )}
        {fullscreen.active && (
          <div className="game-controls absolute inset-x-0 bottom-2 flex justify-center">
            <SpecialButton arena={arena} game={game} />
          </div>
        )}
      </div>

      {!fullscreen.active && <SpecialButton arena={arena} game={game} />}

      <div className="game-hint flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {T.controlsPointer}
          <span className="hidden sm:inline"> {T.controlsKeys}</span>
        </p>
        {onResign !== undefined && game.phase !== "over" && (
          <button
            type="button"
            data-testid="wd-resign"
            onClick={() => {
              if (window.confirm(T.resignConfirm)) {
                onResign();
              }
            }}
            className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {T.resign}
          </button>
        )}
      </div>
    </div>
  );
}

/** Reads a remembered value without breaking hydration. */
function useStored<V>(store: StoredValue<V>): V {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
}

/** The prompt that hands a shared device to the player on turn. */
function Handover({
  name,
  seat,
  onGo,
}: {
  readonly name: string;
  readonly seat: number;
  readonly onGo: () => void;
}): ReactElement {
  return (
    <div
      data-testid="wd-handover"
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="flex max-w-sm flex-col items-center gap-3 rounded-2xl bg-white p-5 text-center text-zinc-900 shadow-xl">
        <p className="text-2xl font-black" style={{ color: SEAT_COLORS[seat] }}>
          {T.handoverTitle(name)}
        </p>
        <p className="text-sm text-zinc-600">{T.handoverHint}</p>
        <button
          type="button"
          data-testid="wd-handover-go"
          onClick={onGo}
          className="cursor-pointer rounded-xl px-6 py-3 text-base font-bold text-white shadow"
          style={{ backgroundColor: SEAT_COLORS[seat] }}
        >
          {T.handoverGo}
        </button>
      </div>
    </div>
  );
}

/** The special button of the player on turn. */
function SpecialButton({
  arena,
  game,
}: {
  readonly arena: Omit<Arena, "canvasRef" | "pointer">;
  readonly game: DuelGame;
}): ReactElement | null {
  const player = game.players[game.turn];
  const def =
    player?.character == null
      ? null
      : specialOf(characterById(player.character));
  const ready = specialReady(game, game.turn);
  const usable = arena.canAim && ready;
  return def === null || game.phase !== "throw" ? null : (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        data-testid="wd-special"
        aria-pressed={arena.special}
        disabled={!usable}
        onClick={arena.toggleSpecial}
        title={def.description}
        className={`flex min-h-12 max-w-md cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-left text-xs disabled:cursor-default ${
          arena.special
            ? "border-violet-500 bg-violet-100 text-violet-900 dark:bg-violet-900/50 dark:text-violet-100"
            : "border-zinc-300 bg-white text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        } ${usable ? "" : "opacity-60"}`}
      >
        <span className="text-2xl" aria-hidden="true">
          {def.icon}
        </span>
        <span className="flex flex-col">
          <span className="font-bold">
            {T.specialButton(def.name)}{" "}
            <span className={ready ? "text-violet-600" : "text-zinc-400"}>
              (
              {ready
                ? T.specialReady
                : T.specialCharging(player.meter, def.charge)}
              )
            </span>
          </span>
          <span className="leading-tight text-zinc-500 dark:text-zinc-400">
            {arena.special ? T.specialArmed(def.name) : def.description}
          </span>
        </span>
      </button>
    </div>
  );
}
