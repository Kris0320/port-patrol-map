import type { Point } from '@/types/schema'

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const pathLength = (pts: Point[]) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i], p), 0)

export function centroid(pts: Point[]): Point {
  return {
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  }
}

/** Shortest distance from a point outside a polygon to its border. */
export function distToPolygon(p: Point, poly: Point[]) {
  return Math.min(
    ...poly.map((a, i) => {
      const b = poly[(i + 1) % poly.length]
      const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2))
      return dist(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })
    }),
  )
}
