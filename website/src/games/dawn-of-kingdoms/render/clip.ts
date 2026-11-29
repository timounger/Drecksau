/**
 * Clipping a polygon to the map square, for the camera frame on the
 * minimap.
 *
 * @module
 */

/** A point in tiles. */
export type Point = { readonly x: number; readonly y: number };

/**
 * Clips a polygon to the square from 0 to n (Sutherland-Hodgman).
 *
 * @param polygon - the corners in order
 * @param n - edge of the square
 * @returns the clipped corners, empty when nothing lies inside
 */
export function clipToSquare(polygon: readonly Point[], n: number): Point[] {
  const edges: readonly ((p: Point) => number)[] = [
    (p) => p.x,
    (p) => n - p.x,
    (p) => p.y,
    (p) => n - p.y,
  ];
  let points: Point[] = [...polygon];
  for (const inside of edges) {
    const next: Point[] = [];
    points.forEach((current, index) => {
      const previous = points[(index + points.length - 1) % points.length];
      const a = inside(previous);
      const b = inside(current);
      if (b >= 0) {
        if (a < 0) {
          next.push(cross(previous, current, a, b));
        }
        next.push(current);
      } else if (a >= 0) {
        next.push(cross(previous, current, a, b));
      }
    });
    points = next;
  }
  return points;
}

/**
 * Where a segment crosses an edge.
 *
 * @param p - one end
 * @param q - the other end
 * @param a - signed distance of p from the edge
 * @param b - signed distance of q from the edge
 * @returns the crossing point
 */
function cross(p: Point, q: Point, a: number, b: number): Point {
  const t = a / (a - b);
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
}
