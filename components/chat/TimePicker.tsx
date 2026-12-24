'use client'

import { useState } from 'react'
import { clock, startAt, startIn } from '@/lib/rules'
import type { StartTime } from '@/types/schema'

const base = 'h-9 rounded-lg border px-2.5 text-[13px] transition-colors'
const off = 'border-line text-ink hover:border-faint'
const on = 'border-zone bg-[#1B3654] text-[#CFE4FF]'

export function TimePicker({ value, onPick }: { value: StartTime | null; onPick: (t: StartTime, label: string) => void }) {
  const [draft, setDraft] = useState('')
  const shown = value?.type === 'at' ? clock(value.ts) : ''
  const input = draft || shown

  const commit = () => {
    const [h, m] = draft.split(':').map(Number)
    if (draft && !Number.isNaN(h + m)) onPick(startAt(h, m, Date.now()), `${draft} 开始`)
    setDraft('')
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <button className={`${base} ${value?.type === 'now' ? on : off}`} onClick={() => onPick({ type: 'now' }, '立即开始')}>
        立即
      </button>
      <button className={`${base} ${off}`} onClick={() => onPick(startIn(10, Date.now()), '10 分钟后开始')}>
        10 分钟后
      </button>
      <span className="flex items-center gap-1.5">
        <input
          type="time"
          aria-label="指定开始时间"
          value={input}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => value && commit()}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className={`${base} w-[96px] bg-transparent tabular-nums ${value?.type === 'at' && !draft ? on : off}`}
        />
        {draft && draft !== shown && (
          <button className={`${base} border-action bg-action text-white`} onMouseDown={(e) => e.preventDefault()} onClick={commit}>
            确定
          </button>
        )}
      </span>
    </div>
  )
}
