/**
 * The tutorial: a small, quiet map and the steps that teach camera,
 * selection, moving, resources, villagers, building, training, fighting
 * and the next age - each checked against the real game.
 *
 * @module
 * @remarks
 * What only the screen knows (did the camera move, what is selected) comes
 * in as {@link TutorialInput}; everything else is read from the game, so a
 * step is only ticked off when the player really did it.
 */
import { addUnit, GAIA } from "./entities";
import type { Game, GameSettings, UnitKind } from "./types";

/** What the screen tells the tutorial. */
export type TutorialInput = {
  /** Tiles the camera has moved in total. */
  readonly cameraMoved: number;
  /** Kinds of the selected units. */
  readonly selected: readonly UnitKind[];
  /** Command types the human has given. */
  readonly commands: ReadonlySet<string>;
};

/** One step of the tutorial. */
export type TutorialStep = {
  readonly id: string;
  /**
   * Whether the step is done.
   *
   * @returns true once done
   */
  readonly done: (game: Game, input: TutorialInput) => boolean;
};

/** Tiles of camera travel that count as having looked around. */
const CAMERA_TILES = 12;

/** Wood that counts as gathered. */
const WOOD_GOAL = 50;

/** The human's id. */
const HUMAN = 0;

/** The tutorial steps in order. */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: "camera", done: (_game, input) => input.cameraMoved >= CAMERA_TILES },
  { id: "select", done: (_game, input) => input.selected.includes("villager") },
  { id: "move", done: (_game, input) => input.commands.has("move") },
  {
    id: "gather",
    done: (game) =>
      game.units.some(
        (u) =>
          u.owner === HUMAN &&
          u.order.type === "gather" &&
          u.order.res === "wood",
      ),
  },
  {
    id: "resources",
    done: (game) => game.players[HUMAN].stats.gathered.wood >= WOOD_GOAL,
  },
  {
    id: "house",
    done: (game) =>
      game.buildings.some(
        (b) => b.owner === HUMAN && b.kind === "house" && b.complete,
      ),
  },
  { id: "villager", done: (game) => game.players[HUMAN].stats.trained >= 1 },
  {
    id: "barracks",
    done: (game) =>
      game.buildings.some(
        (b) => b.owner === HUMAN && b.kind === "barracks" && b.complete,
      ),
  },
  {
    id: "militia",
    done: (game) =>
      game.units.some((u) => u.owner === HUMAN && u.kind === "militia"),
  },
  { id: "fight", done: (game) => game.players[HUMAN].stats.killed >= 1 },
  { id: "age", done: (game) => game.players[HUMAN].age >= 1 },
];

/** Settings of the tutorial map. */
export const TUTORIAL_SETTINGS: GameSettings = {
  mode: "tutorial",
  mapType: "continent",
  mapSize: "small",
  resources: "high",
  players: [
    {
      civ: "west",
      team: 1,
      human: true,
      personality: "balanced",
      difficulty: "easy",
      name: "Du",
    },
    {
      civ: "north",
      team: 1,
      human: false,
      personality: "economic",
      difficulty: "easy",
      name: "Nachbar Ortwin",
    },
  ],
  victory: {
    conquest: "off",
    domination: false,
    relics: false,
    monument: false,
    holdSeconds: 300,
  },
  mission: "",
  revealed: false,
};

/** Seed of the tutorial map. */
export const TUTORIAL_SEED = 2718;

/**
 * Shapes the tutorial start: extra food for the age step and a wolf to
 * fight near home.
 *
 * @param game - the new tutorial game
 */
export function setupTutorial(game: Game): void {
  /* eslint-disable @typescript-eslint/no-magic-numbers -- tutorial start:
     extra food and where the wolf waits */
  const me = game.players[HUMAN];
  me.res.food += 400;
  me.res.wood += 200;
  const start = game.map.starts[HUMAN];
  const wolf = addUnit(game, "wolf", GAIA, start.x + 12.5, start.y + 2.5);
  wolf.homeX = wolf.x;
  wolf.homeY = wolf.y;
  /* eslint-enable @typescript-eslint/no-magic-numbers */
}

/**
 * The first step not yet done.
 *
 * @param game - the game
 * @param input - what the screen knows
 * @param from - the step reached so far
 * @returns the index of the current step, the step count when all are done
 */
export function tutorialStep(
  game: Game,
  input: TutorialInput,
  from: number,
): number {
  let step = from;
  while (
    step < TUTORIAL_STEPS.length &&
    TUTORIAL_STEPS[step].done(game, input)
  ) {
    step += 1;
  }
  return step;
}
