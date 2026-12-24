'use client'

import { useRef, useState } from 'react'
import { ICONS, Icon } from '@/components/ui'
import { STYLE } from '@/components/styles'
import { clock, startAt, startIn } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { StartTime } from '@/types/schema'

const base = 'h-9 rounded-lg px-2.5 text-[13px] transition-colors max-md:h-11'
const off = STYLE.secondary
const on = STYLE.selected

export function TimePicker({ value, onPick }: { value: StartTime | null; onPick: (t: StartTime, label: string) => void }) {
  const { ahead } = useStore().state
  const now = () => Date.now() + ahead
  const [draft, setDraft] = useState('')
  /** A time picked here starts from today again. A day the user named in the chat stays. */
  const own = useRef<StartTime | null>(null)
  const shown = value?.type === 'at' ? clock(value.ts) : ''
  const input = draft || shown
  /** With a mouse or keyboard, the hours and minutes show while they are being typed. A phone opens its own picker. */
  const [typing, setTyping] = useState(false)
  const labelled = !input && !typing

  const commit = () => {
    const [h, m] = draft.split(':').map(Number)
    if (draft && !Number.isNaN(h + m)) {
      own.current = startAt(h, m, now(), value === own.current ? null : value)
      onPick(own.current, `${draft} 开始`)
    }
    setDraft('')
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      <button className={`${base} ${value?.type === 'now' ? on : off}`} onClick={() => onPick({ type: 'now' }, '立即开始')}>
        立即
      </button>
      <button className={`${base} ${off}`} onClick={() => onPick(startIn(10, now()), '10 分钟后开始')}>
        10 分钟后
      </button>
      <span className="relative flex items-center gap-1.5">
        <input
          type="time"
          aria-label="指定开始时间"
          value={input}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setTyping(matchMedia('(pointer: fine)').matches)}
          onBlur={() => { setTyping(false); if (value) commit() }}
          // The whole field opens the picker, not only its small icon. Browsers without one still take typing.
          onClick={(e) => { if (matchMedia('(pointer: fine)').matches) try { e.currentTarget.showPicker() } catch {} }}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className={`${base} w-[104px] cursor-pointer tabular-nums max-md:w-[118px] max-md:text-base ${value?.type === 'at' && !draft ? on : off} ${labelled ? '!text-transparent [&::-webkit-calendar-picker-indicator]:opacity-0' : ''}`}
        />
        {labelled && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex w-[104px] items-center justify-between px-2.5 text-[13px] text-soft max-md:w-[118px] max-md:px-3.5">
            指定时间<Icon d={ICONS.clock} size={15} />
          </span>
        )}
        {draft && draft !== shown && (
          <button className={`${base} ${STYLE.primary}`} onMouseDown={(e) => e.preventDefault()} onClick={commit}>
            确定
          </button>
        )}
      </span>
    </div>
  )
}
