/** Every color in the app. Tailwind, the SVG map and the contrast test all read this file. */
export const COLORS = {
  // Surfaces
  sea: '#0A141D',
  panel: '#111A23',
  raised: '#1B2733',
  field: '#0D151D',
  label: '#0E1820',
  line: '#2C3B49', // dividers and card outlines only, never the edge of a control
  edge: '#6C8092', // outline of inputs and secondary buttons

  // Text
  ink: '#E9F0F5',
  soft: '#C7D3DC',
  muted: '#A3B3C0',
  faint: '#8A9AA8',

  // Primary action: solid blue, buttons only
  action: '#2468D8',
  actionHover: '#1D5AC0',
  disabled: '#263340',

  // Selected: deep blue fill with a blue outline
  zone: '#62A8FF',
  selected: '#1B3654',
  selectedInk: '#CFE4FF',

  bubble: '#30465A', // user message
  tag: '#263544', // neutral status tag

  // Status: one meaning each
  ok: '#3FD28B',
  warn: '#F2B04A',
  off: '#93A2AF',
  danger: '#FF6B66',
  okTint: '#123B2A',
  okInk: '#8FEBBD',
  warnTint: '#3A2C12',
  warnInk: '#FFDDA3',
  dangerTint: '#5A1E1E',
  dangerInk: '#FFC9C6',
  dangerPanel: '#2B1719',
} as const

/** Schematic port. Quiet on purpose; only the place names have to be readable. */
export const PORT = {
  water: '#0A1C2E',
  wave: '#10273D',
  land: '#18232D',
  shore: '#46607A',
  road: '#212E3A',
  lane: '#34475A',
  blocks: ['#24333F', '#283946', '#202E39'],
  building: '#22303C',
  buildingEdge: '#33475A',
  crane: '#4A6074',
  ship: '#1C2A36',
  shipEdge: '#3A4D5D',
  cargo: '#2A3B49',
  name: '#93A6B7',
  waterName: '#86A3BF',
  plannedDim: '#9AA9B5',
} as const

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(channel)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2 contrast ratio of two opaque colors. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Result of drawing `top` at the given alpha over `under`. */
export const blend = (top: string, under: string, alpha: number) =>
  `#${rgb(top).map((v, i) => Math.round((v * alpha + rgb(under)[i] * (1 - alpha)) * 255).toString(16).padStart(2, '0')).join('')}`
