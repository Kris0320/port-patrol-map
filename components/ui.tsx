import { STYLE } from '@/components/styles'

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
  arrow: 'M3 8h9.5M8.8 4.2L12.6 8l-3.8 3.8',
  // Patrol routes: back-and-forth lines, and a closed loop with a direction arrow.
  zigzag: 'M2.5 3.2h11V8h-11v4.8h11',
  perimeter: 'M5 3.2h6A2.8 2.8 0 0 1 13.8 6v4A2.8 2.8 0 0 1 11 12.8H5A2.8 2.8 0 0 1 2.2 10V6A2.8 2.8 0 0 1 5 3.2zM7 1.2l2.2 2L7 5.2',
  map: 'M1.8 4l4-1.7 4.4 1.7 4-1.7v9.7l-4 1.7L5.8 12l-4 1.7zM5.8 2.3V12M10.2 4v9.7',
  doc: 'M4 1.8h5.2L12.5 5v9.2H4zM9 2v3.2h3.3M6.2 8.2h4M6.2 10.9h4',
  check: 'M3 8.5l3.2 3L13 4.8',
  alert: 'M8 2.2l6.2 11H1.8zM8 6.5v3M8 11.4v.1',
}

/** `demo` is smaller and gray: a demo control is not a product choice. */
export function Segmented<T extends string>({ label, value, options, onChange, demo, disabled }: {
  label: string; value: T; options: { value: T; label: string; icon?: string }[]; onChange: (v: T) => void; demo?: boolean; disabled?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] disabled:cursor-not-allowed ${demo ? 'h-[26px] px-2.5' : 'h-8'} ${o.value === value ? (demo ? STYLE.demoSelected : STYLE.selected) : 'border border-transparent text-muted hover:text-ink'}`}
        >
          {o.icon && <Icon d={o.icon} size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  )
}
