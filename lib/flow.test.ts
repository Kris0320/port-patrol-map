import assert from 'node:assert/strict'
import test from 'node:test'
import { PROMPTS, SAMPLE_REQUEST } from '@/data/seed'
import type { AIReply, AppState, EntityRef } from '@/types/schema'
import { respond } from './mock-ai'
import { batteryLow, connectionOf, currentRoute, emphasised, fleetSummary, mapTag, preflight } from './rules'
import { initialState, reducer } from './store'
import { readTime } from './time'

const NOW = new Date(2026, 11, 24, 15, 0).getTime()
const names = (r: AIReply) => r.segments.map((x) => (typeof x === 'string' ? x : x.kind === 'device' ? `设备${x.id}` : 'A区')).join('')
const say = (s: AppState, text: string, context: EntityRef[] = []) =>
  reducer(reducer(s, { type: 'userSent', text, context }), { type: 'aiReplied', reply: respond(text, context, s, NOW) })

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
  assert.equal(reducer(s, { type: 'confirm', now: NOW }).execution.phase, 'dispatching')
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

test('ready-made prompts drop the attached objects and clear their tags', () => {
  const s = reducer(initialState, { type: 'addContext', target: { kind: 'device', id: 'C' } })
  const sent = reducer(s, { type: 'userSent', text: SAMPLE_REQUEST })
  assert.deepEqual(sent.context, [])
  const m = sent.messages[0]
  assert.deepEqual(m.role === 'user' && m.context, [])
})

test('map context resolves "this device"', () => {
  const s = say(initialState, SAMPLE_REQUEST)
  const r = respond('为什么不能派这台？', [{ kind: 'device', id: 'B' }], s, NOW)
  assert.match(r.segments.join(''), /35%，低于你要求的 50%/)
})

test('a bare "why" continues with the device discussed last', () => {
  const screened = say(initialState, SAMPLE_REQUEST)
  const asked = say(screened, '为什么不能派设备B？')
  for (const text of ['为什么', '原因呢'])
    assert.match(names(respond(text, [], asked, NOW)), /^设备B 不能派：.*35%，低于你要求的 50%/)
  // Still device B after another "why", and after a question the assistant did not understand.
  assert.match(names(respond('为什么？', [], say(say(asked, '为什么'), '今天天气怎么样'), NOW)), /^设备B/)
})

test('a bare "why" with no device in the chat uses the task card', () => {
  const s = { ...say(initialState, SAMPLE_REQUEST), messages: [] }
  assert.match(names(respond('为什么', [], reducer(s, { type: 'patchDraft', patch: { deviceId: 'C' } }), NOW)), /^设备C 不能派/)
  assert.equal(respond('为什么', [], initialState, NOW).effects, undefined)
})

test('a bare "why" follows the last device switch in the task card', () => {
  const asked = say(say(say(initialState, SAMPLE_REQUEST), '立即'), '为什么不能派设备B？')
  const switched = reducer(asked, { type: 'patchDraft', patch: { deviceId: 'C' } })
  assert.match(names(respond('为什么', [], switched, NOW)), /^设备C 不能派：离线/)
  // Asking about device B again makes B the latest one.
  assert.match(names(respond('为什么', [], say(switched, '为什么不能派设备B？'), NOW)), /^设备B 不能派/)
  // Changing something else in the card does not change the subject.
  assert.match(names(respond('为什么', [], reducer(asked, { type: 'patchDraft', patch: { mode: 'perimeter' } }), NOW)), /^设备B/)
})

test('an unclear question never offers a new screening while a task is waiting', () => {
  const s = say(say(initialState, SAMPLE_REQUEST), '立即')
  for (const text of ['今天天气怎么样', '安排一下']) {
    const after = say(s, text)
    const last = after.messages[after.messages.length - 1]
    assert.equal(last.role === 'ai' && last.reply.suggestion, undefined)
    assert.deepEqual(after.draft, s.draft)
  }
  assert.equal(respond('今天天气怎么样', [], initialState, NOW).suggestion, SAMPLE_REQUEST)
})

test('several attached objects keep a fixed order and are answered one by one', () => {
  const question = '它们现在是什么状态？'
  const attach = (targets: EntityRef[]) => targets.reduce((s, target) => reducer(s, { type: 'addContext', target }), initialState)
  const C: EntityRef = { kind: 'device', id: 'C' }, A: EntityRef = { kind: 'device', id: 'A' }, B: EntityRef = { kind: 'device', id: 'B' }
  const zone: EntityRef = { kind: 'zone', id: 'zoneA' }

  const three = attach([C, A, B])
  assert.deepEqual(three.context, [A, B, C])
  const lines = names(respond(question, three.context, three, NOW)).split('\n')
  assert.equal(lines.length, 3)
  assert.match(lines[0], /^设备A 在线，电量 80%/)
  assert.match(lines[1], /^设备B 在线，电量 35%/)
  assert.match(lines[2], /^设备C 离线，电量最后上报 90%/)

  const all = attach([zone, C, B, A])
  assert.deepEqual(all.context, [A, B, C, zone])
  const four = names(respond(question, all.context, all, NOW)).split('\n')
  assert.deepEqual(four.slice(0, 3), lines)
  assert.match(four[3], /^A区 在集装箱堆场/)

  // A task that is waiting must not change the answer, or be changed by it.
  const waiting = say(initialState, SAMPLE_REQUEST)
  const r = respond(question, all.context, waiting, NOW)
  assert.equal(names(r).split('\n').length, 4)
  assert.equal(r.effects?.patchDraft, undefined)
})

test('time parsing', () => {
  const at = (t: string) => {
    const r = readTime(t, NOW)
    const start = r && 'start' in r ? r.start : undefined
    return start?.type === 'at' ? new Date(start.ts).toString().slice(8, 21) : start?.type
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
  assert.match(text, /今天 16:00 开始，沿边环绕，.*不含返程/)
})

const execute = (s: AppState) => {
  s = reducer(reducer(s, { type: 'confirm', now: NOW }), { type: 'dispatched' })
  for (let i = 0; i < 2000 && ['transit', 'inspecting'].includes(s.execution.phase); i++) s = reducer(s, { type: 'tick', dt: 0.05, now: NOW })
  return s
}
const lastText = (s: AppState) => {
  const m = s.messages[s.messages.length - 1]
  return m.role === 'ai' ? m.reply.segments.filter((x) => typeof x === 'string').join('') : m.text
}
const A = (s: AppState) => s.devices[0]

test('normal run finishes at the last waypoint and uses battery', () => {
  const s = execute(say(say(initialState, SAMPLE_REQUEST), '现在'))
  assert.equal(s.execution.phase, 'completed')
  assert.ok(A(s).battery < 80 && A(s).battery > 50)
  const end = s.execution.route!.path[s.execution.route!.path.length - 1]
  assert.ok(Math.hypot(A(s).position.x - end.x, A(s).position.y - end.y) < 0.01)
  // A new request replaces the finished task.
  const t = say(s, SAMPLE_REQUEST)
  assert.equal(t.execution.phase, 'idle')
  assert.equal(currentRoute(t), null)
})

test('offline: no replacement, reconnect resumes from the same point', () => {
  const lost = execute(say(say({ ...initialState, scenario: 'offline' }, SAMPLE_REQUEST), '现在'))
  assert.equal(lost.execution.phase, 'link_lost')
  assert.equal(A(lost).batterySource, 'last_reported')
  assert.match(lastText(lost), /设备B 电量 35%，低于你要求的 50%，设备C 离线，都不能接替/)
  assert.equal(reducer(lost, { type: 'tick', dt: 1, now: NOW }), lost)
  assert.equal(reducer(lost, { type: 'cancelTask' }), lost)
  let s = reducer(reducer(lost, { type: 'reconnect' }), { type: 'reconnected' })
  assert.equal(s.execution.progress, lost.execution.progress)
  assert.equal(A(s).connection, 'online')
  for (let i = 0; i < 2000 && s.execution.phase === 'inspecting'; i++) s = reducer(s, { type: 'tick', dt: 0.05, now: NOW })
  assert.equal(s.execution.phase, 'completed')
})

test('offline: ending records the breakpoint and keeps the device offline', () => {
  const lost = execute(say(say({ ...initialState, scenario: 'offline' }, SAMPLE_REQUEST), '现在'))
  const s = reducer(lost, { type: 'endTask' })
  assert.equal(s.execution.phase, 'ended')
  assert.equal(names((s.messages.at(-1) as { reply: AIReply }).reply), '断点已记录：航点 5 和航点 6 之间，已飞 60%\n设备A 仍然离线，请安排人员到最后已知位置查看')
  const t = say(s, SAMPLE_REQUEST)
  assert.equal(t.draft, null)
})

test('a running task cannot be edited by chat', () => {
  let s = reducer(say(say(initialState, SAMPLE_REQUEST), '现在'), { type: 'confirm', now: NOW })
  s = reducer(s, { type: 'dispatched' })
  const t = say(s, '改成沿边环绕')
  assert.equal(t.draft!.mode, 'zigzag')
  assert.equal(say(s, '取消').draft!.id, s.draft!.id)
  assert.match(lastText(say(s, '进度怎么样')), /飞往A区，航线已飞 0%/)
})

test('battery warning follows the limit the user asked for, not a fixed level', () => {
  const b = (s: AppState) => s.devices.find((d) => d.id === 'B')!
  assert.equal(batteryLow(b(initialState), undefined), false)
  assert.equal(mapTag(initialState, b(initialState)), null)
  const at50 = say(initialState, SAMPLE_REQUEST)
  assert.equal(batteryLow(b(at50), at50.analysis!.minBattery), true)
  assert.equal(mapTag(at50, b(at50))!.text, '低于 50%')
  // Green says "this one fits"; a device that does not fit stays gray.
  assert.equal(mapTag(at50, b(at50))!.tone, 'muted')
  assert.equal(mapTag(at50, at50.devices[0])!.tone, 'fit')
  const at30 = say(initialState, SAMPLE_REQUEST.replace('50%', '30%'))
  assert.equal(at30.analysis!.minBattery, 30)
  // Two devices fit: the reply says why only one is used, and names the other.
  const last = at30.messages[at30.messages.length - 1]
  const reply = last.role === 'ai' ? last.reply.segments.map((x) => (typeof x === 'string' ? x : x.id)).join('') : ''
  assert.match(reply, /A、B 都符合条件。目前一次只能安排一台，先选了电量更高的 A，可以在任务卡里换成 B。/)
  assert.equal(batteryLow(b(at30), 30), false)
  assert.equal(mapTag(at30, b(at30))!.text, '符合条件')
  assert.equal(connectionOf(at50, at50.devices.find((d) => d.id === 'C')!), 'offline')
})

test('every preset prompt gets the right reply', () => {
  const [a, b, c] = PROMPTS.map((p) => say(initialState, p))
  assert.equal(a.draft!.deviceId, 'A')
  assert.equal(a.draft!.startTime, null)
  assert.match(lastText(b), /在线，电量 80%[\s\S]*在线，电量 35%[\s\S]*离线，电量最后上报 90%/)
  assert.equal(b.draft, null)
  assert.deepEqual(c.analysis!.verdicts.map((v) => v.eligible), [true, true, false])
  assert.deepEqual(c.draft!.startTime, { type: 'at', ts: NOW + 600_000 })
  assert.equal(c.draft!.mode, 'perimeter')
  assert.ok(currentRoute(c))
})

test('asking for status "now" does not set the start time', () => {
  assert.equal(say(say(initialState, SAMPLE_REQUEST), PROMPTS[1]).draft!.startTime, null)
})

test('the map says when the task is done', () => {
  const done = execute(say(say(initialState, SAMPLE_REQUEST), '现在'))
  const d = done.devices[0]
  assert.equal(mapTag(done, d)!.text, '巡检完成')
})

test('after device A drops, the task can be reassigned to B and finishes', () => {
  let s = say({ ...initialState, scenario: 'offline' }, PROMPTS[2])
  s = execute(reducer(reducer(s, { type: 'confirm', now: NOW }), { type: 'start', now: NOW }))
  assert.equal(s.execution.phase, 'link_lost')
  s = reducer(s, { type: 'endTask' })
  const last = s.messages[s.messages.length - 1]
  const option = last.role === 'ai' ? last.reply.suggestion : undefined
  assert.equal(option, '用在线且电量超过30%的设备，沿边环绕巡检A区')

  s = say(s, option!)
  assert.deepEqual(s.analysis!.verdicts.map((v) => v.eligible), [false, true, false])
  assert.equal(s.draft!.deviceId, 'B')
  assert.equal(s.draft!.mode, 'perimeter')
  assert.equal(s.draft!.startTime, null)
  assert.equal(connectionOf(s, s.devices[0]), 'lost')

  s = execute(say(s, '现在'))
  assert.equal(s.execution.phase, 'completed')
  assert.equal(mapTag(s, s.devices[1])!.text, '巡检完成')

  const again = reducer(s, { type: 'reset' })
  assert.equal(again.scenario, 'offline')
  assert.equal(execute(say(say(again, SAMPLE_REQUEST), '现在')).execution.phase, 'link_lost')
})

test('no reassign option when no other device qualifies', () => {
  const lost = execute(say(say({ ...initialState, scenario: 'offline' }, SAMPLE_REQUEST), '现在'))
  const last = reducer(lost, { type: 'endTask' }).messages.at(-1)!
  assert.equal(last.role === 'ai' && last.reply.suggestion, undefined)
})

test('the counts on phones follow online and offline devices as they are now', () => {
  const count = (s: AppState) => fleetSummary(s.devices).replace(/\u00a0/g, ' ')
  assert.equal(count(initialState), '2 台在线 · 1 台离线')
  const lost = execute(say(say({ ...initialState, scenario: 'offline' }, SAMPLE_REQUEST), '现在'))
  assert.equal(count(lost), '1 台在线 · 2 台离线')
  assert.equal(count(reducer(reducer(lost, { type: 'reconnect' }), { type: 'reconnected' })), '2 台在线 · 1 台离线')
})

test('until the task is sent out every eligible device stands out, afterwards only the one in the task', () => {
  const ids = (s: AppState) => emphasised(s).map((r) => r.id)
  const s = say(initialState, PROMPTS[2])
  assert.deepEqual(ids(s), ['A', 'B', 'zoneA'])
  assert.deepEqual(ids(say(initialState, '用电量超过95%的设备巡检A区')), ['zoneA'])
  assert.deepEqual(ids(reducer(s, { type: 'confirm', now: NOW })), ['A', 'zoneA'])
})

test('only a new screening makes a new result, so the hint on the map does not repeat', () => {
  const s = say(initialState, SAMPLE_REQUEST)
  let t = say(s, '10分钟后')
  t = reducer(t, { type: 'patchDraft', patch: { deviceId: 'B' } })
  t = reducer(t, { type: 'patchDraft', patch: { deviceId: 'A', mode: 'perimeter' } })
  t = reducer(t, { type: 'focus', target: { kind: 'device', id: 'B' } })
  assert.equal(t.analysis, s.analysis)
  assert.notEqual(say(t, SAMPLE_REQUEST).analysis, s.analysis)
})
