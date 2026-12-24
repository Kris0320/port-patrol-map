import assert from 'node:assert/strict'
import test from 'node:test'
import { SAMPLE_REQUEST } from '@/data/seed'
import type { AIReply, AppState, EntityRef } from '@/types/schema'
import { respond } from './mock-ai'
import { formatStartDate } from './rules'
import { initialState, reducer } from './store'

/** Thursday 24 December 2026, 15:00 */
const NOW = new Date(2026, 11, 24, 15, 0).getTime()
const words = (r: AIReply) => r.segments.map((x) => (typeof x === 'string' ? x : x.kind === 'device' ? `设备${x.id}` : 'A区')).join('')
const say = (s: AppState, text: string, context: EntityRef[] = [], now = NOW) =>
  reducer(reducer(s, { type: 'userSent', text, context }), { type: 'aiReplied', reply: respond(text, context, s, now) })
const answer = (s: AppState, text: string, now = NOW) => words(respond(text, [], s, now))
/** "24日 16:30", "now" or null */
const start = (s: AppState) => {
  const t = s.draft!.startTime
  if (t?.type !== 'at') return t && t.type
  const d = new Date(t.ts)
  return `${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}

const asked = say(initialState, SAMPLE_REQUEST) // waiting for a time
const ready = say(asked, '立即') // task card on screen
const EXAMPLE = /可以说：明天上午10点，或 30 分钟后/

test('a device can be named by its letter alone', () => {
  for (const s of [asked, ready]) {
    for (const text of ['为什么不选C', '为什么不选c？', 'C呢', 'C 呢？', 'C为什么不行'])
      assert.match(answer(s, text), /^设备C 不能派：离线/, text)
    for (const text of ['B为什么不行', 'B呢', '为什么不派B', 'B能派吗', '可以派B吗'])
      assert.match(answer(s, text), /^设备B 不能派：电量 35%/, text)
  }
  assert.match(answer(initialState, 'C呢'), /^设备C 离线/)
  assert.match(answer(ready, '为什么不选B和C'), /^设备B 不能派：.*\n设备C 不能派：/)
})

test('a letter alone can change the device', () => {
  for (const text of ['派B去', '换成B', '换成 b', '改派B', 'A换成B']) assert.equal(say(ready, text).draft!.deviceId, 'B', text)
  assert.equal(say(say(ready, '换成C'), '还是派A去').draft!.deviceId, 'A')
  for (const text of ['不要派B', '别换成B', '为什么不派B', '能换成B吗']) assert.equal(say(ready, text).draft!.deviceId, 'A', text)
})

test('the way out is one the user can see', () => {
  assert.match(answer(ready, '换成B'), /请在任务卡里换一台设备/)
  assert.match(answer(asked, '换成B'), /可以说：换成设备A/) // no task card yet
})

test('zone A is not device A', () => {
  assert.match(answer(asked, 'A区有多大'), /^A区 在集装箱堆场/)
  assert.match(answer(asked, 'A 区呢'), /^A区 在集装箱堆场/)
  const onC = say(ready, '换成C')
  assert.equal(say(onC, '改成沿边环绕巡检A区').draft!.deviceId, 'C')
  assert.equal(say(onC, '派B去A区').draft!.deviceId, 'B')
  assert.doesNotMatch(answer(asked, 'GPS和AB测试是什么'), /设备/)
})

test('a time is set on the day that was said', () => {
  const cases: Record<string, string> = {
    '明天10点': '25日 10:00', '后天10点': '26日 10:00', '大后天10点': '27日 10:00',
    '明天上午十点': '25日 10:00', '明天下午四点': '25日 16:00', '明早八点': '25日 8:00', '明晚8点半': '25日 20:30',
    '今天下午4点': '24日 16:00', '今晚八点': '24日 20:00', '后天 09:30': '26日 9:30',
    '下午三点半': '24日 15:30', '下午四点二十五': '24日 16:25', '晚上十一点': '24日 23:00', '十六点一刻': '24日 16:15', '中午十二点': '25日 12:00',
    '9点': '25日 9:00', // no day said: the next 9:00
    '10分钟后': '24日 15:10', '十分钟后': '24日 15:10', '半小时后': '24日 15:30', '半个小时以后': '24日 15:30',
    '两小时后': '24日 17:00', '一个半小时后': '24日 16:30', '1小时20分钟后': '24日 16:20', '1.5小时后': '24日 16:30', '一百二十分钟后': '24日 17:00',
    '不要马上开始，十分钟后再开始': '24日 15:10', '先不要现在开始，明天10点': '25日 10:00', '不要10点，改成11点': '25日 11:00',
  }
  for (const [text, want] of Object.entries(cases)) assert.equal(start(say(asked, text)), want, text)
  assert.equal(start(say(initialState, '用电量超过50%的设备，后天上午十点巡检A区')), '26日 10:00')
})

test('the label names the day', () => {
  const label = (text: string) => formatStartDate(say(asked, text).draft!.startTime as { ts: number }, NOW)
  assert.equal(label('今天下午4点'), '今天（12月24日）16:00')
  assert.equal(label('明天10点'), '明天（12月25日）10:00')
  assert.equal(label('后天10点'), '后天（12月26日）10:00')
  assert.equal(label('大后天10点'), '12月27日 10:00')
})

test('changing only the hour keeps the day, changing only the day keeps the hour', () => {
  const later = say(asked, '后天10点')
  assert.equal(start(say(later, '改到11点')), '26日 11:00')
  assert.equal(start(say(later, '改到明天')), '25日 10:00')
  assert.equal(start(say(later, '改到今天16点')), '24日 16:00')
  assert.equal(start(say(later, '明天天气怎么样')), '26日 10:00')
})

test('saying not now does not mean now', () => {
  for (const text of ['先不要现在开始', '不要马上开始', '别立即开始', '先别马上开始', '现在先不要开始', '现在不开始', '不想现在开始', '先不开始', '暂时不出发']) {
    for (const s of [asked, ready]) {
      const after = say(s, text)
      assert.equal(start(after), null, text)
      assert.match(answer(s, text), /什么时候开始？/, text)
    }
    assert.equal(start(say(say(asked, '明天10点'), text)), '25日 10:00', text)
  }
  assert.equal(start(say(initialState, '用电量超过50%的设备巡检A区，先不要现在开始')), null)
  for (const text of ['现在开始', '立即', '马上开始', '能不能现在开始', '要不现在开始吧']) assert.equal(start(say(asked, text)), 'now', text)
  for (const text of ['现在怎么样了', 'B现在呢', '现在电量多少']) assert.equal(start(say(asked, text)), null, text)
})

test('a time today that has passed is said so and asked again', () => {
  for (const text of ['今天10点', '今天上午十点', '今天下午两点半']) {
    assert.equal(start(say(asked, text)), null, text)
    assert.match(answer(asked, text), /^今天 \d\d:\d\d 已经过了.*什么时候开始？/, text)
  }
  assert.equal(start(say(say(asked, '明天10点'), '改到今天10点')), '25日 10:00')
  assert.match(answer(initialState, '用电量超过50%的设备，今天10点巡检A区'), /今天 10:00 已经过了/)
})

test('a time it cannot read is asked again with an example', () => {
  for (const text of ['晚一点', '等一下再说', '快一点', '看情况', '明天', '明天上午', '下周一上午10点', '12月30日10点', '三天后10点', '25点', '昨天10点']) {
    assert.equal(start(say(asked, text)), null, text)
    assert.match(answer(asked, text), EXAMPLE, text)
  }
  // Dates it does not know must not turn into today or tomorrow.
  assert.equal(start(say(ready, '改到周五10点')), 'now')
})

test('questions about enough battery get an honest answer', () => {
  const questions = ['电量够不够飞完', '电量够飞完吗', '够返程吗', 'A的电够飞回来吗', '能飞完吗', '续航够吗', '飞得回来吗', '电够不够返航', '剩下的电能返程吗', '为什么不算返程的电量']
  const flying = reducer(reducer(ready, { type: 'confirm', now: NOW }), { type: 'dispatched' })
  for (const s of [initialState, asked, ready, flying])
    for (const text of questions) {
      assert.match(answer(s, text), /只按你.*电量条件筛选.*没有估算飞完航线和返程要用多少电/, text)
      assert.deepEqual(say(s, text).draft, s.draft)
    }
  // Not that question
  assert.match(answer(asked, 'B电量不够吗'), /^设备B 在线，电量 35%/)
  assert.match(answer(asked, '为什么不选B'), /^设备B 不能派/)
  assert.ok(say(initialState, '派电量超过30%的设备去巡检A区').draft)
})

const run = (s: AppState) => {
  s = reducer(reducer(s, { type: 'confirm', now: NOW }), { type: 'dispatched' })
  for (let i = 0; i < 2000 && ['transit', 'inspecting'].includes(s.execution.phase); i++) s = reducer(s, { type: 'tick', dt: 0.05, now: NOW })
  return s
}

test('after a task is over, the other demo starts from the beginning', () => {
  const done = run(ready)
  assert.equal(done.execution.phase, 'completed')
  const fresh = { ...initialState, seq: done.seq, scenario: 'offline' as const }
  assert.deepEqual(reducer(done, { type: 'setScenario', scenario: 'offline' }), fresh)
  assert.equal(reducer(done, { type: 'setScenario', scenario: 'normal' }), done) // the one already on

  const lost = run(reducer(ready, { type: 'setScenario', scenario: 'offline' }))
  assert.equal(lost.execution.phase, 'link_lost')
  const ended = reducer(lost, { type: 'endTask' })
  assert.deepEqual(reducer(ended, { type: 'setScenario', scenario: 'normal' }), { ...initialState, seq: ended.seq, scenario: 'normal' })
})

test('the demo cannot be switched while a lost link is being handled', () => {
  const lost = run(reducer(ready, { type: 'setScenario', scenario: 'offline' }))
  const trying = reducer(lost, { type: 'reconnect' })
  const back = reducer(trying, { type: 'reconnected' })
  for (const s of [lost, trying, back]) assert.equal(reducer(s, { type: 'setScenario', scenario: 'normal' }), s, s.execution.phase)
})

test('before a task is over, switching the demo keeps the task', () => {
  const s = reducer(ready, { type: 'setScenario', scenario: 'offline' })
  assert.equal(s.scenario, 'offline')
  assert.deepEqual(s.draft, ready.draft)
})

test('refusing a pattern picks the other one and says so', () => {
  const around = say(ready, '沿边环绕')
  assert.equal(around.draft!.mode, 'perimeter')
  for (const text of ['不要环绕', '不用沿边环绕', '别环绕', '不要用环绕', '不想绕一圈', '环绕不要了']) {
    assert.equal(say(around, text).draft!.mode, 'zigzag', text)
    assert.match(answer(around, text), /^不用沿边环绕，已改为弓字形。/, text)
    // Already the other one: nothing changes, and the reply says that too.
    assert.equal(say(ready, text).draft!.mode, 'zigzag', text)
    assert.match(answer(ready, text), /^不用沿边环绕，仍是弓字形。/, text)
  }
  for (const text of ['不用弓字形', '不要弓字形', '别走弓字', '不要往返']) {
    assert.equal(say(ready, text).draft!.mode, 'perimeter', text)
    assert.match(answer(ready, text), /^不用弓字形，已改为沿边环绕。/, text)
  }
})

test('refusing a pattern works together with the rest of the sentence', () => {
  assert.equal(say(ready, '不要环绕，用弓字形').draft!.mode, 'zigzag')
  assert.equal(say(ready, '不用弓字形，改成环绕').draft!.mode, 'perimeter')
  const both = say(asked, '不用弓字形，明天10点')
  assert.deepEqual([both.draft!.mode, start(both)], ['perimeter', '25日 10:00'])
  assert.match(answer(asked, '不用弓字形'), /已改为沿边环绕。还差开始时间/)
  const none = say(ready, '不要环绕也不要弓字形')
  assert.equal(none.draft!.mode, 'zigzag')
  assert.match(answer(ready, '不要环绕也不要弓字形'), /只有弓字形和沿边环绕两种/)
  const first = '用电量超过50%的设备，10分钟后巡检A区，不用弓字形'
  assert.equal(say(initialState, first).draft!.mode, 'perimeter')
  assert.match(answer(initialState, first), /不用弓字形，改用沿边环绕/)
  // Still a choice, not a refusal
  for (const text of ['沿边环绕', '改成环绕', '能不能环绕', '要不环绕吧', '不要现在开始，环绕']) assert.equal(say(ready, text).draft!.mode, 'perimeter', text)
})
