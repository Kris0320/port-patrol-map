'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { AIReply, AppState, EntityRef, TaskDraft } from '@/types/schema'
import { DEVICES, ZONE } from '@/data/seed'
import { respond } from './mock-ai'
import { confirmation, currentRoute, preflight, sameRef } from './rules'

export const initialState: AppState = {
  devices: DEVICES,
  zone: ZONE,
  selected: null,
  context: [],
  analysis: null,
  draft: null,
  execution: { phase: 'idle', progress: 0, route: null },
  messages: [],
  pending: false,
  focus: null,
  seq: 1,
}

export type Action =
  | { type: 'select'; target: EntityRef | null }
  | { type: 'focus'; target: EntityRef }
  | { type: 'addContext'; target: EntityRef }
  | { type: 'removeContext'; target: EntityRef }
  | { type: 'userSent'; text: string }
  | { type: 'aiReplied'; reply: AIReply }
  | { type: 'patchDraft'; patch: Partial<Pick<TaskDraft, 'deviceId' | 'startTime' | 'mode'>> }
  | { type: 'confirm'; now: number }
  | { type: 'cancelTask' }
  | { type: 'reset' }

const idle: AppState['execution'] = { phase: 'idle', progress: 0, route: null }

const say = (s: AppState, reply: AIReply): AppState => ({
  ...s,
  messages: [...s.messages, { id: s.seq, role: 'ai', reply, taskId: s.draft?.id ?? null }],
  seq: s.seq + 1,
})

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'select':
      return { ...s, selected: a.target }
    case 'focus':
      return { ...s, selected: a.target, focus: { target: a.target, nonce: s.seq }, seq: s.seq + 1 }
    case 'addContext':
      return s.context.some((c) => sameRef(c, a.target)) ? s : { ...s, context: [...s.context, a.target] }
    case 'removeContext':
      return { ...s, context: s.context.filter((c) => !sameRef(c, a.target)) }
    case 'userSent':
      return {
        ...s,
        messages: [...s.messages, { id: s.seq, role: 'user', text: a.text, context: s.context }],
        context: [],
        pending: true,
        seq: s.seq + 1,
      }
    case 'aiReplied': {
      const fx = a.reply.effects
      let draft = s.draft
      if (fx?.discardDraft) draft = null
      if (fx?.newDraft) draft = { id: `T${s.seq}`, ...fx.newDraft }
      if (fx?.patchDraft && draft) draft = { ...draft, ...fx.patchDraft }
      const next: AppState = {
        ...s,
        draft,
        analysis: a.reply.analysis ?? (fx?.discardDraft ? null : s.analysis),
        // A new screening result takes over the map, so an old detail card should not cover it.
        selected: a.reply.analysis ? null : s.selected,
        messages: [...s.messages, { id: s.seq, role: 'ai', reply: a.reply, taskId: draft?.id ?? null }],
        pending: false,
        seq: s.seq + 1,
      }
      return fx?.focus ? reducer(next, { type: 'focus', target: fx.focus }) : next
    }
    case 'patchDraft':
      return s.draft && s.execution.phase === 'idle' ? { ...s, draft: { ...s.draft, ...a.patch } } : s
    case 'confirm': {
      const route = currentRoute(s)
      // The button is disabled too, but the rule lives here.
      if (s.execution.phase !== 'idle' || !route || preflight(s, a.now).length) return s
      return say(
        { ...s, selected: null, execution: { phase: 'scheduled', progress: 0, route } },
        { segments: confirmation(s.draft!, route, a.now) },
      )
    }
    case 'cancelTask':
      return say({ ...s, draft: null, analysis: null, execution: idle }, { segments: ['任务已取消。'] })
    case 'reset':
      return { ...initialState, seq: s.seq }
  }
}

type Store = { state: AppState; dispatch: React.Dispatch<Action>; send: (text: string) => void; now: number }
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [now, setNow] = useState(() => Date.now())
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])

  const timer = useRef<ReturnType<typeof setTimeout>>()
  const send = useCallback((raw: string) => {
    const text = raw.trim()
    const s = latest.current
    if (!text || s.pending) return
    const context = s.context
    dispatch({ type: 'userSent', text })
    timer.current = setTimeout(() => {
      if (!latest.current.pending) return // conversation was reset meanwhile
      const t = Date.now()
      setNow(t)
      dispatch({ type: 'aiReplied', reply: respond(text, context, latest.current, t) })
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
