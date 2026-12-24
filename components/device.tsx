'use client'

import { batteryLow, connectionOf } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { Device } from '@/types/schema'

const DOT = { online: 'bg-ok', offline: 'border-[1.5px] border-dashed border-off', lost: 'bg-danger' }
const WORD = { online: '', offline: 'text-off', lost: 'text-danger' }

/** Dot and word say one thing only: is the device connected. */
export function Connection({ device }: { device: Device }) {
  const c = connectionOf(useStore().state, device)
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${WORD[c]}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[c]}`} />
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

export function Battery({ device: d }: { device: Device }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${useBatteryTone(d)}`}>
      <svg width="19" height="10" viewBox="0 0 19 10" aria-hidden>
        <rect x="0.6" y="0.6" width="15.8" height="8.8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="2.2" y="2.2" width={(12.6 * d.battery) / 100} height="5.6" rx="0.8" fill="currentColor" />
        <path d="M18 3.4v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="sr-only">电量</span>
      {d.batterySource === 'last_reported' && '最后上报 '}
      {d.battery}%
    </span>
  )
}
