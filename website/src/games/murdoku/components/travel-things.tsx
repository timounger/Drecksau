/**
 * Drawings for the everyday things, vehicles and animals of the world-travel cases (cool box, canister, solar panel, baby gorilla, sushi belt, windmill ...).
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

/** One field, in units of the picture. */
const FIELD = 100;

/** The box a drawing fills: where the field or piece is and how big. */
type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** What to draw, and where. */
type ThingProps = Box & { readonly thing: string };

/** The kinds of sushi on the plates of the sushi bar. */
type Sushi = "maki" | "nigiri" | "shrimpRoll";

/** The genres of the novels at the book fair. */
type Genre = "crime" | "romance" | "scifi";

/** The corner of its field a small thing lies in. */
type Corner = "topLeft" | "bottomRight";

/** How each thing of this module is drawn. */
const DRAWINGS: Readonly<Record<string, (box: Box) => ReactElement>> = {
  volleyball: VolleyballShape,
  cooler: CoolerShape,
  jerrycan: JerrycanShape,
  solarPanel: SolarPanelShape,
  transformer: TransformerShape,
  babyGorilla: BabyGorillaShape,
  cone: ConeShape,
  bathtub: (box) => lengthwise(box, BathtubShape),
  truck: (box) => lengthwise(box, OffroaderShape),
  offroader: (box) => lengthwise(box, OffroaderShape),
  sushiBelt: SushiBeltShape,
  maki: (box) => PlateShape(box, "maki"),
  nigiri: (box) => PlateShape(box, "nigiri"),
  shrimpRoll: (box) => PlateShape(box, "shrimpRoll"),
  wineSpill: WineSpillShape,
  vine: (box) => lengthwise(box, VineShape),
  fermentationTank: FermentationTankShape,
  crimeNovel: (box) => NovelShape(box, "crime"),
  romanceNovel: (box) => NovelShape(box, "romance"),
  scifiNovel: (box) => NovelShape(box, "scifi"),
  crimeChair: (box) => NovelChairShape(box, "crime"),
  romanceChair: (box) => NovelChairShape(box, "romance"),
  windmill: WindmillShape,
  tomatoSplat: TomatoSplatShape,
};

/** The things {@link TravelThing} draws. */
export const TRAVEL_THINGS: ReadonlySet<string> = new Set<string>(
  Object.keys(DRAWINGS),
);

/**
 * Draws one of the things in {@link TRAVEL_THINGS}.
 *
 * @param props - what it is, and where the field or piece is and how big
 * @returns the drawing, or nothing for any other thing
 */
export function TravelThing({
  thing,
  x,
  y,
  width,
  height,
}: ThingProps): ReactElement | null {
  const draw = Object.hasOwn(DRAWINGS, thing) ? DRAWINGS[thing] : undefined;
  return draw === undefined ? null : draw({ x, y, width, height });
}

/**
 * Draws a thing that is drawn lying along a row; in a piece that runs down a
 * column it is turned a quarter round, so its left end comes to the top.
 *
 * @param box - the field or piece
 * @param draw - the drawing along a row
 * @returns the drawing, turned to fit the box
 */
function lengthwise(box: Box, draw: (box: Box) => ReactElement): ReactElement {
  const { x, y, width, height } = box;
  const cx = x + width / 2;
  const cy = y + height / 2;
  return height > width ? (
    <g transform={`rotate(90 ${String(cx)} ${String(cy)})`}>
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
 * A volleyball lying small in the bottom left corner of its field, as the
 * page draws it: a white and yellow ball with the curved seams of its panels.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function VolleyballShape({ x, y, height }: Box): ReactElement {
  const r = FIELD * 0.14;
  const cx = x + FIELD * 0.22;
  const cy = y + height - FIELD * 0.22;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + r * 0.15}
        cy={cy + r * 0.9}
        rx={r * 0.95}
        ry={r * 0.3}
        fill="#000"
        opacity={0.18}
      />
      <circle cx={cx} cy={cy} r={r} fill="#fef9c3" />
      {/* A yellow and a blue panel between the seams. */}
      <path
        d={`M ${String(cx - r)} ${String(cy)} Q ${String(cx - r * 0.2)} ${String(cy - r * 0.3)} ${String(cx + r * 0.2)} ${String(cy - r * 0.98)} A ${String(r)} ${String(r)} 0 0 0 ${String(cx - r)} ${String(cy)} Z`}
        fill="#facc15"
      />
      <path
        d={`M ${String(cx + r * 0.95)} ${String(cy + r * 0.3)} Q ${String(cx + r * 0.1)} ${String(cy + r * 0.2)} ${String(cx - r * 0.35)} ${String(cy + r * 0.94)} A ${String(r)} ${String(r)} 0 0 0 ${String(cx + r * 0.95)} ${String(cy + r * 0.3)} Z`}
        fill="#3b82f6"
      />
      {/* The seams. */}
      <path
        d={`M ${String(cx - r)} ${String(cy)} Q ${String(cx - r * 0.2)} ${String(cy - r * 0.3)} ${String(cx + r * 0.2)} ${String(cy - r * 0.98)} M ${String(cx + r * 0.95)} ${String(cy + r * 0.3)} Q ${String(cx + r * 0.1)} ${String(cy + r * 0.2)} ${String(cx - r * 0.35)} ${String(cy + r * 0.94)} M ${String(cx - r * 0.1)} ${String(cy - r * 0.25)} Q ${String(cx + r * 0.3)} ${String(cy - r * 0.1)} ${String(cx + r * 0.75)} ${String(cy - r * 0.65)}`}
        fill="none"
        stroke="#475569"
        strokeWidth={1.5}
      />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="#334155"
        strokeWidth={2.5}
      />
    </g>
  );
}

/**
 * A cool box seen a little from above, as the page draws it: a white lid
 * with a carrying handle across it, a lavender body below with a white band,
 * a latch and a drain plug.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function CoolerShape({ x, y, width, height }: Box): ReactElement {
  const left = x + width / 2 - FIELD * 0.32;
  const right = x + width / 2 + FIELD * 0.32;
  const top = y + height / 2 - FIELD * 0.26;
  const lidFront = top + FIELD * 0.18;
  const lidBottom = lidFront + FIELD * 0.1;
  const bottom = y + height / 2 + FIELD * 0.28;
  const back = FIELD * 0.05;
  const middle = (left + right) / 2;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={middle + FIELD * 0.03}
        cy={bottom}
        rx={(right - left) * 0.52}
        ry={FIELD * 0.05}
        fill="#000"
        opacity={0.18}
      />
      {/* The body. */}
      <rect
        x={left}
        y={lidBottom - 4}
        width={right - left}
        height={bottom - lidBottom + 4}
        rx={6}
        fill="#a5b4fc"
        stroke="#3730a3"
        strokeWidth={3}
      />
      <rect
        x={left + 3}
        y={bottom - FIELD * 0.09}
        width={right - left - 6}
        height={FIELD * 0.05}
        fill="#e0e7ff"
      />
      <circle
        cx={right - FIELD * 0.08}
        cy={bottom - FIELD * 0.15}
        r={FIELD * 0.025}
        fill="#312e81"
      />
      {/* The lid: its top seen from above, and its front edge. */}
      <polygon
        points={points([
          [left - 2, lidFront],
          [left + back, top],
          [right - back, top],
          [right + 2, lidFront],
        ])}
        fill="#ffffff"
        stroke="#475569"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={left - 2}
        y={lidFront}
        width={right - left + 4}
        height={lidBottom - lidFront}
        rx={4}
        fill="#e2e8f0"
        stroke="#475569"
        strokeWidth={3}
      />
      {/* The handle over the lid and the latch on its front. */}
      <path
        d={`M ${String(left + FIELD * 0.1)} ${String(lidFront - 3)} L ${String(left + FIELD * 0.14)} ${String(top + FIELD * 0.05)} L ${String(right - FIELD * 0.14)} ${String(top + FIELD * 0.05)} L ${String(right - FIELD * 0.1)} ${String(lidFront - 3)}`}
        fill="none"
        stroke="#64748b"
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x={middle - FIELD * 0.05}
        y={lidBottom - 2}
        width={FIELD * 0.1}
        height={FIELD * 0.07}
        rx={2}
        fill="#64748b"
      />
    </g>
  );
}

/**
 * A jerrycan standing upright, seen from the side, as the page draws it: a
 * light blue canister with a slanted corner, a spout on top, the three-bar
 * handle and the embossed cross on its flank.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function JerrycanShape({ x, y, width, height }: Box): ReactElement {
  const left = x + width / 2 - FIELD * 0.24;
  const right = x + width / 2 + FIELD * 0.24;
  const top = y + height / 2 - FIELD * 0.24;
  const bottom = y + height / 2 + FIELD * 0.34;
  const cut = FIELD * 0.12;
  const inset = FIELD * 0.07;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={(left + right) / 2 + FIELD * 0.03}
        cy={bottom}
        rx={FIELD * 0.28}
        ry={FIELD * 0.05}
        fill="#000"
        opacity={0.18}
      />
      {/* The spout, leaning out over the slanted corner. */}
      <polygon
        points={points([
          [left + FIELD * 0.02, top + cut * 0.2],
          [left - FIELD * 0.04, top - FIELD * 0.06],
          [left + FIELD * 0.05, top - FIELD * 0.12],
          [left + cut + FIELD * 0.02, top + FIELD * 0.01],
        ])}
        fill="#475569"
        stroke="#1e293b"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* The handle: a bar on top with three grips below it. */}
      <rect
        x={left + cut + FIELD * 0.04}
        y={top - FIELD * 0.1}
        width={right - left - cut - FIELD * 0.06}
        height={FIELD * 0.06}
        rx={3}
        fill="#38bdf8"
        stroke="#0c4a6e"
        strokeWidth={2}
      />
      {[0.38, 0.6, 0.82].map((part) => (
        <rect
          key={`grip-${String(part)}`}
          x={left + (right - left) * part - FIELD * 0.025}
          y={top - FIELD * 0.06}
          width={FIELD * 0.05}
          height={FIELD * 0.07}
          fill="#38bdf8"
          stroke="#0c4a6e"
          strokeWidth={1.5}
        />
      ))}
      {/* The canister. */}
      <polygon
        points={points([
          [left, top + cut],
          [left + cut, top],
          [right, top],
          [right, bottom],
          [left, bottom],
        ])}
        fill="#7dd3fc"
        stroke="#0c4a6e"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* The embossed panel with its cross. */}
      <rect
        x={left + inset}
        y={top + cut + inset * 0.4}
        width={right - left - inset * 2}
        height={bottom - top - cut - inset * 1.4}
        rx={3}
        fill="#bae6fd"
        stroke="#0369a1"
        strokeWidth={1.5}
      />
      <path
        d={`M ${String(left + inset)} ${String(top + cut + inset * 0.4)} L ${String(right - inset)} ${String(bottom - inset)} M ${String(right - inset)} ${String(top + cut + inset * 0.4)} L ${String(left + inset)} ${String(bottom - inset)}`}
        stroke="#0369a1"
        strokeWidth={3}
      />
    </g>
  );
}

/** How many cells a solar panel has across and down. */
const PANEL_CELLS = { across: 4, down: 3 } as const;

/**
 * A solar panel on its stand, tilted towards the sun as the page draws it: a
 * dark frame round a grid of blue cells with a glint on them, two struts
 * below and its shadow on the sand.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function SolarPanelShape({ x, y, width, height }: Box): ReactElement {
  const cx = x + width / 2;
  const cy = y + height / 2;
  // The panel leans back: its top edge is narrower and higher than its foot.
  const corners: readonly (readonly [number, number])[] = [
    [cx - FIELD * 0.3, cy - FIELD * 0.3],
    [cx + FIELD * 0.34, cy - FIELD * 0.36],
    [cx + FIELD * 0.4, cy + FIELD * 0.16],
    [cx - FIELD * 0.36, cy + FIELD * 0.24],
  ];
  const [topLeft, topRight, footRight, footLeft] = corners;
  const along = (
    from: readonly [number, number],
    to: readonly [number, number],
    part: number,
  ): readonly [number, number] => [
    from[0] + (to[0] - from[0]) * part,
    from[1] + (to[1] - from[1]) * part,
  ];
  const across = Array.from(
    { length: PANEL_CELLS.across - 1 },
    (_, at) => (at + 1) / PANEL_CELLS.across,
  );
  const down = Array.from(
    { length: PANEL_CELLS.down - 1 },
    (_, at) => (at + 1) / PANEL_CELLS.down,
  );
  return (
    <g pointerEvents="none">
      <polygon
        points={points([
          [footLeft[0] + FIELD * 0.06, footLeft[1] + FIELD * 0.08],
          [footRight[0] + FIELD * 0.06, footRight[1] + FIELD * 0.08],
          [footRight[0] + FIELD * 0.02, footRight[1] + FIELD * 0.16],
          [footLeft[0] + FIELD * 0.02, footLeft[1] + FIELD * 0.16],
        ])}
        fill="#000"
        opacity={0.15}
      />
      {/* The struts under the panel. */}
      {[0.25, 0.75].map((part) => {
        const [sx, sy] = along(footLeft, footRight, part);
        return (
          <rect
            key={`strut-${String(part)}`}
            x={sx - FIELD * 0.02}
            y={sy - FIELD * 0.04}
            width={FIELD * 0.04}
            height={FIELD * 0.14}
            fill="#64748b"
          />
        );
      })}
      <polygon
        points={points(corners)}
        fill="#2563eb"
        stroke="#0f172a"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {/* The glint across the cells. */}
      <polygon
        points={points([
          along(topLeft, topRight, 0.45),
          along(topLeft, topRight, 0.62),
          along(footLeft, footRight, 0.32),
          along(footLeft, footRight, 0.15),
        ])}
        fill="#93c5fd"
        opacity={0.55}
      />
      {/* The grid of cells. */}
      {across.map((part) => {
        const [x1, y1] = along(topLeft, topRight, part);
        const [x2, y2] = along(footLeft, footRight, part);
        return (
          <line
            key={`across-${String(part)}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#dbeafe"
            strokeWidth={1.8}
          />
        );
      })}
      {down.map((part) => {
        const [x1, y1] = along(topLeft, footLeft, part);
        const [x2, y2] = along(topRight, footRight, part);
        return (
          <line
            key={`down-${String(part)}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#dbeafe"
            strokeWidth={1.8}
          />
        );
      })}
    </g>
  );
}

/** Where the transformer's bushings stand on its lid, as parts of its width. */
const BUSHINGS = [0.22, 0.5, 0.78] as const;

/**
 * A transformer as the page draws it: a grey tank with cooling fins down its
 * front and radiators at its sides, three porcelain insulators on the lid
 * with wires between them, and a yellow high-voltage sign.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function TransformerShape({ x, y, width, height }: Box): ReactElement {
  const left = x + width / 2 - FIELD * 0.3;
  const right = x + width / 2 + FIELD * 0.3;
  const lid = y + height / 2 - FIELD * 0.14;
  const bottom = y + height / 2 + FIELD * 0.36;
  const tankWidth = right - left;
  const fins = 6;
  const signY = lid + FIELD * 0.1;
  const signX = (left + right) / 2;
  const sign = FIELD * 0.09;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={signX + FIELD * 0.03}
        cy={bottom}
        rx={FIELD * 0.42}
        ry={FIELD * 0.05}
        fill="#000"
        opacity={0.18}
      />
      {/* The radiators at both sides. */}
      {[left - FIELD * 0.09, right].map((at) => (
        <rect
          key={`radiator-${String(at)}`}
          x={at}
          y={lid + FIELD * 0.1}
          width={FIELD * 0.09}
          height={bottom - lid - FIELD * 0.16}
          rx={2}
          fill="#9ca3af"
          stroke="#374151"
          strokeWidth={2}
        />
      ))}
      {/* The tank. */}
      <rect
        x={left}
        y={lid}
        width={tankWidth}
        height={bottom - lid}
        rx={4}
        fill="#d1d5db"
        stroke="#374151"
        strokeWidth={3}
      />
      <rect
        x={left - 3}
        y={lid - FIELD * 0.05}
        width={tankWidth + 6}
        height={FIELD * 0.07}
        rx={3}
        fill="#e5e7eb"
        stroke="#374151"
        strokeWidth={2.5}
      />
      {/* The cooling fins below the sign. */}
      {Array.from({ length: fins }, (_, at) => {
        const fx = left + (tankWidth * (at + 1)) / (fins + 1);
        return (
          <line
            key={`fin-${String(at)}`}
            x1={fx}
            y1={signY + sign + FIELD * 0.04}
            x2={fx}
            y2={bottom - FIELD * 0.05}
            stroke="#6b7280"
            strokeWidth={3}
          />
        );
      })}
      {/* The high-voltage sign. */}
      <polygon
        points={points([
          [signX, signY - sign * 0.6],
          [signX + sign * 0.75, signY + sign * 0.7],
          [signX - sign * 0.75, signY + sign * 0.7],
        ])}
        fill="#facc15"
        stroke="#1f2937"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d={`M ${String(signX + sign * 0.08)} ${String(signY - sign * 0.25)} L ${String(signX - sign * 0.18)} ${String(signY + sign * 0.18)} L ${String(signX + sign * 0.06)} ${String(signY + sign * 0.18)} L ${String(signX - sign * 0.1)} ${String(signY + sign * 0.55)}`}
        fill="none"
        stroke="#1f2937"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* The wire between the insulators. */}
      <path
        d={`M ${String(left + tankWidth * BUSHINGS[0])} ${String(lid - FIELD * 0.26)} Q ${String(left + tankWidth * 0.36)} ${String(lid - FIELD * 0.18)} ${String(left + tankWidth * BUSHINGS[1])} ${String(lid - FIELD * 0.26)} Q ${String(left + tankWidth * 0.64)} ${String(lid - FIELD * 0.18)} ${String(left + tankWidth * BUSHINGS[2])} ${String(lid - FIELD * 0.26)}`}
        fill="none"
        stroke="#1f2937"
        strokeWidth={1.5}
      />
      {/* The insulators: stacks of porcelain discs, each with a cap. */}
      {BUSHINGS.map((part) => {
        const bx = left + tankWidth * part;
        return (
          <g key={`bushing-${String(part)}`}>
            <rect
              x={bx - FIELD * 0.025}
              y={lid - FIELD * 0.25}
              width={FIELD * 0.05}
              height={FIELD * 0.21}
              fill="#78716c"
            />
            {[0.07, 0.13, 0.19].map((up) => (
              <ellipse
                key={`disc-${String(up)}`}
                cx={bx}
                cy={lid - FIELD * up}
                rx={FIELD * 0.06}
                ry={FIELD * 0.022}
                fill="#f5f5f4"
                stroke="#44403c"
                strokeWidth={1.5}
              />
            ))}
            <circle
              cx={bx}
              cy={lid - FIELD * 0.26}
              r={FIELD * 0.025}
              fill="#44403c"
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * A baby gorilla sitting on the ground, as the page draws it: small, with a
 * big round head, a pale face with large eyes, a tuft of hair on top, short
 * arms hugging its knees and little feet sticking out - clearly a baby, not
 * a grown gorilla.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function BabyGorillaShape({ x, y, width, height }: Box): ReactElement {
  const cx = x + width / 2;
  const base = y + height / 2 + FIELD * 0.26;
  const headY = base - FIELD * 0.36;
  const head = FIELD * 0.15;
  const fur = "#3f3f46";
  const line = "#18181b";
  const skin = "#a8a29e";
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + FIELD * 0.02}
        cy={base + FIELD * 0.02}
        rx={FIELD * 0.2}
        ry={FIELD * 0.045}
        fill="#000"
        opacity={0.2}
      />
      {/* The body, sitting, with the pale belly. */}
      <ellipse
        cx={cx}
        cy={base - FIELD * 0.1}
        rx={FIELD * 0.15}
        ry={FIELD * 0.13}
        fill={fur}
        stroke={line}
        strokeWidth={2.5}
      />
      <ellipse
        cx={cx}
        cy={base - FIELD * 0.09}
        rx={FIELD * 0.07}
        ry={FIELD * 0.07}
        fill="#71717a"
      />
      {/* The little feet in front. */}
      {[-1, 1].map((side) => (
        <ellipse
          key={`foot-${String(side)}`}
          cx={cx + side * FIELD * 0.09}
          cy={base - FIELD * 0.01}
          rx={FIELD * 0.055}
          ry={FIELD * 0.035}
          fill={skin}
          stroke={line}
          strokeWidth={2}
        />
      ))}
      {/* The short arms, hugging the knees. */}
      {[-1, 1].map((side) => (
        <path
          key={`arm-${String(side)}`}
          d={`M ${String(cx + side * FIELD * 0.12)} ${String(base - FIELD * 0.17)} Q ${String(cx + side * FIELD * 0.17)} ${String(base - FIELD * 0.06)} ${String(cx + side * FIELD * 0.04)} ${String(base - FIELD * 0.04)}`}
          fill="none"
          stroke={line}
          strokeWidth={FIELD * 0.065}
          strokeLinecap="round"
        />
      ))}
      {[-1, 1].map((side) => (
        <path
          key={`arm-fur-${String(side)}`}
          d={`M ${String(cx + side * FIELD * 0.12)} ${String(base - FIELD * 0.17)} Q ${String(cx + side * FIELD * 0.17)} ${String(base - FIELD * 0.06)} ${String(cx + side * FIELD * 0.04)} ${String(base - FIELD * 0.04)}`}
          fill="none"
          stroke={fur}
          strokeWidth={FIELD * 0.04}
          strokeLinecap="round"
        />
      ))}
      {/* The ears, the big head and its tuft. */}
      {[-1, 1].map((side) => (
        <circle
          key={`ear-${String(side)}`}
          cx={cx + side * head * 0.98}
          cy={headY + head * 0.05}
          r={FIELD * 0.04}
          fill={skin}
          stroke={line}
          strokeWidth={2}
        />
      ))}
      <circle
        cx={cx}
        cy={headY}
        r={head}
        fill={fur}
        stroke={line}
        strokeWidth={2.5}
      />
      <path
        d={`M ${String(cx - head * 0.25)} ${String(headY - head * 0.92)} Q ${String(cx - head * 0.1)} ${String(headY - head * 1.4)} ${String(cx + head * 0.05)} ${String(headY - head * 0.95)} Q ${String(cx + head * 0.2)} ${String(headY - head * 1.3)} ${String(cx + head * 0.3)} ${String(headY - head * 0.88)}`}
        fill={fur}
        stroke={line}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* The pale face: a heart of two cheeks over a muzzle. */}
      <ellipse
        cx={cx - head * 0.3}
        cy={headY - head * 0.05}
        rx={head * 0.42}
        ry={head * 0.45}
        fill={skin}
      />
      <ellipse
        cx={cx + head * 0.3}
        cy={headY - head * 0.05}
        rx={head * 0.42}
        ry={head * 0.45}
        fill={skin}
      />
      <ellipse
        cx={cx}
        cy={headY + head * 0.42}
        rx={head * 0.5}
        ry={head * 0.36}
        fill={skin}
      />
      {/* The big eyes with a glint, the nostrils and the small mouth. */}
      {[-1, 1].map((side) => (
        <g key={`eye-${String(side)}`}>
          <circle
            cx={cx + side * head * 0.3}
            cy={headY - head * 0.05}
            r={head * 0.2}
            fill="#ffffff"
          />
          <circle
            cx={cx + side * head * 0.3}
            cy={headY - head * 0.02}
            r={head * 0.13}
            fill="#1c1917"
          />
          <circle
            cx={cx + side * head * 0.3 + head * 0.05}
            cy={headY - head * 0.08}
            r={head * 0.05}
            fill="#ffffff"
          />
          <circle
            cx={cx + side * head * 0.09}
            cy={headY + head * 0.32}
            r={head * 0.05}
            fill="#44403c"
          />
        </g>
      ))}
      <path
        d={`M ${String(cx - head * 0.18)} ${String(headY + head * 0.55)} Q ${String(cx)} ${String(headY + head * 0.68)} ${String(cx + head * 0.18)} ${String(headY + head * 0.55)}`}
        fill="none"
        stroke="#44403c"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * A traffic cone as the page draws it: an orange cone with two white
 * reflective bands, standing on a square dark base.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function ConeShape({ x, y, width, height }: Box): ReactElement {
  const cx = x + width / 2;
  const tip = y + height / 2 - FIELD * 0.34;
  const foot = y + height / 2 + FIELD * 0.22;
  const baseBottom = foot + FIELD * 0.08;
  const halfFoot = FIELD * 0.2;
  const halfTip = FIELD * 0.04;
  // The half width of the cone at a height, as a part of the way down.
  const halfAt = (part: number): number =>
    halfTip + (halfFoot - halfTip) * part;
  const yAt = (part: number): number => tip + (foot - tip) * part;
  const band = (from: number, to: number): string =>
    points([
      [cx - halfAt(from), yAt(from)],
      [cx + halfAt(from), yAt(from)],
      [cx + halfAt(to), yAt(to)],
      [cx - halfAt(to), yAt(to)],
    ]);
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + FIELD * 0.03}
        cy={baseBottom}
        rx={FIELD * 0.32}
        ry={FIELD * 0.05}
        fill="#000"
        opacity={0.18}
      />
      {/* The square base, seen a little from above. */}
      <polygon
        points={points([
          [cx - FIELD * 0.26, foot],
          [cx - FIELD * 0.2, foot - FIELD * 0.06],
          [cx + FIELD * 0.2, foot - FIELD * 0.06],
          [cx + FIELD * 0.26, foot],
          [cx + FIELD * 0.26, baseBottom],
          [cx - FIELD * 0.26, baseBottom],
        ])}
        fill="#c2410c"
        stroke="#431407"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* The cone, with its rounded tip. */}
      <path
        d={`M ${String(cx - halfTip)} ${String(tip)} Q ${String(cx)} ${String(tip - FIELD * 0.04)} ${String(cx + halfTip)} ${String(tip)} L ${String(cx + halfFoot)} ${String(foot)} L ${String(cx - halfFoot)} ${String(foot)} Z`}
        fill="#f97316"
        stroke="#431407"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <polygon points={band(0.28, 0.42)} fill="#f8fafc" />
      <polygon points={band(0.62, 0.76)} fill="#f8fafc" />
      <path
        d={`M ${String(cx + halfAt(0.1) * 0.4)} ${String(yAt(0.1))} L ${String(cx + halfAt(0.95) * 0.45)} ${String(yAt(0.95))}`}
        stroke="#fdba74"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * A bathtub seen from above, lying along a row (the caller turns it for a
 * column): a white tub with a rounded rim round the water, the tap and the
 * drain at its left end and a few ripples.
 *
 * @param box - where the piece is and how big, wider than high
 * @returns the drawing
 */
function BathtubShape({ x, y, width, height }: Box): ReactElement {
  const left = x + FIELD * 0.08;
  const right = x + width - FIELD * 0.08;
  const top = y + height / 2 - FIELD * 0.32;
  const bottom = y + height / 2 + FIELD * 0.32;
  const rim = FIELD * 0.08;
  const cy = (top + bottom) / 2;
  const length = right - left;
  return (
    <g pointerEvents="none">
      <rect
        x={left + FIELD * 0.03}
        y={top + FIELD * 0.04}
        width={length}
        height={bottom - top}
        rx={FIELD * 0.22}
        fill="#000"
        opacity={0.15}
      />
      <rect
        x={left}
        y={top}
        width={length}
        height={bottom - top}
        rx={FIELD * 0.22}
        fill="#f8fafc"
        stroke="#475569"
        strokeWidth={3}
      />
      {/* The water inside the rim. */}
      <rect
        x={left + rim}
        y={top + rim}
        width={length - rim * 2}
        height={bottom - top - rim * 2}
        rx={FIELD * 0.16}
        fill="#7dd3fc"
        stroke="#94a3b8"
        strokeWidth={2}
      />
      {[0.35, 0.6].map((part) => (
        <path
          key={`ripple-${String(part)}`}
          d={`M ${String(left + length * part)} ${String(cy - FIELD * 0.06)} q ${String(FIELD * 0.06)} ${String(-FIELD * 0.04)} ${String(FIELD * 0.12)} 0 t ${String(FIELD * 0.12)} 0`}
          fill="none"
          stroke="#e0f2fe"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      ))}
      {/* The drain and the tap with its two knobs on the rim. */}
      <circle
        cx={left + rim + FIELD * 0.1}
        cy={cy}
        r={FIELD * 0.035}
        fill="#cbd5e1"
        stroke="#475569"
        strokeWidth={1.5}
      />
      <rect
        x={left + FIELD * 0.02}
        y={cy - FIELD * 0.03}
        width={FIELD * 0.14}
        height={FIELD * 0.06}
        rx={2}
        fill="#94a3b8"
        stroke="#334155"
        strokeWidth={1.5}
      />
      {[-1, 1].map((side) => (
        <circle
          key={`knob-${String(side)}`}
          cx={left + FIELD * 0.04}
          cy={cy + side * FIELD * 0.11}
          r={FIELD * 0.035}
          fill="#e2e8f0"
          stroke="#334155"
          strokeWidth={1.5}
        />
      ))}
    </g>
  );
}

/**
 * The pale green off-road vehicle of the pages, seen from the side and
 * facing right, lying along a row (the caller turns it for a column): a tall
 * boxy cabin with windows, the slanted windscreen, a short bonnet, a spare
 * wheel at the back, a roof rack and big wheels.
 *
 * @param box - where the piece is and how big, wider than high
 * @returns the drawing
 */
function OffroaderShape({ x, y, width, height }: Box): ReactElement {
  const left = x + FIELD * 0.14;
  const right = x + width - FIELD * 0.06;
  const length = right - left;
  const cy = y + height / 2;
  const sill = cy + FIELD * 0.2;
  const belt = cy - FIELD * 0.02;
  const bonnet = cy - FIELD * 0.06;
  const roof = cy - FIELD * 0.32;
  const wheel = FIELD * 0.13;
  const at = (part: number): number => left + length * part;
  const body = "#d9f99d";
  const line = "#365314";
  return (
    <g pointerEvents="none">
      <ellipse
        cx={(left + right) / 2}
        cy={sill + wheel * 0.9}
        rx={length * 0.5}
        ry={FIELD * 0.045}
        fill="#000"
        opacity={0.18}
      />
      {/* The spare wheel on the back door. */}
      <circle
        cx={left - FIELD * 0.01}
        cy={belt + FIELD * 0.06}
        r={FIELD * 0.08}
        fill="#1f2937"
        stroke="#111827"
        strokeWidth={2}
      />
      {/* The body: the tall cabin, the slanted windscreen and the bonnet. */}
      <path
        d={`M ${String(left)} ${String(sill)} L ${String(left)} ${String(roof + 4)} Q ${String(left)} ${String(roof)} ${String(left + 4)} ${String(roof)} L ${String(at(0.6))} ${String(roof)} L ${String(at(0.74))} ${String(bonnet)} L ${String(right - 4)} ${String(bonnet + 2)} Q ${String(right)} ${String(bonnet + 3)} ${String(right)} ${String(bonnet + 8)} L ${String(right)} ${String(sill)} Z`}
        fill={body}
        stroke={line}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* The roof rack. */}
      <rect
        x={at(0.04)}
        y={roof - FIELD * 0.06}
        width={length * 0.52}
        height={FIELD * 0.03}
        fill="#4b5563"
      />
      {[0.08, 0.3, 0.52].map((part) => (
        <rect
          key={`rack-${String(part)}`}
          x={at(part)}
          y={roof - FIELD * 0.05}
          width={FIELD * 0.025}
          height={FIELD * 0.05}
          fill="#4b5563"
        />
      ))}
      {/* The windows and the windscreen. */}
      <rect
        x={at(0.06)}
        y={roof + FIELD * 0.06}
        width={length * 0.22}
        height={belt - roof - FIELD * 0.1}
        rx={3}
        fill="#bae6fd"
        stroke={line}
        strokeWidth={2}
      />
      <rect
        x={at(0.32)}
        y={roof + FIELD * 0.06}
        width={length * 0.22}
        height={belt - roof - FIELD * 0.1}
        rx={3}
        fill="#bae6fd"
        stroke={line}
        strokeWidth={2}
      />
      <polygon
        points={points([
          [at(0.58), roof + FIELD * 0.06],
          [at(0.6), roof + FIELD * 0.06],
          [at(0.71), belt - FIELD * 0.04],
          [at(0.58), belt - FIELD * 0.04],
        ])}
        fill="#7dd3fc"
        stroke={line}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* The door line, the stripe, the lamps and the bumpers. */}
      <line
        x1={at(0.3)}
        y1={roof + FIELD * 0.04}
        x2={at(0.3)}
        y2={sill - 3}
        stroke={line}
        strokeWidth={1.5}
      />
      <rect
        x={left + 2}
        y={belt + FIELD * 0.06}
        width={length - 4}
        height={FIELD * 0.03}
        fill="#84cc16"
      />
      <rect
        x={right - FIELD * 0.05}
        y={bonnet + FIELD * 0.05}
        width={FIELD * 0.04}
        height={FIELD * 0.05}
        rx={2}
        fill="#fde047"
      />
      <rect
        x={left + 2}
        y={belt - FIELD * 0.06}
        width={FIELD * 0.035}
        height={FIELD * 0.06}
        rx={2}
        fill="#ef4444"
      />
      <rect
        x={right - FIELD * 0.02}
        y={sill - FIELD * 0.06}
        width={FIELD * 0.06}
        height={FIELD * 0.05}
        rx={2}
        fill="#4b5563"
      />
      {/* The big wheels. */}
      {[0.2, 0.8].map((part) => (
        <g key={`wheel-${String(part)}`}>
          <circle cx={at(part)} cy={sill} r={wheel} fill="#1f2937" />
          <circle cx={at(part)} cy={sill} r={wheel * 0.5} fill="#9ca3af" />
          <circle cx={at(part)} cy={sill} r={wheel * 0.15} fill="#374151" />
        </g>
      ))}
    </g>
  );
}
/* eslint-enable @typescript-eslint/no-magic-numbers */

/* eslint-disable @typescript-eslint/no-magic-numbers -- proportions of a drawing */
/**
 * The loop the sushi belt runs round the chefs' island, through the middle
 * of its fields, in fields from the top left of its block of six by six:
 * along the top, down the right side, in round the notch at the bottom
 * right, along the bottom and up the left side.
 */
const BELT_LOOP: readonly (readonly [number, number])[] = [
  [0.5, 0.5],
  [5.5, 0.5],
  [5.5, 3.5],
  [3.5, 3.5],
  [3.5, 5.5],
  [0.5, 5.5],
];

/** How the sushi on each kind of plate is drawn. */
const SUSHI_DRAWINGS: Readonly<
  Record<
    Sushi,
    (props: { readonly cx: number; readonly cy: number }) => ReactElement
  >
> = {
  maki: MakiPair,
  nigiri: NigiriPair,
  shrimpRoll: ShrimpRoll,
};

/** The colours of a plate's rim, by the sushi on it, as the page colours them. */
const PLATE_RIMS: Readonly<Record<Sushi, string>> = {
  maki: "#60a5fa",
  nigiri: "#f9a8d4",
  shrimpRoll: "#86efac",
};

/** The colour of each genre's frame and cover: yellow crime, red romance, blue science fiction. */
const GENRE_COLOURS: Readonly<Record<Genre, string>> = {
  crime: "#facc15",
  romance: "#ef4444",
  scifi: "#38bdf8",
};

/** Where each genre's novel lies in its field, as the user asked. */
const GENRE_CORNERS: Readonly<Record<Genre, Corner>> = {
  crime: "bottomRight",
  romance: "topLeft",
  scifi: "topLeft",
};

/** The colours of a puddle of spilt red wine: rim, pool, deep middle, shine, glint and outline. */
const WINE = {
  rim: "#9d2449",
  pool: "#6d1230",
  deep: "#4c0a20",
  shine: "#d9798f",
  glint: "#f5c2cf",
  ink: "#3b0716",
} as const;

/** The drops splashed round a puddle: where each lies, as parts of a field, and how big. */
const SPLASHES: readonly (readonly [number, number, number])[] = [
  [0.24, 0.2, 0.045],
  [0.42, 0.17, 0.03],
  [0.66, 0.2, 0.04],
  [0.8, 0.28, 0.05],
  [0.88, 0.4, 0.03],
  [0.3, 0.84, 0.04],
  [0.5, 0.88, 0.03],
  [0.76, 0.82, 0.035],
];

/** The drops flung round a tomato splat: where each lies, as parts of a field, and how big. */
const TOMATO_DROPS: readonly (readonly [number, number, number])[] = [
  [0.14, 0.3, 0.04],
  [0.86, 0.22, 0.035],
  [0.88, 0.72, 0.045],
  [0.2, 0.82, 0.03],
  [0.52, 0.1, 0.025],
  [0.6, 0.9, 0.03],
];

/**
 * The sushi belt of the sushi bar as one piece over its block of six by six
 * fields: a grey-green belt with slats between two light rails, running in a
 * closed loop round the chefs' island - only the fields of the loop are
 * drawn, the island inside stays free. The plates ride on top of it, drawn
 * by their own fields.
 *
 * @param box - where the piece is and how big
 * @returns the drawing
 */
function SushiBeltShape({ x, y, width, height }: Box): ReactElement {
  const across = width / 6;
  const down = height / 6;
  const unit = Math.min(across, down);
  const loop = `M ${BELT_LOOP.map(([px, py]) => `${String(x + px * across)} ${String(y + py * down)}`).join(" L ")} Z`;
  return (
    <g pointerEvents="none" fill="none" strokeLinejoin="round">
      <path d={loop} stroke="#334155" strokeWidth={unit * 0.94} />
      <path d={loop} stroke="#dbe4e4" strokeWidth={unit * 0.86} />
      <path d={loop} stroke="#94a3a3" strokeWidth={unit * 0.7} />
      <path d={loop} stroke="#5f8f8f" strokeWidth={unit * 0.64} />
      {/* The slats of the belt, across it. */}
      <path
        d={loop}
        stroke="#3f6b6b"
        strokeWidth={unit * 0.62}
        strokeDasharray={`${String(unit * 0.03)} ${String(unit * 0.15)}`}
        opacity={0.7}
      />
    </g>
  );
}

/**
 * A plate of sushi in the middle of its field, as the page draws them: a
 * white plate with a coloured rim - blue for maki, pink for nigiri, green
 * for shrimp rolls - and the sushi on it.
 *
 * @param box - where the field is and how big
 * @param sushi - what lies on the plate
 * @returns the drawing
 */
function PlateShape({ x, y, width, height }: Box, sushi: Sushi): ReactElement {
  const cx = x + width / 2;
  const cy = y + height / 2;
  const r = FIELD * 0.3;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + FIELD * 0.02}
        cy={cy + FIELD * 0.04}
        rx={r}
        ry={r * 0.8}
        fill="#000"
        opacity={0.18}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={r}
        ry={r * 0.8}
        fill={PLATE_RIMS[sushi]}
        stroke="#334155"
        strokeWidth={2}
      />
      <ellipse cx={cx} cy={cy} rx={r * 0.75} ry={r * 0.58} fill="#f8fafc" />
      {SUSHI_DRAWINGS[sushi]({ cx, cy })}
    </g>
  );
}

/**
 * Two maki rolls side by side: dark seaweed round white rice with a red
 * filling.
 *
 * @param props - the middle of the plate
 * @returns the drawing
 */
function MakiPair({
  cx,
  cy,
}: {
  readonly cx: number;
  readonly cy: number;
}): ReactElement {
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={`maki-${String(side)}`}>
          <circle
            cx={cx + side * FIELD * 0.08}
            cy={cy}
            r={FIELD * 0.075}
            fill="#1f2937"
            stroke="#0f172a"
            strokeWidth={1.5}
          />
          <circle
            cx={cx + side * FIELD * 0.08}
            cy={cy}
            r={FIELD * 0.052}
            fill="#ffffff"
          />
          <circle
            cx={cx + side * FIELD * 0.08}
            cy={cy}
            r={FIELD * 0.022}
            fill="#e11d48"
          />
        </g>
      ))}
    </g>
  );
}

/**
 * Two nigiri: an oval of white rice each under a slice of salmon with pale
 * stripes.
 *
 * @param props - the middle of the plate
 * @returns the drawing
 */
function NigiriPair({
  cx,
  cy,
}: {
  readonly cx: number;
  readonly cy: number;
}): ReactElement {
  return (
    <g>
      {[-1, 1].map((side) => {
        const at = cy + side * FIELD * 0.06;
        return (
          <g key={`nigiri-${String(side)}`}>
            <ellipse
              cx={cx}
              cy={at + FIELD * 0.012}
              rx={FIELD * 0.13}
              ry={FIELD * 0.045}
              fill="#ffffff"
              stroke="#94a3b8"
              strokeWidth={1.2}
            />
            <ellipse
              cx={cx}
              cy={at}
              rx={FIELD * 0.12}
              ry={FIELD * 0.038}
              fill="#fb923c"
              stroke="#c2410c"
              strokeWidth={1.2}
            />
            {[-0.05, 0, 0.05].map((part) => (
              <line
                key={`stripe-${String(part)}`}
                x1={cx + FIELD * part - FIELD * 0.012}
                y1={at - FIELD * 0.03}
                x2={cx + FIELD * part + FIELD * 0.012}
                y2={at + FIELD * 0.03}
                stroke="#ffedd5"
                strokeWidth={1.5}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

/**
 * A shrimp roll: a dark roll lying across the plate with the orange tail of
 * the shrimp sticking out at one end.
 *
 * @param props - the middle of the plate
 * @returns the drawing
 */
function ShrimpRoll({
  cx,
  cy,
}: {
  readonly cx: number;
  readonly cy: number;
}): ReactElement {
  const end = cx + FIELD * 0.1;
  return (
    <g>
      <polygon
        points={points([
          [end, cy - FIELD * 0.02],
          [end + FIELD * 0.09, cy - FIELD * 0.08],
          [end + FIELD * 0.07, cy],
          [end + FIELD * 0.09, cy + FIELD * 0.07],
          [end, cy + FIELD * 0.02],
        ])}
        fill="#f97316"
        stroke="#9a3412"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <rect
        x={cx - FIELD * 0.15}
        y={cy - FIELD * 0.06}
        width={FIELD * 0.26}
        height={FIELD * 0.12}
        rx={FIELD * 0.05}
        fill="#1f2937"
        stroke="#0f172a"
        strokeWidth={1.5}
      />
      <ellipse
        cx={cx - FIELD * 0.15}
        cy={cy}
        rx={FIELD * 0.035}
        ry={FIELD * 0.055}
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth={1.2}
      />
      <circle cx={cx - FIELD * 0.15} cy={cy} r={FIELD * 0.015} fill="#fb923c" />
    </g>
  );
}

/**
 * A puddle of spilt red wine, shaped like the mud puddles of the other
 * cases: a wide, lumpy pool with a lighter rim below it, wet shine on top and
 * drops splashed round it.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function WineSpillShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const left = x + (width - size) / 2;
  const top = y + (height - size) / 2;
  const at = (px: number, py: number): string =>
    `${String(left + size * px)} ${String(top + size * py)}`;
  const pool = (drop: number): string => `M ${at(0.1, 0.56 + drop)}
    C ${at(0.06, 0.44 + drop)} ${at(0.16, 0.34 + drop)} ${at(0.3, 0.36 + drop)}
    C ${at(0.34, 0.26 + drop)} ${at(0.5, 0.24 + drop)} ${at(0.58, 0.32 + drop)}
    C ${at(0.66, 0.26 + drop)} ${at(0.84, 0.3 + drop)} ${at(0.84, 0.42 + drop)}
    C ${at(0.95, 0.46 + drop)} ${at(0.94, 0.62 + drop)} ${at(0.82, 0.64 + drop)}
    C ${at(0.76, 0.74 + drop)} ${at(0.6, 0.74 + drop)} ${at(0.54, 0.68 + drop)}
    C ${at(0.44, 0.76 + drop)} ${at(0.26, 0.74 + drop)} ${at(0.24, 0.66 + drop)}
    C ${at(0.12, 0.7 + drop)} ${at(0.04, 0.64 + drop)} ${at(0.1, 0.56 + drop)} Z`;
  return (
    <g pointerEvents="none">
      <path
        d={pool(0.06)}
        fill={WINE.rim}
        stroke={WINE.ink}
        strokeWidth={size * 0.025}
        strokeLinejoin="round"
      />
      <path
        d={pool(0)}
        fill={WINE.pool}
        stroke={WINE.ink}
        strokeWidth={size * 0.025}
        strokeLinejoin="round"
      />
      <path
        d={`M ${at(0.28, 0.52)} C ${at(0.3, 0.42)} ${at(0.5, 0.38)} ${at(0.62, 0.44)} C ${at(0.76, 0.46)} ${at(0.78, 0.58)} ${at(0.64, 0.6)} C ${at(0.5, 0.66)} ${at(0.32, 0.62)} ${at(0.28, 0.52)} Z`}
        fill={WINE.deep}
      />
      <path
        d={`M ${at(0.3, 0.42)} C ${at(0.36, 0.36)} ${at(0.46, 0.34)} ${at(0.52, 0.37)}`}
        stroke={WINE.shine}
        strokeWidth={size * 0.03}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />
      <ellipse
        cx={left + size * 0.7}
        cy={top + size * 0.42}
        rx={size * 0.04}
        ry={size * 0.018}
        fill={WINE.glint}
        opacity={0.7}
      />
      {SPLASHES.map(([px, py, part]) => (
        <ellipse
          key={`wine-${String(px)}-${String(py)}`}
          cx={left + size * px}
          cy={top + size * py}
          rx={size * part * 1.1}
          ry={size * part * 0.8}
          fill={WINE.pool}
          stroke={WINE.ink}
          strokeWidth={size * 0.015}
        />
      ))}
    </g>
  );
}

/**
 * A row of vines as one hedge, lying along a row (the caller turns it for a
 * column): a long bushy strip of leaves with a bumpy edge, red and purple
 * grapes in it and the white stakes of the trellis down its middle.
 *
 * @param box - where the piece is and how big, wider than high
 * @returns the drawing
 */
function VineShape({ x, y, width, height }: Box): ReactElement {
  const left = x + FIELD * 0.08;
  const right = x + width - FIELD * 0.08;
  const cy = y + height / 2;
  const half = FIELD * 0.37;
  const bump = FIELD * 0.09;
  const step = FIELD * 0.16;
  const along = Array.from(
    { length: Math.max(2, Math.round((right - left) / step) + 1) },
    (_, at) => at,
  );
  const span = (right - left) / (along.length - 1);
  return (
    <g pointerEvents="none">
      <rect
        x={left + FIELD * 0.03}
        y={cy - half + FIELD * 0.05}
        width={right - left}
        height={half * 2}
        rx={half}
        fill="#000"
        opacity={0.15}
      />
      {/* The bumpy edge: a ring of leafy tufts round the strip. */}
      {along.flatMap((at) =>
        [-1, 1].map((side) => (
          <circle
            key={`tuft-${String(at)}-${String(side)}`}
            cx={left + span * at}
            cy={cy + side * (half - bump * 0.6)}
            r={bump}
            fill="#3f8f3f"
            stroke="#14532d"
            strokeWidth={2.5}
          />
        )),
      )}
      <rect
        x={left}
        y={cy - half + bump * 0.5}
        width={right - left}
        height={(half - bump * 0.5) * 2}
        rx={bump}
        fill="#3f8f3f"
      />
      {/* Lighter leaves inside. */}
      {along.slice(0, -1).map((at) => (
        <circle
          key={`leaf-${String(at)}`}
          cx={left + span * at + span * 0.5}
          cy={cy + (at % 2 === 0 ? -1 : 1) * half * 0.35}
          r={bump * 0.8}
          fill="#5fb35f"
        />
      ))}
      {/* The grapes. */}
      {along.flatMap((at) =>
        [-1, 1].map((side) => (
          <circle
            key={`grape-${String(at)}-${String(side)}`}
            cx={left + span * at + side * span * 0.25}
            cy={cy + side * (at % 3 === 0 ? half * 0.7 : half * 0.15)}
            r={FIELD * 0.03}
            fill={at % 2 === 0 ? "#be185d" : "#7e22ce"}
            stroke="#500724"
            strokeWidth={1}
          />
        )),
      )}
      {/* The stakes of the trellis down the middle. */}
      <line
        x1={left + FIELD * 0.1}
        y1={cy}
        x2={right - FIELD * 0.1}
        y2={cy}
        stroke="#f8fafc"
        strokeWidth={FIELD * 0.035}
        strokeLinecap="round"
        strokeDasharray={`${String(FIELD * 0.18)} ${String(FIELD * 0.14)}`}
      />
    </g>
  );
}

/**
 * A fermentation tank seen a little from above: a steel cylinder with
 * hoops, a round lid on top and a tap at the bottom of its front.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function FermentationTankShape({ x, y, width, height }: Box): ReactElement {
  const cx = x + width / 2;
  const rx = FIELD * 0.3;
  const ry = FIELD * 0.12;
  const top = y + height / 2 - FIELD * 0.24;
  const bottom = y + height / 2 + FIELD * 0.3;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + FIELD * 0.03}
        cy={bottom + FIELD * 0.02}
        rx={rx * 1.05}
        ry={ry}
        fill="#000"
        opacity={0.2}
      />
      {/* The body, its round bottom and the two hoops. */}
      <path
        d={`M ${String(cx - rx)} ${String(top)} L ${String(cx - rx)} ${String(bottom)} A ${String(rx)} ${String(ry)} 0 0 0 ${String(cx + rx)} ${String(bottom)} L ${String(cx + rx)} ${String(top)} Z`}
        fill="#9ca3af"
        stroke="#374151"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect
        x={cx - rx * 0.7}
        y={top + FIELD * 0.04}
        width={rx * 0.25}
        height={bottom - top}
        fill="#e5e7eb"
        opacity={0.5}
      />
      {[0.38, 0.72].map((part) => (
        <path
          key={`hoop-${String(part)}`}
          d={`M ${String(cx - rx)} ${String(top + (bottom - top) * part)} A ${String(rx)} ${String(ry)} 0 0 0 ${String(cx + rx)} ${String(top + (bottom - top) * part)}`}
          fill="none"
          stroke="#4b5563"
          strokeWidth={2.5}
        />
      ))}
      {/* The top and the lid on it. */}
      <ellipse
        cx={cx}
        cy={top}
        rx={rx}
        ry={ry}
        fill="#d1d5db"
        stroke="#374151"
        strokeWidth={3}
      />
      <ellipse
        cx={cx}
        cy={top}
        rx={rx * 0.42}
        ry={ry * 0.45}
        fill="#6b7280"
        stroke="#374151"
        strokeWidth={2}
      />
      {/* The tap. */}
      <rect
        x={cx + rx * 0.2}
        y={bottom - FIELD * 0.08}
        width={FIELD * 0.1}
        height={FIELD * 0.04}
        rx={2}
        fill="#374151"
      />
      <circle
        cx={cx + rx * 0.2 + FIELD * 0.1}
        cy={bottom - FIELD * 0.06}
        r={FIELD * 0.025}
        fill="#b91c1c"
        stroke="#374151"
        strokeWidth={1.5}
      />
    </g>
  );
}

/**
 * A field of the book fair with a novel on it, as the page marks it: a frame
 * round the field in the genre's colour - yellow for crime, red for romance,
 * blue for science fiction - and a small book of that colour lying in its
 * corner.
 *
 * @param box - where the field is and how big
 * @param genre - the genre of the novel
 * @returns the drawing
 */
function NovelShape(box: Box, genre: Genre): ReactElement {
  const corner = GENRE_CORNERS[genre];
  const bx =
    corner === "topLeft"
      ? box.x + FIELD * 0.24
      : box.x + box.width - FIELD * 0.24;
  const by =
    corner === "topLeft"
      ? box.y + FIELD * 0.22
      : box.y + box.height - FIELD * 0.22;
  return (
    <g pointerEvents="none">
      <GenreFrame box={box} genre={genre} />
      <SmallBook cx={bx} cy={by} genre={genre} />
    </g>
  );
}

/**
 * A chair of the book fair with a novel lying on its seat, in a frame of the
 * genre's colour: the pink armchair of the page, seen from above, and on it
 * the small book - yellow for a crime novel, red for a romance.
 *
 * @param box - where the field is and how big
 * @param genre - the genre of the novel on the seat
 * @returns the drawing
 */
function NovelChairShape(box: Box, genre: Genre): ReactElement {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const half = FIELD * 0.27;
  const line = "#9f1239";
  return (
    <g pointerEvents="none">
      <GenreFrame box={box} genre={genre} />
      <rect
        x={cx - half + FIELD * 0.03}
        y={cy - half + FIELD * 0.05}
        width={half * 2}
        height={half * 2}
        rx={FIELD * 0.1}
        fill="#000"
        opacity={0.15}
      />
      {/* The back, the two arms and the seat of the armchair. */}
      <rect
        x={cx - half}
        y={cy - half}
        width={half * 2}
        height={FIELD * 0.17}
        rx={FIELD * 0.08}
        fill="#f9a8b8"
        stroke={line}
        strokeWidth={2.5}
      />
      {[-1, 1].map((side) => (
        <rect
          key={`arm-${String(side)}`}
          x={side < 0 ? cx - half : cx + half - FIELD * 0.11}
          y={cy - half + FIELD * 0.1}
          width={FIELD * 0.11}
          height={half * 2 - FIELD * 0.1}
          rx={FIELD * 0.05}
          fill="#f9a8b8"
          stroke={line}
          strokeWidth={2.5}
        />
      ))}
      <rect
        x={cx - half + FIELD * 0.11}
        y={cy - half + FIELD * 0.15}
        width={half * 2 - FIELD * 0.22}
        height={half * 2 - FIELD * 0.17}
        rx={FIELD * 0.04}
        fill="#fecdd3"
        stroke={line}
        strokeWidth={2}
      />
      <SmallBook cx={cx} cy={cy + FIELD * 0.08} genre={genre} />
    </g>
  );
}

/**
 * The frame the page draws round a field with a novel, in the genre's colour.
 *
 * @param props - the field and the genre
 * @returns the drawing
 */
function GenreFrame({
  box,
  genre,
}: {
  readonly box: Box;
  readonly genre: Genre;
}): ReactElement {
  return (
    <rect
      x={box.x + FIELD * 0.05}
      y={box.y + FIELD * 0.05}
      width={box.width - FIELD * 0.1}
      height={box.height - FIELD * 0.1}
      fill="none"
      stroke={GENRE_COLOURS[genre]}
      strokeWidth={FIELD * 0.06}
      opacity={0.9}
    />
  );
}

/**
 * A small closed book lying a little askew: a cover in the genre's colour,
 * the white edge of its pages and a dark spine.
 *
 * @param props - the middle of the book and its genre
 * @returns the drawing
 */
function SmallBook({
  cx,
  cy,
  genre,
}: {
  readonly cx: number;
  readonly cy: number;
  readonly genre: Genre;
}): ReactElement {
  const w = FIELD * 0.26;
  const h = FIELD * 0.18;
  return (
    <g transform={`rotate(-18 ${String(cx)} ${String(cy)})`}>
      <rect
        x={cx - w / 2 + 2}
        y={cy - h / 2 + 3}
        width={w}
        height={h}
        rx={2}
        fill="#f8fafc"
        stroke="#334155"
        strokeWidth={1.5}
      />
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={2}
        fill={GENRE_COLOURS[genre]}
        stroke="#334155"
        strokeWidth={2}
      />
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={FIELD * 0.04}
        height={h}
        fill="#334155"
        opacity={0.55}
      />
    </g>
  );
}

/**
 * A Dutch windmill seen from above over its block of fields, as the page
 * draws it: an eight-sided wooden gallery round the tower, the cap on top
 * and the four white lattice sails crossing over the whole block.
 *
 * @param box - where the piece is and how big
 * @returns the drawing
 */
function WindmillShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const cx = x + width / 2;
  const cy = y + height / 2;
  const octagon = (r: number): string =>
    points(
      Array.from({ length: 8 }, (_, at) => {
        const angle = (Math.PI / 4) * at + Math.PI / 8;
        return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
      }),
    );
  const sail = size * 0.47;
  const blade = size * 0.11;
  return (
    <g pointerEvents="none">
      <ellipse
        cx={cx + size * 0.03}
        cy={cy + size * 0.05}
        rx={size * 0.32}
        ry={size * 0.3}
        fill="#000"
        opacity={0.2}
      />
      {/* The gallery round the tower, and the tower. */}
      <polygon
        points={octagon(size * 0.3)}
        fill="#d6b48a"
        stroke="#5b3a1e"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <polygon
        points={octagon(size * 0.22)}
        fill="#a16207"
        stroke="#5b3a1e"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {/* The cap. */}
      <circle
        cx={cx}
        cy={cy}
        r={size * 0.14}
        fill="#8b5cf6"
        stroke="#3b0764"
        strokeWidth={2.5}
      />
      {/* The four sails, each a white lattice on its stock. */}
      {[45, 135, 225, 315].map((angle) => (
        <g
          key={`sail-${String(angle)}`}
          transform={`rotate(${String(angle)} ${String(cx)} ${String(cy)})`}
        >
          <rect
            x={cx + size * 0.08}
            y={cy - blade}
            width={sail - size * 0.08}
            height={blade}
            fill="#f8fafc"
            stroke="#334155"
            strokeWidth={2.5}
          />
          {[0.3, 0.5, 0.7].map((part) => (
            <line
              key={`lath-${String(part)}`}
              x1={cx + sail * part + size * 0.04}
              y1={cy - blade}
              x2={cx + sail * part + size * 0.04}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth={2}
            />
          ))}
          <line
            x1={cx}
            y1={cy}
            x2={cx + sail}
            y2={cy}
            stroke="#78350f"
            strokeWidth={size * 0.025}
            strokeLinecap="round"
          />
        </g>
      ))}
      <circle cx={cx} cy={cy} r={size * 0.035} fill="#1f2937" />
    </g>
  );
}

/**
 * A splat of squashed tomato on the ground, as the page draws it: a bright
 * red blot with ragged arms, a darker middle, a few seeds and drops flung
 * round it - not a whole tomato.
 *
 * @param box - where the field is and how big
 * @returns the drawing
 */
function TomatoSplatShape({ x, y, width, height }: Box): ReactElement {
  const size = Math.min(width, height);
  const left = x + (width - size) / 2;
  const top = y + (height - size) / 2;
  const cx = left + size / 2;
  const cy = top + size / 2;
  const arms = 9;
  const corners = Array.from({ length: arms * 2 }, (_, at) => {
    const angle = (Math.PI / arms) * at;
    const reach = at % 2 === 0 ? (at % 4 === 0 ? 0.36 : 0.3) : 0.19;
    return [
      cx + size * reach * Math.cos(angle),
      cy + size * reach * 0.85 * Math.sin(angle),
    ] as const;
  });
  // A smooth blot: from the middle between two corners to the next middle,
  // pulled out towards the tip of an arm or in towards a dent.
  const middle = (at: number): string => {
    const [px, py] = corners[at % corners.length] ?? [cx, cy];
    const [nx, ny] = corners[(at + 1) % corners.length] ?? [cx, cy];
    return `${String((px + nx) / 2)} ${String((py + ny) / 2)}`;
  };
  const blot = `M ${middle(corners.length - 1)} ${corners
    .map(([px, py], at) => `Q ${String(px)} ${String(py)} ${middle(at)}`)
    .join(" ")} Z`;
  return (
    <g pointerEvents="none">
      <path
        d={blot}
        fill="#dc2626"
        stroke="#7f1d1d"
        strokeWidth={size * 0.02}
        strokeLinejoin="round"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={size * 0.15}
        ry={size * 0.11}
        fill="#b91c1c"
      />
      <ellipse
        cx={cx - size * 0.08}
        cy={cy - size * 0.07}
        rx={size * 0.05}
        ry={size * 0.025}
        fill="#fca5a5"
        opacity={0.8}
      />
      {[
        [-0.05, 0.02],
        [0.04, -0.02],
        [0.07, 0.05],
        [-0.01, 0.07],
      ].map(([px = 0, py = 0]) => (
        <ellipse
          key={`seed-${String(px)}-${String(py)}`}
          cx={cx + size * px}
          cy={cy + size * py}
          rx={size * 0.018}
          ry={size * 0.011}
          fill="#fde68a"
        />
      ))}
      {TOMATO_DROPS.map(([px, py, part]) => (
        <circle
          key={`drop-${String(px)}-${String(py)}`}
          cx={left + size * px}
          cy={top + size * py}
          r={size * part}
          fill="#dc2626"
          stroke="#7f1d1d"
          strokeWidth={size * 0.012}
        />
      ))}
    </g>
  );
}
/* eslint-enable @typescript-eslint/no-magic-numbers */
