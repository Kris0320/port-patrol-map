'use client'

import { ICONS, Icon } from '@/components/ui'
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
      className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-[#1B3654] py-px pl-1 pr-1.5 font-medium text-[#BBD9FF] underline-offset-2 hover:bg-[#2A5280] hover:text-white hover:underline"
    >
      <Icon d={ICONS.locate} size={12} />
      {refName(target)}
    </button>
  )
}
