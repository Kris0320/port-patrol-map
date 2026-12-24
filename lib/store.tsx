'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { AIReply, AppState, Device, EntityRef, ExecEvent, Execution, Segment, TaskDraft } from '@/types/schema'
import { DEVICES, ZONE } from '@/data/seed'
import { pointAlong } from './geo'
import { respond } from './mock-ai'
import { SPEED } from './route'
import { NB, clock, confirmation, currentRoute, demoLocked, formatDuration, preflight, progressInfo, rearrangeRequest, replacementNote, replacements, sameRef } from './rules'

const idle: Execution = { phase: 'idle', progress: 0, route: null, startBattery: 0, breakpoint: null }

/** Simulation constants. The demo runs faster than the estimate shown to the user. */
export const DEMO_SPEED = 12
const BATTERY_PER_M = 0.0075
const OFFLINE_AT = 0.6

export const initialState: AppState = {
  devices: DEVICES,
  zone: ZONE,
  selected: null,
  switched: null,
  context: [],
  analysis: null,
  draft: null,
  execution: idle,
  scenario: 'normal',
  dropped: null,
  ahead: 0,
  messages: [],
  pending: false,
  focus: null,
  seq: 1,
}

/** `now` is always the computer's clock; the reducer adds what the demo has skipped. */
export type Action =
  | { type: 'select'; target: EntityRef | null }
  | { type: 'focus'; target: EntityRef; tap?: boolean }
  | { type: 'addContext'; target: EntityRef }
  | { type: 'removeContext'; target: EntityRef }
  | { type: 'userSent'; text: string; context?: EntityRef[] }
  | { type: 'aiReplied'; reply: AIReply }
  | { type: 'patchDraft'; patch: Partial<Pick<TaskDraft, 'deviceId' | 'startTime' | 'mode'>> }
  | { type: 'confirm'; now: number }
  | { type: 'cancelTask' }
  | { type: 'start'; now: number }
  | { type: 'dispatched' }
  | { type: 'tick'; dt: number; now: number }
  | { type: 'reconnect' }
  | { type: 'reconnected' }
  | { type: 'endTask' }
  | { type: 'setScenario'; scenario: AppState['scenario'] }
  | { type: 'reset' }

const say = (s: AppState, reply: AIReply): AppState => ({
  ...s,
  messages: [...s.messages, { id: s.seq, role: 'ai', reply, taskId: s.draft?.id ?? null }],
  seq: s.seq + 1,
})

/** Adds a step to the execution record. The segments hold its details. */
const log = (s: AppState, kind: ExecEvent['kind'], title: string, reply: AIReply): AppState => ({
  ...s,
  messages: [...s.messages, { id: s.seq, role: 'ai', reply, taskId: s.draft!.id, event: { kind, title } }],
  seq: s.seq + 1,
})

const updateTaskDevice = (s: AppState, patch: Partial<Device>): AppState => ({
  ...s,
  devices: s.devices.map((d) => (d.id === s.draft!.deviceId ? { ...d, ...patch } : d)),
})
const setPhase = (s: AppState, patch: Partial<Execution>): AppState => ({ ...s, execution: { ...s.execution, ...patch } })

function tick(s: AppState, dt: number, now: number): AppState {
  const { phase, route, progress, startBattery } = s.execution
  if ((phase !== 'transit' && phase !== 'inspecting') || !route) return s
  const p = Math.min(1, progress + (dt * SPEED * DEMO_SPEED) / route.lengthM)
  const flown = p * route.lengthM
  const ref: EntityRef = { kind: 'device', id: s.draft!.deviceId }
  const next = updateTaskDevice(setPhase(s, { progress: p }), {
    position: pointAlong(route.path, flown).point,
    battery: Math.round(startBattery - flown * BATTERY_PER_M),
  })
  const device = next.devices.find((d) => d.id === ref.id)!

  if (phase === 'transit')
    return flown >= route.transitM
      ? log(setPhase(next, { phase: 'inspecting' }), 'arrived', '开始巡检', { segments: [ref, ' 已到达 ', { kind: 'zone', id: 'zoneA' }] })
      : next

  // The link drops once per demo, so a resumed or reassigned patrol can finish.
  if (s.scenario === 'offline' && !s.dropped && p >= OFFLINE_AT && p < 1) {
    const info = progressInfo(next.execution)!
    const lost = updateTaskDevice(setPhase(next, { phase: 'link_lost', breakpoint: { between: info.between, at: now } }), {
      connection: 'offline',
      batterySource: 'last_reported',
    })
    return log({ ...lost, selected: null, dropped: device.id }, 'lost', '设备离线，巡检中断', {
      segments: [ref, ` 在 ${clock(now)} 离线\n最后位置：${info.between}，航线已飞 ${info.percent}%\n离线期间无法向它下发指令。${replacementNote(lost)}`],
    })
  }
  if (p === 1)
    return log(setPhase(next, { phase: 'completed' }), 'completed', '巡检完成', {
      segments: [`走完 ${route.waypoints.length}${NB}个航点，剩余电量 ${device.battery}%。设备停在最后一个位置，演示不含返程`],
    })
  return next
}

/** Attached objects keep one order, whatever the click order: devices A, B, C, then the zone. */
const rank = (r: EntityRef) => (r.kind === 'zone' ? 9 : 'ABC'.indexOf(r.id))

/** The devices have moved or one is offline, so another demo has to begin again. */
const startsOver = (s: AppState) => !!s.dropped || s.execution.phase === 'completed' || s.execution.phase === 'ended'

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'select':
      return { ...s, selected: a.target }
    case 'focus':
      return { ...s, selected: a.target, focus: { target: a.target, nonce: s.seq, tap: a.tap ?? true }, seq: s.seq + 1 }
    case 'addContext':
      return s.context.some((c) => sameRef(c, a.target)) ? s : { ...s, context: [...s.context, a.target].sort((x, y) => rank(x) - rank(y)) }
    case 'removeContext':
      return { ...s, context: s.context.filter((c) => !sameRef(c, a.target)) }
    case 'userSent':
      return {
        ...s,
        messages: [...s.messages, { id: s.seq, role: 'user', text: a.text, context: a.context ?? [] }],
        context: [],
        pending: true,
        seq: s.seq + 1,
      }
    case 'aiReplied': {
      // The cancel step in the record is the reply.
      if (a.reply.effects?.cancelTask && s.execution.phase === 'scheduled') return reducer({ ...s, pending: false }, { type: 'cancelTask' })
      const fx = a.reply.effects
      let draft = s.draft
      if (fx?.discardDraft) draft = null
      if (fx?.newDraft) draft = { id: `T${s.seq}`, ...fx.newDraft }
      if (fx?.patchDraft && draft) draft = { ...draft, ...fx.patchDraft }
      const next: AppState = {
        ...s,
        draft,
        // A finished task gives way to the next one.
        execution: fx?.newDraft || fx?.discardDraft ? idle : s.execution,
        analysis: a.reply.analysis ?? (fx?.discardDraft ? null : s.analysis),
        // A new screening result takes over the map, so an old detail card should not cover it.
        selected: a.reply.analysis ? null : s.selected,
        messages: [...s.messages, { id: s.seq, role: 'ai', reply: a.reply, taskId: draft?.id ?? null }],
        pending: false,
        seq: s.seq + 1,
      }
      return fx?.focus ? reducer(next, { type: 'focus', target: fx.focus, tap: false }) : next
    }
    case 'patchDraft':
      if (!s.draft || s.execution.phase !== 'idle') return s
      return {
        ...s,
        draft: { ...s.draft, ...a.patch },
        switched: a.patch.deviceId ? { id: a.patch.deviceId, seq: s.seq } : s.switched,
      }
    case 'confirm': {
      const route = currentRoute(s)
      const now = a.now + s.ahead
      // The button is disabled too, but the rule lives here.
      if (s.execution.phase !== 'idle' || !route || preflight(s, now).length) return s
      return log(
        {
          ...s,
          selected: null,
          execution: {
            phase: s.draft!.startTime!.type === 'now' ? 'dispatching' : 'scheduled',
            progress: 0,
            route,
            startBattery: s.devices.find((d) => d.id === s.draft!.deviceId)!.battery,
            breakpoint: null,
          },
        },
        'confirmed',
        '任务已确认',
        { segments: confirmation(s.draft!, route, now) },
      )
    }
    case 'start': {
      const t = s.draft?.startTime
      if (s.execution.phase !== 'scheduled' || t?.type !== 'at') return s
      return { ...setPhase(s, { phase: 'dispatching' }), ahead: Math.max(s.ahead, t.ts - a.now) }
    }
    case 'dispatched':
      return s.execution.phase === 'dispatching'
        ? log(setPhase(s, { phase: 'transit' }), 'delivered', '任务已送达', { segments: [{ kind: 'device', id: s.draft!.deviceId }, ' 飞往 ', { kind: 'zone', id: 'zoneA' }] })
        : s
    case 'tick':
      return tick(s, a.dt, a.now + s.ahead)
    case 'reconnect':
      return s.execution.phase === 'link_lost' ? setPhase(s, { phase: 'reconnecting' }) : s
    case 'reconnected':
      return s.execution.phase === 'reconnecting'
        ? log(updateTaskDevice(setPhase(s, { phase: 'inspecting' }), { connection: 'online', batterySource: 'live' }), 'reconnected', '已重新连接', {
            segments: [{ kind: 'device', id: s.draft!.deviceId }, ` 从断点继续巡检，预计还需 ${formatDuration(progressInfo(s.execution)!.leftSec)}`],
          })
        : s
    case 'endTask': {
      if (s.execution.phase !== 'link_lost') return s
      const info = progressInfo(s.execution)!
      const next = replacements(s)
      return log(setPhase(s, { phase: 'ended' }), 'ended', '任务已结束', {
        segments: [
          `断点已记录：${info.between}，已飞 ${info.percent}%\n`,
          { kind: 'device', id: s.draft!.deviceId },
          ' 仍然离线，请安排人员到最后已知位置查看',
          ...(next.length ? ['\n', ...next.flatMap((d, i): Segment[] => [i ? '、' : '', { kind: 'device', id: d.id }]), ' 仍符合原来的条件，可以重新巡检整个 A区'] : []),
        ],
        suggestion: next.length ? rearrangeRequest(s) : undefined,
      })
    }
    case 'setScenario':
      if (a.scenario === s.scenario || demoLocked(s)) return s
      return startsOver(s) ? { ...initialState, seq: s.seq, scenario: a.scenario } : { ...s, scenario: a.scenario }
    case 'cancelTask': {
      const cleared = { draft: null, analysis: null, execution: idle }
      if (s.execution.phase === 'idle') return say({ ...s, ...cleared }, { segments: ['任务已取消。'] })
      return s.execution.phase === 'scheduled' ? { ...log(s, 'cancelled', '任务已取消', { segments: [] }), ...cleared } : s
    }
    case 'reset':
      return { ...initialState, seq: s.seq, scenario: s.scenario }
  }
}

type Store = { state: AppState; dispatch: React.Dispatch<Action>; send: (text: string, withContext?: boolean) => void; now: number }
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [real, setNow] = useState(() => Date.now())
  const now = real + state.ahead
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const { phase } = state.execution
  const startTs = state.draft?.startTime?.type === 'at' ? state.draft.startTime.ts : 0
  useEffect(() => {
    if (phase === 'scheduled' && now >= startTs) dispatch({ type: 'start', now: Date.now() })
  }, [phase, now, startTs])

  useEffect(() => {
    const step = { dispatching: ['dispatched', 1400], reconnecting: ['reconnected', 2200] } as const
    if (phase !== 'dispatching' && phase !== 'reconnecting') return
    const t = setTimeout(() => dispatch({ type: step[phase][0] }), step[phase][1])
    return () => clearTimeout(t)
  }, [phase])

  const moving = phase === 'transit' || phase === 'inspecting'
  useEffect(() => {
    if (!moving) return
    let last = performance.now()
    let raf = 0
    const step = (t: number) => {
      if (t - last >= 30) {
        dispatch({ type: 'tick', dt: Math.min(1, (t - last) / 1000), now: Date.now() })
        last = t
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [moving])

  const timer = useRef<ReturnType<typeof setTimeout>>()
  /** Only typed messages carry the attached objects. Ready-made ones already say what they are about. */
  const send = useCallback((raw: string, withContext = false) => {
    const text = raw.trim()
    const s = latest.current
    if (!text || s.pending) return
    const context = withContext ? s.context : []
    dispatch({ type: 'userSent', text, context })
    timer.current = setTimeout(() => {
      if (!latest.current.pending) return // conversation was reset meanwhile
      const t = Date.now()
      setNow(t)
      dispatch({ type: 'aiReplied', reply: respond(text, context, latest.current, t + latest.current.ahead) })
    }, 650)
  }, [])

  const wrapped = useCallback((a: Action) => {
    if (a.type === 'reset') clearTimeout(timer.current)
    dispatch(a)
  }, [])

  const value = useMemo(() => ({ state, dispatch: wrapped, send, now }), [state, wrapped, send, now])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}
