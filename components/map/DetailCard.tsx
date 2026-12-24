'use client'

import { Battery, Connection } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { NB, deviceTaskLabel, sameRef, taskNote, zoneDistance } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { EntityRef } from '@/types/schema'

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 text-[13px]">
    <dt className="text-muted">{label}</dt>
    <dd className="text-right tabular-nums">{children}</dd>
  </div>
)

export function DetailCard({ target, onAdd }: { target: EntityRef; onAdd: () => void }) {
  const { state, dispatch } = useStore()
  const added = state.context.some((c) => sameRef(c, target))
  const device = target.kind === 'device' ? state.devices.find((d) => d.id === target.id)! : null
  const note = device && taskNote(state, device)
  const xs = state.zone.polygon.map((p) => p.x)
  const ys = state.zone.polygon.map((p) => p.y)

  return (
    <div className="surface rise w-60 rounded-xl p-3.5 max-md:w-full max-md:px-3.5 max-md:py-2.5">
      <div className="mb-2.5 flex items-center justify-between max-md:mb-0">
        <h2 className="text-[15px] font-semibold">{device?.name ?? state.zone.name}</h2>
        <button aria-label="关闭详情" className="-m-1.5 rounded p-1.5 text-muted hover:text-ink max-md:-my-1.5 max-md:-mr-3 max-md:p-[15px]" onClick={() => dispatch({ type: 'select', target: null })}>
          <Icon d={ICONS.close} size={14} />
        </button>
      </div>
      <dl className="space-y-1.5 max-md:grid max-md:grid-cols-2 max-md:gap-x-5 max-md:gap-y-1 max-md:space-y-0">
        {device ? (
          <>
            <Row label="连接"><Connection device={device} /></Row>
            <Row label="电量"><Battery device={device} /></Row>
            <Row label="当前任务">{deviceTaskLabel(state, device)}</Row>
            <Row label={device.connection === 'online' ? '距 A区' : '最后位置距 A区'}>{zoneDistance(device, state) === null ? '在 A区内' : `约 ${zoneDistance(device, state)}${NB}m`}</Row>
          </>
        ) : (
          <>
            <Row label="类型">巡检区域</Row>
            <Row label="位置">集装箱堆场</Row>
            <Row label="范围">约 {Math.max(...xs) - Math.min(...xs)} × {Math.max(...ys) - Math.min(...ys)} m</Row>
          </>
        )}
      </dl>
      {note && <p className="mt-2.5 border-t border-line pt-2.5 text-[13px] leading-relaxed max-md:mt-2 max-md:pt-2 max-md:leading-snug">{note}</p>}
      <button
        disabled={added}
        onClick={() => { dispatch({ type: 'addContext', target }); onAdd() }}
        className={`mt-3 w-full rounded-lg py-2 text-[13px] font-medium max-md:mt-2 max-md:h-11 ${STYLE.secondary}`}
      >
        {added ? '已加入对话' : '加入对话'}
      </button>
    </div>
  )
}
