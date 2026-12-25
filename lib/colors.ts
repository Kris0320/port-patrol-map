/** Every color in the app. Tailwind, the SVG map and the contrast test all read this file. */
export const COLORS = {
  // Surfaces: neutral grays, so blue always means something
  sea: '#141516',
  panel: '#1C1D1F',
  raised: '#27282B',
  field: '#151617',
  label: '#17181A',
  line: '#3A3C40', // dividers and card outlines only
  edge: '#85888D', // outline of the message input
  floatEdge: '#55585E', // outer frame of panels that float on the map, nothing else

  // Text
  ink: '#F0F0F0',
  soft: '#D3D4D6',
  muted: '#B2B4B8',
  faint: '#9B9DA2',

  // Primary action: solid blue, buttons only
  action: '#2468D8',
  actionHover: '#1D5AC0',
  disabled: '#34363A',

  // Selected: deep blue fill with a blue outline
  zone: '#62A8FF',
  selected: '#1B3654',
  selectedInk: '#CFE4FF',

  bubble: '#303236', // user message, darker than any button
  segment: '#62656B', // chosen demo option, on a `field` track

  // Status: each color has a fixed use
  ok: '#3FD28B', // the small online dot, a device that meets the conditions, and task progress including the finished part; never a device circle
  warn: '#F2B04A',
  off: '#A3A5AA',
  danger: '#FF6B66',
  okTint: '#123B2A',
  okInk: '#8FEBBD',
  warnTint: '#3A2C12',
  warnInk: '#FFDDA3',
  dangerTint: '#5A1E1E',
  dangerInk: '#FFC9C6',
  dangerPanel: '#2B1719',
} as const

/** Strength of the blue layer over the zone: at rest, during a task, and while a screening result waits to be sent out. */
export const ZONE_FILL = { rest: 0.09, task: 0.2, screened: 0.36 }
/** Circle and icon of a device that does not fit, over the dark circle. */
export const FAINT = { online: 0.45, offline: 0.55 }

/** Secondary buttons: a thin layer of ink over whatever is behind them, so they lift off any surface by the same amount. */
export const LIFT = { rest: 0.08, hover: 0.15, edge: 0.1 }

/**
 * Schematic port, colored by material like a satellite photo: concrete ground, dark roads, dull containers, deep blue water.
 * Lighter than the panels, so the map and the interface separate at first sight.
 * Every fill stays dark enough for the small text and the lines drawn on it; colors.test.ts checks that.
 */
export const PORT = {
  water: '#15344B',
  wave: '#1D405A',
  land: '#3B3A38',
  shore: '#8E8D88',
  road: '#303235',
  lane: '#77787A',
  blocks: ['#513F39', '#3A4650', '#49443A'],
  building: '#45464A',
  buildingEdge: '#7F8288',
  crane: '#A8A498',
  ship: '#33383E',
  shipEdge: '#87909A',
  cargo: '#513F39',
  name: '#E0DFDB',
  waterName: '#B4C6D8',
  plannedDim: '#A8AAAE',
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
