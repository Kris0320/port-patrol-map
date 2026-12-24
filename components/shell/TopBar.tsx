'use client'

import { Battery, Connection } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon, Segmented } from '@/components/ui'
import { deviceBadge } from '@/lib/rules'
import { useStore } from '@/lib/store'

export function TopBar({ onNotes }: { onNotes: () => void }) {
  const { state, dispatch } = useStore()
  const { scenario, dropped } = state
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-2.5 border-b border-line bg-panel px-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-tag text-zone"><Icon d={ICONS.map} size={17} /></span>
        <h1 className="whitespace-nowrap text-base font-bold">港区设备态势</h1>
      </div>
      <span aria-hidden className="h-5 w-px shrink-0 bg-line" />
      <nav aria-label="设备" className="flex flex-1">
        {state.devices.map((d) => {
          const badge = deviceBadge(state, d)
          return (
            <button
              key={d.id}
              title={`在地图中定位${d.name}`}
              onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2 py-1.5 text-[13px] hover:bg-raised"
            >
              <span className="font-medium">{d.name}</span>
              <Connection device={d} />
              <Battery device={d} />
              {badge && <span className={`px-1.5 text-xs tabular-nums leading-5 ${STYLE.tag}`}>{badge}</span>}
            </button>
          )
        })}
      </nav>
      <div className="flex items-center gap-2 whitespace-nowrap" title={dropped ? '每次演示只离线一次，点“重新开始”后可以再选' : undefined}>
        <span className="text-xs text-muted">演示场景</span>
        <Segmented
          quiet
          label="演示场景"
          value={scenario}
          disabled={!!dropped}
          options={[{ value: 'normal', label: '正常执行' }, { value: 'offline', label: '途中离线' }]}
          onChange={(value) => dispatch({ type: 'setScenario', scenario: value })}
        />
      </div>
      <button onClick={onNotes} className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13px] ${STYLE.secondary}`}>
        <Icon d={ICONS.doc} size={14} />设计与迭代说明
      </button>
    </header>
  )
}
