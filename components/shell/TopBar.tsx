'use client'

import { StatusDot, batteryTone } from '@/components/ui'
import { useStore } from '@/lib/store'

export function TopBar() {
  const { state, dispatch } = useStore()
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-14 items-center gap-6 border-b border-line bg-panel px-4">
      <h1 className="whitespace-nowrap text-[15px] font-semibold">EIS · 港区态势</h1>
      <nav aria-label="设备" className="flex gap-1">
        {state.devices.map((d) => (
          <button
            key={d.id}
            onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-raised"
          >
            <StatusDot device={d} />
            {d.name}
            <span className={`tabular-nums ${batteryTone(d)}`}>{d.connection === 'online' ? `${d.battery}%` : '离线'}</span>
          </button>
        ))}
      </nav>
    </header>
  )
}
