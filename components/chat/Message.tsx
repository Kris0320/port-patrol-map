'use client'

import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { ChatMessage } from '@/types/schema'
import { AnalysisCard } from './AnalysisCard'
import { EntityChip } from './EntityChip'

export function Message({ message: m }: { message: ChatMessage }) {
  const { send } = useStore()

  if (m.role === 'user')
    return (
      <div className="rise ml-8 self-end rounded-xl rounded-br-sm bg-action px-3.5 py-2.5 text-sm leading-relaxed text-white">
        {m.context.length > 0 && (
          <p className="mb-1 text-xs text-white/80">关于 {m.context.map(refName).join('、')}</p>
        )}
        {m.text}
      </div>
    )

  const { reply } = m
  return (
    <div className="rise space-y-2.5">
      {reply.analysis && <AnalysisCard analysis={reply.analysis} />}
      <p className="whitespace-pre-line text-sm leading-[1.75]">
        {reply.segments.map((s, i) => (typeof s === 'string' ? s : <EntityChip key={i} target={s} />))}
      </p>
      {reply.suggestion && (
        <button onClick={() => send(reply.suggestion!)} className="rounded-lg border border-line px-3 py-2 text-left text-[13px] leading-relaxed hover:border-faint hover:bg-raised">
          {reply.suggestion}
        </button>
      )}
    </div>
  )
}
