'use client'

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Battery, Connection, RING, RING_DIM, RING_FAINT } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { COLORS, ZONE_FILL } from '@/lib/colors'
import { distToPolygon, insidePolygon } from '@/lib/geo'
import { LABEL_GAP, flyingLabel, placeCard, placeLabel, type Rect } from '@/lib/placement'
import { MODE_LABEL, connectionOf, currentRoute, progressInfo, PHASE_LABEL, emphasised, formatStart, mapTag, sameRef } from '@/lib/rules'
import type { Level } from '@/lib/sheet'
import { useStore } from '@/lib/store'
import type { Device, EntityRef, Execution, Point } from '@/types/schema'
import { BERTHS, BaseMap } from './BaseMap'
import { DetailCard } from './DetailCard'
import { RouteLayer, takeoffLabel } from './RouteLayer'
import { useCamera, type Insets } from './useCamera'

const CARD_W = 240
const ZONE_REF: EntityRef = { kind: 'zone', id: 'zoneA' }
const toPath = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')

type Props = { insets: Insets; onAddContext: () => void; /** Phone layout. */ narrow: boolean; sheet: Level }

export function MapView({ insets: panels, onAddContext, narrow, sheet }: Props) {
  const { state, dispatch, now } = useStore()
  const card = useRef<HTMLDivElement>(null)
  const [cardH, setCardH] = useState(240)
  /** Measured size of every label on the map, by device id or `zone`. */
  const [labels, setLabels] = useState<Record<string, { w: number; h: number }>>({})
  useLayoutEffect(() => { if (card.current) setCardH(card.current.offsetHeight) })
  // Phones: details sit on top of the lowered sheet, and the map keeps clear of both.
  const docked = narrow && sheet === 'peek' && !!state.selected
  const insets = docked ? { ...panels, bottom: panels.bottom + cardH + 8 } : panels
  const { ref, tight, cam, goal, size, center, project, projectGoal, flyTo, flyToBox, shows, home, zoomAt } = useCamera(insets, narrow)
  const { devices, zone, selected, focus } = state
  useLayoutEffect(() => {
    const next = Object.fromEntries([...ref.current!.querySelectorAll<HTMLElement>('[data-label]')].map((e) => [e.dataset.label!, { w: e.offsetWidth, h: e.offsetHeight }]))
    if (JSON.stringify(next) !== JSON.stringify(labels)) setLabels(next)
  })

  useEffect(() => {
    if (!focus) return
    const t = focus.target
    // Already fully visible: highlight it, but leave the map where it is.
    if (t.kind === 'device') {
      const p = devices.find((d) => d.id === t.id)!.position
      const { w, h } = labels[t.id] ?? { w: 0, h: 0 }
      if (shows({ x0: p.x, x1: p.x, y0: p.y, y1: p.y }, { left: w / 2, right: w / 2, top: 26, bottom: LABEL_GAP + h })) return
      if (state.draft) home() // Keep the task device in view while checking another one.
      else flyTo({ ...p, k: narrow ? 0.6 : 1.05 })
    } else {
      const xs = zone.polygon.map((p) => p.x)
      const ys = zone.polygon.map((p) => p.y)
      if (shows({ x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }, { left: 0, right: 0, top: 34, bottom: 0 })) return
      const m = narrow ? 50 : 160
      flyToBox({ x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, y0: Math.min(...ys) - (narrow ? 110 : 140), y1: Math.max(...ys) + (narrow ? 50 : 140) })
    }
    // Runs once per focus command, not when devices move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  // Show the overview when a route appears or the task switches device in the card.
  const route = currentRoute(state)
  const hasRoute = !!route
  const taskDevice = state.draft?.startTime ? state.draft.deviceId : null
  useEffect(() => { if (hasRoute || taskDevice) home() }, [hasRoute, taskDevice, home])

  // A new screening result compares all devices, so all of them must be in view.
  const { analysis } = state
  useEffect(() => { if (analysis) home() }, [analysis, home])

  const emph = emphasised(state)
  const dimmed = (r: EntityRef) => emph.length > 0 && !emph.some((e) => sameRef(e, r)) && !sameRef(selected, r)
  const zonePts = zone.polygon.map(project)
  /** A screening result is on screen and nothing has been sent out yet. */
  const screened = !!analysis && state.execution.phase === 'idle'
  const zoneWidth = Math.max(...zonePts.map((p) => p.x)) - Math.min(...zonePts.map((p) => p.x))
  // Counts screening results. The hint plays when the count changes, so later choices about the task do not repeat it.
  const result = useRef({ analysis, count: 0 })
  if (result.current.analysis !== analysis) result.current = { analysis, count: result.current.count + 1 }
  const hint = analysis ? result.current.count : null
  const zoneOn = emph.length > 0 || sameRef(selected, ZONE_REF)
  const selectedDevice = selected?.kind === 'device' ? devices.find((d) => d.id === selected.id)! : null

  // Phones: when the details open or the sheet moves, the selected device must still be in the free part of the map.
  useEffect(() => {
    if (!docked || !selectedDevice || !goal.current) return
    const p = selectedDevice.position
    if (!shows({ x0: p.x, x1: p.x, y0: p.y, y1: p.y }, { left: 40, right: 40, top: 26, bottom: 54 })) flyTo({ ...p, k: goal.current.k })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docked, selectedDevice?.id, insets.bottom])

  // Straight line from the selected device to the closest point of the zone border.
  const link = selectedDevice && !insidePolygon(selectedDevice.position, zone.polygon) && {
    a: project(selectedDevice.position),
    b: nearestOnBorder(project(selectedDevice.position), zonePts),
    m: Math.round(distToPolygon(selectedDevice.position, zone.polygon)),
  }

  // Too small for full labels: name and battery only, the rest is in the details.
  const crowded = tight && (cam?.k ?? 1) < 0.6
  const flying = (d: Device) => state.draft?.deviceId === d.id && (state.execution.phase === 'transit' || state.execution.phase === 'inspecting')

  /** Labels keep off the waypoint numbers, the zone and berth names, and each other. The one in flight stays under its device, and the rest do not react to it. */
  const labelRects = (to: (p: Point) => Point) => {
    const box = (p: Point, r: number): Rect => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r })
    const free = { x: insets.left, y: insets.top, w: size.w - insets.left - insets.right, h: size.h - insets.top - insets.bottom }
    const name = to(zone.polygon[0])
    const blocks = [
      ...(route ? route.waypoints.map((w) => box(to(w), crowded ? 9 : 12)) : []),
      ...(route && state.execution.phase !== 'idle' && state.execution.phase !== 'scheduled' ? [takeoffLabel(to(route.path[0]), crowded, state.execution.progress > 0)] : []),
      ...(labels.zone ? [{ x: name.x, y: name.y - 34, ...labels.zone }] : []),
    ]
    if (!crowded) for (const b of BERTHS) {
      const a = to({ x: b.x - 36, y: b.y - 16 }), c = to({ x: b.x + 36, y: b.y + 6 })
      blocks.push({ ...a, w: c.x - a.x, h: c.y - a.y })
    }
    const placed: Record<string, Rect> = {}
    for (const d of devices) {
      const size = labels[d.id] ?? { w: 0, h: 0 }
      if (flying(d)) { placed[d.id] = flyingLabel(to(d.position), size, free); continue }
      const others = devices.filter((o) => o !== d && !flying(o)).map((o) => box(to(o.position), 21))
      placed[d.id] = placeLabel(to(d.position), size, free, [...blocks, ...others])
      blocks.push(placed[d.id])
    }
    return placed
  }

  // The card is placed for where the camera is going, so it does not jump during a flight.
  const cardAt = () => {
    const zoneGoal = zone.polygon.map(projectGoal)
    const rects = labelRects(projectGoal)
    /** Circle and label together. */
    const marker = (d: Device): Rect => {
      const p = projectGoal(d.position)
      const l = rects[d.id]
      const x = Math.min(p.x - 26, l.x), y = Math.min(p.y - 26, l.y)
      return { x, y, w: Math.max(p.x + 26, l.x + l.w) - x, h: Math.max(p.y + 26, l.y + l.h) - y }
    }
    const xs = zoneGoal.map((p) => p.x)
    const ys = zoneGoal.map((p) => p.y)
    const zoneBox = { x: Math.min(...xs), y: Math.min(...ys) - 34, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) + 34 }
    const free = { x: insets.left, y: insets.top, w: size.w - insets.left - insets.right - 16, h: size.h - insets.top - insets.bottom }
    return placeCard(selectedDevice ? marker(selectedDevice) : zoneBox, { w: CARD_W, h: cardH }, free, {
      zone: zoneGoal,
      route: route ? route.path.map(projectGoal) : [],
      waypoints: route ? route.waypoints.map(projectGoal) : [],
      others: [
        ...devices.filter((d) => d !== selectedDevice).map(marker),
        { x: size.w - insets.right - 40, y: size.h - 126, w: 40, h: 126 }, // zoom buttons
      ],
    })
  }
  const spot = cam && selected && !narrow ? cardAt() : null
  const labelAt = labelRects(project)
  // Stopped, offline or done: the label looks for its spot once, for where the map comes to rest, not again on every frame on the way.
  const stopped = state.execution.phase !== 'idle' && devices.find((d) => d.id === state.draft?.deviceId && !flying(d))
  if (stopped) {
    const now = project(stopped.position), then = projectGoal(stopped.position), spot = labelRects(projectGoal)[stopped.id]
    labelAt[stopped.id] = { ...spot, x: spot.x - then.x + now.x, y: spot.y - then.y + now.y }
  }
  const scale = scaleBar(cam?.k ?? 1)

  return (
    <div
      ref={ref}
      className="absolute inset-0 cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
      // A click on the bare map closes the details. Icons inside buttons are SVG too, and they are not the bare map.
      onClick={(e) => { if (e.target instanceof SVGElement && !e.target.closest('[data-hit], button')) dispatch({ type: 'select', target: null }) }}
    >
      {cam && (
        <>
          {/* Own layer: a moving device must not repaint the whole port. */}
          <svg width={size.w} height={size.h} className="absolute inset-0 will-change-transform" role="img" aria-label="港区示意地图">
            <g transform={`translate(${center.x} ${center.y}) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`}>
              <BaseMap />
            </g>
          </svg>
          <svg width={size.w} height={size.h} className="absolute inset-0" aria-hidden>
            <path
              data-hit
              d={`${toPath(zonePts)} Z`}
              onClick={() => dispatch({ type: 'focus', target: ZONE_REF })}
              className="cursor-pointer transition-[fill-opacity,stroke-width] duration-300"
              fill={COLORS.zone}
              fillOpacity={screened ? ZONE_FILL.screened : zoneOn ? ZONE_FILL.task : ZONE_FILL.rest}
              stroke={COLORS.zone}
              strokeWidth={screened ? 3.5 : zoneOn ? 2.5 : 1.75}
              strokeDasharray="9 6"
            />
            {hint !== null && <path key={hint} d={`${toPath(zonePts)} Z`} className="ping-zone pointer-events-none" style={{ '--grow': 1 + 56 / zoneWidth } as CSSProperties} fill="none" stroke={COLORS.zone} strokeWidth="3" />}
            {route && <RouteLayer small={crowded} route={route} execution={state.execution} project={project} />}
            {link && !route && (
              <path d={toPath([link.a, link.b])} stroke={COLORS.ink} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="3 5" fill="none" />
            )}
          </svg>

          <button
            data-label="zone"
            onClick={() => dispatch({ type: 'focus', target: ZONE_REF })}
            style={{ transform: `translate(${zonePts[0].x}px, ${zonePts[0].y - 34}px)` }}
            className="absolute left-0 top-0 whitespace-nowrap rounded-md bg-label px-2.5 py-1 text-[13px] font-semibold text-zone"
          >
            {zone.name}
            {screened && !state.draft?.startTime && <span className="font-normal text-ink"> · 巡检区域</span>}
            {route && state.draft && !crowded && (
              <span className="ml-2 font-normal tabular-nums text-ink">{state.execution.phase === 'idle' || state.execution.phase === 'scheduled' ? formatStart(state.draft.startTime, now) : PHASE_LABEL[state.execution.phase]} · {MODE_LABEL[state.draft.mode]}</span>
            )}
          </button>

          {link && !route && !narrow && (
            <span
              style={{ transform: `translate(${(link.a.x + link.b.x) / 2}px, ${(link.a.y + link.b.y) / 2}px) translate(-50%, -50%)` }}
              className="pointer-events-none absolute left-0 top-0 rounded bg-panel px-1.5 py-0.5 text-xs tabular-nums"
            >
              {link.m} m
            </span>
          )}

          {devices.map((d) => {
            const r: EntityRef = { kind: 'device', id: d.id }
            return (
              <DeviceMarker
                key={d.id}
                device={d}
                connection={connectionOf(state, d)}
                tag={mapTag(state, d)}
                crowded={crowded}
                tagged={!crowded || !narrow}
                assigned={state.draft?.deviceId === d.id}
                flight={state.draft?.deviceId === d.id ? state.execution : null}
                at={project(d.position)}
                label={labelAt[d.id]}
                dimmed={dimmed(r)}
                screened={screened}
                hint={analysis?.verdicts.some((v) => v.deviceId === d.id && v.eligible) ? hint : null}
                active={sameRef(selected, r)}
                pulse={focus && sameRef(focus.target, r) ? focus.nonce : null}
                onClick={() => dispatch({ type: 'focus', target: r })}
              />
            )
          })}

          {spot && selected && (
            <div
              ref={card}
              className="absolute left-0 top-0 z-10 cursor-default"
              onPointerDown={(e) => e.stopPropagation()}
              style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
            >
              <DetailCard key={selected.id} target={selected} onAdd={onAddContext} />
            </div>
          )}

          {docked && selected && (
            <div ref={card} className="absolute inset-x-2 z-10 cursor-default" onPointerDown={(e) => e.stopPropagation()} style={{ bottom: panels.bottom }}>
              <DetailCard key={selected.id} target={selected} onAdd={onAddContext} />
            </div>
          )}

          {/* Phones: a row above the sheet, on the left where the overview is empty. Gone when the sheet covers the map. */}
          <div
            className={`surface absolute flex rounded-lg ${narrow ? `left-2 ${sheet === 'full' ? 'hidden' : ''}` : 'bottom-4 flex-col'}`}
            style={narrow ? { bottom: insets.bottom } : { right: insets.right }}
          >
            <MapButton label="放大" icon={ICONS.plus} onClick={() => zoomAt(1.35)} />
            <MapButton label="缩小" icon={ICONS.minus} onClick={() => zoomAt(1 / 1.35)} />
            <MapButton label="回到全局视图" icon={ICONS.fit} onClick={home} />
          </div>

          <div className="pointer-events-none absolute bottom-4 left-4 flex items-end gap-4 text-xs text-muted max-md:bottom-auto max-md:left-3 max-md:top-[70px] max-md:text-[11px] max-md:leading-4">
            <div className="max-md:hidden">
              <span className="tabular-nums">{scale.m} m</span>
              <div className="mt-1 h-1.5 border border-t-0 border-muted" style={{ width: scale.px }} />
            </div>
            <span className="max-md:hidden">↑ 北</span>
            <span>示意底图，数据为模拟</span>
          </div>
        </>
      )}
    </div>
  )
}

/** `fit` is a plain dark tag with green words, so a device that fits does not look like a task in progress. */
const TAG = { fit: 'rounded bg-field text-ok', danger: 'rounded bg-dangerTint text-dangerInk', ok: 'rounded bg-okTint text-okInk', warn: 'rounded bg-warnTint text-warnInk', muted: STYLE.tag }

const TASK = '本次任务'

/** Blue ring = the task uses this device. A dark edge keeps the circle apart from the map. */
const outline = (assigned: boolean, active: boolean) =>
  assigned ? `0 0 0 2px ${COLORS.label}, 0 0 0 4.5px ${COLORS.zone}` : active ? `0 0 0 2px ${COLORS.label}` : undefined

function DeviceMarker(p: { device: Device; connection: ReturnType<typeof connectionOf>; tag: ReturnType<typeof mapTag>; assigned: boolean; flight: Execution | null; at: Point; label: Rect; dimmed: boolean; /** Not sent out yet: devices that do not fit step back further. */ screened: boolean; /** Number of the screening result this device fits. */ hint: number | null; active: boolean; crowded: boolean; /** Room for the short result under the label. Phones show it only for the task that runs or the device being looked at. */ tagged: boolean; pulse: number | null; onClick: () => void }) {
  const { device: d } = p
  const moving = p.flight?.phase === 'transit' || p.flight?.phase === 'inspecting'
  const plain = p.crowded && !p.active
  const shown = p.tagged || moving || p.active || (p.assigned && p.flight?.phase !== 'idle')
  const tag = p.tag && shown ? { ...p.tag, text: moving || (p.crowded && p.tag.tone !== 'fit') ? p.tag.text.replace('本次任务 · ', '') : p.tag.text } : null
  const ring = (!p.dimmed ? RING : p.screened ? RING_FAINT : RING_DIM)[p.connection]
  return (
    <button
      data-device={d.id}
      onClick={p.onClick}
      style={{ transform: `translate(${p.at.x}px, ${p.at.y}px) translate(-50%, -19px)`, outlineOffset: p.assigned ? 6.5 : 4 }}
      // Keyboard focus: a white circle outside the blue ring, so the two are never mistaken for each other.
      className={`absolute left-0 top-0 rounded-full focus-visible:outline-ink ${moving ? 'z-[1]' : ''}`}
    >
      <span className="relative block">
        {p.hint !== null && <span key={`hint-${p.hint}`} className="ping-result absolute inset-0 rounded-full border-2 border-ink" />}
        {p.pulse !== null && <span key={p.pulse} className="ping-once absolute inset-0 rounded-full border-2 border-ink" />}
        {moving && (
          <svg className="absolute -inset-4" viewBox="-35 -35 70 70" aria-hidden>
            <path d="M26 -7 L34 0 L26 7 Z" fill={COLORS.ok} transform={`rotate(${progressInfo(p.flight!)!.heading})`} />
          </svg>
        )}
        <span className={`flex h-[38px] w-[38px] items-center justify-center rounded-full border-[2.5px] ${p.active && p.connection === 'online' ? 'border-ink bg-ink text-label' : `bg-label ${ring}`}`} style={{ boxShadow: outline(p.assigned, p.active) }}>
          {/* Being looked at: dark icon on white. The dashed ring stays on dark, where it can be seen. */}
          {p.active && p.connection !== 'online'
            ? <span className="flex h-[29px] w-[29px] items-center justify-center rounded-full bg-ink text-label"><Icon d={ICONS.device} size={18} stroke={1.5} /></span>
            : <Icon d={ICONS.device} size={20} stroke={1.4} />}
        </span>
      </span>
      {/* One label only while flying, so it covers as little of the route as possible. */}
      {/* Placed by its centre, so a longer text grows to both sides. Once the task runs, a new spot is reached by gliding. */}
      <span
        data-label={d.id}
        className={`absolute left-1/2 top-0 flex w-max flex-col items-center gap-0.5 ${p.flight && p.flight.phase !== 'idle' ? 'transition-[translate] duration-200 ease-out motion-reduce:transition-none' : ''}`}
        style={{ translate: `${(p.label.x + p.label.w / 2 - p.at.x).toFixed(2)}px ${(p.label.y - p.at.y + 19).toFixed(2)}px`, transform: 'translateX(-50%)' }}
      >
        {!moving && <span className="flex items-center gap-1.5 whitespace-nowrap rounded-md bg-label px-2 py-1 text-xs">
          <span className="font-medium text-ink">{d.name}</span>
          {!plain && <Connection device={d} />}
          <Battery device={d} short={p.crowded} />
        </span>}
        {tag && <span className={`whitespace-nowrap px-2 py-1 text-xs font-medium ${TAG[tag.tone]}`}>{moving && `${d.name} `}
          {/* Same blue as the ring, so the ring has a name. */}
          {tag.tone === 'fit' && tag.text.startsWith(TASK) ? <><span className="text-zone">{TASK}</span><span className="text-muted"> · </span>{tag.text.slice(TASK.length + 3)}</> : tag.text}
        </span>}
      </span>
    </button>
  )
}

const MapButton = ({ label, icon, onClick }: { label: string; icon: string; onClick: () => void }) => (
  <button aria-label={label} title={label} onClick={onClick} className="flex h-9 w-9 items-center justify-center border-line text-muted hover:text-ink max-md:h-11 max-md:w-11 md:[&:not(:first-child)]:border-t max-md:[&:not(:first-child)]:border-l">
    <Icon d={icon} />
  </button>
)

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

function nearestOnBorder(p: Point, poly: Point[]): Point {
  let best = poly[0]
  let min = Infinity
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2), 0, 1)
    const q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
    const d = Math.hypot(p.x - q.x, p.y - q.y)
    if (d < min) { min = d; best = q }
  })
  return best
}

function scaleBar(k: number) {
  const m = [20, 50, 100, 200, 500].find((v) => v * k >= 56) ?? 500
  return { m, px: m * k }
}
