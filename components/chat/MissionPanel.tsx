'use client'

import { Battery } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { MODE_LABEL, PHASE_LABEL, formatDuration, formatMeters, formatStart, progressInfo, stepFill } from '@/lib/rules'
import { DEMO_SPEED, useStore } from '@/lib/store'
import type { Execution } from '@/types/schema'
import { EntityChip } from './EntityChip'

const STEPS = ['确认', '下发', '飞往A区', '巡检', '完成']
const STEP_OF: Record<Execution['phase'], number> = {
  idle: 0, scheduled: 1, dispatching: 1, transit: 2, inspecting: 3, link_lost: 3, reconnecting: 3, ended: 3, completed: 5,
}

/** Pinned above the chat while a task exists, so progress never scrolls away. `compact` leaves out the step names on phones. */
export function MissionPanel({ compact }: { compact: boolean }) {
  const { state, dispatch, now } = useStore()
  const { draft, execution: e } = state
  const info = progressInfo(e)
  if (!draft || !info || e.phase === 'idle') return null

  const device = state.devices.find((d) => d.id === draft.deviceId)!
  const lost = e.phase === 'link_lost' || e.phase === 'ended'
  const tone = lost ? 'text-danger' : e.phase === 'reconnecting' ? 'text-ink' : 'text-ok'
  const cut = lost || e.phase === 'reconnecting'
  const current = STEP_OF[e.phase]

  return (
    <section aria-label="任务执行状态" className={`border-b px-4 py-3 max-md:py-2.5 ${lost ? 'border-danger/40 bg-dangerPanel' : 'border-line bg-raised'}`}>
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <p><EntityChip target={{ kind: 'device', id: draft.deviceId }} /> 巡检 <EntityChip target={{ kind: 'zone', id: draft.zoneId }} /></p>
        <span className={`text-sm font-semibold ${tone}`}>{PHASE_LABEL[e.phase]}</span>
      </div>

      <ol className={`mt-3 grid grid-cols-5 gap-1.5 text-xs ${compact ? 'max-md:hidden' : ''}`}>
        {STEPS.map((label, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={label} className={active ? (lost ? 'text-danger' : 'text-ink') : done ? 'text-ink' : 'text-faint'}>
              {/* A step in progress has a light track. Flying fills it by distance, and it stops where the link was lost. */}
              <span className={`mb-1.5 block h-1 overflow-hidden rounded-full ${done ? 'bg-ok' : active ? (cut ? 'bg-danger/30' : 'bg-ok/30') : 'bg-line'}`}>
                {active && <span className={`block h-full origin-left ${cut ? 'bg-danger' : 'bg-ok'}`} style={{ transform: `scaleX(${stepFill(e)})` }} />}
              </span>
              <span className="flex items-center gap-0.5 whitespace-nowrap">
                {done && <Icon d={ICONS.check} size={11} />}
                {label}
              </span>
            </li>
          )
        })}
      </ol>

      {e.phase === 'scheduled' || e.phase === 'dispatching' ? (
        <p className="mt-2.5 text-[13px] text-muted">{formatStart(draft.startTime, now)} · {MODE_LABEL[draft.mode]} · {formatMeters(e.route!.lengthM)}，不含返程</p>
      ) : (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] tabular-nums">
          <span>航线已飞 {info.percent}%</span>
          <span className="text-muted">航点 {info.reached}/{e.route!.waypoints.length}</span>
          {(e.phase === 'transit' || e.phase === 'inspecting') && <span className="text-muted">剩余 {formatDuration(info.leftSec)}</span>}
          <Battery device={device} />
        </div>
      )}

      {e.phase === 'scheduled' && (
        <div className="mt-3 flex gap-2">
          <button onClick={() => dispatch({ type: 'cancelTask' })} className={`h-9 rounded-lg px-3 text-[13px] max-md:h-11 ${STYLE.secondary}`}>取消任务</button>
          <button onClick={() => dispatch({ type: 'start', now: Date.now() })} className={`h-9 flex-1 rounded-lg px-3 text-[13px] max-md:h-11 ${STYLE.secondary}`}>演示：跳到开始时间</button>
        </div>
      )}
      {(e.phase === 'transit' || e.phase === 'inspecting') && <p className={`mt-1.5 text-xs text-muted ${compact ? 'max-md:hidden' : ''}`}>演示按 {DEMO_SPEED} 倍速播放</p>}
    </section>
  )
}
