/**
 * The campaign: four missions with their own map, opponents, start,
 * goals, optional goals, scripted events and end conditions - and the
 * tutorial's practice map.
 *
 * @module
 * @remarks
 * A mission is code beside the plain settings: `setup` shapes the start,
 * `goals` are checked once per second, `script` fires timed events such
 * as raids. The game only stores which goals are done or failed and which
 * events fired, so a saved mission goes on exactly where it was.
 */
import { dropCache } from "./cache";
import { TICKS_PER_SECOND } from "./config/world";
import { addBuilding, emit, hasBuilding } from "./entities";
import { applyTech } from "./production";
import { setupTutorial } from "./tutorial";
import { placeUnit } from "./game";
import type {
  AgeIndex,
  Game,
  GameSettings,
  PlayerSetup,
  UnitKind,
} from "./types";

/** One goal of a mission. */
export type Goal = {
  readonly id: string;
  /** Optional goals add honour, they do not decide the mission. */
  readonly optional: boolean;
  /**
   * Checks the goal.
   *
   * @returns "done", "failed" or null while open
   */
  readonly check: (game: Game) => "done" | "failed" | null;
};

/** One mission. */
export type MissionDef = {
  readonly id: string;
  readonly seed: number;
  readonly settings: GameSettings;
  readonly setup: (game: Game) => void;
  readonly goals: readonly Goal[];
  readonly script: readonly {
    readonly id: string;
    readonly at: number;
    readonly run: (game: Game) => void;
  }[];
};

/** Raiders come from this many tiles inside a corner. */
const EDGE = 3;

/** The human in every mission. */
const HUMAN = 0;

/** A player setup for missions. */
const setup = (
  civ: PlayerSetup["civ"],
  team: number,
  human: boolean,
  personality: PlayerSetup["personality"],
  difficulty: PlayerSetup["difficulty"],
  name: string,
): PlayerSetup => ({
  civ,
  team,
  human,
  personality,
  difficulty,
  name,
});

/* eslint-disable @typescript-eslint/no-magic-numbers -- mission data:
   seeds, times, amounts and positions of the campaign */

/** Every mission, in campaign order. */
export const MISSIONS: readonly MissionDef[] = [
  {
    id: "talmark",
    seed: 41017,
    settings: {
      mode: "campaign",
      mapType: "continent",
      mapSize: "small",
      resources: "normal",
      players: [
        setup("west", 1, true, "balanced", "normal", "Du"),
        setup("north", 2, false, "aggressive", "easy", "Räuberbande"),
      ],
      victory: {
        conquest: "off",
        domination: false,
        relics: false,
        monument: false,
        holdSeconds: 300,
      },
      mission: "talmark",
      revealed: false,
    },
    setup: (game: Game): void => {
      const raiders = game.players[1];
      raiders.ai = null;
      // The raiders own no town: they come from the wilds.
      for (const building of [...game.buildings]) {
        if (building.owner === 1) {
          game.buildings.splice(game.buildings.indexOf(building), 1);
        }
      }
      for (const unit of game.units) {
        if (unit.owner === 1) {
          unit.hp = 0;
        }
      }
      rebuildIndex(game);
    },
    goals: [
      {
        id: "wood",
        optional: false,
        check: (game) =>
          game.players[HUMAN].stats.gathered.wood >= 300 ? "done" : null,
      },
      {
        id: "houses",
        optional: false,
        check: (game) =>
          countBuilt(game, HUMAN, "house") >= 2 ? "done" : null,
      },
      {
        id: "feudal",
        optional: false,
        check: (game) => (game.players[HUMAN].age >= 1 ? "done" : null),
      },
      {
        id: "raid",
        optional: false,
        check: (game) =>
          game.mission.fired.includes("raid") &&
          !game.units.some((u) => u.owner === 1)
            ? "done"
            : null,
      },
      {
        id: "farms",
        optional: true,
        check: (game) => (countBuilt(game, HUMAN, "farm") >= 4 ? "done" : null),
      },
      {
        id: "keepTown",
        optional: false,
        check: (game) => (hasTown(game, HUMAN) ? null : "failed"),
      },
    ],
    script: [
      {
        id: "hint",
        at: 3,
        run: (game) => emit(game, { type: "mission", text: "talmarkHint" }),
      },
      {
        id: "warning",
        at: 330,
        run: (game) => emit(game, { type: "mission", text: "talmarkWarning" }),
      },
      {
        id: "raid",
        at: 420,
        run: (game: Game): void => {
          raid(game, 1, [
            "militia",
            "militia",
            "militia",
            "militia",
            "scout",
            "scout",
          ]);
          emit(game, { type: "mission", text: "talmarkRaid" });
        },
      },
    ],
  },
  {
    id: "frontier",
    seed: 77311,
    settings: {
      mode: "campaign",
      mapType: "highland",
      mapSize: "small",
      resources: "normal",
      players: [
        setup("north", 1, true, "balanced", "normal", "Du"),
        setup("east", 2, false, "aggressive", "normal", "Kaiserliche Vorhut"),
      ],
      victory: {
        conquest: "towns",
        domination: false,
        relics: false,
        monument: false,
        holdSeconds: 300,
      },
      mission: "frontier",
      revealed: false,
    },
    setup: (game: Game): void => {
      const me = game.players[HUMAN];
      me.age = 1 as AgeIndex;
      me.res = { food: 600, wood: 600, gold: 300, stone: 600 };
      me.modVersion += 1;
      const start = game.map.starts[HUMAN];
      addBuilding(game, "barracks", HUMAN, start.x + 6, start.y - 1, true);
      for (let k = 0; k < 4; k += 1) {
        placeUnit(game, "villager", HUMAN, start.x - 2, start.y + k);
      }
      game.players[1].age = 1 as AgeIndex;
      game.players[1].modVersion += 1;
    },
    goals: [
      {
        id: "survive",
        optional: false,
        check: (game) => (game.time >= 900 ? "done" : null),
      },
      {
        id: "towers",
        optional: true,
        check: (game) =>
          countBuilt(game, HUMAN, "tower") >= 2 ? "done" : null,
      },
      {
        id: "razeCamp",
        optional: true,
        check: (game) => (game.players[HUMAN].stats.razed >= 3 ? "done" : null),
      },
      {
        id: "keepTown",
        optional: false,
        check: (game) => (hasTown(game, HUMAN) ? null : "failed"),
      },
    ],
    script: [
      {
        id: "hint",
        at: 3,
        run: (game) => emit(game, { type: "mission", text: "frontierHint" }),
      },
      {
        id: "wave1",
        at: 300,
        run: (game) =>
          raid(game, 1, ["militia", "militia", "spearman", "archer", "archer"]),
      },
      {
        id: "wave2",
        at: 540,
        run: (game) =>
          raid(game, 1, [
            "swordsman",
            "swordsman",
            "spearman",
            "spearman",
            "archer",
            "archer",
            "scout",
          ]),
      },
      {
        id: "wave3",
        at: 780,
        run: (game) =>
          raid(game, 1, [
            "swordsman",
            "swordsman",
            "swordsman",
            "archer",
            "archer",
            "archer",
            "scout",
            "scout",
          ]),
      },
    ],
  },
  {
    id: "relics",
    seed: 90210,
    settings: {
      mode: "campaign",
      mapType: "desert",
      mapSize: "medium",
      resources: "normal",
      players: [
        setup("desert", 1, true, "balanced", "normal", "Du"),
        setup("west", 2, false, "defensive", "normal", "Abt von Steinfurt"),
        setup("north", 3, false, "balanced", "normal", "Jarl Sigvald"),
      ],
      victory: {
        conquest: "towns",
        domination: false,
        relics: true,
        monument: false,
        holdSeconds: 180,
      },
      mission: "relics",
      revealed: false,
    },
    setup: (game: Game): void => {
      for (const player of game.players) {
        player.age = 2 as AgeIndex;
        player.res = { food: 900, wood: 900, gold: 600, stone: 400 };
        player.modVersion += 1;
        const start = game.map.starts[player.id];
        for (let k = 0; k < 6; k += 1) {
          placeUnit(game, "villager", player.id, start.x - 2, start.y + k);
        }
        addBuilding(
          game,
          "lumberCamp",
          player.id,
          start.x + 7,
          start.y + 7,
          true,
        );
        addBuilding(game, "mill", player.id, start.x - 4, start.y - 4, true);
        addBuilding(
          game,
          "blacksmith",
          player.id,
          start.x + 7,
          start.y - 4,
          true,
        );
      }
      applyTech(game, game.players[HUMAN], "loom");
    },
    goals: [
      {
        id: "monastery",
        optional: false,
        check: (game) =>
          hasBuilding(game, HUMAN, "monastery") ? "done" : null,
      },
      {
        id: "holdRelics",
        optional: false,
        check: (game) =>
          game.holds.relics.team === game.players[HUMAN].team &&
          game.time - game.holds.relics.since >=
            game.settings.victory.holdSeconds
            ? "done"
            : null,
      },
      {
        id: "university",
        optional: true,
        check: (game) =>
          hasBuilding(game, HUMAN, "university") ? "done" : null,
      },
      {
        id: "keepTown",
        optional: false,
        check: (game) => (hasTown(game, HUMAN) ? null : "failed"),
      },
    ],
    script: [
      {
        id: "hint",
        at: 3,
        run: (game) => emit(game, { type: "mission", text: "relicsHint" }),
      },
    ],
  },
  {
    id: "crown",
    seed: 1312,
    settings: {
      mode: "campaign",
      mapType: "continent",
      mapSize: "large",
      resources: "normal",
      players: [
        setup("east", 1, true, "balanced", "normal", "Du"),
        setup("west", 1, false, "defensive", "normal", "Fürstin Adalind"),
        setup("north", 2, false, "aggressive", "hard", "König Haldor"),
        setup("desert", 2, false, "economic", "hard", "Emir Zafir"),
      ],
      victory: {
        conquest: "towns",
        domination: false,
        relics: false,
        monument: true,
        holdSeconds: 300,
      },
      mission: "crown",
      revealed: false,
    },
    setup: (): void => undefined,
    goals: [
      {
        id: "conquer",
        optional: false,
        check: (game) =>
          game.players[2].defeated && game.players[3].defeated ? "done" : null,
      },
      {
        id: "monument",
        optional: true,
        check: (game) =>
          game.buildings.some(
            (b) => b.owner === HUMAN && b.kind === "monument" && b.complete,
          )
            ? "done"
            : null,
      },
      {
        id: "keepAlly",
        optional: true,
        check: (game) => (game.players[1].defeated ? "failed" : null),
      },
      {
        id: "keepTown",
        optional: false,
        check: (game) =>
          hasTown(game, HUMAN) || game.players[HUMAN].age >= 1
            ? null
            : "failed",
      },
    ],
    script: [
      {
        id: "hint",
        at: 3,
        run: (game) => emit(game, { type: "mission", text: "crownHint" }),
      },
    ],
  },
];

/* eslint-enable @typescript-eslint/no-magic-numbers */

/**
 * Looks up a mission.
 *
 * @param id - the mission id
 * @returns the mission, or undefined
 */
export function missionById(id: string): MissionDef | undefined {
  return MISSIONS.find((mission) => mission.id === id);
}

/**
 * Shapes the start of a mission (nothing outside the campaign).
 *
 * @param game - the new game
 */
export function setupMission(game: Game): void {
  const mission = missionById(game.settings.mission);
  if (mission !== undefined) {
    mission.setup(game);
  } else if (game.settings.mode === "tutorial") {
    setupTutorial(game);
  }
}

/**
 * Fires the script and checks the goals, once per second.
 *
 * @param game - the game
 */
export function stepMission(game: Game): void {
  const mission = missionById(game.settings.mission);
  if (
    mission !== undefined &&
    game.tick % TICKS_PER_SECOND === 0 &&
    game.over === null
  ) {
    for (const event of mission.script) {
      if (!game.mission.fired.includes(event.id) && game.time >= event.at) {
        game.mission.fired.push(event.id);
        event.run(game);
      }
    }
    for (const goal of mission.goals) {
      if (
        !game.mission.done.includes(goal.id) &&
        !game.mission.failed.includes(goal.id)
      ) {
        const state = goal.check(game);
        if (state === "done") {
          game.mission.done.push(goal.id);
          emit(game, { type: "mission", text: `goal:${goal.id}` });
        } else if (state === "failed") {
          game.mission.failed.push(goal.id);
          emit(game, { type: "mission", text: `failed:${goal.id}` });
        }
      }
    }
    const required = mission.goals.filter(
      (goal) => !goal.optional && goal.id !== "keepTown",
    );
    const team = game.players[HUMAN].team;
    if (
      mission.goals.some(
        (goal) => !goal.optional && game.mission.failed.includes(goal.id),
      )
    ) {
      game.over = { team: -1, reason: "failed", at: game.time };
    } else if (required.every((goal) => game.mission.done.includes(goal.id))) {
      game.over = { team, reason: "mission", at: game.time };
    }
  }
}

/**
 * Sends a raiding party from the map edge farthest from the human.
 *
 * @param game - the game
 * @param owner - the raiding player
 * @param kinds - the units
 */
function raid(game: Game, owner: number, kinds: readonly UnitKind[]): void {
  const n = game.map.n;
  const home = game.map.starts[HUMAN];
  const near = EDGE;
  const far = n - 1 - EDGE;
  const corners = [
    { x: near, y: near },
    { x: far, y: near },
    { x: near, y: far },
    { x: far, y: far },
  ];
  const from = corners.reduce((best, c) =>
    Math.hypot(c.x - home.x, c.y - home.y) >
    Math.hypot(best.x - home.x, best.y - home.y)
      ? c
      : best,
  );
  const ids: number[] = [];
  for (const kind of kinds) {
    const unit = placeUnit(game, kind, owner, from.x, from.y);
    ids.push(unit.id);
    unit.order = { type: "move", x: home.x + 2, y: home.y + 2, attack: true };
    unit.stance = "aggressive";
  }
}

/**
 * How many finished buildings of a kind a player owns.
 *
 * @param game - the game
 * @param owner - the player
 * @param kind - the building kind
 * @returns the count
 */
function countBuilt(game: Game, owner: number, kind: string): number {
  return game.buildings.filter(
    (b) => b.owner === owner && b.kind === kind && b.complete,
  ).length;
}

/**
 * Whether a player still owns a town centre.
 *
 * @param game - the game
 * @param owner - the player
 * @returns true when it does
 */
function hasTown(game: Game, owner: number): boolean {
  return game.buildings.some(
    (b) => b.owner === owner && b.kind === "townCenter",
  );
}

/**
 * Rebuilds the lookups after a mission removed things directly.
 *
 * @param game - the game
 */
function rebuildIndex(game: Game): void {
  dropCache(game);
}
