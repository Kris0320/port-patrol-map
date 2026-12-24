'use client'

import { Battery, StatusDot } from '@/components/ui'
import { useStore } from '@/lib/store'

export function TopBar({ onNotes }: { onNotes: () => void }) {
  const { state, dispatch } = useStore()
  const { scenario, execution } = state
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-5 border-b border-line bg-panel px-4">
      <h1 className="whitespace-nowrap text-[15px] font-semibold">港区设备态势</h1>
      <nav aria-label="设备" className="flex flex-1 gap-1">
        {state.devices.map((d) => (
          <button
            key={d.id}
            title={`在地图中定位${d.name}`}
            onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-raised"
          >
            <StatusDot device={d} />
            {d.name}
            {d.connection === 'offline' && <span className="text-off">离线</span>}
            <Battery device={d} />
          </button>
        ))}
      </nav>
      <div role="radiogroup" aria-label="演示场景" className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-dashed border-faint/70 p-0.5 text-[13px]">
        <span className="pl-2 pr-1 text-muted">演示</span>
        {([['normal', '正常执行'], ['offline', '途中离线']] as const).map(([value, label]) => (
          <button
            key={value}
            role="radio"
            aria-checked={scenario === value}
            disabled={!!execution.breakpoint}
            onClick={() => dispatch({ type: 'setScenario', scenario: value })}
            className={`rounded-md px-2.5 py-1 disabled:cursor-not-allowed ${scenario === value ? 'bg-[#263340] text-ink' : 'text-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <button onClick={onNotes} className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] text-muted hover:bg-raised hover:text-ink">
        设计与迭代说明
      </button>
    </header>
  )
}
