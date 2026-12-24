'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { PROMPTS } from '@/data/seed'
import { groupChat } from '@/lib/record'
import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { AppState } from '@/types/schema'
import { ExecutionRecord } from './ExecutionRecord'
import { Message } from './Message'
import { MissionPanel } from './MissionPanel'
import { PromptOption } from './PromptOption'

/** One likely question about the attached objects, shown as placeholder text until the user types. */
function suggestion(s: AppState): string | null {
  if (!s.context.length) return null
  if (s.context.length > 1) return '它们现在是什么状态？'
  const only = s.context[0]
  if (only.kind === 'zone') return '这个区域有多大？'
  const v = s.analysis?.verdicts.find((x) => x.deviceId === only.id)
  return v ? (v.eligible ? '为什么选这台设备？' : '为什么不能派这台设备？') : '这台设备是什么状态？'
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
    send(value, true)
    setText('')
  }
  const hint = suggestion(state)
  const fill = () => {
    setText(hint!)
    inputRef.current?.focus()
  }
  const empty = state.messages.length === 0

  return (
    <section aria-label="巡检助手" className="surface absolute bottom-4 right-4 top-20 z-10 flex w-[392px] flex-col rounded-2xl">
      <header className="flex items-center gap-1 border-b border-line px-4 py-2.5">
        <h2 className="flex-1 text-[15px] font-semibold">巡检助手</h2>
        {!empty && (
          <button onClick={() => dispatch({ type: 'reset' })} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink">
            <Icon d={ICONS.reset} size={13} />重新开始
          </button>
        )}
        <button aria-label="收起对话" title="收起对话" onClick={onCollapse} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink">
          <Icon d={ICONS.panel} />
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
              {PROMPTS.map((p) => <PromptOption key={p} text={p} onSend={send} />)}
            </div>
            <p className="text-[13px] leading-relaxed text-muted">也可以先点地图上的设备或 A区，加入对话后再提问。</p>
          </div>
        )}
        {groupChat(state.messages).map((x) => x.kind === 'record' ? <ExecutionRecord key={x.id} events={x.events} /> : <Message key={x.message.id} message={x.message} />)}
        {state.pending && <p className="animate-pulse text-sm text-muted">正在核对设备数据…</p>}
        </div>
      </div>

      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); submit(text) }}>
        {/* Only the text field lights up the frame, so there is never a second blue outline. */}
        <div className="rounded-xl border border-edge bg-field p-1.5 pl-3 has-[textarea:focus]:border-zone has-[textarea:focus]:shadow-[0_0_0_1px_theme(colors.zone)]">
          {state.context.length > 0 && (
            <div className="-ml-1.5 mb-1 flex flex-wrap gap-1.5">
              {state.context.map((c) => (
                <span key={c.id} className={`flex items-center whitespace-nowrap rounded-md pl-2 text-[13px] ${STYLE.selected}`}>
                  @{refName(c)}
                  <button type="button" aria-label={`移除${refName(c)}`} onClick={() => dispatch({ type: 'removeContext', target: c })} className="p-1.5 hover:text-white">
                    <Icon d={ICONS.close} size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter also confirms a Chinese IME candidate; do not send in that case.
                if (e.nativeEvent.isComposing) return
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(text) }
                if (e.key === 'ArrowRight' && !text && hint) { e.preventDefault(); fill() }
              }}
              aria-label="输入消息"
              placeholder={hint ?? '输入巡检需求或问题'}
              className="min-w-0 flex-1 resize-none bg-transparent py-1 text-sm leading-relaxed outline-none placeholder:text-faint focus-visible:outline-none"
            />
            {hint && !text && (
              <button type="button" title="按键盘 → 也可以填入" onClick={fill} className="flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13px] text-muted hover:bg-raised hover:text-ink">
                <Icon d={ICONS.arrow} size={13} />填入
              </button>
            )}
            <button aria-label="发送" disabled={!text.trim() || state.pending} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${STYLE.primary}`}>
              <Icon d={ICONS.send} />
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
