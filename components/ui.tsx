import type { Device } from '@/types/schema'

export function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}

export const ICONS = {
  close: 'M4 4l8 8M12 4l-8 8',
  plus: 'M8 3v10M3 8h10',
  minus: 'M3 8h10',
  fit: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  collapse: 'M6 3l5 5-5 5',
  chat: 'M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z',
  send: 'M8 13V3.5M3.8 7.5L8 3.3l4.2 4.2',
  reset: 'M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8',
  locate: 'M8 14s4.5-4.1 4.5-7.6A4.5 4.5 0 0 0 3.5 6.4C3.5 9.9 8 14 8 14zM8 8a1.6 1.6 0 1 0 0-3.2A1.6 1.6 0 0 0 8 8z',
  check: 'M3 8.5l3.2 3L13 4.8',
  alert: 'M8 2.2l6.2 11H1.8zM8 6.5v3M8 11.4v.1',
}

/** Connection is the dot, battery is the number: two facts, never merged into one color. */
export function StatusDot({ device }: { device: Device }) {
  return device.connection === 'online' ? (
    <span className="h-2 w-2 shrink-0 rounded-full bg-ok" />
  ) : (
    <span className="h-2 w-2 shrink-0 rounded-full border-[1.5px] border-off" />
  )
}

export const batteryTone = (d: Device) =>
  d.batterySource === 'last_reported' ? 'text-off' : d.battery <= 40 ? 'text-warn' : 'text-ok'

/** Fill follows the real value. It shows how much is left, not whether that is enough. */
export function Battery({ device: d }: { device: Device }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${batteryTone(d)}`}>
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
