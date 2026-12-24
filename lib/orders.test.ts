import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import type { AIReply, AppState } from '@/types/schema'
import { respond } from './mock-ai'
import { initialState, reducer } from './store'

/** Thursday 24 December 2026, 15:00 */
const NOW = new Date(2026, 11, 24, 15, 0).getTime()
const words = (r: AIReply) => r.segments.map((x) => (typeof x === 'string' ? x : x.kind === 'device' ? `设备${x.id}` : 'A区')).join('')
const say = (s: AppState, text: string) => reducer(reducer(s, { type: 'userSent', text }), { type: 'aiReplied', reply: respond(text, [], s, NOW) })
const fly = (s: AppState, until: (s: AppState) => boolean, now = NOW) => {
  for (let i = 0; i < 3000 && !until(s); i++) s = reducer(s, { type: 'tick', dt: 0.05, now: now + i * 50 })
  assert.ok(until(s))
  return s
}
const phase = (p: AppState['execution']['phase']) => (s: AppState) => s.execution.phase === p
const launch = (s: AppState) => reducer(reducer(s, { type: 'confirm', now: NOW }), { type: 'dispatched' })

const ready = say(say(initialState, SAMPLE_REQUEST), '立即')
const flying = launch(ready)
const inspecting = fly(flying, phase('inspecting'))
const completed = fly(flying, phase('completed'))
const offline = { ...ready, scenario: 'offline' as const }
const lost = fly(launch(offline), phase('link_lost'))
const ended = reducer(lost, { type: 'endTask' })
const scheduled = reducer(say(say(initialState, SAMPLE_REQUEST), '明天10点'), { type: 'confirm', now: NOW })

const same = (before: AppState, text: string) => {
  const after = say(before, text)
  assert.deepEqual([after.execution, after.draft, after.devices], [before.execution, before.draft, before.devices], text)
}
const reply = (s: AppState, text: string) => {
  const r = respond(text, [], s, NOW)
  assert.equal(r.suggestion, undefined, text)
  assert.doesNotMatch(words(r), /这个演示只处理巡检安排/, text)
  return words(r)
}

const ORDERS = ['停下', '暂停', '返航', '别飞了', '停下！', '马上停下', '立即返航', '让它回来', '能不能暂停', '可以返航吗', '不飞了', '降落', '停一停']

test('an order to stop or return in flight says that nothing was sent', () => {
  for (const s of [flying, inspecting])
    for (const text of ORDERS) {
      assert.equal(reply(s, text), '这个演示不支持飞行中暂停、返航或取消，指令没有发出。设备A 会继续飞完当前航线。', text)
      same(s, text)
    }
  const withB = launch(say(say(initialState, '用电量超过30%的设备巡检A区，立即'), '换成B'))
  assert.match(reply(withB, '停下'), /设备B 会继续飞完当前航线。$/)
})

test('an order to a lost device says that it cannot be reached', () => {
  for (const text of ORDERS) {
    assert.equal(reply(lost, text), '设备A 已离线，指令发不出去。可以尝试重连，或结束任务并记录断点。', text)
    same(lost, text)
  }
  assert.match(reply(ended, '返航'), /^设备A 已离线，指令发不出去。任务已结束/)
  assert.match(reply(reducer(lost, { type: 'reconnect' }), '停下'), /正在重连，指令没有发出/)
})

test('asking a finished device to return says that it stays where it is', () => {
  for (const text of ['返航', '让它返航', '飞回来吧']) assert.equal(reply(completed, text), '这个演示不支持返航，指令没有发出。设备A 仍停在最后一个位置。', text)
  assert.match(reply(completed, '停下'), /^巡检已经完成，设备A 停在最后一个位置/)
})

test('questions about stopping are not orders', () => {
  const order = /指令(没有发出|发不出去)/
  for (const s of [flying, inspecting, lost, completed])
    for (const text of ['停在哪里', '为什么停了', '返航电量够不够']) {
      assert.doesNotMatch(reply(s, text), order, text)
      same(s, text)
    }
  assert.match(reply(inspecting, '停在哪里'), /^设备A 没有停/)
  assert.match(reply(lost, '停在哪里'), /最后位置在航点 5 和航点 6 之间/)
  assert.match(reply(lost, '为什么停了'), /^设备A 在 15:00 离线/)
  assert.match(reply(completed, '停在哪里'), /停在最后一个位置/)
  assert.match(reply(lost, '返航电量够不够'), /没有估算/)
  assert.doesNotMatch(reply(flying, '不要停'), order)
})

test('before take-off, orders do not pretend that a device is flying', () => {
  for (const text of ['停下', '返航']) {
    assert.match(reply(ready, text), /任务还没下发/)
    assert.match(reply(scheduled, text), /^设备A 还没起飞/)
    same(ready, text)
    same(scheduled, text)
  }
})

test('after skipping ahead, records count from the start time', () => {
  const start = NOW + 10 * 60_000
  let s = say(say({ ...initialState, scenario: 'offline' }, SAMPLE_REQUEST), '10分钟后')
  s = reducer(s, { type: 'confirm', now: NOW })
  s = reducer(reducer(s, { type: 'start', now: NOW + 3000 }), { type: 'dispatched' })
  s = fly(s, phase('link_lost'), NOW + 5000)
  assert.ok(s.execution.breakpoint!.at >= start)
  assert.ok(s.execution.breakpoint!.at < start + 3 * 60_000)
  const m = s.messages[s.messages.length - 1]
  assert.match(m.role === 'ai' ? words(m.reply) : '', /^设备A 在 15:1[0-3] 离线/)
  assert.equal(reducer(s, { type: 'reset' }).ahead, 0)
})

test('a start time that arrives by itself does not move the clock', () => {
  let s = reducer(say(say(initialState, SAMPLE_REQUEST), '10分钟后'), { type: 'confirm', now: NOW })
  s = reducer(s, { type: 'start', now: NOW + 10 * 60_000 + 400 })
  assert.equal(s.ahead, 0)
})

test('a confirmed task that has not started can be cancelled in words', () => {
  const button = reducer(scheduled, { type: 'cancelTask' })
  const last = (s: AppState) => { const m = s.messages[s.messages.length - 1]; return m.role === 'ai' && m.event }
  for (const text of ['取消任务', '算了，明天不飞了', '取消', '取消明天10点的任务', '别飞了', '不去了']) {
    const s = say(scheduled, text)
    assert.deepEqual([s.draft, s.analysis, s.execution, s.pending], [button.draft, button.analysis, button.execution, false], text)
    assert.deepEqual(last(s), last(button), text)
    assert.equal(s.messages.length, scheduled.messages.length + 2, text) // what the user said, and the record
  }
})

test('changing or keeping the task does not cancel it', () => {
  for (const text of ['算了，改成明天10点', '先不要取消', '别取消', '不取消', '取消，改成后天10点', '怎么取消', '取消了吗', '能取消吗', '算了']) {
    same(scheduled, text)
    assert.ok(say(ready, text).draft, text)
  }
  assert.match(reply(scheduled, '算了，改成明天10点'), /请先取消它，再重新安排/)
  assert.match(reply(scheduled, '先不要取消'), /没有取消/)
  assert.notEqual(say(ready, '算了，改成明天10点').draft!.startTime!.type, 'now')
  assert.equal(say(ready, '取消任务').draft, null)
})
