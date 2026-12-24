'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { ScenarioSwitch } from '@/components/shell/ScenarioSwitch'
import { nextLevel } from '@/lib/sheet'
import type { Sheet } from '@/components/shell/useSheet'
import { STYLE } from '@/components/styles'
import { AiAvatar, ICONS, Icon } from '@/components/ui'
import { PROMPTS } from '@/data/seed'
import { groupChat, isEvent } from '@/lib/record'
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
/** `atStart`: stay at the top instead, where the first prompts are. */
function useStickToEnd(atStart: boolean) {
  const start = useRef(atStart)
  start.current = atStart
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
    const ro = new ResizeObserver(() => { if (start.current) scroller.current!.scrollTop = 0; else if (stick.current) toEnd() })
    ro.observe(scroller.current!)
    ro.observe(content.current!)
    return () => ro.disconnect()
  }, [toEnd])

  return { scroller, content, onScroll, toEnd }
}

/** Touch targets on phones. */
const TOUCH = 'max-md:h-11 max-md:min-w-11 max-md:justify-center'

/** A panel on the right; on phones a sheet at the bottom, sized by `sheet`. */
export function ChatPanel({ inputRef, onCollapse, sheet }: { inputRef: RefObject<HTMLTextAreaElement>; onCollapse: () => void; sheet: Sheet }) {
  const { state, dispatch, send } = useStore()
  const [text, setText] = useState('')
  const { scroller, content, onScroll, toEnd } = useStickToEnd(sheet.narrow && state.messages.length === 0)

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
  const peek = sheet.level === 'peek'
  // Out of reach while the sheet is down, also for the keyboard and screen readers.
  const down = peek && !sheet.dragging
  const shut = !down ? '' : sheet.style ? 'max-md:invisible' : 'max-md:hidden'
  const tasked = state.execution.phase !== 'idle'

  return (
    <section
      aria-label="巡检助手"
      style={sheet.style}
      className={`surface absolute bottom-4 right-4 top-20 z-10 flex w-[392px] flex-col rounded-2xl max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:h-auto max-md:w-full max-md:overflow-hidden max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0 max-md:pb-[env(safe-area-inset-bottom)] ${sheet.dragging ? '' : 'max-md:transition-[height] max-md:duration-200'}`}
    >
      <div ref={sheet.headRef} className="max-md:shrink-0 max-md:cursor-grab max-md:touch-none max-md:select-none">
      <header className="relative flex items-center gap-1 border-b border-line px-4 py-2.5 max-md:h-[45px] max-md:py-0 max-md:pr-1.5">
        {/* Phones: the whole row is one button, with the handle drawn at its top. */}
        <button aria-label={{ peek: '打开对话', half: '展开对话', full: '收起对话' }[sheet.level]} onClick={() => sheet.manual(nextLevel[sheet.level])} className="absolute inset-0 md:hidden">
          <span className="absolute left-1/2 top-2 h-[5px] w-12 -translate-x-1/2 rounded-full bg-faint" />
        </button>
        <h2 className="flex flex-1 items-center gap-2 text-[15px] font-semibold max-md:pointer-events-none max-md:relative max-md:pt-1"><AiAvatar />巡检助手</h2>
        {!empty && (
          <button onClick={() => dispatch({ type: 'reset' })} className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-raised hover:text-ink max-md:relative ${TOUCH}`}>
            <Icon d={ICONS.reset} size={13} />重新开始
          </button>
        )}
        <button aria-label="收起对话" title="收起对话" onClick={onCollapse} className="rounded-lg p-2 text-muted hover:bg-raised hover:text-ink max-md:hidden">
          <Icon d={ICONS.panel} />
        </button>
      </header>

      <MissionPanel compact={!peek} />
      </div>

      <div ref={scroller} onScroll={onScroll} className={`thin-scroll min-h-0 flex-1 overflow-y-auto max-md:overscroll-contain ${shut}`} aria-live="polite">
        <div ref={content} className="flex flex-col gap-4 px-4 pb-5 pt-4 max-md:gap-3 max-md:pt-3">
        {!state.messages.some(isEvent) && (
          <div className="flex items-center justify-between gap-3 md:hidden">
            <span className="whitespace-nowrap text-[13px] text-muted">演示场景</span>
            <div className="w-52"><ScenarioSwitch /></div>
          </div>
        )}
        {empty && (
          <div className="space-y-3 max-md:space-y-2">
            <p className="text-sm leading-relaxed text-muted">港区有 3 台无人机。说出要巡检的区域和选设备的条件，我来筛选并准备任务。下发前都由你确认。</p>
            <h3 className="pt-2 text-[13px] max-md:pt-0 text-muted">你可以这样问</h3>
            <div className="space-y-2">
              {PROMPTS.map((p) => <PromptOption key={p} text={p} onSend={send} />)}
            </div>
            <p className="text-[13px] leading-relaxed text-muted">也可以先点地图上的设备或 A区，加入对话后再提问。</p>
          </div>
        )}
        {groupChat(state.messages).map((x) => x.kind === 'record' ? <ExecutionRecord key={x.id} events={x.events} /> : <Message key={x.message.id} message={x.message} />)}
        {state.pending && (
          <p className="flex items-center gap-2 text-sm text-muted">
            <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="wait-dot" />)}</span>
            正在核对设备数据…
          </p>
        )}
        </div>
      </div>

      {/* Lowered: the input stays, with the prompts side by side, each in full because a tap sends it. A running task shows its progress instead. */}
      <div ref={sheet.footRef} className={`max-md:shrink-0 ${down && tasked ? 'max-md:hidden' : ''}`}>
      {empty && peek && !state.selected && (
        <div aria-label="提示" className="flex gap-2 overflow-x-auto px-2 pt-2 [scrollbar-width:none] md:hidden">
          {PROMPTS.map((p) => (
            <button key={p} onClick={() => send(p)} className={`min-h-11 max-w-[82%] shrink-0 rounded-lg px-3.5 py-2 text-left text-sm leading-[22px] ${STYLE.secondary}`}>{p}</button>
          ))}
        </div>
      )}
      <form className={`border-t border-line p-3 max-md:p-2 ${peek ? 'max-md:border-t-0' : ''}`} onSubmit={(e) => { e.preventDefault(); submit(text) }}>
        {/* Only the text field lights up the frame, so there is never a second blue outline. */}
        <div className="rounded-xl border border-edge bg-field p-1.5 pl-3 has-[textarea:focus]:border-zone has-[textarea:focus]:shadow-[0_0_0_1px_theme(colors.zone)]">
          {state.context.length > 0 && (
            <div className="-ml-1.5 mb-1 flex flex-wrap gap-1.5">
              {state.context.map((c) => (
                <span key={c.id} className={`flex items-center whitespace-nowrap rounded-md pl-2 text-[13px] ${STYLE.selected}`}>
                  @{refName(c)}
                  <button type="button" aria-label={`移除${refName(c)}`} onClick={() => dispatch({ type: 'removeContext', target: c })} className="p-1.5 hover:text-white max-md:flex max-md:h-11 max-md:w-11 max-md:items-center max-md:justify-center">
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
              onFocus={() => sheet.auto('full')}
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
              className="min-w-0 flex-1 resize-none bg-transparent py-1 text-sm leading-relaxed outline-none max-md:h-11 max-md:py-2.5 max-md:text-base max-md:leading-6 placeholder:text-faint focus-visible:outline-none"
            />
            {hint && !text && (
              <button type="button" title="按键盘 → 也可以填入" onClick={fill} className={`flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13px] text-muted hover:bg-raised hover:text-ink ${TOUCH}`}>
                <Icon d={ICONS.arrow} size={13} />填入
              </button>
            )}
            <button aria-label="发送" disabled={!text.trim() || state.pending} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg max-md:h-11 max-md:w-11 ${STYLE.primary}`}>
              <Icon d={ICONS.send} />
            </button>
          </div>
        </div>
      </form>
      </div>
    </section>
  )
}
