import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Point } from '@/types/schema'

export type Camera = { x: number; y: number; k: number }
export type Insets = { top: number; right: number; bottom: number; left: number }
type Box = { x0: number; y0: number; x1: number; y1: number }

const MAX = 3
const HOME: Box = { x0: 110, y0: 120, x1: 1330, y1: 890 }
/** Phones, and tablets with the chat open: exactly the three devices and the zone, with room in pixels for their labels. */
const TIGHT_HOME: Box = { x0: 420, y0: 206, x1: 1216, y1: 792 }
const TIGHT_LABELS: Insets = { top: 38, right: 44, bottom: 56, left: 52 }

/**
 * Pan / zoom / fly-to. The camera centre maps to the middle of the area that
 * the floating panels leave free, so a focused object is never hidden behind one.
 */
export function useCamera(insets: Insets, phone: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [cam, setCam] = useState<Camera | null>(null)
  const camRef = useRef<Camera | null>(null)
  /** Where the camera is, or where it is flying to. */
  const goal = useRef<Camera | null>(null)
  const raf = useRef(0)
  const touched = useRef(false)

  const set = useCallback((c: Camera) => {
    camRef.current = c
    setCam(c)
  }, [])

  const free = { w: size.w - insets.left - insets.right, h: size.h - insets.top - insets.bottom }
  const center = { x: insets.left + free.w / 2, y: insets.top + free.h / 2 }
  const tight = phone || free.w < 480
  const env = useRef({ free, center, insets, size, tight })
  env.current = { free, center, insets, size, tight }
  const clampK = useCallback((k: number) => Math.min(MAX, Math.max(env.current.tight ? 0.12 : 0.35, k)), [])

  const fitted = useCallback((b: Box): Camera => {
    const { free } = env.current
    return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, k: clampK(Math.min(free.w / (b.x1 - b.x0), free.h / (b.y1 - b.y0))) }
  }, [clampK])

  const overview = useCallback((): Camera => {
    const { free, tight } = env.current
    if (!tight) return fitted(HOME)
    const b = TIGHT_HOME
    const l = TIGHT_LABELS
    const k = clampK(Math.min((free.w - l.left - l.right) / (b.x1 - b.x0), (free.h - l.top - l.bottom) / (b.y1 - b.y0)))
    return { x: (b.x0 + b.x1) / 2 - (l.left - l.right) / 2 / k, y: (b.y0 + b.y1) / 2 - (l.top - l.bottom) / 2 / k, k }
  }, [fitted, clampK])

  const flyTo = useCallback((to: Camera) => {
    cancelAnimationFrame(raf.current)
    goal.current = to
    const from = camRef.current
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return set(to)
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 520)
      const e = 1 - (1 - p) ** 3
      set({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k * (to.k / from.k) ** e })
      if (p < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [set])

  const flyToBox = useCallback((b: Box) => { touched.current = true; flyTo(fitted(b)) }, [flyTo, fitted])
  const home = useCallback(() => { touched.current = false; flyTo(overview()) }, [flyTo, overview])

  /** True if a world box plus its labels (extra pixels around it) lies fully inside the free area. */
  const shows = useCallback((b: Box, label: Insets) => {
    const c = goal.current
    if (!c) return false
    const { center, insets, size } = env.current
    const x = (v: number) => (v - c.x) * c.k + center.x
    const y = (v: number) => (v - c.y) * c.k + center.y
    return (
      x(b.x0) - label.left >= insets.left && x(b.x1) + label.right <= size.w - insets.right &&
      y(b.y0) - label.top >= insets.top && y(b.y1) + label.bottom <= size.h - insets.bottom
    )
  }, [])

  const zoomAt = useCallback((factor: number, at?: Point) => {
    const c = camRef.current
    if (!c) return
    cancelAnimationFrame(raf.current)
    touched.current = true
    const { center } = env.current
    const p = at ?? center
    const k = clampK(c.k * factor)
    const wx = (p.x - center.x) / c.k + c.x
    const wy = (p.y - center.y) / c.k + c.y
    goal.current = { x: wx - (p.x - center.x) / k, y: wy - (p.y - center.y) / k, k }
    set(goal.current)
  }, [set, clampK])

  useEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Keep the overview fitted until the user moves the map themselves.
  useEffect(() => {
    if (!size.w) return
    if (!camRef.current) set((goal.current = overview()))
    else if (!touched.current) flyTo(overview())
  }, [size.w, size.h, insets.right, phone, overview, flyTo, set])

  // Phones: the free area changes with the sheet. Start from what is on screen now, so the map glides instead of jumping.
  const before = useRef(center)
  useLayoutEffect(() => {
    const from = before.current
    before.current = center
    const c = camRef.current
    if (!phone || !c || (from.x === center.x && from.y === center.y)) return
    const to = goal.current!
    set({ ...c, x: c.x + (center.x - from.x) / c.k, y: c.y + (center.y - from.y) / c.k })
    flyTo(touched.current ? to : overview())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, center.x, center.y, free.h, overview, flyTo, set])

  useEffect(() => {
    const el = ref.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    el.addEventListener('wheel', wheel, { passive: false })

    // Capture only after real movement, so clicks still reach markers.
    let last: Point | null = null
    let dragging = false
    // Two fingers: zoom around the point between them.
    const fingers = new Map<number, Point>()
    const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } } }
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'touch') fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (e.button === 0) { last = { x: e.clientX, y: e.clientY }; dragging = false }
    }
    const move = (e: PointerEvent) => {
      if (fingers.size === 2 && fingers.has(e.pointerId)) {
        const was = spread().d
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const { d, at } = spread()
        const r = el.getBoundingClientRect()
        dragging = true
        last = null
        if (was > 0) zoomAt(d / was, { x: at.x - r.left, y: at.y - r.top })
        return
      }
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (!last || !camRef.current) return
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      if (!dragging && Math.hypot(dx, dy) < 4) return
      if (!dragging) { dragging = true; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf.current) }
      touched.current = true
      last = { x: e.clientX, y: e.clientY }
      const c = camRef.current
      goal.current = { ...c, x: Math.min(1700, Math.max(-100, c.x - dx / c.k)), y: Math.min(1100, Math.max(-100, c.y - dy / c.k)) }
      set(goal.current)
    }
    const up = (e: PointerEvent) => { fingers.delete(e.pointerId); last = null }
    const click = (e: MouseEvent) => { if (dragging) { e.stopPropagation(); dragging = false } }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
    }
  }, [set, zoomAt])

  const view = (c: Camera | null) => (p: Point): Point => ({
    x: (p.x - (c?.x ?? 0)) * (c?.k ?? 1) + center.x,
    y: (p.y - (c?.y ?? 0)) * (c?.k ?? 1) + center.y,
  })
  const project = view(cam)
  /** Same, for where the camera will be after the current flight. */
  const projectGoal = view(goal.current)

  return { ref, tight, cam, goal, size, center, project, projectGoal, flyTo, flyToBox, shows, home, zoomAt }
}
