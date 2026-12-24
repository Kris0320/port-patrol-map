'use client'

import { useRef, useState } from 'react'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { MapView } from '@/components/map/MapView'
import { ICONS, Icon } from '@/components/ui'
import { StoreProvider } from '@/lib/store'
import { NotesDrawer } from './NotesDrawer'
import { TopBar } from './TopBar'

const PANEL = 392

export function Workspace() {
  const [open, setOpen] = useState(true)
  const [notes, setNotes] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)

  const focusInput = () => {
    setOpen(true)
    requestAnimationFrame(() => input.current?.focus())
  }

  return (
    <StoreProvider>
      <main className="relative h-dvh overflow-hidden">
        <MapView insets={{ top: 72, right: open ? PANEL + 32 : 16, bottom: 56, left: 16 }} onAddContext={focusInput} />
        <TopBar onNotes={() => setNotes(true)} />
        <NotesDrawer open={notes} onClose={() => setNotes(false)} />
        {/* Hidden, not unmounted, so typed text and scroll position survive. */}
        <div className={open ? '' : 'hidden'}>
          <ChatPanel inputRef={input} onCollapse={() => setOpen(false)} />
        </div>
        {!open && (
          <button onClick={focusInput} className="surface absolute right-4 top-[72px] z-10 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm">
            <Icon d={ICONS.chat} />巡检助手
          </button>
        )}
      </main>
    </StoreProvider>
  )
}
