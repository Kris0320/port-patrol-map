'use client'

import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { stepStatus, type StepStatus } from '@/lib/record'
import { useStore } from '@/lib/store'
import type { EventMessage } from '@/types/schema'
import { PromptOption } from './PromptOption'
import { Segments } from './Segments'

const MARK: Record<StepStatus, { ring: string; icon?: string; dot?: string }> = {
  waiting: { ring: 'border-line text-muted', dot: 'bg-muted' },
  active: { ring: 'border-ok/60 text-ok', dot: 'animate-pulse bg-ok' },
  done: { ring: 'border-line text-ok', icon: ICONS.check },
  stopped: { ring: 'border-line text-muted', icon: ICONS.check },
  lost: { ring: 'border-danger text-danger', icon: ICONS.alert },
  reconnecting: { ring: 'border-danger text-danger', dot: 'animate-pulse bg-danger' },
  recovered: { ring: 'border-line text-muted', icon: ICONS.alert },
  unresolved: { ring: 'border-danger/60 text-danger', icon: ICONS.alert },
}

function Step({ message: m, last }: { message: EventMessage; last: boolean }) {
  const { state, send, dispatch } = useStore()
  const status = stepStatus(state, m)
  const mark = MARK[status]
  const open = status === 'lost' || status === 'reconnecting'
  return (
    <li className="fade relative flex gap-3 pb-4 last:pb-0" aria-current={status === 'active' || open ? 'step' : undefined}>
      {!last && <span className="absolute bottom-0 left-[9.5px] top-[22px] w-px bg-line" aria-hidden />}
      <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${mark.ring}`}>
        {mark.icon ? <Icon d={mark.icon} size={11} stroke={2} /> : <span className={`h-2 w-2 rounded-full ${mark.dot}`} />}
      </span>
      <div className={`min-w-0 flex-1 ${open ? 'rounded-xl border border-danger/40 bg-dangerPanel p-3' : ''}`}>
        <p className={`text-sm font-medium leading-[22px] ${open || status === 'unresolved' ? 'text-danger' : 'text-ink'}`}>{m.event.title}</p>
        {m.reply.segments.length > 0 && (
          <p className={`mt-0.5 whitespace-pre-line text-[13px] leading-[1.7] ${open ? 'text-ink' : 'text-muted'}`}>
            <Segments segments={m.reply.segments} />
          </p>
        )}
        {status === 'lost' && (
          <div className="mt-3 flex gap-2">
            <button onClick={() => dispatch({ type: 'reconnect' })} className={`h-10 max-md:h-11 flex-1 rounded-lg text-sm font-semibold ${STYLE.primary}`}>
              尝试重连
            </button>
            <button onClick={() => dispatch({ type: 'endTask' })} className={`h-10 max-md:h-11 rounded-lg px-3 text-sm ${STYLE.secondary}`}>
              结束任务并记录断点
            </button>
          </div>
        )}
        {m.reply.suggestion && <div className="mt-2.5"><PromptOption text={m.reply.suggestion} onSend={send} /></div>}
      </div>
    </li>
  )
}

/** What the task has done so far, one step per real event. */
export function ExecutionRecord({ events }: { events: EventMessage[] }) {
  return (
    <section aria-label="执行记录">
      <h3 className="mb-2.5 text-xs text-muted">执行记录</h3>
      <ol>{events.map((m, i) => <Step key={m.id} message={m} last={i === events.length - 1} />)}</ol>
    </section>
  )
}
