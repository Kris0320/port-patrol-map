import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import { respond } from './mock-ai'
import { HANDS_OFF_MS, aboveKeyboard, mayMove, nextLevel, settle, sheetHeights } from './sheet'
import { initialState, reducer } from './store'

test('a drag stops at the closest height, and a flick goes on to the next one', () => {
  const h = sheetHeights(800, 60)
  assert.deepEqual(h, { peek: 60, half: 480, full: 720 })
  assert.equal(settle(90, 0, h), 'peek')
  assert.equal(settle(450, 0, h), 'half')
  assert.equal(settle(500, 1.5, h), 'full')
  assert.equal(settle(400, -1.5, h), 'peek')
})

test('on a short screen the middle height leaves the map enough room', () => {
  assert.equal(sheetHeights(660, 120).half, 352)
})

test('the handle steps through every height', () => {
  assert.deepEqual([nextLevel.half, nextLevel.full, nextLevel.peek], ['full', 'peek', 'half'])
})

test('the sheet stays above the keyboard, also when iOS has scrolled the page', () => {
  assert.deepEqual(aboveKeyboard(714, 377, 0), { open: true, bottom: 337 })
  assert.deepEqual(aboveKeyboard(714, 377, 337), { open: true, bottom: 0 })
  assert.deepEqual(aboveKeyboard(714, 700, 0), { open: false, bottom: 0 })
})

test('a height set by the user is left alone for a moment, except when a device is lost', () => {
  assert.equal(mayMove(1000, 500), false)
  assert.equal(mayMove(1000, 500, true), true)
  assert.equal(mayMove(500 + HANDS_OFF_MS + 1, 500), true)
})

test('only a tap on an object counts as a tap, not an answer that highlights it', () => {
  const s = reducer(initialState, { type: 'focus', target: { kind: 'device', id: 'B' } })
  assert.equal(s.focus!.tap, true)
  const asked = reducer(reducer(initialState, { type: 'userSent', text: SAMPLE_REQUEST }), { type: 'aiReplied', reply: respond(SAMPLE_REQUEST, [], initialState, 0) })
  const why = reducer(asked, { type: 'aiReplied', reply: respond('为什么不能派设备B？', [], asked, 0) })
  assert.equal(why.focus!.tap, false)
})
