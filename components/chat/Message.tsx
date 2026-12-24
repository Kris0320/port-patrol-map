'use client'

import { isEvent } from '@/lib/record'
import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { AppState, ChatMessage } from '@/types/schema'
import { AnalysisCard } from './AnalysisCard'
import { PromptOption } from './PromptOption'
import { Segments } from './Segments'
import { TaskCard } from './TaskCard'
import { TimePicker } from './TimePicker'

/** Only the newest card is interactive, so there is never a second place to edit the task. */
const latestTaskCard = (s: AppState) =>
  s.messages.reduce<number | null>((id, m) => (m.role === 'ai' && m.reply.showTask ? m.id : id), null)

export function Message({ message: m }: { message: ChatMessage }) {
  const { state, send } = useStore()

  if (m.role === 'user')
    return (
      <div className="rise ml-8 self-end rounded-xl rounded-br-sm bg-bubble px-3.5 py-2.5 text-sm leading-relaxed text-ink">
        {m.context.length > 0 && (
          <p className="mb-1 text-xs text-soft">关于 {m.context.map(refName).join('、')}</p>
        )}
        {m.text}
      </div>
    )

  const { reply } = m
  // Derived, so the options stay available even if the user asks something else first.
  const waiting = state.draft?.startTime === null && m.id === state.messages[state.messages.length - 1].id
  // Once confirmed, the execution record takes over from the card.
  const confirmed = state.messages.some((x) => isEvent(x) && x.taskId === m.taskId)
  return (
    <div className="rise space-y-2.5">
      {reply.analysis && <AnalysisCard analysis={reply.analysis} />}
      <p className="whitespace-pre-line text-sm leading-[1.75]">
        <Segments segments={reply.segments} />
      </p>
      {waiting && <TimePicker value={null} onPick={(_, label) => send(label)} />}
      {reply.showTask && m.taskId && !confirmed && (
        latestTaskCard(state) === m.id
          ? <TaskCard taskId={m.taskId} />
          : <p className="text-[13px] text-muted">任务卡已移到下方最新一条。</p>
      )}
      {reply.suggestion && (
        <PromptOption text={reply.suggestion} onSend={send} />
      )}
    </div>
  )
}
