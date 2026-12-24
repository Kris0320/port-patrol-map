import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import type { AppState, EntityRef } from '@/types/schema'
import { parseTime, respond } from './mock-ai'
import { currentRoute, preflight } from './rules'
import { initialState, reducer } from './store'

const NOW = new Date(2026, 11, 24, 15, 0).getTime()
const say = (s: AppState, text: string, context: EntityRef[] = []) =>
  reducer(reducer(s, { type: 'userSent', text }), { type: 'aiReplied', reply: respond(text, context, s, NOW) })

test('sample request picks only device A and asks for a time', () => {
  const s = say(initialState, SAMPLE_REQUEST)
  assert.deepEqual(s.analysis!.verdicts.map((v) => v.eligible), [true, false, false])
  assert.equal(s.draft!.startTime, null)
  assert.equal(currentRoute(s), null)
  assert.equal(reducer(s, { type: 'confirm', now: NOW }).execution.phase, 'idle')
})

test('changing the mode changes the route', () => {
  let s = say(say(initialState, SAMPLE_REQUEST), '10分钟后')
  const a = currentRoute(s)!
  assert.equal(a.waypoints.length, 10)
  s = reducer(s, { type: 'patchDraft', patch: { mode: 'perimeter' } })
  assert.equal(currentRoute(s)!.waypoints.length, 5)
  assert.ok(currentRoute(s)!.lengthM < a.lengthM)
})

test('devices B and C are blocked even if confirm is forced', () => {
  const s = say(say(initialState, SAMPLE_REQUEST), '现在')
  for (const deviceId of ['B', 'C'] as const) {
    const t = reducer(s, { type: 'patchDraft', patch: { deviceId } })
    assert.equal(preflight(t, NOW).length, 1)
    assert.equal(currentRoute(t), null)
    assert.equal(reducer(t, { type: 'confirm', now: NOW }).execution.phase, 'idle')
  }
  assert.equal(reducer(s, { type: 'confirm', now: NOW }).execution.phase, 'scheduled')
})

test('an expired start time blocks confirm', () => {
  const s = say(say(initialState, SAMPLE_REQUEST), '10分钟后')
  assert.equal(preflight(s, NOW + 11 * 60_000)[0].code, 'time_passed')
})

test('typing "confirm" does not dispatch', () => {
  const s = say(say(initialState, SAMPLE_REQUEST), '现在')
  assert.equal(say(s, '确认').execution.phase, 'idle')
})

test('the condition comes from the sentence', () => {
  const s = say(initialState, '把在线且电量超过30%的设备安排去巡检A区')
  assert.deepEqual(s.analysis!.verdicts.map((v) => v.eligible), [true, true, false])
  assert.equal(say(initialState, '把电量超过90%的设备安排去巡检A区').draft, null)
})

test('map context resolves "this device"', () => {
  const s = say(initialState, SAMPLE_REQUEST)
  const r = respond('为什么不能派这台？', [{ kind: 'device', id: 'B' }], s, NOW)
  assert.match(r.segments.join(''), /35%，低于你要求的 50%/)
})

test('time parsing', () => {
  const at = (t: string) => {
    const r = parseTime(t, NOW)
    return r?.type === 'at' ? new Date(r.ts).toString().slice(8, 21) : r?.type
  }
  assert.equal(at('现在开始'), 'now')
  assert.equal(at('下午4点半'), '24 2026 16:30')
  assert.equal(at('改到 09:00'), '25 2026 09:00')
  assert.equal(at('设备B'), undefined)
})
