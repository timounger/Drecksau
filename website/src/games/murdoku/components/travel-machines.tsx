/**
 * Drawings for the vehicles and machines of the world-travel cases (rocket, jet, torpedo, mule, screen, projector, boats, cars, robotic arm ...).
 *
 * @module
 * @remarks
 * Consulted by `DrawnThing` in [case-map.tsx](case-map.tsx) for every thing
 * it does not draw itself; the set says which things are drawn here. Each
 * drawing takes the box of its field or piece in units of the picture (100 a
 * field) and is styled like the shapes there: flat colours, a dark outline,
 * no pointer events.
 */
import type { ReactElement } from "react";

/** The box a drawing fills: where the field or piece is and how big. */
type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** What to draw, and where. */
type MachineProps = Box & { readonly thing: string };

/** The dark outline of every drawing. */
const OUTLINE = "#1f2937";

/** The paint of a car seen from above: body and the darker roof. */
type CarPaint = { readonly body: string; readonly roof: string };

/** A really white car. */
const WHITE_CAR: CarPaint = { body: "#ffffff", roof: "#f1f5f9" };

/** A blue car. */
const BLUE_CAR: CarPaint = { body: "#3b82f6", roof: "#1d4ed8" };

/** A quarter turn clockwise, in degrees: east comes to the south. */
const QUARTER = 90;

/** How each thing of this module is drawn. */
const DRAWINGS: Readonly<Record<string, (box: Box) => ReactElement>> = {
  // The mule runs along its track, east and west.
  mule: (box) => lengthwise(box, MuleShape, QUARTER),
  // The rocket stands upright, its nose to the north.
  rocket: RocketShape,
  // A jet's nose is east; a jet down a column points south.
  jet: (box) => lengthwise(box, JetShape, QUARTER),
  // The same jet, its nose to the west.
  jetWest: (box) => mirrored(box, JetShape),
  cockpit: CockpitShape,
  // The torpedoes lie in their racks with the warhead to the north.
  torpedo: (box) => lengthwise(box, TorpedoShape, -QUARTER),
  screen: ScreenShape,
  projector: ProjectorShape,
  // The dragon boats race east, the head at the east end.
  dragonBoat: (box) => lengthwise(box, DragonBoatShape, QUARTER),
  // A gondola is the same at both ends.
  gondola: (box) => lengthwise(box, GondolaShape, QUARTER),
  // A yacht's bow is east.
  yacht: (box) => lengthwise(box, YachtShape, QUARTER),
  // The cars seen from above, the bonnet to the east.
  whiteCar: (box) =>
    lengthwise(box, (inner) => TopCarShape(inner, WHITE_CAR), QUARTER),
  blueCar: (box) =>
    lengthwise(box, (inner) => TopCarShape(inner, BLUE_CAR), QUARTER),
  robotArm: RobotArmShape,
};

/** The things {@link TravelMachine} draws. */
export const TRAVEL_MACHINES: ReadonlySet<string> = new Set<string>(
  Object.keys(DRAWINGS),
);

/**
 * Draws one of the things in {@link TRAVEL_MACHINES}.
 *
 * @param props - what it is, and where the field or piece is and how big
 * @returns the drawing, or nothing for any other thing
 */
export function TravelMachine({
  thing,
  x,
  y,
  width,
  height,
}: MachineProps): ReactElement | null {
  const draw = Object.hasOwn(DRAWINGS, thing) ? DRAWINGS[thing] : undefined;
  return draw === undefined ? null : draw({ x, y, width, height });
}

/**
 * Draws a thing that is drawn lying along a row, its front to the east; in a
 * piece that runs down a column it is turned round its middle.
 *
 * @param box - the field or piece
 * @param draw - the drawing along a row
 * @param turn - how far it is turned in a column, in degrees clockwise
 * @returns the drawing, turned to fit the box
 */
function lengthwise(
  box: Box,
  draw: (box: Box) => ReactElement,
  turn: number,
): ReactElement {
  const { x, y, width, height } = box;
  const cx = x + width / 2;
  const cy = y + height / 2;
  return height > width ? (
    <g transform={`rotate(${String(turn)} ${String(cx)} ${String(cy)})`}>
      {draw({
        x: cx - height / 2,
        y: cy - width / 2,
        width: height,
        height: width,
      })}
    </g>
  ) : (
    draw(box)
  );
}

/**
 * Draws a thing mirrored east to west, so its front faces west.
 *
 * @param box - the field or piece
 * @param draw - the drawing facing east
 * @returns the mirrored drawing
 */
function mirrored(box: Box, draw: (box: Box) => ReactElement): ReactElement {
  const cx = box.x + box.width / 2;
  return (
    <g
      transform={`translate(${String(cx)} 0) scale(-1 1) translate(${String(-cx)} 0)`}
    >
      {draw(box)}
    </g>
  );
}

/**
 * The corners of a polygon as the `points` of an SVG polygon.
 *
 * @param corners - the corners, x and y each
 * @returns the points
 */
function points(corners: readonly (readonly [number, number])[]): string {
  return corners.map(([px, py]) => `${String(px)},${String(py)}`).join(" ");
}

/* eslint-disable @typescript-eslint/no-magic-numbers -- proportions of a drawing */

/**
 * A mule, the electric locomotive that tows the ships through the locks, seen
 * from above: a long cream body with a driver's cab and its windows at each
 * end, and the winch with its cable drum in the middle.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function MuleShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const top = y + height * 0.14;
  const down = height * 0.72;
  const left = x + size * 0.06;
  const across = width - size * 0.12;
  const cab = Math.min(across * 0.22, size * 0.42);
  const cy = y + height / 2;
  return (
    <g pointerEvents="none">
      {/* The wheels showing under the body. */}
      {[0.2, 0.8].map((at) => (
        <rect
          key={`wheels-${String(at)}`}
          x={left + across * at - size * 0.12}
          y={y + height * 0.08}
          width={size * 0.24}
          height={height * 0.84}
          rx={size * 0.04}
          fill="#374151"
        />
      ))}
      <rect
        x={left}
        y={top}
        width={across}
        height={down}
        rx={size * 0.08}
        fill="#ece3cf"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      {/* The two cabs, a little darker, with their windows facing out. */}
      {[left, left + across - cab].map((at, end) => (
        <g key={`cab-${String(end)}`}>
          <rect
            x={at + line}
            y={top + line}
            width={cab - line * 2}
            height={down - line * 2}
            rx={size * 0.06}
            fill="#d6c9ab"
            stroke={OUTLINE}
            strokeWidth={line * 0.6}
          />
          <rect
            x={end === 0 ? at + line * 2 : at + cab - line * 2 - cab * 0.28}
            y={top + down * 0.2}
            width={cab * 0.28}
            height={down * 0.6}
            rx={size * 0.03}
            fill="#7dd3fc"
            stroke={OUTLINE}
            strokeWidth={line * 0.6}
          />
        </g>
      ))}
      {/* The winch in the middle, its cable drum and the cable. */}
      <rect
        x={x + width / 2 - size * 0.2}
        y={top + down * 0.18}
        width={size * 0.4}
        height={down * 0.64}
        rx={size * 0.04}
        fill="#9ca3af"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      <circle
        cx={x + width / 2}
        cy={cy}
        r={size * 0.13}
        fill="#facc15"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      <circle cx={x + width / 2} cy={cy} r={size * 0.04} fill={OUTLINE} />
    </g>
  );
}

/**
 * The rocket on its launch mount, seen from the side: the grey steel mount
 * fills the whole piece, so it reads as taken, and on it stand the orange
 * core stage with its nose cone and the two white boosters at its sides.
 *
 * @param box - the piece, taller than wide
 * @returns the drawing
 */
function RocketShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.025;
  const cx = x + width / 2;
  const inset = size * 0.04;
  const core = width * 0.17;
  const coreTop = y + height * 0.2;
  const coreBottom = y + height * 0.88;
  const boosterAt = width * 0.29;
  const booster = width * 0.075;
  const boosterTop = y + height * 0.42;
  const boosterBottom = y + height * 0.9;
  return (
    <g pointerEvents="none">
      {/* The launch mount: a steel frame with cross braces. */}
      <rect
        x={x + inset}
        y={y + inset}
        width={width - inset * 2}
        height={height - inset * 2}
        rx={size * 0.04}
        fill="#64748b"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      {[0, 1, 2].map((at) => {
        const top = y + inset + ((height - inset * 2) * at) / 3;
        const bottom = top + (height - inset * 2) / 3;
        return (
          <g key={`brace-${String(at)}`} opacity={0.5}>
            <line
              x1={x + inset}
              y1={top}
              x2={x + width - inset}
              y2={bottom}
              stroke={OUTLINE}
              strokeWidth={line}
            />
            <line
              x1={x + width - inset}
              y1={top}
              x2={x + inset}
              y2={bottom}
              stroke={OUTLINE}
              strokeWidth={line}
            />
          </g>
        );
      })}
      {/* The flame trench at the foot. */}
      <rect
        x={x + width * 0.2}
        y={y + height * 0.9}
        width={width * 0.6}
        height={height * 0.05}
        fill="#1f2937"
      />
      {/* The boosters, each with a pointed top. */}
      {[-1, 1].map((side) => {
        const bx = cx + side * boosterAt;
        return (
          <polygon
            key={`booster-${String(side)}`}
            points={points([
              [bx - booster, boosterBottom],
              [bx - booster, boosterTop + booster * 1.6],
              [bx, boosterTop],
              [bx + booster, boosterTop + booster * 1.6],
              [bx + booster, boosterBottom],
            ])}
            fill="#f8fafc"
            stroke={OUTLINE}
            strokeWidth={line}
          />
        );
      })}
      {/* The core stage and its rings. */}
      <rect
        x={cx - core}
        y={coreTop}
        width={core * 2}
        height={coreBottom - coreTop}
        fill="#f59e0b"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      {[0.35, 0.6, 0.8].map((at) => (
        <line
          key={`ring-${String(at)}`}
          x1={cx - core}
          y1={coreTop + (coreBottom - coreTop) * at}
          x2={cx + core}
          y2={coreTop + (coreBottom - coreTop) * at}
          stroke="#b45309"
          strokeWidth={line}
        />
      ))}
      {/* The white upper stage and the nose cone. */}
      <rect
        x={cx - core * 0.7}
        y={y + height * 0.1}
        width={core * 1.4}
        height={coreTop - y - height * 0.1}
        fill="#f8fafc"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <polygon
        points={points([
          [cx - core * 0.7, y + height * 0.1],
          [cx, y + inset * 1.5],
          [cx + core * 0.7, y + height * 0.1],
        ])}
        fill="#e2e8f0"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      {/* The engine bells under the core stage. */}
      {[-0.5, 0.5].map((at) => (
        <polygon
          key={`bell-${String(at)}`}
          points={points([
            [cx + core * at - core * 0.25, coreBottom],
            [cx + core * at + core * 0.25, coreBottom],
            [cx + core * at + core * 0.4, coreBottom + height * 0.03],
            [cx + core * at - core * 0.4, coreBottom + height * 0.03],
          ])}
          fill="#374151"
          stroke={OUTLINE}
          strokeWidth={line * 0.6}
        />
      ))}
    </g>
  );
}

/**
 * A delta-winged jet seen from above, its nose to the east: dark wings swept
 * back to the tail, the grey fuselage, and the cockpit canopy just behind
 * the nose - in the last third of a jet over three fields, the field one can
 * sit in.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function JetShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const at = (part: number) => x + width * part;
  const off = (part: number) => cy + height * part;
  return (
    <g pointerEvents="none">
      {/* The wings, swept back to the tail. */}
      <polygon
        points={points([
          [at(0.06), off(-0.46)],
          [at(0.22), off(-0.46)],
          [at(0.64), off(-0.07)],
          [at(0.64), off(0.07)],
          [at(0.22), off(0.46)],
          [at(0.06), off(0.46)],
          [at(0.16), off(0)],
        ])}
        fill="#4b5563"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      {/* The fuselage, pointed at the nose. */}
      <polygon
        points={points([
          [at(0.03), off(-0.1)],
          [at(0.7), off(-0.11)],
          [at(0.97), off(0)],
          [at(0.7), off(0.11)],
          [at(0.03), off(0.1)],
        ])}
        fill="#6b7280"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      {/* The jet nozzles at the tail. */}
      <rect
        x={at(0.01)}
        y={off(-0.08)}
        width={width * 0.04}
        height={height * 0.16}
        fill="#1f2937"
      />
      {/* The cockpit canopy, with the seat showing through it. */}
      <ellipse
        cx={at(0.8)}
        cy={cy}
        rx={width * 0.09}
        ry={height * 0.075}
        fill="#7dd3fc"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <ellipse
        cx={at(0.79)}
        cy={cy}
        rx={width * 0.035}
        ry={height * 0.04}
        fill="#f8fafc"
      />
    </g>
  );
}

/**
 * The cockpit of a jet, alone in a field for the legend: the nose of the
 * fuselage with a large canopy and the seat in it.
 *
 * @param box - the field
 * @returns the drawing
 */
function CockpitShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.04;
  const cy = y + height / 2;
  return (
    <g pointerEvents="none">
      <polygon
        points={points([
          [x + width * 0.04, cy - height * 0.24],
          [x + width * 0.6, cy - height * 0.24],
          [x + width * 0.96, cy],
          [x + width * 0.6, cy + height * 0.24],
          [x + width * 0.04, cy + height * 0.24],
        ])}
        fill="#6b7280"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      <ellipse
        cx={x + width * 0.45}
        cy={cy}
        rx={width * 0.26}
        ry={height * 0.16}
        fill="#7dd3fc"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <ellipse
        cx={x + width * 0.42}
        cy={cy}
        rx={width * 0.1}
        ry={height * 0.09}
        fill="#f8fafc"
      />
    </g>
  );
}

/**
 * A torpedo in its rack, seen from above, its warhead to the east: the grey
 * body, the reddish warhead, and the fins and propeller at the tail.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function TorpedoShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const half = height * 0.22;
  const tail = x + width * 0.12;
  const head = x + width * 0.8;
  return (
    <g pointerEvents="none">
      {/* The rack it lies in. */}
      <rect
        x={x + size * 0.04}
        y={y + height * 0.22}
        width={width - size * 0.08}
        height={height * 0.56}
        rx={size * 0.05}
        fill="#475569"
        opacity={0.55}
      />
      {/* The fins at the tail, a cross seen from above. */}
      <polygon
        points={points([
          [x + width * 0.04, cy - height * 0.3],
          [tail + width * 0.06, cy - half],
          [tail + width * 0.06, cy + half],
          [x + width * 0.04, cy + height * 0.3],
        ])}
        fill="#64748b"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      {/* The body and the warhead. */}
      <rect
        x={tail}
        y={cy - half}
        width={head - tail}
        height={half * 2}
        fill="#cbd5e1"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <path
        d={`M ${String(head)} ${String(cy - half)} Q ${String(x + width * 0.97)} ${String(cy - half)} ${String(x + width * 0.97)} ${String(cy)} Q ${String(x + width * 0.97)} ${String(cy + half)} ${String(head)} ${String(cy + half)} Z`}
        fill="#f4a3a3"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <line
        x1={x + width * 0.55}
        y1={cy - half}
        x2={x + width * 0.55}
        y2={cy + half}
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
        opacity={0.5}
      />
      {/* The propeller. */}
      <rect
        x={x + width * 0.02}
        y={cy - height * 0.12}
        width={width * 0.03}
        height={height * 0.24}
        rx={size * 0.01}
        fill="#b45309"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
    </g>
  );
}

/**
 * The big screen of the drive-in, standing along a column: a tall white
 * screen in a dark frame facing west, at the cars, with the struts that
 * hold it up behind it to the east.
 *
 * @param box - the piece or field, the screen running from top to bottom
 * @returns the drawing
 */
function ScreenShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const inset = size * 0.06;
  const frameLeft = x + width * 0.12;
  const frameWidth = width * 0.38;
  const top = y + inset;
  const down = height - inset * 2;
  const struts = Math.max(2, Math.round(height / (size * 1.4)) + 1);
  return (
    <g pointerEvents="none">
      {/* The struts behind the screen and their feet. */}
      {Array.from({ length: struts }, (_, at) => {
        const sy = top + down * ((at + 0.5) / struts);
        return (
          <g key={`strut-${String(at)}`}>
            <line
              x1={frameLeft + frameWidth}
              y1={sy - size * 0.18}
              x2={x + width * 0.86}
              y2={sy}
              stroke="#475569"
              strokeWidth={line * 1.4}
            />
            <line
              x1={frameLeft + frameWidth}
              y1={sy + size * 0.18}
              x2={x + width * 0.86}
              y2={sy}
              stroke="#475569"
              strokeWidth={line * 1.4}
            />
            <rect
              x={x + width * 0.8}
              y={sy - size * 0.07}
              width={width * 0.12}
              height={size * 0.14}
              fill="#334155"
              stroke={OUTLINE}
              strokeWidth={line * 0.6}
            />
          </g>
        );
      })}
      {/* The frame and the white screen in it. */}
      <rect
        x={frameLeft}
        y={top}
        width={frameWidth}
        height={down}
        rx={size * 0.03}
        fill="#334155"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <rect
        x={frameLeft + frameWidth * 0.18}
        y={top + size * 0.06}
        width={frameWidth * 0.5}
        height={down - size * 0.12}
        fill="#f8fafc"
        stroke={OUTLINE}
        strokeWidth={line * 0.5}
      />
    </g>
  );
}

/**
 * The film projector of the drive-in, facing west: the box with its two
 * reels on top, the lens at its west side and the beam of light it throws
 * to the west.
 *
 * @param box - the field
 * @returns the drawing
 */
function ProjectorShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const at = (part: number) => x + width * part;
  const down = (part: number) => y + height * part;
  return (
    <g pointerEvents="none">
      {/* The beam, widening to the west. */}
      <polygon
        points={points([
          [at(0.3), down(0.56)],
          [at(0.02), down(0.36)],
          [at(0.02), down(0.9)],
          [at(0.3), down(0.68)],
        ])}
        fill="#fde68a"
        opacity={0.75}
      />
      {/* The two reels. */}
      {[0.5, 0.76].map((cx) => (
        <g key={`reel-${String(cx)}`}>
          <circle
            cx={at(cx)}
            cy={down(0.3)}
            r={size * 0.15}
            fill="#94a3b8"
            stroke={OUTLINE}
            strokeWidth={line}
          />
          <circle cx={at(cx)} cy={down(0.3)} r={size * 0.04} fill={OUTLINE} />
        </g>
      ))}
      {/* The body and the lens. */}
      <rect
        x={at(0.4)}
        y={down(0.44)}
        width={width * 0.52}
        height={height * 0.36}
        rx={size * 0.04}
        fill="#475569"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <rect
        x={at(0.26)}
        y={down(0.52)}
        width={width * 0.15}
        height={height * 0.2}
        rx={size * 0.02}
        fill="#1e293b"
        stroke={OUTLINE}
        strokeWidth={line}
      />
      <circle
        cx={at(0.27)}
        cy={down(0.62)}
        r={size * 0.05}
        fill="#e0f2fe"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
    </g>
  );
}

/**
 * A dragon boat seen from above, racing east: a long red hull with a golden
 * rim and a pale seat for every field it covers, the golden tail at the
 * stern and the dragon's head with its horns and eye at the bow.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function DragonBoatShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const sternAt = x + size * 0.14;
  const neckAt = x + width - size * 0.32;
  const snout = x + width - size * 0.02;
  const seats = Math.max(1, Math.round(width / size));
  const hx = (part: number) => neckAt + (snout - neckAt) * part;
  const off = (part: number) => cy + size * part;
  return (
    <g pointerEvents="none">
      {/* The golden tail at the stern. */}
      <polygon
        points={points([
          [sternAt + size * 0.12, off(-0.18)],
          [x + size * 0.03, off(-0.4)],
          [x + size * 0.1, off(0)],
          [x + size * 0.03, off(0.4)],
          [sternAt + size * 0.12, off(0.18)],
        ])}
        fill="#f59e0b"
        stroke="#7f1d1d"
        strokeWidth={line}
        strokeLinejoin="round"
      />
      {/* The hull and its golden rim. */}
      <rect
        x={sternAt}
        y={off(-0.3)}
        width={neckAt - sternAt + size * 0.08}
        height={size * 0.6}
        rx={size * 0.26}
        fill="#dc2626"
        stroke="#7f1d1d"
        strokeWidth={line}
      />
      <rect
        x={sternAt + size * 0.06}
        y={off(-0.22)}
        width={neckAt - sternAt - size * 0.04}
        height={size * 0.44}
        rx={size * 0.18}
        fill="none"
        stroke="#facc15"
        strokeWidth={line * 1.2}
      />
      {/* A seat for every field. */}
      {Array.from({ length: seats }, (_, at) => (
        <rect
          key={`seat-${String(at)}`}
          x={x + (width * (at + 0.5)) / seats - size * 0.14}
          y={off(-0.12)}
          width={size * 0.28}
          height={size * 0.24}
          rx={size * 0.05}
          fill="#fca5a5"
          stroke="#7f1d1d"
          strokeWidth={line * 0.8}
        />
      ))}
      {/* The horns behind the head. */}
      {[-1, 1].map((side) => (
        <polygon
          key={`horn-${String(side)}`}
          points={points([
            [hx(0.05), off(side * 0.14)],
            [hx(-0.25), off(side * 0.44)],
            [hx(0.45), off(side * 0.2)],
          ])}
          fill="#facc15"
          stroke="#7f1d1d"
          strokeWidth={line * 0.8}
          strokeLinejoin="round"
        />
      ))}
      {/* The head with its open jaw, reaching east. */}
      <polygon
        points={points([
          [hx(-0.05), off(-0.24)],
          [hx(0.6), off(-0.26)],
          [snout, off(-0.1)],
          [snout, off(0.02)],
          [hx(0.7), off(0.05)],
          [hx(0.9), off(0.18)],
          [hx(0.55), off(0.26)],
          [hx(-0.05), off(0.24)],
        ])}
        fill="#ef4444"
        stroke="#7f1d1d"
        strokeWidth={line}
        strokeLinejoin="round"
      />
      <circle
        cx={hx(0.45)}
        cy={off(-0.12)}
        r={size * 0.07}
        fill="#fef9c3"
        stroke="#7f1d1d"
        strokeWidth={line * 0.6}
      />
      <circle cx={hx(0.47)} cy={off(-0.12)} r={size * 0.03} fill={OUTLINE} />
    </g>
  );
}

/**
 * A Venetian gondola seen from above, lying along a row: the long dark
 * wooden hull pointed and curled up at both ends, the light deck inside,
 * a red cushioned seat for every field and the metal comb on the bow.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function GondolaShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const left = x + size * 0.04;
  const right = x + width - size * 0.04;
  const num = (value: number) => String(value);
  const hull = [
    `M ${num(left)} ${num(cy)}`,
    `Q ${num(left + size * 0.3)} ${num(cy - size * 0.34)} ${num(left + size * 0.55)} ${num(cy - size * 0.34)}`,
    `L ${num(right - size * 0.55)} ${num(cy - size * 0.34)}`,
    `Q ${num(right - size * 0.3)} ${num(cy - size * 0.34)} ${num(right)} ${num(cy)}`,
    `Q ${num(right - size * 0.3)} ${num(cy + size * 0.34)} ${num(right - size * 0.55)} ${num(cy + size * 0.34)}`,
    `L ${num(left + size * 0.55)} ${num(cy + size * 0.34)}`,
    `Q ${num(left + size * 0.3)} ${num(cy + size * 0.34)} ${num(left)} ${num(cy)} Z`,
  ].join(" ");
  const deckFrom = left + size * 0.36;
  const deckTo = right - size * 0.36;
  const seats = Math.max(1, Math.round(width / size));
  const seatSpan = (deckTo - deckFrom) / seats;
  return (
    <g pointerEvents="none">
      <path
        d={hull}
        fill="#3f2a1d"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      <rect
        x={deckFrom}
        y={cy - size * 0.24}
        width={deckTo - deckFrom}
        height={size * 0.48}
        rx={size * 0.12}
        fill="#d6a874"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      {Array.from({ length: seats }, (_, at) => (
        <rect
          key={`seat-${String(at)}`}
          x={deckFrom + seatSpan * (at + 0.5) - size * 0.13}
          y={cy - size * 0.17}
          width={size * 0.26}
          height={size * 0.34}
          rx={size * 0.06}
          fill="#b91c1c"
          stroke={OUTLINE}
          strokeWidth={line * 0.6}
        />
      ))}
      {/* The curled tips and the comb on the bow. */}
      {[left + size * 0.06, right - size * 0.06].map((tip) => (
        <circle
          key={`tip-${String(tip)}`}
          cx={tip}
          cy={cy}
          r={size * 0.05}
          fill="#facc15"
          stroke={OUTLINE}
          strokeWidth={line * 0.6}
        />
      ))}
      {[-0.1, 0, 0.1].map((at) => (
        <line
          key={`comb-${String(at)}`}
          x1={right - size * 0.3}
          y1={cy + size * at}
          x2={right - size * 0.14}
          y2={cy + size * at}
          stroke="#cbd5e1"
          strokeWidth={line}
        />
      ))}
    </g>
  );
}

/**
 * A motor yacht seen from above, its pointed bow to the east: the white
 * hull, the wooden swim platform at the stern, the beige sun deck, and the
 * cabin with its blue windscreen.
 *
 * @param box - the field or piece, lying along a row
 * @returns the drawing
 */
function YachtShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const left = x + size * 0.06;
  const right = x + width - size * 0.04;
  const at = (part: number) => left + (right - left) * part;
  const num = (value: number) => String(value);
  const hull = [
    `M ${num(left)} ${num(cy - size * 0.3)}`,
    `L ${num(at(0.62))} ${num(cy - size * 0.3)}`,
    `Q ${num(at(0.92))} ${num(cy - size * 0.26)} ${num(right)} ${num(cy)}`,
    `Q ${num(at(0.92))} ${num(cy + size * 0.26)} ${num(at(0.62))} ${num(cy + size * 0.3)}`,
    `L ${num(left)} ${num(cy + size * 0.3)} Z`,
  ].join(" ");
  return (
    <g pointerEvents="none">
      {/* The swim platform at the stern. */}
      <rect
        x={x + size * 0.02}
        y={cy - size * 0.24}
        width={size * 0.08}
        height={size * 0.48}
        fill="#b45309"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      <path
        d={hull}
        fill="#f8fafc"
        stroke={OUTLINE}
        strokeWidth={line}
        strokeLinejoin="round"
      />
      {/* The sun deck. */}
      <rect
        x={at(0.06)}
        y={cy - size * 0.2}
        width={(right - left) * 0.3}
        height={size * 0.4}
        rx={size * 0.05}
        fill="#fcd9a8"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      {/* The cabin roof and its windscreen. */}
      <rect
        x={at(0.4)}
        y={cy - size * 0.17}
        width={(right - left) * 0.24}
        height={size * 0.34}
        rx={size * 0.06}
        fill="#e2e8f0"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      <polygon
        points={points([
          [at(0.64), cy - size * 0.2],
          [at(0.72), cy - size * 0.14],
          [at(0.72), cy + size * 0.14],
          [at(0.64), cy + size * 0.2],
        ])}
        fill="#60a5fa"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
        strokeLinejoin="round"
      />
      {/* The line of the deck along the hull. */}
      <line
        x1={at(0.06)}
        y1={cy + size * 0.24}
        x2={at(0.6)}
        y2={cy + size * 0.24}
        stroke="#94a3b8"
        strokeWidth={line * 0.6}
      />
    </g>
  );
}

/**
 * A car seen from above, its bonnet to the east: the four wheels showing at
 * the sides, the body in its paint, the windscreen and the rear window, the
 * roof between them, the mirrors, headlights and tail lights.
 *
 * @param box - the field or piece, lying along a row
 * @param paint - the colours of the body and the roof
 * @returns the drawing
 */
function TopCarShape(
  { x, y, width, height }: Box,
  paint: CarPaint,
): ReactElement {
  const size = Math.min(width, height);
  const line = size * 0.03;
  const cy = y + height / 2;
  const left = x + size * 0.06;
  const right = x + width - size * 0.06;
  const at = (part: number) => left + (right - left) * part;
  const half = size * 0.3;
  return (
    <g pointerEvents="none">
      {/* The wheels. */}
      {[0.2, 0.8].flatMap((part) =>
        [-1, 1].map((side) => (
          <rect
            key={`wheel-${String(part)}-${String(side)}`}
            x={at(part) - size * 0.13}
            y={side < 0 ? cy - half - size * 0.05 : cy + half - size * 0.05}
            width={size * 0.26}
            height={size * 0.1}
            rx={size * 0.03}
            fill={OUTLINE}
          />
        )),
      )}
      {/* The mirrors. */}
      {[-1, 1].map((side) => (
        <rect
          key={`mirror-${String(side)}`}
          x={at(0.6)}
          y={side < 0 ? cy - half - size * 0.07 : cy + half}
          width={size * 0.06}
          height={size * 0.07}
          fill={paint.roof}
          stroke={OUTLINE}
          strokeWidth={line * 0.5}
        />
      ))}
      <rect
        x={left}
        y={cy - half}
        width={right - left}
        height={half * 2}
        rx={size * 0.14}
        fill={paint.body}
        stroke={OUTLINE}
        strokeWidth={line}
      />
      {/* The windscreen, the roof and the rear window. */}
      <polygon
        points={points([
          [at(0.56), cy - half * 0.78],
          [at(0.68), cy - half * 0.68],
          [at(0.68), cy + half * 0.68],
          [at(0.56), cy + half * 0.78],
        ])}
        fill="#7dd3fc"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
        strokeLinejoin="round"
      />
      <rect
        x={at(0.3)}
        y={cy - half * 0.78}
        width={at(0.56) - at(0.3)}
        height={half * 1.56}
        rx={size * 0.05}
        fill={paint.roof}
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
      />
      <polygon
        points={points([
          [at(0.3), cy - half * 0.78],
          [at(0.22), cy - half * 0.66],
          [at(0.22), cy + half * 0.66],
          [at(0.3), cy + half * 0.78],
        ])}
        fill="#7dd3fc"
        stroke={OUTLINE}
        strokeWidth={line * 0.6}
        strokeLinejoin="round"
      />
      {/* The line down the bonnet. */}
      <line
        x1={at(0.74)}
        y1={cy}
        x2={at(0.94)}
        y2={cy}
        stroke={OUTLINE}
        strokeWidth={line * 0.5}
        opacity={0.4}
      />
      {/* The headlights at the front, the tail lights at the back. */}
      {[-1, 1].map((side) => (
        <g key={`lights-${String(side)}`}>
          <rect
            x={right - size * 0.06}
            y={cy + side * half * 0.62 - size * 0.05}
            width={size * 0.05}
            height={size * 0.1}
            rx={size * 0.02}
            fill="#fde047"
            stroke={OUTLINE}
            strokeWidth={line * 0.4}
          />
          <rect
            x={left + size * 0.01}
            y={cy + side * half * 0.62 - size * 0.05}
            width={size * 0.05}
            height={size * 0.1}
            rx={size * 0.02}
            fill="#ef4444"
            stroke={OUTLINE}
            strokeWidth={line * 0.4}
          />
        </g>
      ))}
    </g>
  );
}

/**
 * The industrial robot of the assembly line: a grey turntable on the floor,
 * the yellow upper arm and forearm with their grey joints, and the grey
 * gripper with its two fingers at the end.
 *
 * @param box - the field
 * @returns the drawing
 */
function RobotArmShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const at = (part: number) => x + width * part;
  const down = (part: number) => y + height * part;
  const base: readonly [number, number] = [at(0.68), down(0.72)];
  const elbow: readonly [number, number] = [at(0.36), down(0.46)];
  const wrist: readonly [number, number] = [at(0.56), down(0.2)];
  const segments = [
    [base, elbow],
    [elbow, wrist],
  ] as const;
  return (
    <g pointerEvents="none">
      {/* The turntable on its plate. */}
      <rect
        x={base[0] - size * 0.24}
        y={base[1] - size * 0.18}
        width={size * 0.48}
        height={size * 0.36}
        rx={size * 0.06}
        fill="#6b7280"
        stroke={OUTLINE}
        strokeWidth={size * 0.03}
      />
      <circle
        cx={base[0]}
        cy={base[1]}
        r={size * 0.15}
        fill="#f59e0b"
        stroke={OUTLINE}
        strokeWidth={size * 0.03}
      />
      {/* The arm: an outline under each yellow segment. */}
      {segments.map(([from, to], index) => (
        <g key={`segment-${String(index)}`}>
          <line
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
            stroke={OUTLINE}
            strokeWidth={size * 0.17}
            strokeLinecap="round"
          />
          <line
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
            stroke="#fbbf24"
            strokeWidth={size * 0.11}
            strokeLinecap="round"
          />
        </g>
      ))}
      {/* The gripper's two fingers. */}
      {[-1, 1].map((side) => (
        <polyline
          key={`finger-${String(side)}`}
          points={points([
            [wrist[0], wrist[1]],
            [wrist[0] + size * 0.1, wrist[1] + side * size * 0.1],
            [wrist[0] + size * 0.22, wrist[1] + side * size * 0.05],
          ])}
          fill="none"
          stroke="#4b5563"
          strokeWidth={size * 0.05}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {/* The joints. */}
      {[base, elbow, wrist].map(([jx, jy], index) => (
        <circle
          key={`joint-${String(index)}`}
          cx={jx}
          cy={jy}
          r={size * 0.06}
          fill="#9ca3af"
          stroke={OUTLINE}
          strokeWidth={size * 0.02}
        />
      ))}
    </g>
  );
}

/* eslint-enable @typescript-eslint/no-magic-numbers */
