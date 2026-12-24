/** The chat as a bottom sheet on phones. Sizes in pixels. */
export type Level = 'peek' | 'half' | 'full'
export type Heights = Record<Level, number>

/** After the user sets the height, automatic changes wait this long. A lost device does not wait. */
export const HANDS_OFF_MS = 2000

/** Top bar plus the least map height that still shows all devices and the zone without labels touching. */
const MAP_MIN = 64 + 244

/** `low`: what stays visible when the sheet is down. */
export const sheetHeights = (screen: number, low: number): Heights => ({
  peek: low,
  half: Math.max(Math.min(Math.round(screen * 0.6), screen - MAP_MIN), low + 96),
  full: Math.round(screen * 0.9),
})

/** Where the sheet stops after a drag. `speed` is in pixels per ms, upward is positive, so a quick flick reaches the next stop. */
export function settle(height: number, speed: number, heights: Heights): Level {
  const aim = height + speed * 160
  return (Object.keys(heights) as Level[]).reduce((best, l) => (Math.abs(heights[l] - aim) < Math.abs(heights[best] - aim) ? l : best))
}

/** Tapping the handle goes up first, then all the way down, as in Apple Maps. */
export const nextLevel: Record<Level, Level> = { peek: 'half', half: 'full', full: 'peek' }

/** The keyboard shrinks the visual viewport, and iOS may also scroll it. The sheet has to fit what is left. */
export function aboveKeyboard(screen: number, visible: number, offsetTop: number) {
  const open = screen - visible > 80
  return { open, bottom: open ? Math.max(0, screen - visible - offsetTop) : 0 }
}

export const mayMove = (now: number, lastByUser: number, urgent = false) => urgent || now - lastByUser > HANDS_OFF_MS
