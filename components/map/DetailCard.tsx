'use client'

import { Battery, ICONS, Icon, StatusDot } from '@/components/ui'
import { distToPolygon } from '@/lib/geo'
import { deviceTaskLabel, sameRef, taskNote } from '@/lib/rules'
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
    <div className="surface rise w-60 rounded-xl p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">{device?.name ?? state.zone.name}</h2>
        <button aria-label="关闭详情" className="-m-1.5 rounded p-1.5 text-muted hover:text-ink" onClick={() => dispatch({ type: 'select', target: null })}>
          <Icon d={ICONS.close} size={14} />
        </button>
      </div>
      <dl className="space-y-1.5">
        {device ? (
          <>
            <Row label="连接">
              <span className="inline-flex items-center gap-1.5"><StatusDot device={device} />{device.connection === 'online' ? '在线' : '离线'}</span>
            </Row>
            <Row label="电量"><Battery device={device} /></Row>
            <Row label="当前任务">{deviceTaskLabel(state, device)}</Row>
            <Row label={device.connection === 'online' ? '距 A区' : '最后位置距 A区'}>约 {Math.round(distToPolygon(device.position, state.zone.polygon))} m</Row>
          </>
        ) : (
          <>
            <Row label="类型">巡检区域</Row>
            <Row label="位置">集装箱堆场</Row>
            <Row label="范围">约 {Math.max(...xs) - Math.min(...xs)} × {Math.max(...ys) - Math.min(...ys)} m</Row>
          </>
        )}
      </dl>
      {note && <p className="mt-2.5 border-t border-line pt-2.5 text-[13px] leading-relaxed">{note}</p>}
      <button
        disabled={added}
        onClick={() => { dispatch({ type: 'addContext', target }); onAdd() }}
        className="mt-3 w-full rounded-lg border border-line bg-raised py-2 text-[13px] font-medium hover:border-faint disabled:text-muted"
      >
        {added ? '已加入对话' : '加入对话'}
      </button>
    </div>
  )
}
