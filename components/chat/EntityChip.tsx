'use client'

import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { EntityRef } from '@/types/schema'

/** An object name in chat. Clicking it always moves the map to that object. */
export function EntityChip({ target }: { target: EntityRef }) {
  const { dispatch } = useStore()
  return (
    <button
      title={`在地图中定位${refName(target)}`}
      onClick={() => dispatch({ type: 'focus', target })}
      className="rounded bg-[#1B3654] px-1.5 py-px font-medium text-[#BBD9FF] hover:bg-[#24476E]"
    >
      {refName(target)}
    </button>
  )
}
