/**
 * The right-click order: what the selected units should do with what is
 * under the pointer - attack, gather, build, repair, farm, board, unload,
 * heal, fetch a relic, trade, set a rally point or simply go there.
 *
 * @module
 */
import { BUILDINGS } from "@/games/dawn-of-kingdoms/engine/config/buildings";
import { UNITS } from "@/games/dawn-of-kingdoms/engine/config/units";
import {
  buildingById,
  isAlly,
  isEnemy,
  unitById,
} from "@/games/dawn-of-kingdoms/engine/entities";
import { unitStats } from "@/games/dawn-of-kingdoms/engine/stats";
import type {
  Command,
  FormationKind,
  Game,
} from "@/games/dawn-of-kingdoms/engine/types";
import type { Pick } from "@/games/dawn-of-kingdoms/render/view";

/** How the next ground order is meant. */
export type OrderMode = "normal" | "attackMove" | "patrol";

/**
 * The command for a right-click.
 *
 * @param game - the game
 * @param player - the human
 * @param units - selected own units
 * @param buildings - selected own buildings
 * @param pick - what is under the pointer
 * @param mode - attack-move or patrol for ground orders
 * @param formation - the chosen formation
 * @returns the command, or null when nothing fits
 */
export function smartCommand(
  game: Game,
  player: number,
  units: readonly number[],
  buildings: readonly number[],
  pick: Pick,
  mode: OrderMode,
  formation: FormationKind,
): Command | null {
  const own = units
    .map((id) => unitById(game, id))
    .filter((u) => u !== undefined && u.owner === player);
  const ids = own.map((u) => u?.id ?? -1);
  let command: Command | null = null;
  const villagers = own
    .filter((u) => u !== undefined && UNITS[u.kind].tags.includes("villager"))
    .map((u) => u?.id ?? -1);
  if (own.length === 0 && buildings.length > 0 && pick.type !== "none") {
    const x = "x" in pick ? pick.x : 0;
    const y = "y" in pick ? pick.y : 0;
    const target =
      pick.type === "node" || pick.type === "building" ? pick.id : -1;
    command = { type: "rally", player, buildings, x, y, target };
  } else if (own.length > 0) {
    switch (pick.type) {
      case "unit": {
        const target = unitById(game, pick.id);
        if (target !== undefined) {
          const carrier =
            UNITS[target.kind].capacity > 0 &&
            target.owner === player &&
            !ids.includes(target.id);
          const monks = own.filter(
            (u) => u !== undefined && unitStats(game, u.owner, u.kind).heal > 0,
          );
          if (isEnemy(game, player, target.owner)) {
            command = { type: "attack", player, units: ids, target: target.id };
          } else if (carrier) {
            command = { type: "board", player, units: ids, carrier: target.id };
          } else if (monks.length > 0 && isAlly(game, player, target.owner)) {
            command = {
              type: "heal",
              player,
              units: monks.map((u) => u?.id ?? -1),
              target: target.id,
            };
          } else {
            command = moveCommand(
              player,
              ids,
              target.x,
              target.y,
              mode,
              formation,
            );
          }
        }
        break;
      }
      case "building": {
        const target = buildingById(game, pick.id);
        if (target === undefined) {
          command = moveCommand(player, ids, pick.x, pick.y, mode, formation);
        } else if (isEnemy(game, player, target.owner)) {
          command = { type: "attack", player, units: ids, target: target.id };
        } else if (villagers.length > 0 && isAlly(game, player, target.owner)) {
          command = {
            type: "work",
            player,
            units: villagers,
            building: target.id,
          };
        } else if (
          target.kind === "harbour" &&
          own.some((u) => u?.kind === "tradeShip")
        ) {
          command = { type: "trade", player, units: ids, harbour: target.id };
        } else {
          const cx = target.x + BUILDINGS[target.kind].size / 2;
          const cy = target.y + BUILDINGS[target.kind].size + 1;
          command = moveCommand(player, ids, cx, cy, mode, formation);
        }
        break;
      }
      case "node": {
        const gatherers = own.filter(
          (u) =>
            u !== undefined &&
            (UNITS[u.kind].tags.includes("villager") ||
              u.kind === "fishingBoat"),
        );
        command =
          gatherers.length > 0
            ? {
                type: "gather",
                player,
                units: gatherers.map((u) => u?.id ?? -1),
                node: pick.id,
              }
            : moveCommand(player, ids, pick.x, pick.y, mode, formation);
        break;
      }
      case "relic": {
        const monks = own.filter((u) => u?.kind === "monk");
        command =
          monks.length > 0
            ? {
                type: "pickRelic",
                player,
                units: monks.map((u) => u?.id ?? -1),
                relic: pick.id,
              }
            : moveCommand(player, ids, pick.x, pick.y, mode, formation);
        break;
      }
      case "ground": {
        const carrier = own.find((u) => u !== undefined && u.cargo.length > 0);
        if (own.length === 1 && carrier !== undefined) {
          command = {
            type: "unload",
            player,
            carrier: carrier.id,
            x: pick.x,
            y: pick.y,
          };
        } else {
          command = moveCommand(player, ids, pick.x, pick.y, mode, formation);
        }
        break;
      }
      case "none":
        break;
    }
  }
  return command;
}

/**
 * A move, attack-move or patrol to a point.
 *
 * @param player - the human
 * @param ids - the units
 * @param x - point x
 * @param y - point y
 * @param mode - how it is meant
 * @param formation - the formation
 * @returns the command
 */
function moveCommand(
  player: number,
  ids: readonly number[],
  x: number,
  y: number,
  mode: OrderMode,
  formation: FormationKind,
): Command {
  return mode === "patrol"
    ? { type: "patrol", player, units: ids, x, y }
    : {
        type: "move",
        player,
        units: ids,
        x,
        y,
        attack: mode === "attackMove",
        formation,
      };
}
