'use client'

import { Battery, Connection } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon, Segmented } from '@/components/ui'
import { deviceBadge } from '@/lib/rules'
import { useStore } from '@/lib/store'

/** Three groups: product, devices, demo tools. The space between groups is far wider than inside them. */
export function TopBar({ onNotes }: { onNotes: () => void }) {
  const { state, dispatch } = useStore()
  const { scenario, dropped } = state
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-8 border-b border-line bg-panel px-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-tag text-ink"><Icon d={ICONS.map} size={17} /></span>
        <h1 className="whitespace-nowrap text-base font-bold">港区设备态势</h1>
      </div>
      <nav aria-label="设备" className="flex flex-1 items-center">
        {state.devices.map((d, i) => {
          const badge = deviceBadge(state, d)
          return (
            <div key={d.id} className="flex items-center">
              {i > 0 && <span aria-hidden className="mx-1.5 h-8 w-px bg-line" />}
              <button
                title={`在地图中定位${d.name}`}
                onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
                className="flex h-12 flex-col justify-center gap-0.5 whitespace-nowrap rounded-lg px-2 text-left hover:bg-raised"
              >
                <span className="flex items-center gap-2 text-[13px] leading-5">
                  <span className="font-medium">{d.name}</span>
                  <Connection device={d} />
                </span>
                <span className="flex h-5 items-center gap-2 text-xs">
                  <Battery device={d} />
                  {badge && <span className={`px-1.5 tabular-nums leading-[18px] ${STYLE.tag}`}>{badge}</span>}
                </span>
              </button>
            </div>
          )
        })}
      </nav>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 whitespace-nowrap" title={dropped ? '每次演示只离线一次，点“重新开始”后可以再选' : undefined}>
          <span className="text-xs text-muted">演示场景</span>
          <Segmented
            demo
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
      </div>
    </header>
  )
}
