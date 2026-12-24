import assert from 'node:assert/strict'
import test from 'node:test'
import { covered, placeCard, type Obstacles } from './placement'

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
