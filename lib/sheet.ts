/** The chat as a bottom sheet on phones. Sizes in pixels. */
export type Level = 'peek' | 'half' | 'full'
export type Heights = Record<Level, number>

/** After the user sets the height, automatic changes wait this long. A lost device does not wait. */
export const HANDS_OFF_MS = 2000

export const sheetHeights = (screen: number, head: number): Heights => ({
  peek: head,
  half: Math.max(Math.round(screen * 0.5), head + 96),
  full: Math.round(screen * 0.9),
})

/** Where the sheet stops after a drag. `speed` is in pixels per ms, upward is positive, so a quick flick reaches the next stop. */
export function settle(height: number, speed: number, heights: Heights): Level {
  const aim = height + speed * 160
  return (Object.keys(heights) as Level[]).reduce((best, l) => (Math.abs(heights[l] - aim) < Math.abs(heights[best] - aim) ? l : best))
}

export const mayMove = (now: number, lastByUser: number, urgent = false) => urgent || now - lastByUser > HANDS_OFF_MS
