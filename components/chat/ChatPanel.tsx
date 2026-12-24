'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { ICONS, Icon } from '@/components/ui'
import { PROMPTS } from '@/data/seed'
import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { AppState } from '@/types/schema'
import { Message } from './Message'
import { MissionPanel } from './MissionPanel'
import { PromptOption } from './PromptOption'

/** Quick questions follow what is attached and what the user can already know. */
function suggestions(s: AppState): string[] {
  const only = s.context.length === 1 ? s.context[0] : null
  if (!only) return []
  if (only.kind === 'zone') return ['这个区域有多大？']
  const v = s.analysis?.verdicts.find((x) => x.deviceId === only.id)
  return [v ? (v.eligible ? '为什么选这台设备？' : '为什么不能派这台设备？') : '这台设备是什么状态？']
}

/**
 * Keeps the newest message fully visible, also when it grows or the status panel above changes height.
 * Scrolling up stops this until something new arrives.
 */
function useStickToEnd() {
  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const lastTop = useRef(0)

  const toEnd = useCallback(() => {
    stick.current = true
    const el = scroller.current
    el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [])

  const onScroll = useCallback(() => {
    const el = scroller.current!
    if (el.scrollHeight - el.clientHeight - el.scrollTop < 24) stick.current = true
    else if (el.scrollTop < lastTop.current) stick.current = false
    lastTop.current = el.scrollTop
  }, [])

  useEffect(() => {
    const ro = new ResizeObserver(() => { if (stick.current) toEnd() })
    ro.observe(scroller.current!)
    ro.observe(content.current!)
    return () => ro.disconnect()
  }, [toEnd])

  return { scroller, content, onScroll, toEnd }
}

export function ChatPanel({ inputRef, onCollapse }: { inputRef: RefObject<HTMLTextAreaElement>; onCollapse: () => void }) {
  const { state, dispatch, send } = useStore()
  const [text, setText] = useState('')
  const { scroller, content, onScroll, toEnd } = useStickToEnd()

  useEffect(() => {
    toEnd()
  }, [toEnd, state.messages.length, state.pending, state.draft?.startTime, state.draft?.deviceId, state.execution.phase])

  const submit = (value: string) => {
    if (!value.trim() || state.pending) return
    send(value)
    setText('')
  }
  const empty = state.messages.length === 0

  return (
    <section aria-label="巡检助手" className="surface absolute bottom-4 right-4 top-[72px] z-10 flex w-[392px] flex-col rounded-2xl">
      <header className="flex items-center gap-1 border-b border-line px-4 py-2.5">
        <h2 className="flex-1 text-[15px] font-semibold">巡检助手</h2>
        {!empty && (
          <button onClick={() => dispatch({ type: 'reset' })} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink">
            <Icon d={ICONS.reset} size={13} />重新开始
          </button>
        )}
        <button aria-label="收起对话" title="收起对话" onClick={onCollapse} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink">
          <Icon d={ICONS.collapse} size={14} />
        </button>
      </header>

      <MissionPanel />

      <div ref={scroller} onScroll={onScroll} className="thin-scroll min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        <div ref={content} className="flex flex-col gap-4 px-4 pb-5 pt-4">
        {empty && (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-muted">说出要巡检的区域和选设备的条件，我来筛选并准备任务。下发前都由你确认。</p>
            <h3 className="pt-2 text-[13px] text-muted">你可以这样问</h3>
            <div className="space-y-2">
              {PROMPTS.map((p, i) => <PromptOption key={p} text={p} recommended={i === 0} onSend={submit} />)}
            </div>
            <p className="text-[13px] leading-relaxed text-muted">也可以先点地图上的设备或 A区，加入对话后再提问。</p>
          </div>
        )}
        {state.messages.map((m) => <Message key={m.id} message={m} />)}
        {state.pending && <p className="animate-pulse text-sm text-muted">正在核对设备数据…</p>}
        </div>
      </div>

      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); submit(text) }}>
        {state.context.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {state.context.map((c) => (
              <span key={c.id} className="flex items-center rounded-md bg-[#1B3654] pl-2 text-[13px] text-[#BBD9FF]">
                @{refName(c)}
                <button type="button" aria-label={`移除${refName(c)}`} onClick={() => dispatch({ type: 'removeContext', target: c })} className="p-1.5 hover:text-white">
                  <Icon d={ICONS.close} size={11} />
                </button>
              </span>
            ))}
            {suggestions(state).map((q) => (
              <button type="button" key={q} onClick={() => submit(q)} className="rounded-md border border-line px-2 py-1 text-[13px] text-muted hover:border-faint hover:text-ink">
                {q}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2 rounded-xl border border-line bg-[#0D151D] p-1.5 pl-3 focus-within:border-zone">
          <textarea
            ref={inputRef}
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter also confirms a Chinese IME candidate; do not send in that case.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(text) }
            }}
            aria-label="输入消息"
            placeholder={state.context.length ? `问问${state.context.map(refName).join('、')}` : '输入巡检需求或问题'}
            className="flex-1 resize-none bg-transparent py-1 text-sm leading-relaxed outline-none placeholder:text-faint"
          />
          <button aria-label="发送" disabled={!text.trim() || state.pending} className="flex h-8 w-8 items-center justify-center rounded-lg bg-action text-white disabled:bg-raised disabled:text-faint">
            <Icon d={ICONS.send} />
          </button>
        </div>
      </form>
    </section>
  )
}
