'use client'

import { MapView } from '@/components/map/MapView'
import { StoreProvider } from '@/lib/store'
import { TopBar } from './TopBar'

export function Workspace() {
  return (
    <StoreProvider>
      <main className="relative h-dvh overflow-hidden">
        <MapView insets={{ top: 72, right: 16, bottom: 56, left: 16 }} onAddContext={() => {}} />
        <TopBar />
      </main>
    </StoreProvider>
  )
}
