'use client'

import { STYLE } from '@/components/styles'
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
      className={`group inline-flex items-center gap-0.5 whitespace-nowrap rounded font-medium ${STYLE.link}`}
    >
      <Icon d={ICONS.locate} size={12} />
      <span className="underline decoration-zone/60 decoration-1 underline-offset-[3px] group-hover:decoration-current">{refName(target)}</span>
    </button>
  )
}
