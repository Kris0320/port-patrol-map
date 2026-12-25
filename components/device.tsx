'use client'

import { batteryLabel, batteryLow, connectionOf } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { Device } from '@/types/schema'

const WORD = { online: '', offline: 'text-off', lost: 'text-danger' }

/** Device circle, on the map and in the top bar: a drone icon, so it says what the object is. Neutral while online: a big green circle reads as "this one fits". Only a missing connection changes its look. */
export const RING = { online: 'border-soft text-soft', offline: 'border-off border-dashed text-off', lost: 'border-danger border-dashed text-danger' }
/** Devices outside the task step back through a weaker circle. Their text keeps full contrast. */
export const RING_DIM = { online: 'border-soft/60 text-soft', offline: 'border-off/70 border-dashed text-off', lost: RING.lost }
/** Not eligible in the screening result that is on screen: circle and icon together. Strengths are checked in colors.test.ts. */
export const RING_FAINT = { online: 'border-soft/45 text-soft/45', offline: 'border-off/[.55] border-dashed text-off/[.55]', lost: RING.lost }

/** Not connected: gray if it was so before the task, red if it happened during the task. Six even dashes. Drawn as SVG, because Safari fits only two dashes into a CSS border this small. */
const OfflineDot = () => (
  <svg width="8" height="8" viewBox="0 0 8 8" className="shrink-0" aria-hidden>
    <circle cx="4" cy="4" r="3.25" pathLength="12" strokeDasharray="1.2 0.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

/** Dot and word say one thing only: is the device connected. */
export function Connection({ device, dot = true }: { device: Device; dot?: boolean }) {
  const c = connectionOf(useStore().state, device)
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${WORD[c]}`}>
      {dot && (c === 'online' ? <span className="h-2 w-2 shrink-0 rounded-full bg-ok" /> : <OfflineDot />)}
      {c === 'online' ? '在线' : '离线'}
    </span>
  )
}

/** Neutral by default. Yellow only when the charge misses the limit the user asked for. */
export function useBatteryTone(device: Device) {
  const { state } = useStore()
  if (device.batterySource === 'last_reported') return 'text-off'
  return batteryLow(device, state.analysis?.minBattery) ? 'text-warn' : 'text-ink'
}

/**
 * `short` leaves "last reported" to the gray color, the dashed circle and screen readers. For crowded phone maps only.
 * `foldBelow1280` does the same in a narrow top bar, where hovering also shows it. Below 900 the battery icon goes too.
 */
export function Battery({ device: d, short, foldBelow1280 }: { device: Device; short?: boolean; foldBelow1280?: boolean }) {
  const reported = d.batterySource === 'last_reported'
  return (
    <span title={foldBelow1280 && reported ? `电量${batteryLabel(d)}` : undefined} className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${useBatteryTone(d)}`}>
      <svg width="19" height="10" viewBox="0 0 19 10" className={foldBelow1280 ? 'max-[899px]:hidden' : ''} aria-hidden>
        <rect x="0.6" y="0.6" width="15.8" height="8.8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="2.2" y="2.2" width={(12.6 * d.battery) / 100} height="5.6" rx="0.8" fill="currentColor" />
        <path d="M18 3.4v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="sr-only">电量</span>
      {reported && <span className={short ? 'sr-only' : foldBelow1280 ? 'max-[1279px]:sr-only' : ''}>最后上报</span>}
      {d.battery}%
    </span>
  )
}
