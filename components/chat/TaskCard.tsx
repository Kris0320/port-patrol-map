'use client'

import { ICONS, Icon, batteryTone } from '@/components/ui'
import { MODE_LABEL, batteryLabel, currentRoute, formatDuration, formatMeters, formatStart, preflight } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { PatrolMode } from '@/types/schema'
import { EntityChip } from './EntityChip'
import { TimePicker } from './TimePicker'

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[60px_1fr] items-start gap-2">
    <span className="pt-2 text-[13px] text-muted">{label}</span>
    <div className="min-w-0">{children}</div>
  </div>
)

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-8 flex-1 whitespace-nowrap rounded-md text-[13px] ${o.value === value ? 'bg-[#1B3654] text-[#CFE4FF]' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Holds no copy of the task: every value is read from the shared draft. */
export function TaskCard({ taskId }: { taskId: string }) {
  const { state, dispatch, now } = useStore()
  const { draft, execution } = state

  if (!draft || draft.id !== taskId)
    return <p className="rounded-lg border border-line px-3 py-2 text-[13px] text-muted">这个任务已取消或被新任务替换。</p>

  const device = state.devices.find((d) => d.id === draft.deviceId)!
  const route = currentRoute(state)
  const issues = preflight(state, now)
  const confirmed = execution.phase !== 'idle'

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-raised">
      <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
        <h3 className="text-sm font-semibold">巡检任务</h3>
        <span className={`text-xs ${confirmed ? 'text-ok' : 'text-muted'}`}>{confirmed ? '已确认' : '待确认'}</span>
      </div>

      {!confirmed && issues.length > 0 && (
        <div role="alert" className="flex gap-2 border-b border-warn/30 bg-[#3A2C12] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#FFDDA3]">
          <span className="pt-0.5"><Icon d={ICONS.alert} size={14} /></span>
          <p>{issues.map((i) => i.message).join('；')}。{issues.some((i) => i.code === 'offline' || i.code === 'battery_below_request') && '请换一台设备。'}</p>
        </div>
      )}

      <dl className="grid grid-cols-[1.1fr_1fr_1.25fr_0.6fr] gap-2 px-3.5 pt-3">
        {[
          ['设备电量', <span key="b" className={batteryTone(device)}>{device.battery}%</span>],
          ['航线长度', route ? formatMeters(route.lengthM) : '—'],
          ['预计用时', route ? formatDuration(route.etaSec) : '—'],
          ['航点', route ? route.waypoints.length : '—'],
        ].map(([k, v]) => (
          <div key={k as string} className="flex flex-col-reverse">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="whitespace-nowrap text-sm font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="border-b border-line px-3.5 pb-2.5 pt-1.5 text-xs text-muted">航线长度和预计用时不含返程</p>

      {confirmed ? (
        <div className="space-y-1 px-3.5 py-3 text-[13px] leading-[1.9]">
          <p><EntityChip target={{ kind: 'device', id: draft.deviceId }} /> 巡检 <EntityChip target={{ kind: 'zone', id: draft.zoneId }} /></p>
          <p>{formatStart(draft.startTime, now)}，{MODE_LABEL[draft.mode]}</p>
        </div>
      ) : (
        <div className="space-y-2.5 px-3.5 py-3">
          <Field label="设备">
            <Segmented
              label="设备"
              value={draft.deviceId}
              options={state.devices.map((d) => ({ value: d.id, label: d.name }))}
              onChange={(deviceId) => dispatch({ type: 'patchDraft', patch: { deviceId } })}
            />
            {device.batterySource === 'last_reported' && <p className="mt-1 text-xs text-muted">电量为{batteryLabel(device)}</p>}
          </Field>
          <Field label="区域"><p className="pt-1.5 text-[13px]"><EntityChip target={{ kind: 'zone', id: draft.zoneId }} /></p></Field>
          <Field label="开始时间">
            <TimePicker value={draft.startTime} onPick={(startTime) => dispatch({ type: 'patchDraft', patch: { startTime } })} />
            {draft.startTime?.type === 'at' && <p className="mt-1 text-xs tabular-nums text-muted">{formatStart(draft.startTime, now)}</p>}
          </Field>
          <Field label="巡检方式">
            <Segmented<PatrolMode>
              label="巡检方式"
              value={draft.mode}
              options={[{ value: 'zigzag', label: MODE_LABEL.zigzag }, { value: 'perimeter', label: MODE_LABEL.perimeter }]}
              onChange={(mode) => dispatch({ type: 'patchDraft', patch: { mode } })}
            />
          </Field>
        </div>
      )}

      <div className="flex gap-2 border-t border-line p-3">
        <button onClick={() => dispatch({ type: 'cancelTask' })} className="h-10 rounded-lg border border-line px-4 text-sm hover:border-faint">取消任务</button>
        {!confirmed && (
          <button
            disabled={issues.length > 0}
            onClick={() => dispatch({ type: 'confirm', now: Date.now() })}
            className="h-10 flex-1 rounded-lg bg-action text-sm font-semibold text-white hover:bg-[#2F74E6] disabled:cursor-not-allowed disabled:bg-[#263340] disabled:text-faint"
          >
            确认下发
          </button>
        )}
      </div>
    </div>
  )
}
