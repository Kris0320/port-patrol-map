'use client'

import { useRef, useState } from 'react'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { MapView } from '@/components/map/MapView'
import { ICONS, Icon } from '@/components/ui'
import { StoreProvider } from '@/lib/store'
import { NotesDrawer } from './NotesDrawer'
import { TopBar } from './TopBar'
import { useNarrow, useSheet } from './useSheet'

const PANEL = 392

export const Workspace = () => <StoreProvider><Layout /></StoreProvider>

function Layout() {
  const [open, setOpen] = useState(true)
  const [notes, setNotes] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const narrow = useNarrow()
  const sheet = useSheet(narrow)

  const focusInput = () => {
    setOpen(true)
    requestAnimationFrame(() => input.current?.focus())
  }

  return (
    <main className="relative h-dvh overflow-hidden">
      <MapView
        narrow={narrow}
        insets={narrow ? { top: 86, right: 8, bottom: sheet.covers + 8, left: 8 } : { top: 80, right: open ? PANEL + 32 : 16, bottom: 56, left: 16 }}
        sheet={sheet.level}
        onAddContext={narrow ? () => sheet.auto('half') : focusInput}
      />
      <TopBar onNotes={() => setNotes(true)} />
      <NotesDrawer open={notes} onClose={() => setNotes(false)} />
      {/* Hidden, not unmounted, so typed text and scroll position survive. */}
      <div className={open || narrow ? '' : 'hidden'}>
        <ChatPanel inputRef={input} onCollapse={() => setOpen(false)} sheet={sheet} />
      </div>
      {!open && !narrow && (
        <button onClick={focusInput} className="surface absolute right-4 top-20 z-10 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm">
          <Icon d={ICONS.chat} />巡检助手
        </button>
      )}
    </main>
  )
}
