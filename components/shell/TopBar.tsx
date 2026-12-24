'use client'

import { Battery, Connection, RING } from '@/components/device'
import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { connectionOf, fleetSummary } from '@/lib/rules'
import { useStore } from '@/lib/store'
import { ScenarioSwitch } from './ScenarioSwitch'

/** One line, three groups: product, devices, demo tools. What a device is doing for the task is on the map and in the chat, not here. */
export function TopBar({ onNotes }: { onNotes: () => void }) {
  const { state, dispatch } = useStore()
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center gap-6 border-b border-line bg-panel px-4 max-md:justify-between md:max-[999px]:gap-3 min-[1200px]:gap-8 min-[1440px]:gap-10">
      <div className="flex items-center gap-2.5">
        {/* The logo: the only light tile, so it does not look like a function. app/icon.svg is the same drawing, in colors that follow the browser. */}
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-panel md:h-7 md:w-7 md:rounded-[7px] md:[&>svg]:h-5 md:[&>svg]:w-5"><Icon d={ICONS.map} size={23} stroke={2} /></span>
        {/* Phones have no device row, so they get the counts instead. The two lines match the height of the 32px logo. */}
        <div className="flex flex-col whitespace-nowrap">
          <h1 className="text-base font-bold leading-5">港区设备态势</h1>
          <p className="text-xs leading-5 tabular-nums text-muted md:hidden">{fleetSummary(state.devices)}</p>
        </div>
      </div>
      <nav aria-label="设备" className="flex flex-1 items-center max-md:hidden">
        {state.devices.map((d, i) => (
          <div key={d.id} className="flex items-center">
            {i > 0 && <span aria-hidden className="mx-0.5 h-5 w-px bg-line min-[1200px]:mx-2" />}
            <button
              title={`在地图中定位${d.name}`}
              onClick={() => dispatch({ type: 'focus', target: { kind: 'device', id: d.id } })}
              className="flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-1.5 text-[13px] hover:bg-raised max-[999px]:px-1 min-[1200px]:gap-2 min-[1200px]:px-2"
            >
              <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 bg-label text-[11.5px] font-bold ${RING[connectionOf(state, d)]}`}>
                {d.id}
              </span>
              {/* Portrait tablets: the letter in the circle is enough to see, the name stays for screen readers. */}
              <span className="font-medium max-[899px]:sr-only">{d.name}</span>
              <Connection device={d} dot={false} />
              <Battery device={d} foldBelow1280 />
            </button>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 whitespace-nowrap max-md:hidden">
          <span className="text-xs leading-none text-muted max-[999px]:hidden">演示场景</span>
          <ScenarioSwitch />
        </div>
        <button onClick={onNotes} aria-label="设计与迭代说明" title="设计与迭代说明" className={`flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13px] max-md:-mr-3 max-md:h-11 max-md:w-11 max-md:border-transparent max-md:bg-transparent max-md:text-muted max-md:hover:bg-transparent max-md:active:bg-lift max-md:[&>svg]:h-5 max-md:[&>svg]:w-5 ${STYLE.secondary}`}>
          <Icon d={ICONS.doc} size={14} /><span className="hidden min-[1200px]:inline">设计与迭代说明</span>
        </button>
      </div>
    </header>
  )
}
