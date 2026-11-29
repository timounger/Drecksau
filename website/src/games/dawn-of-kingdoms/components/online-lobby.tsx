/**
 * The online lobby: create a room or join one by its code, choose
 * civilisation, team and colour, add computer players, get ready - and the
 * host starts the game on every machine at once.
 *
 * @module
 * @remarks
 * The host owns the lobby: it seats whoever is present, takes in each
 * player's choices and writes the slots and map settings for everybody.
 * The others only write their own choice. When the host starts, it writes
 * the seed, the settings and who sits where; every machine then builds
 * the same game from that and plays it in lockstep.
 */
"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import {
  CIV_IDS,
  PLAYER_CSS,
} from "@/games/dawn-of-kingdoms/engine/config/civs";
import { MAX_PLAYERS } from "@/games/dawn-of-kingdoms/engine/config/world";
import type {
  CivId,
  Difficulty,
  GameSettings,
  MapSize,
  MapType,
  Personality,
} from "@/games/dawn-of-kingdoms/engine/types";
import {
  CIV_TEXTS,
  DIFFICULTY_NAMES,
  MAP_SIZE_NAMES,
  MAP_TYPE_NAMES,
  PERSONALITY_NAMES,
  TEXTS as T,
} from "@/games/dawn-of-kingdoms/i18n/texts";
import {
  connectRoom,
  type DokNet,
  type Lobby,
  type Member,
  type Pick,
  type Slot,
  type Start,
} from "@/games/dawn-of-kingdoms/online/net";
import { database, signIn } from "@/online/firebase-app";
import { loadPlayerName, savePlayerName } from "@/online/player-name";
import {
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from "@/online/room-code";
import { invitedCode, ShareRow } from "@/online/room-invite";

/* eslint-disable @typescript-eslint/no-magic-numbers -- lobby layout and
   the random seed range */

/** Settings of a new online game before the host changes them. */
const DEFAULT_SETTINGS: Lobby["settings"] = {
  mapType: "continent",
  mapSize: "small",
  resources: "normal",
  victory: {
    conquest: "towns",
    domination: false,
    relics: false,
    monument: false,
    holdSeconds: 300,
  },
  revealed: false,
  morale: false,
  timeLimit: 0,
};

/** What the lobby hands to the game when it starts. */
export type OnlineStart = {
  readonly net: DokNet;
  readonly start: Start;
  /** This machine's player id. */
  readonly local: number;
  /** Player ids of all humans. */
  readonly humans: readonly number[];
  /** The host's uid. */
  readonly host: string;
  /** A rejoiner's snapshot of the running match. */
  readonly snapshot?: string;
};

/** Where a running online match is remembered for a reload, per tab. */
export const RUNNING_KEY = "dawn-of-kingdoms-online";

/** Milliseconds the lobby host may be gone before another takes over. */
const HOST_GONE_MS = 2500;

/**
 * The online screens: entry and lobby.
 *
 * @param props - what to do when the game starts and how to go back
 * @returns the screen
 */
export function OnlineLobby({
  onStart,
  onBack,
  resume,
}: {
  readonly onStart: (start: OnlineStart) => void;
  readonly onBack: () => void;
  /** The room to go back to after a match, with the match just played. */
  readonly resume: { readonly net: DokNet; readonly played: number } | null;
}): ReactElement {
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : loadPlayerName(),
  );
  const [code, setCode] = useState(() =>
    typeof window === "undefined" ? "" : invitedCode(),
  );
  const [net, setNet] = useState<DokNet | null>(resume?.net ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const enter = async (create: boolean, typed = code) => {
    const clean = name.trim();
    if (clean === "") {
      setError("Bitte gib einen Namen ein.");
    } else {
      setBusy(true);
      setError("");
      savePlayerName(clean);
      try {
        const uid = await signIn();
        const roomCode = create ? generateRoomCode() : normalizeRoomCode(typed);
        const room = connectRoom(database(), roomCode, uid);
        if (!create && !(await room.exists())) {
          setError("Diesen Raum gibt es nicht.");
        } else {
          if (create) {
            await room.writeLobby({
              host: uid,
              slots: [],
              settings: DEFAULT_SETTINGS,
            });
          }
          await room.join(clean);
          setNet(room);
        }
      } catch (problem) {
        setError(`Verbindung fehlgeschlagen: ${String(problem)}`);
      }
      setBusy(false);
    }
  };
  // After a reload during an online match: straight back into its room.
  const auto = useRef(false);
  useEffect(() => {
    let stored = "";
    try {
      stored = window.sessionStorage.getItem(RUNNING_KEY) ?? "";
    } catch {
      stored = "";
    }
    if (
      !auto.current &&
      resume === null &&
      isValidRoomCode(stored) &&
      name.trim() !== ""
    ) {
      auto.current = true;
      void enter(false, stored);
    }
  });
  return net === null ? (
    <div
      className="dok-parchment mx-auto mt-6 w-[min(30rem,94vw)] p-5 text-sm"
      data-testid="dok-online-entry"
    >
      <h2 className="dok-display mb-3 text-xl font-bold">Mehrspieler</h2>
      <label className="flex flex-col">
        Dein Name
        <input
          className="dok-select"
          data-testid="dok-online-name"
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          className="dok-btn-parch"
          data-testid="dok-online-create"
          disabled={busy}
          onClick={() => void enter(true)}
        >
          Raum erstellen
        </button>
        <div className="flex gap-2">
          <input
            className="dok-select w-24 font-mono uppercase"
            data-testid="dok-online-code"
            placeholder="CODE"
            value={code}
            onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
          />
          <button
            type="button"
            className="dok-btn-parch flex-1"
            data-testid="dok-online-join"
            disabled={busy || !isValidRoomCode(code)}
            onClick={() => void enter(false)}
          >
            Beitreten
          </button>
        </div>
      </div>
      {error !== "" && <p className="mt-2 text-red-900">{error}</p>}
      <button type="button" className="dok-btn-parch mt-3" onClick={onBack}>
        {T.back}
      </button>
    </div>
  ) : (
    <RoomLobby
      net={net}
      name={name.trim()}
      onStart={onStart}
      skipStart={resume?.played ?? -1}
      onLeave={() => {
        void net.disconnect();
        try {
          window.sessionStorage.removeItem(RUNNING_KEY);
        } catch {
          // Storage may be off; nothing to forget then.
        }
        setNet(null);
      }}
    />
  );
}

/**
 * The lobby of one room.
 *
 * @param props - the room, own name, start and leave handlers
 * @returns the lobby
 */
function RoomLobby({
  net,
  name,
  onStart,
  onLeave,
  skipStart,
}: {
  readonly net: DokNet;
  readonly name: string;
  /** The match just played, not to be entered again. */
  readonly skipStart: number;
  readonly onStart: (start: OnlineStart) => void;
  readonly onLeave: () => void;
}): ReactElement {
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [members, setMembers] = useState<readonly Member[]>([]);
  const [picks, setPicks] = useState<ReadonlyMap<string, Pick>>(new Map());
  const handled = useRef(new Set<number>());
  const lobbyRef = useRef<Lobby | null>(null);
  const [existing, setExisting] = useState<Start | null | undefined>(undefined);
  /** Hands a match over to the game. */
  const begin = useRef((start: Start, snapshot?: string) => {
    if (!handled.current.has(start.id)) {
      handled.current.add(start.id);
      const local = start.seats.indexOf(net.uid);
      const humans = start.seats
        .map((uid, index) => (uid === null ? -1 : index))
        .filter((index) => index >= 0);
      onStart({
        net,
        start,
        local,
        humans,
        host: lobbyRef.current?.host ?? "",
        snapshot,
      });
    }
  });
  useEffect(() => {
    let alive = true;
    net.onLobby((next) => {
      lobbyRef.current = next;
      setLobby(next);
    });
    net.onMembers(setMembers);
    net.onPicks(setPicks);
    // A start that was already there when I came is a match in progress
    // (or an old one); only a start written later begins a new match here.
    void net.readStart().then((first) => {
      if (alive) {
        setExisting(first);
        net.onStart((start) => {
          if (
            start.id !== first?.id &&
            start.id !== skipStart &&
            start.seats.includes(net.uid)
          ) {
            begin.current(start);
          }
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [net, skipStart]);
  // Back into a running match: ask the authority for a snapshot.
  useEffect(() => {
    const running = lobby?.running ?? null;
    if (
      existing !== undefined &&
      existing !== null &&
      running === existing.id &&
      existing.id !== skipStart &&
      existing.seats.includes(net.uid) &&
      !handled.current.has(existing.id)
    ) {
      net.useGame(existing.id);
      net.onSnapshot((shot) => {
        if (shot.for === net.uid) {
          begin.current(existing, shot.data);
        }
      });
      net.requestRejoin();
    }
  }, [lobby?.running, existing, net, skipStart]);
  // A lobby whose host is gone gets the longest present member as host.
  useEffect(() => {
    let timer = 0;
    if (
      lobby !== null &&
      members.length > 0 &&
      !members.some((m) => m.uid === lobby.host) &&
      members[0].uid === net.uid
    ) {
      timer = window.setTimeout(() => {
        const latest = lobbyRef.current;
        if (latest !== null) {
          void net.writeLobby({ ...latest, host: net.uid });
        }
      }, HOST_GONE_MS);
    }
    return () => window.clearTimeout(timer);
  }, [lobby, members, net]);
  const isHost = lobby !== null && lobby.host === net.uid;
  // The host seats the players and takes in their choices.
  useEffect(() => {
    if (isHost && lobby !== null) {
      const slots = seat(lobby.slots, members, picks);
      if (JSON.stringify(slots) !== JSON.stringify(lobby.slots)) {
        void net.writeLobby({ ...lobby, slots });
      }
    }
  }, [isHost, lobby, members, picks, net]);
  const mine = lobby?.slots.find(
    (s) => s.kind === "human" && s.uid === net.uid,
  );
  const choose = (change: Partial<Pick>) => {
    // Build on my own last choice, not on the host's copy that may lag.
    const base = picks.get(net.uid) ?? mine;
    if (base !== undefined) {
      void net.setPick({
        civ: base.civ,
        team: base.team,
        color: base.color,
        ready: base.ready,
        ...change,
      });
    }
  };
  const updateAi = (index: number, change: Partial<Slot>) => {
    if (isHost && lobby !== null) {
      const slots = lobby.slots.map((s, k) =>
        k === index ? ({ ...s, ...change } as Slot) : s,
      );
      void net.writeLobby({ ...lobby, slots });
    }
  };
  const settings = lobby?.settings ?? DEFAULT_SETTINGS;
  const setSettings = (change: Partial<Lobby["settings"]>) => {
    if (isHost && lobby !== null) {
      void net.writeLobby({
        ...lobby,
        settings: { ...lobby.settings, ...change },
      });
    }
  };
  const max = MAX_PLAYERS[settings.mapSize];
  const humans = lobby?.slots.filter((s) => s.kind === "human") ?? [];
  const canStart =
    isHost &&
    lobby !== null &&
    lobby.slots.length >= 2 &&
    lobby.slots.length <= max &&
    humans.every((s) => s.ready || (s.kind === "human" && s.uid === net.uid)) &&
    new Set(lobby.slots.map((s) => s.team)).size > 1;
  const start = () => {
    if (lobby !== null && canStart) {
      const players: GameSettings["players"] = lobby.slots.map((s) =>
        s.kind === "human"
          ? {
              civ: s.civ,
              team: s.team,
              human: true,
              personality: "balanced",
              difficulty: "normal",
              name: s.name,
              color: s.color,
            }
          : {
              civ: s.civ,
              team: s.team,
              human: false,
              personality: s.personality,
              difficulty: s.difficulty,
              color: s.color,
            },
      );
      const id = Date.now();
      void net.writeLobby({ ...lobby, running: id });
      void net.writeStart({
        id,
        seed: Math.floor(Math.random() * 1e6),
        settings: { ...lobby.settings, mode: "skirmish", mission: "", players },
        seats: lobby.slots.map((s) => (s.kind === "human" ? s.uid : null)),
      });
    }
  };
  return (
    <div
      className="dok-parchment mx-auto mt-4 w-[min(48rem,96vw)] p-5 text-sm"
      data-testid="dok-online-lobby"
    >
      <h2 className="dok-display mb-2 text-xl font-bold">Mehrspieler - Raum</h2>
      <ShareRow
        code={net.code}
        texts={{
          copyCode: "Code kopieren",
          copyLink: "Link kopieren",
          copied: "Kopiert",
        }}
      />
      <p className="mt-1 text-xs">
        Du bist {name}
        {isHost ? " (Gastgeber)" : ""}. Anwesend:{" "}
        {members.map((m) => m.name).join(", ")}
      </p>
      <div className="mt-3 flex flex-col gap-1" data-testid="dok-online-slots">
        {lobby?.slots.map((slot, index) => {
          const own = slot.kind === "human" && slot.uid === net.uid;
          const editable = own || (isHost && slot.kind === "ai");
          const set = (change: Partial<Pick>) =>
            own ? choose(change) : updateAi(index, change);
          return (
            <div
              key={slot.kind === "human" ? slot.uid : `ai${index}`}
              className="flex flex-wrap items-center gap-1 rounded border border-amber-900/30 p-1"
              data-testid="dok-online-slot"
            >
              <span
                className="inline-block h-3 w-3 rounded-sm"
                style={{ background: PLAYER_CSS[slot.color] }}
              />
              <span className="w-28 truncate font-bold">
                {slot.kind === "human" ? slot.name : T.ai}
              </span>
              <select
                className="dok-select"
                aria-label={T.civ}
                disabled={!editable}
                value={slot.civ}
                onChange={(e) => set({ civ: e.target.value as CivId })}
              >
                {CIV_IDS.map((c) => (
                  <option key={c} value={c}>
                    {CIV_TEXTS[c].name}
                  </option>
                ))}
              </select>
              <select
                className="dok-select"
                aria-label={T.team}
                disabled={!editable}
                value={slot.team}
                onChange={(e) => set({ team: Number(e.target.value) })}
              >
                {Array.from({ length: max }, (_, k) => k + 1).map((t) => (
                  <option key={t} value={t}>
                    {T.team} {t}
                  </option>
                ))}
              </select>
              <select
                className="dok-select"
                aria-label="Farbe"
                disabled={!editable}
                value={slot.color}
                onChange={(e) => set({ color: Number(e.target.value) })}
              >
                {PLAYER_CSS.map((css, k) => (
                  <option
                    key={css}
                    value={k}
                    disabled={lobby.slots.some(
                      (o) => o !== slot && o.color === k,
                    )}
                  >
                    Farbe {k + 1}
                  </option>
                ))}
              </select>
              {slot.kind === "ai" ? (
                <>
                  <select
                    className="dok-select"
                    disabled={!isHost}
                    value={slot.personality}
                    onChange={(e) =>
                      updateAi(index, {
                        personality: e.target.value as Personality,
                      } as Partial<Slot>)
                    }
                  >
                    {(Object.keys(PERSONALITY_NAMES) as Personality[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {PERSONALITY_NAMES[k]}
                        </option>
                      ),
                    )}
                  </select>
                  <select
                    className="dok-select"
                    disabled={!isHost}
                    value={slot.difficulty}
                    onChange={(e) =>
                      updateAi(index, {
                        difficulty: e.target.value as Difficulty,
                      } as Partial<Slot>)
                    }
                  >
                    {(Object.keys(DIFFICULTY_NAMES) as Difficulty[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {DIFFICULTY_NAMES[k]}
                        </option>
                      ),
                    )}
                  </select>
                  {isHost && (
                    <button
                      type="button"
                      className="dok-btn-parch text-xs"
                      onClick={() =>
                        void net.writeLobby({
                          ...lobby,
                          slots: lobby.slots.filter((_, k) => k !== index),
                        })
                      }
                    >
                      {T.remove}
                    </button>
                  )}
                </>
              ) : (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    data-testid={own ? "dok-online-ready" : undefined}
                    disabled={!own}
                    checked={slot.ready}
                    onChange={(e) => choose({ ready: e.target.checked })}
                  />
                  bereit
                </label>
              )}
            </div>
          );
        })}
      </div>
      {isHost && lobby !== null && lobby.slots.length < max && (
        <button
          type="button"
          className="dok-btn-parch mt-2"
          data-testid="dok-online-add-ai"
          onClick={() =>
            void net.writeLobby({
              ...lobby,
              slots: [
                ...lobby.slots,
                {
                  kind: "ai",
                  personality: "balanced",
                  difficulty: "normal",
                  civ: CIV_IDS[lobby.slots.length % CIV_IDS.length],
                  team: lobby.slots.length + 1,
                  color: freeColor(lobby.slots),
                  ready: true,
                },
              ],
            })
          }
        >
          {T.addAi}
        </button>
      )}
      <h3 className="mt-4 font-bold">
        Karte und Sieg {isHost ? "" : "(stellt der Gastgeber ein)"}
      </h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select
          className="dok-select"
          aria-label={T.mapType}
          disabled={!isHost}
          value={settings.mapType}
          onChange={(e) => setSettings({ mapType: e.target.value as MapType })}
        >
          {(Object.keys(MAP_TYPE_NAMES) as MapType[]).map((k) => (
            <option key={k} value={k}>
              {MAP_TYPE_NAMES[k]}
            </option>
          ))}
        </select>
        <select
          className="dok-select"
          aria-label={T.mapSize}
          disabled={!isHost}
          value={settings.mapSize}
          onChange={(e) => setSettings({ mapSize: e.target.value as MapSize })}
        >
          {(Object.keys(MAP_SIZE_NAMES) as MapSize[]).map((k) => (
            <option key={k} value={k}>
              {MAP_SIZE_NAMES[k]}
            </option>
          ))}
        </select>
        <select
          className="dok-select"
          aria-label={T.conquest}
          disabled={!isHost}
          value={settings.victory.conquest}
          onChange={(e) =>
            setSettings({
              victory: {
                ...settings.victory,
                conquest: e.target.value as "towns" | "all" | "off",
              },
            })
          }
        >
          <option value="towns">{T.conquestTowns}</option>
          <option value="all">{T.conquestAll}</option>
          <option value="off">{T.conquestOff}</option>
        </select>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            disabled={!isHost}
            checked={settings.morale === true}
            onChange={(e) => setSettings({ morale: e.target.checked })}
          />{" "}
          Moral
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            disabled={!isHost}
            checked={settings.victory.domination}
            onChange={(e) =>
              setSettings({
                victory: { ...settings.victory, domination: e.target.checked },
              })
            }
          />{" "}
          {T.domination}
        </label>
        <label className="flex items-center gap-1">
          Zeitlimit
          <select
            className="dok-select"
            disabled={!isHost}
            value={settings.timeLimit ?? 0}
            onChange={(e) => setSettings({ timeLimit: Number(e.target.value) })}
          >
            {[0, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "Aus" : `${m} min`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" className="dok-btn-parch" onClick={onLeave}>
          Raum verlassen
        </button>
        {isHost && (
          <button
            type="button"
            className="dok-btn-parch font-bold"
            data-testid="dok-online-start"
            disabled={!canStart}
            onClick={start}
          >
            {T.start}
          </button>
        )}
      </div>
      {isHost && !canStart && (
        <p className="mt-1 text-xs">
          Zum Start: mindestens zwei Spieler in zwei Teams, alle Mitspieler
          bereit.
        </p>
      )}
    </div>
  );
}

/**
 * The slots after members came, went and changed their choices.
 *
 * @param slots - the slots so far
 * @param members - who is present
 * @param picks - each player's choice
 * @returns the new slots
 */
function seat(
  slots: readonly Slot[],
  members: readonly Member[],
  picks: ReadonlyMap<string, Pick>,
): Slot[] {
  const present = new Set(members.map((m) => m.uid));
  const next: Slot[] = slots.filter(
    (s) => s.kind === "ai" || present.has(s.uid),
  );
  for (const member of members) {
    if (!next.some((s) => s.kind === "human" && s.uid === member.uid)) {
      next.push({
        kind: "human",
        uid: member.uid,
        name: member.name,
        civ: CIV_IDS[next.length % CIV_IDS.length],
        team: next.length + 1,
        color: freeColor(next),
        ready: false,
      });
    }
  }
  return next.map((slot) => {
    const pick = slot.kind === "human" ? picks.get(slot.uid) : undefined;
    let result = slot;
    if (pick !== undefined && slot.kind === "human") {
      const colorFree = !next.some((o) => o !== slot && o.color === pick.color);
      result = {
        ...slot,
        civ: pick.civ,
        team: pick.team,
        ready: pick.ready,
        color: colorFree ? pick.color : slot.color,
      };
    }
    return result;
  });
}

/**
 * The first colour nobody has.
 *
 * @param slots - the slots
 * @returns a colour index
 */
function freeColor(slots: readonly Slot[]): number {
  let color = 0;
  while (
    slots.some((s) => s.color === color) &&
    color < PLAYER_CSS.length - 1
  ) {
    color += 1;
  }
  return color;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
