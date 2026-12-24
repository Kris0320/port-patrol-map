import { STYLE } from '@/components/styles'

export function Icon({ d, size = 16, stroke = 1.6 }: { d: string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}

export const ICONS = {
  close: 'M4 4l8 8M12 4l-8 8',
  plus: 'M8 3v10M3 8h10',
  minus: 'M3 8h10',
  fit: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  // A window with a side panel on the right.
  panel: 'M3.8 2.8h8.4a2 2 0 0 1 2 2v6.4a2 2 0 0 1-2 2H3.8a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2zM10.2 2.8v10.4',
  send: 'M8 13V3.5M3.8 7.5L8 3.3l4.2 4.2',
  reset: 'M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8',
  // Names that can be found on the map: a drone from above, and a dashed zone border.
  device: 'M5.1 5.1l5.8 5.8M10.9 5.1l-5.8 5.8M3.6 1.5a2.1 2.1 0 1 0 0 4.2a2.1 2.1 0 1 0 0-4.2M12.4 1.5a2.1 2.1 0 1 0 0 4.2a2.1 2.1 0 1 0 0-4.2M3.6 10.3a2.1 2.1 0 1 0 0 4.2a2.1 2.1 0 1 0 0-4.2M12.4 10.3a2.1 2.1 0 1 0 0 4.2a2.1 2.1 0 1 0 0-4.2',
  zone: 'M2.5 5V2.5H5M7 2.5h2M11 2.5h2.5V5M13.5 7v2M13.5 11v2.5H11M9 13.5H7M5 13.5H2.5V11M2.5 9V7',
  previous: 'M10 3L5 8l5 5',
  next: 'M6 3l5 5-5 5',
  arrow: 'M3 8h9.5M8.8 4.2L12.6 8l-3.8 3.8',
  map: 'M1.8 4l4-1.7 4.4 1.7 4-1.7v9.7l-4 1.7L5.8 12l-4 1.7zM5.8 2.3V12M10.2 4v9.7',
  clock: 'M8 2a6 6 0 1 0 0 12a6 6 0 1 0 0-12M8 4.8V8l2.2 1.4',
  doc: 'M4 1.8h5.2L12.5 5v9.2H4zM9 2v3.2h3.3M6.2 8.2h4M6.2 10.9h4',
  check: 'M3 8.5l3.2 3L13 4.8',
  alert: 'M8 2.2l6.2 11H1.8zM8 6.5v3M8 11.4v.1',
}

/** Marks the AI chat. Decoration only: the title next to it says the name. */
export const AiAvatar = () => <img src="/avatar-ai-orb.png" alt="" width={24} height={24} draggable={false} className="h-6 w-6 shrink-0" />

/** A paper plane on its route: back and forth in rows, or along the border of the zone. */
const ROUTE = {
  zigzag: { line: 'M12 4.6h6.6a2.5 2.5 0 0 1 0 5H5.4a2.5 2.5 0 0 0 0 5h13.2a2.5 2.5 0 0 1 0 5H4', plane: 'translate(6.4 4.6) rotate(180)' },
  perimeter: { line: 'M7.5 18.5H3V5.5h13.5L21 10v8.5h-3.5', plane: 'translate(12 18.5)' },
}
export function RouteIcon({ mode, size = 20 }: { mode: keyof typeof ROUTE; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d={ROUTE[mode].line} />
      <path d="M5.2 0L-3.8 -3.6L-1.6 0L-3.8 3.6Z" transform={ROUTE[mode].plane} fill="currentColor" strokeWidth="0.9" />
    </svg>
  )
}

/** `demo` is smaller and gray: a demo control is not a product choice. */
/** Phones: drawn 32px high because it is not part of the product, but 44px to the finger. */
const DEMO_TOUCH = "max-md:relative max-md:h-8 max-md:after:absolute max-md:after:-inset-y-1.5 max-md:after:inset-x-0 max-md:after:content-['']"

export function Segmented<T extends string>({ label, value, options, onChange, demo, disabled, title }: {
  label: string; value: T; options: { value: T; label: string; icon?: React.ReactNode }[]; onChange: (v: T) => void; demo?: boolean; disabled?: boolean; title?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} title={title} className={`flex rounded-lg p-0.5 ${demo ? 'bg-field' : 'border border-line'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] disabled:cursor-not-allowed ${demo ? `h-[26px] px-2.5 ${DEMO_TOUCH}` : 'h-8 max-md:h-11'} ${o.value === value ? (demo ? STYLE.demoSelected : STYLE.selected) : `${demo ? '' : 'border border-transparent'} text-muted hover:text-ink`}`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
