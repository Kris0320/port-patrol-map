import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import type { AppState, EntityRef } from '@/types/schema'
import { parseTime, respond } from './mock-ai'
import { currentRoute, mapTag, preflight } from './rules'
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

test('the map says which device the task uses, and viewing another one does not change it', () => {
  let s = say(say(initialState, SAMPLE_REQUEST), '现在')
  const tag = (id: string) => mapTag(s, s.devices.find((d) => d.id === id)!)?.text
  assert.equal(tag('A'), '本次任务 · 符合条件')
  s = reducer(s, { type: 'focus', target: { kind: 'device', id: 'B' } })
  assert.equal(s.draft!.deviceId, 'A')
  assert.equal(tag('B'), '低于 50%')
  s = reducer(s, { type: 'patchDraft', patch: { deviceId: 'B' } })
  assert.equal(tag('B'), '本次任务 · 不能执行：低于 50%')
  assert.equal(tag('A'), '符合条件')
})

test('the confirmation repeats the edited task, not the earlier chat', () => {
  let s = say(say(initialState, SAMPLE_REQUEST), '10分钟后')
  s = reducer(s, { type: 'patchDraft', patch: { startTime: { type: 'at', ts: NOW + 60 * 60_000 }, mode: 'perimeter' } })
  s = reducer(s, { type: 'confirm', now: NOW })
  const last = s.messages[s.messages.length - 1]
  assert.ok(last.role === 'ai')
  const text = last.reply.segments.filter((x) => typeof x === 'string').join('')
  assert.match(text, /今天 16:00 开始，沿边环绕巡检.*不含返程/)
})
