/**
 * Formations: where each unit of a group stands at the end of a march -
 * in a line, a block, a wedge, loosely spread or as a defensive ring.
 *
 * @module
 * @remarks
 * The shape faces from where the group stands towards where it goes.
 * Fighters take the front, archers the middle, siege and monks the back;
 * in the defensive ring the fighters stand outside around everyone else.
 * A slot on water, a wall or a cliff moves to the nearest free tile, so
 * the shape bends round the ground instead of breaking.
 */
import { UNITS } from "./config/units";
import { nearestFree } from "./pathfinding";
import type { FormationKind, Game, Unit } from "./types";

/** A place in the formation. */
type Slot = { readonly x: number; readonly y: number };

/** Gap between neighbours, tiles; loose formations double it. */
const SPACING = 1.1;
const LOOSE = 2;

/** A line is this many times wider than deep. */
const LINE_RATIO = 4;

/**
 * Where each unit of a group goes.
 *
 * @param game - the game
 * @param units - the group
 * @param x - target x
 * @param y - target y
 * @param kind - the shape
 * @returns one slot per unit, in the order of `units`
 */
export function formationSlots(
  game: Game,
  units: readonly Unit[],
  x: number,
  y: number,
  kind: FormationKind,
): Slot[] {
  const count = units.length;
  let slots: Slot[];
  if (count === 1) {
    slots = [{ x, y }];
  } else {
    const cx = units.reduce((sum, u) => sum + u.x, 0) / count;
    const cy = units.reduce((sum, u) => sum + u.y, 0) / count;
    const length = Math.hypot(x - cx, y - cy) || 1;
    const fx = (x - cx) / length;
    const fy = (y - cy) / length;
    // Right of the marching direction.
    const rx = -fy;
    const ry = fx;
    const order = units
      .map((unit, index) => ({ unit, index, rank: rankOf(unit) }))
      .sort((a, b) => a.rank - b.rank || a.unit.id - b.unit.id);
    const local =
      kind === "defensive"
        ? ring(order.map((o) => o.rank))
        : shape(kind, count);
    const n = game.map.n;
    const taken = new Set<number>();
    const result: Slot[] = new Array<Slot>(count);
    order.forEach((entry, k) => {
      const [side, forward] = local[k];
      const wx = x + rx * side + fx * forward;
      const wy = y + ry * side + fy * forward;
      const pass =
        UNITS[entry.unit.kind].pass === "large"
          ? "land"
          : UNITS[entry.unit.kind].pass;
      const tile = nearestFree(game, wx, wy, pass, entry.unit.owner, taken);
      if (tile >= 0) {
        taken.add(tile);
        const tx = tile % n;
        const ty = Math.floor(tile / n);
        // Keep the exact slot when it lies on its own free tile.
        const same = tx === Math.floor(wx) && ty === Math.floor(wy);
        result[entry.index] = same
          ? { x: wx, y: wy }
          : { x: tx + 1 / 2, y: ty + 1 / 2 };
      } else {
        result[entry.index] = { x, y };
      }
    });
    slots = result;
  }
  return slots;
}

/**
 * Where a unit stands in a formation: fighters front, then archers, then
 * siege and support.
 *
 * @param unit - the unit
 * @returns its rank, lower is further forward
 */
function rankOf(unit: Unit): number {
  const info = UNITS[unit.kind];
  let rank = 0;
  if (info.tags.includes("siege") || info.tags.includes("monk")) {
    rank = 2;
  } else if (info.range > 0) {
    rank = 1;
  } else if (info.tags.includes("villager")) {
    rank = 2 + 1;
  }
  return rank;
}

/**
 * Slots of a plain shape, front row first.
 *
 * @param kind - the shape
 * @param count - how many units
 * @returns side and forward offsets
 */
function shape(kind: FormationKind, count: number): [number, number][] {
  const slots: [number, number][] = [];
  const gap = kind === "loose" ? SPACING * LOOSE : SPACING;
  if (kind === "wedge") {
    let row = 0;
    while (slots.length < count) {
      const width = row * 2 + 1;
      for (let k = 0; k < width && slots.length < count; k += 1) {
        slots.push([(k - row) * gap, -row * gap]);
      }
      row += 1;
    }
  } else {
    const cols =
      kind === "line"
        ? Math.ceil(Math.sqrt(count * LINE_RATIO))
        : Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    for (let row = 0; row < rows; row += 1) {
      const inRow = Math.min(cols, count - row * cols);
      for (let col = 0; col < inRow; col += 1) {
        slots.push([
          (col - (inRow - 1) / 2) * gap,
          ((rows - 1) / 2 - row) * gap,
        ]);
      }
    }
  }
  return slots;
}

/**
 * Slots of the defensive ring: the rest in a block in the middle, the
 * fighters around it.
 *
 * @param ranks - ranks of the sorted units (fighters first)
 * @returns side and forward offsets in the same order
 */
function ring(ranks: readonly number[]): [number, number][] {
  const fighters = ranks.filter((rank) => rank === 0).length;
  const inner = ranks.length - fighters;
  const core = shape("block", inner);
  const coreRadius = (Math.sqrt(inner) * SPACING) / 2 + SPACING;
  const circumference = 2 * Math.PI * coreRadius;
  const perRing = Math.max(1, Math.floor(circumference / SPACING));
  const outer: [number, number][] = [];
  for (let k = 0; k < fighters; k += 1) {
    const layer = Math.floor(k / perRing);
    const radius = coreRadius + layer * SPACING;
    const angle = ((k % perRing) / perRing) * Math.PI * 2;
    outer.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  return [...outer, ...core];
}
