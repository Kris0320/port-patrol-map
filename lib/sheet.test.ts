import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import { respond } from './mock-ai'
import { HANDS_OFF_MS, mayMove, settle, sheetHeights } from './sheet'
import { initialState, reducer } from './store'

test('a drag stops at the closest height, and a flick goes on to the next one', () => {
  const h = sheetHeights(800, 60)
  assert.deepEqual(h, { peek: 60, half: 400, full: 720 })
  assert.equal(settle(90, 0, h), 'peek')
  assert.equal(settle(380, 0, h), 'half')
  assert.equal(settle(430, 1.5, h), 'full')
  assert.equal(settle(370, -1.5, h), 'peek')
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
