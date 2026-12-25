import type { Point } from '@/types/schema'

export type Rect = { x: number; y: number; w: number; h: number }
export type Obstacles = { route: Point[]; waypoints: Point[]; zone: Point[]; /** Nice to avoid, but less important: other devices and map buttons. */ others: Rect[] }

const GAP = 14
const STEP = 6
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const inside = (p: Point, r: Rect, pad = 0) => p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad

function inPolygon(p: Point, poly: Point[]) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** Roughly how many pixels of zone and route a card at `r` would cover. 0 means none. */
export function covered(r: Rect, o: Obstacles) {
  let sum = 0
  for (let x = r.x; x <= r.x + r.w; x += STEP)
    for (let y = r.y; y <= r.y + r.h; y += STEP) if (inPolygon({ x, y }, o.zone)) sum += STEP * STEP
  o.route.slice(1).forEach((b, i) => {
    const a = o.route[i]
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP))
    for (let k = 0; k <= n; k++) if (inside({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, r, 2)) sum += STEP * 20
  })
  for (const w of o.waypoints) if (inside(w, r, 12)) sum += 900
  return sum
}

/**
 * Where the detail card goes: left of the object, then below it, then the other sides.
 * Spots beside the zone are for a device inside it, when nothing next to the device is clear.
 * The zone and the route come first; among spots that keep them clear, the one that hides
 * least of the other devices wins. With no clear spot at all, the one that covers least.
 */
export function placeCard(anchor: Rect, card: { w: number; h: number }, free: Rect, o: Obstacles): Point {
  const beside = (a: Rect) => {
    const xs = [a.x + a.w / 2 - card.w / 2, a.x, a.x + a.w - card.w]
    const ys = [a.y - 40, a.y + a.h / 2 - card.h / 2, a.y + a.h - card.h]
    return [
      ...ys.map((y) => ({ x: a.x - GAP - card.w, y })),
      ...xs.map((x) => ({ x, y: a.y + a.h + GAP })),
      ...ys.map((y) => ({ x: a.x + a.w + GAP, y })),
      ...xs.map((x) => ({ x, y: a.y - GAP - card.h })),
    ]
  }
  const zx = o.zone.map((p) => p.x)
  const zy = o.zone.map((p) => p.y)
  const zone = { x: Math.min(...zx), y: Math.min(...zy), w: Math.max(...zx) - Math.min(...zx), h: Math.max(...zy) - Math.min(...zy) }
  let best: Point | null = null
  let least = Infinity
  for (const group of [beside(anchor), beside(zone)]) {
    let clear: Point | null = null
    let hidden = Infinity
    for (const c of group) {
      // Pushed back into view; if that puts it on top of its own object, the cost says so.
      const p = { x: clamp(c.x, free.x, free.x + free.w - card.w), y: clamp(c.y, free.y, free.y + free.h - card.h) }
      const r = { ...p, ...card }
      const cost = covered(r, o) + overlap(r, anchor) * 3
      if (cost < least) { least = cost; best = p }
      if (cost > 0) continue
      const others = o.others.reduce((sum, b) => sum + overlap(r, b), 0)
      if (others < hidden) { hidden = others; clear = p }
    }
    if (clear) return clear
  }
  return best!
}

/** Half the device circle plus the gap to its label. */
export const LABEL_GAP = 25
const FAR = 100

/**
 * Where a device label goes: centred below its circle, moved sideways only as far as needed to stay
 * in view and off everything in `blocks` (waypoint numbers, other labels, other devices). If below
 * has no room it goes above, then beside the circle, then further below or above: on a small map the
 * numbers are too close together for a label between them. With no clear spot, the one that covers least.
 */
export function placeLabel(at: Point, size: { w: number; h: number }, free: Rect, blocks: Rect[]): Rect {
  const { w, h } = size
  const cost = (r: Rect) => blocks.reduce((sum, b) => sum + overlap(r, b), 0) + w * h - overlap(r, free)
  let best: Rect | null = null
  let least = Infinity
  const clear = (x: number, y: number) => {
    const r = { x, y, w, h }
    const c = cost(r)
    if (c < least - 0.5) { least = c; best = r }
    return c < 0.5
  }
  const reach = w / 2 + 16
  const row = (y: number) => {
    for (let d = 0; d <= reach; d++) if (clear(at.x - w / 2 + d, y) || clear(at.x - w / 2 - d, y)) return true
    return false
  }
  if (row(at.y + LABEL_GAP) || row(at.y - LABEL_GAP - h)) return best!
  for (const x of [at.x + LABEL_GAP + 3, at.x - LABEL_GAP - 3 - w])
    for (let d = 0; d <= h; d++) if (clear(x, at.y - h / 2 + d) || clear(x, at.y - h / 2 - d)) return best!
  for (let d = 4; d <= FAR; d += 4) if (row(at.y + LABEL_GAP + d) || row(at.y - LABEL_GAP - h - d)) return best!
  return best!
}

/**
 * The label of a device in flight: always centred right below its circle, whatever it covers, so it
 * moves with the device and never hops around it. Near the edge of the free area it slides inwards,
 * and where there is no room below it goes above.
 */
export function flyingLabel(at: Point, { w, h }: { w: number; h: number }, free: Rect): Rect {
  const x = clamp(clamp(at.x - w / 2, free.x, free.x + free.w - w), at.x - w, at.x)
  const below = at.y + LABEL_GAP
  const above = at.y - LABEL_GAP - h
  return { x, y: below + h > free.y + free.h && above >= free.y ? above : below, w, h }
}
