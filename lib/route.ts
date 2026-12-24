import type { PatrolMode, Point, Route, Zone } from '@/types/schema'
import { centroid, dist, pathLength } from './geo'

const LANES = 5
const MARGIN = 28
export const SPEED = 8 // simulated cruise speed, m/s

function zigzag(poly: Point[], from: Point): Point[] {
  const ys = poly.map((p) => p.y)
  const top = Math.min(...ys) + MARGIN
  const bottom = Math.max(...ys) - MARGIN
  const lanes = Array.from({ length: LANES }, (_, i) => {
    const y = top + ((bottom - top) * i) / (LANES - 1)
    const xs: number[] = []
    poly.forEach((a, j) => {
      const b = poly[(j + 1) % poly.length]
      if (a.y <= y !== b.y <= y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x))
    })
    return { left: { x: Math.min(...xs) + MARGIN, y }, right: { x: Math.max(...xs) - MARGIN, y } }
  })
  // Enter at whichever corner is closest to the device.
  const build = (flipY: boolean, flipX: boolean) =>
    (flipY ? [...lanes].reverse() : lanes).flatMap((l, i) => ((i % 2 === 1) !== flipX ? [l.right, l.left] : [l.left, l.right]))
  return [build(false, false), build(false, true), build(true, false), build(true, true)].sort(
    (a, b) => dist(from, a[0]) - dist(from, b[0]),
  )[0]
}

function perimeter(poly: Point[], from: Point): Point[] {
  const c = centroid(poly)
  const inner = poly.map((p) => {
    const k = 1 - (MARGIN * 1.4) / dist(p, c)
    return { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }
  })
  const start = inner.reduce((best, p, i) => (dist(from, p) < dist(from, inner[best]) ? i : best), 0)
  return [...inner.slice(start), ...inner.slice(0, start)]
}

export function generateRoute(zone: Zone, mode: PatrolMode, from: Point): Route {
  const waypoints = mode === 'zigzag' ? zigzag(zone.polygon, from) : perimeter(zone.polygon, from)
  const path = [from, ...waypoints, ...(mode === 'perimeter' ? [waypoints[0]] : [])]
  const lengthM = pathLength(path)
  return { waypoints, path, transitM: dist(from, waypoints[0]), lengthM, etaSec: lengthM / SPEED }
}
