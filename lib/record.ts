import type { AppState, ChatMessage, EventMessage } from '@/types/schema'
import { isActive } from './rules'

export type ChatItem = { kind: 'message'; message: ChatMessage } | { kind: 'record'; id: number; events: EventMessage[] }

export const isEvent = (m: ChatMessage): m is EventMessage => m.role === 'ai' && !!m.event

/** Neighbouring events of one task form one record. A question in between starts a new record below it, so the latest step stays last. */
export function groupChat(messages: ChatMessage[]): ChatItem[] {
  const items: ChatItem[] = []
  for (const m of messages) {
    const last = items[items.length - 1]
    if (!isEvent(m)) items.push({ kind: 'message', message: m })
    else if (last?.kind === 'record' && last.events[0].taskId === m.taskId) last.events.push(m)
    else items.push({ kind: 'record', id: m.id, events: [m] })
  }
  return items
}

/**
 * waiting: confirmed, start time not reached. active: happening now. done: finished. stopped: the task was ended or cancelled.
 * lost: offline and waiting for a decision. reconnecting: trying. recovered: back online. unresolved: ended while still offline.
 */
export type StepStatus = 'waiting' | 'active' | 'done' | 'stopped' | 'lost' | 'reconnecting' | 'recovered' | 'unresolved'

/** Read from the real task state, never stored with the message. */
export function stepStatus(s: Pick<AppState, 'messages' | 'draft' | 'execution'>, m: EventMessage): StepStatus {
  const events = s.messages.filter(isEvent).filter((e) => e.taskId === m.taskId)
  const next = events[events.indexOf(m) + 1]
  const { phase } = s.execution
  if (m.event.kind === 'lost') {
    if (next) return next.event.kind === 'reconnected' ? 'recovered' : 'unresolved'
    return phase === 'reconnecting' ? 'reconnecting' : 'lost'
  }
  if (m.event.kind === 'ended' || m.event.kind === 'cancelled') return 'stopped'
  if (next || s.draft?.id !== m.taskId || !isActive(s.execution)) return 'done'
  return phase === 'scheduled' ? 'waiting' : 'active'
}
