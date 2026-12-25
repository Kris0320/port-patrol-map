import assert from 'node:assert/strict'
import test from 'node:test'
import { LABEL_GAP, covered, flyingLabel, placeCard, placeLabel, type Obstacles, type Rect } from './placement'

const zone = [{ x: 500, y: 100 }, { x: 800, y: 100 }, { x: 800, y: 300 }, { x: 500, y: 300 }]
const none: Obstacles = { route: [], waypoints: [], zone, others: [] }
const free = { x: 16, y: 80, w: 900, h: 700 }
const card = { w: 240, h: 200 }
const marker = (x: number, y: number) => ({ x: x - 60, y: y - 26, w: 120, h: 80 })

test('the card goes left of the object first', () => {
  const p = placeCard(marker(400, 200), card, free, none)
  assert.equal(p.x + card.w < 340, true)
})

test('the card goes below when there is no room on the left', () => {
  const m = marker(120, 400)
  assert.equal(placeCard(m, card, free, none).y >= m.y + m.h, true)
})

test('the card moves away from a route on its left', () => {
  const o = { ...none, route: [{ x: 60, y: 200 }, { x: 300, y: 200 }], waypoints: [{ x: 200, y: 200 }] }
  const p = placeCard(marker(400, 200), card, free, o)
  assert.equal(covered({ ...p, ...card }, o), 0)
})

test('a device inside the zone gets a card outside the zone', () => {
  const p = placeCard(marker(650, 200), card, free, none)
  assert.equal(covered({ ...p, ...card }, none), 0)
})

test('with no clear spot the card covers as little as possible and stays in view', () => {
  const tight = { x: 0, y: 0, w: 320, h: 240 }
  const o = { ...none, zone: [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 240 }, { x: 0, y: 240 }] }
  const p = placeCard({ x: 0, y: 100, w: 20, h: 20 }, card, tight, o)
  assert.equal(p.x, 80)
  assert.equal(p.y >= 0 && p.y + card.h <= 240, true)
})

test('hiding another device label is better than covering the route', () => {
  const o = { ...none, route: [{ x: 240, y: 500 }, { x: 240, y: 90 }], others: [marker(400, 400)] }
  const p = placeCard(marker(400, 200), card, { ...free, w: 484 }, o)
  assert.equal(covered({ ...p, ...card }, o), 0)
})

const tag = { w: 118, h: 26 }
const dot = (x: number, y: number, r = 12): Rect => ({ x: x - r, y: y - r, w: 2 * r, h: 2 * r })
const touches = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

test('a label sits centred below its device when nothing is in the way', () => {
  assert.deepEqual(placeLabel({ x: 400, y: 300 }, tag, free, []), { x: 341, y: 300 + LABEL_GAP, ...tag })
})

test('a label slides sideways off a waypoint number and stays below', () => {
  const number = dot(370, 335)
  const r = placeLabel({ x: 400, y: 300 }, tag, free, [number])
  assert.equal(touches(r, number), false)
  assert.equal(r.y, 300 + LABEL_GAP)
})

test('a label stays in view next to an edge', () => {
  const r = placeLabel({ x: free.x + 20, y: 300 }, tag, free, [])
  assert.equal(r.x >= free.x, true)
  const low = placeLabel({ x: 400, y: free.y + free.h - 20 }, tag, free, [])
  assert.equal(low.y + low.h <= free.y + free.h, true)
})

test('on a small map with numbers close together, a label clears all of them wherever on the route the device stopped', () => {
  const rows = [0, 1, 2, 3, 4]
  const numbers = rows.flatMap((i) => [dot(200, 300 + i * 18, 9), dot(290, 300 + i * 18, 9)])
  for (const i of rows)
    for (let x = 200; x <= 290; x += 3) {
      const r = placeLabel({ x, y: 300 + i * 18 }, tag, { x: 8, y: 86, w: 374, h: 560 }, numbers)
      assert.equal(numbers.some((n) => touches(r, n)), false, `row ${i}, x ${x}`)
    }
})

test('in flight the label stays centred below the device, whatever is there', () => {
  for (let x = 200; x <= 700; x += 7) assert.deepEqual(flyingLabel({ x, y: 300 }, tag, free), { x: x - tag.w / 2, y: 300 + LABEL_GAP, ...tag })
})

test('near an edge a flying label moves by no more than the device does, and never leaves it', () => {
  let last = flyingLabel({ x: 200, y: 300 }, tag, free)
  for (let x = 199; x >= free.x; x--) {
    const r = flyingLabel({ x, y: 300 }, tag, free)
    assert.ok(Math.abs(r.x - last.x) <= 1 && r.x >= free.x && r.x <= x && r.x + r.w >= x)
    last = r
  }
  assert.equal(flyingLabel({ x: 400, y: free.y + free.h - 20 }, tag, free).y + tag.h < free.y + free.h - 20, true)
})
