'use client'

import { Battery, Connection, RING } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon, Segmented } from '@/components/ui'
import { connectionOf, deviceBadge, fleetSummary } from '@/lib/rules'
import { useStore } from '@/lib/store'

/** Three groups: product, devices, demo tools. The space between groups is far wider than inside them. */
export function TopBar({ onNotes }: { onNotes: () => void }) {
  const { state, dispatch } = useStore()
  const { scenario, dropped } = state
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center gap-6 border-b border-line bg-panel px-4 min-[1200px]:gap-10">
      <div className="flex items-center gap-2.5">
        {/* The logo: the only light tile, so it does not look like a function. app/icon.svg is the same drawing, in colors that follow the browser. */}
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-panel"><Icon d={ICONS.map} size={23} stroke={2} /></span>
        {/* Same row heights as the devices on the right, so both lines sit level with theirs. No gap: the two lines then match the height of the 32px logo and circles. No status color here: each device has its own. */}
        <div className="flex flex-col whitespace-nowrap">
          <h1 className="text-base font-bold leading-5">港区设备态势</h1>
          <p className="text-xs leading-5 tabular-nums text-muted">{fleetSummary(state.devices)}</p>
        </div>
      </div>
      <nav aria-label="设备" className="flex flex-1 items-center">
        {state.devices.map((d, i) => {
          const badge = deviceBadge(state, d)
          return (
            <div key={d.id} className="flex items-center">
              {i > 0 && <span aria-hidden className="mx-1 h-9 w-px bg-line min-[1200px]:mx-2" />}
              <button
                title={`在地图中定位${d.name}`}
                onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
                className="flex h-[52px] items-center gap-2 whitespace-nowrap rounded-lg px-1.5 text-left hover:bg-raised min-[1200px]:gap-2.5 min-[1200px]:px-2"
              >
                <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 bg-label text-[13px] font-bold ${RING[connectionOf(state, d)]}`}>
                  {d.id}
                </span>
                <span className="flex flex-col">
                  <span className="flex items-center gap-2 text-[13px] leading-5">
                    <span className="font-medium">{d.name}</span>
                    <Connection device={d} dot={false} />
                  </span>
                  <span className="flex h-5 items-center gap-1.5 text-xs">
                    <Battery device={d} />
                    {badge && <span className={`px-1.5 tabular-nums leading-[18px] ${STYLE.tag}`}>{badge}</span>}
                  </span>
                </span>
              </button>
            </div>
          )
        })}
      </nav>
      <div className="flex items-center gap-3">
        <div className="flex flex-col gap-1 whitespace-nowrap min-[1200px]:flex-row min-[1200px]:items-center min-[1200px]:gap-2" title={dropped ? '每次演示只离线一次，点“重新开始”后可以再选' : undefined}>
          <span className="text-xs leading-none text-muted">演示场景</span>
          <Segmented
            demo
            label="演示场景"
            value={scenario}
            disabled={!!dropped}
            options={[{ value: 'normal', label: '正常执行' }, { value: 'offline', label: '途中离线' }]}
            onChange={(value) => dispatch({ type: 'setScenario', scenario: value })}
          />
        </div>
        <button onClick={onNotes} aria-label="设计与迭代说明" title="设计与迭代说明" className={`flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13px] ${STYLE.secondary}`}>
          <Icon d={ICONS.doc} size={14} /><span className="hidden min-[1200px]:inline">设计与迭代说明</span>
        </button>
      </div>
    </header>
  )
}
