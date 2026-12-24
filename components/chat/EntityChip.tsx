'use client'

import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'
import { refName } from '@/lib/rules'
import { useStore } from '@/lib/store'
import type { EntityRef } from '@/types/schema'

/** An object name in chat. Clicking it highlights the object, and moves the map only if it is out of view. */
export function EntityChip({ target }: { target: EntityRef }) {
  const { dispatch } = useStore()
  return (
    <button
      title="在地图中定位"
      onClick={() => dispatch({ type: 'focus', target })}
      className={`group relative inline-flex max-md:after:absolute max-md:after:-inset-x-1 max-md:after:-inset-y-2.5 items-baseline gap-1 whitespace-nowrap rounded font-medium ${STYLE.link}`}
    >
      <span className="self-center"><Icon d={ICONS[target.kind]} size={14} /></span>
      <span className="underline decoration-zone/60 decoration-1 underline-offset-[3px] group-hover:decoration-current">{refName(target)}</span>
    </button>
  )
}
