import assert from 'node:assert/strict'
import test from 'node:test'
import { PROMPTS, SAMPLE_REQUEST } from '@/data/seed'
import type { AppState } from '@/types/schema'
import { respond } from './mock-ai'
import { groupChat, isEvent, stepStatus } from './record'
import { initialState, reducer, type Action } from './store'

const NOW = new Date(2026, 11, 24, 15, 0).getTime()
const say = (s: AppState, text: string) =>
  reducer(reducer(s, { type: 'userSent', text }), { type: 'aiReplied', reply: respond(text, [], s, NOW) })
const act = (s: AppState, ...actions: Action[]) => actions.reduce(reducer, s)
const fly = (s: AppState, until: (s: AppState) => boolean) => {
  for (let i = 0; i < 2000 && !until(s); i++) s = reducer(s, { type: 'tick', dt: 0.05, now: NOW })
  assert.ok(until(s))
  return s
}
const phase = (p: string) => (s: AppState) => s.execution.phase === p
const confirmed = (scenario: AppState['scenario'], prompt = SAMPLE_REQUEST) => {
  const s = say({ ...initialState, scenario }, prompt)
  return act(s.draft!.startTime ? s : say(s, '现在'), { type: 'confirm', now: NOW })
}
const records = (s: AppState) => groupChat(s.messages).flatMap((x) => (x.kind === 'record' ? [x.events.map((e) => e.event.kind)] : []))
const steps = (s: AppState) => s.messages.filter(isEvent).map((m) => `${m.event.kind}:${stepStatus(s, m)}`)
const lost = () => fly(act(confirmed('offline'), { type: 'dispatched' }), phase('link_lost'))

test('neighbouring events form one record, and only the current step is active', () => {
  let s = confirmed('normal')
  assert.deepEqual(steps(s), ['confirmed:active'])
  s = act(s, { type: 'dispatched' })
  assert.deepEqual(steps(s), ['confirmed:done', 'delivered:active'])
  s = fly(s, phase('inspecting'))
  assert.deepEqual(steps(s), ['confirmed:done', 'delivered:done', 'arrived:active'])
  s = fly(s, phase('completed'))
  assert.deepEqual(records(s), [['confirmed', 'delivered', 'arrived', 'completed']])
  assert.deepEqual(steps(s), ['confirmed:done', 'delivered:done', 'arrived:done', 'completed:done'])
  assert.equal(groupChat(s.messages).at(-1)!.kind, 'record')
})

test('a question during the task starts a new record below it', () => {
  let s = act(confirmed('normal'), { type: 'dispatched' })
  s = say(s, '进度怎么样')
  // Nothing new has happened yet: the step above is still the current one.
  assert.deepEqual(records(s), [['confirmed', 'delivered']])
  assert.deepEqual(steps(s), ['confirmed:done', 'delivered:active'])
  s = fly(s, phase('completed'))
  assert.deepEqual(records(s), [['confirmed', 'delivered'], ['arrived', 'completed']])
  assert.deepEqual(groupChat(s.messages).slice(-4).map((x) => (x.kind === 'record' ? 'record' : x.message.role)), ['record', 'user', 'ai', 'record'])
  assert.ok(steps(s).every((x) => x.endsWith(':done')))
})

test('offline, then reconnected: the lost step waits, then goes back to normal', () => {
  let s = lost()
  assert.equal(steps(s).at(-1), 'lost:lost')
  // Asking something else does not take the decision away.
  assert.equal(steps(say(s, '进度怎么样')).at(-1), 'lost:lost')
  s = act(s, { type: 'reconnect' })
  assert.equal(steps(s).at(-1), 'lost:reconnecting')
  s = act(s, { type: 'reconnected' })
  assert.deepEqual(steps(s).slice(-2), ['lost:recovered', 'reconnected:active'])
  s = fly(s, phase('completed'))
  assert.deepEqual(records(s), [['confirmed', 'delivered', 'arrived', 'lost', 'reconnected', 'completed']])
  assert.deepEqual(steps(s).slice(-3), ['lost:recovered', 'reconnected:done', 'completed:done'])
})

test('offline, then ended: the record stays, and the next task gets its own', () => {
  let s = act(confirmed('offline', PROMPTS[2]))
  assert.deepEqual(steps(s), ['confirmed:waiting'])
  s = act(fly(act(s, { type: 'start', now: NOW }, { type: 'dispatched' }), phase('link_lost')), { type: 'endTask' })
  assert.deepEqual(steps(s).slice(-2), ['lost:unresolved', 'ended:stopped'])
  const end = s.messages.at(-1)!
  assert.ok(end.role === 'ai' && end.reply.suggestion)

  s = act(say(say(s, end.reply.suggestion), '现在'), { type: 'confirm', now: NOW })
  assert.deepEqual(records(s), [['confirmed', 'delivered', 'arrived', 'lost', 'ended'], ['confirmed']])
  assert.deepEqual(steps(s).slice(-3), ['lost:unresolved', 'ended:stopped', 'confirmed:active'])
})

test('cancelling a scheduled task closes its record', () => {
  const s = act(confirmed('normal', PROMPTS[2]), { type: 'cancelTask' })
  assert.deepEqual(steps(s), ['confirmed:done', 'cancelled:stopped'])
  assert.equal(s.draft, null)
})

test('a number and its unit never split across two lines', () => {
  const text = fly(act(confirmed('normal'), { type: 'dispatched' }), phase('completed')).messages
    .filter(isEvent).flatMap((m) => m.reply.segments).filter((x) => typeof x === 'string').join('')
  assert.match(text, /2\.38\u00a0km，约 4\u00a0分\u00a058\u00a0秒/)
  assert.doesNotMatch(text, /\d (km|m|分|秒|个)/)
})
