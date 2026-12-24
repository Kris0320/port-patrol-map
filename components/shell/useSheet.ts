import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { aboveKeyboard, mayMove, settle, sheetHeights, type Level } from '@/lib/sheet'
import { useStore } from '@/lib/store'

const QUERY = '(max-width: 767.98px)'
const watch = (cb: () => void) => {
  const m = matchMedia(QUERY)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}
/** Closes the on-screen keyboard. */
const dropFocus = () => { if (document.activeElement instanceof HTMLTextAreaElement) document.activeElement.blur() }

export const useNarrow = () => useSyncExternalStore(watch, () => matchMedia(QUERY).matches, () => false)

/** Height of the chat sheet on phones: set by dragging, by its buttons, or by what happens in the task. */
export function useSheet(narrow: boolean) {
  const { state } = useStore()
  const [level, setLevel] = useState<Level>('peek')
  const [drag, setDrag] = useState<number | null>(null)
  const [screen, setScreen] = useState({ h: 0, visible: 0, keyboard: { open: false, bottom: 0 } })
  /** Height of the parts that never scroll, plus the safe area below them. */
  const [low, setLow] = useState(0)
  const headRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const byUser = useRef(-Infinity)

  const auto = useCallback((to: Level, urgent = false) => {
    if (mayMove(Date.now(), byUser.current, urgent)) setLevel(to)
  }, [])
  const manual = useCallback((to: Level) => {
    byUser.current = Date.now()
    if (to !== 'full') dropFocus()
    setLevel(to)
  }, [])

  // The on-screen keyboard shrinks the visual viewport only, so the sheet has to be lifted above it.
  useEffect(() => {
    if (!narrow) return
    const vv = window.visualViewport
    const read = () => {
      const h = document.documentElement.clientHeight
      const visible = vv ? vv.height : h
      setScreen({ h, visible, keyboard: vv && vv.scale < 1.05 ? aboveKeyboard(h, vv.height, vv.offsetTop) : { open: false, bottom: 0 } })
    }
    read()
    const targets = [window, vv].filter((t): t is NonNullable<typeof t> => !!t)
    targets.forEach((t) => t.addEventListener('resize', read))
    vv?.addEventListener('scroll', read)
    return () => {
      targets.forEach((t) => t.removeEventListener('resize', read))
      vv?.removeEventListener('scroll', read)
    }
  }, [narrow])

  useLayoutEffect(() => {
    if (!narrow) return
    const el = headRef.current!
    const foot = footRef.current!
    const read = () => setLow(el.offsetHeight + foot.offsetHeight + (parseFloat(getComputedStyle(el.parentElement!).paddingBottom) || 0))
    const ro = new ResizeObserver(read)
    ro.observe(el)
    ro.observe(foot)
    read()
    return () => ro.disconnect()
  }, [narrow])

  const { phase } = state.execution
  // Sending is a new request, so the answer may move the sheet even right after a drag.
  useEffect(() => {
    if (!narrow || !state.pending) return
    byUser.current = -Infinity
    dropFocus()
    setLevel('half')
  }, [narrow, state.pending])
  // The task card has to be read as a whole before confirming.
  const toCheck = !!state.draft?.startTime && phase === 'idle' && !state.pending
  useEffect(() => { if (toCheck) auto('full') }, [toCheck, auto])
  const tapped = state.focus?.tap ? state.focus.nonce : null
  useEffect(() => { if (tapped !== null) auto('peek') }, [tapped, auto])
  const confirmed = phase !== 'idle'
  useEffect(() => { if (confirmed) auto('peek') }, [confirmed, auto])
  // The decision is urgent, and both buttons have to be in view.
  useEffect(() => { if (phase === 'link_lost') auto('half', true) }, [phase, auto])

  const heights = sheetHeights(screen.h, low)
  const at = useRef({ heights, level })
  at.current = { heights, level }

  // Drag by the head. Buttons in it still work: a drag starts only after real movement.
  useEffect(() => {
    if (!narrow) return
    const el = headRef.current!
    let start: { y: number; h: number } | null = null
    let last = { y: 0, t: 0 }
    let speed = 0
    let moved = false
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      start = { y: e.clientY, h: el.parentElement!.offsetHeight }
      last = { y: e.clientY, t: e.timeStamp }
      speed = 0
      moved = false
    }
    const height = (y: number) => {
      const { peek, full } = at.current.heights
      return Math.max(peek, Math.min(full, start!.h + start!.y - y))
    }
    const move = (e: PointerEvent) => {
      if (!start || (!moved && Math.abs(e.clientY - start.y) < 5)) return
      if (!moved) { moved = true; el.setPointerCapture(e.pointerId) }
      const dt = e.timeStamp - last.t
      if (dt > 0) speed = 0.6 * ((last.y - e.clientY) / dt) + 0.4 * speed
      last = { y: e.clientY, t: e.timeStamp }
      setDrag(height(e.clientY))
    }
    const up = (e: PointerEvent) => {
      if (start && moved) {
        if (e.timeStamp - last.t > 100) speed = 0
        manual(settle(height(last.y), speed, at.current.heights))
        setDrag(null)
      }
      start = null
      setTimeout(() => { moved = false }) // the click that ends a mouse drag comes first; a touch drag has none
    }
    const click = (e: MouseEvent) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false } }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
    }
  }, [narrow, manual])

  const wanted = drag ?? heights[level]
  return {
    narrow,
    level,
    dragging: drag !== null,
    headRef,
    footRef,
    auto,
    manual,
    /** Undefined until measured; the stylesheet then shows the lowered sheet. */
    style: narrow && screen.h && low
      ? { height: screen.keyboard.open ? Math.min(wanted, screen.visible - 8) : wanted, bottom: screen.keyboard.bottom }
      : undefined,
    /** Part of the map the sheet covers. The full sheet hides the map anyway, so the map stays as it was for half. */
    covers: level === 'peek' ? heights.peek : heights.half,
  }
}
export type Sheet = ReturnType<typeof useSheet>
