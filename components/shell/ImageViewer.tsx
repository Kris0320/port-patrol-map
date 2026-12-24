'use client'

import { useCallback, useEffect, useRef } from 'react'
import { ICONS, Icon } from '@/components/ui'

export type Picture = { src: string; alt: string; strip?: boolean }
/** Phones show only the left of a strip, or its text would be too small to read. */
export const STRIP = 'max-md:aspect-[778/124] max-md:w-full max-md:object-cover max-md:object-left'

const ROUND = 'absolute z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ink/10 text-ink hover:bg-ink/20'
/** Beside the picture on wide screens, below it on phones, so an arrow never covers the picture. */
const ARROW = `${ROUND} bottom-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2`

/**
 * Full-size pictures with previous and next, ported from the image viewer in my portfolio.
 * A native dialog, because the notes behind it are one too: Esc closes only this one, and focus goes back to the picture that was clicked.
 */
export function ImageViewer({ pictures, index, onChange }: { pictures: Picture[]; index: number | null; onChange: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const touch = useRef<number | null>(null)
  const open = index !== null
  const step = useCallback((by: number) => {
    if (index !== null && pictures[index + by]) onChange(index + by)
  }, [index, pictures, onChange])

  useEffect(() => {
    if (!open) return ref.current?.close()
    ref.current?.showModal()
    for (const p of pictures) new Image().src = p.src // so that switching does not flash
  }, [open, pictures])

  // On the document: an arrow disappears at either end, and the focus with it.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (by) { e.preventDefault(); step(by) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, step])

  const p = open ? pictures[index] : null
  return (
    <dialog
      ref={ref}
      aria-label="查看大图"
      onClose={() => onChange(null)}
      onClick={(e) => e.target === e.currentTarget && onChange(null)}
      // A second finger means zooming, not swiping.
      onTouchStart={(e) => { touch.current = e.touches.length === 1 && (window.visualViewport?.scale ?? 1) < 1.05 ? e.touches[0].clientX : null }}
      onTouchEnd={(e) => {
        const moved = touch.current === null ? 0 : e.changedTouches[0].clientX - touch.current
        touch.current = null
        if (Math.abs(moved) > 48) step(moved < 0 ? 1 : -1)
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none items-center justify-center bg-transparent px-3 pb-40 pt-20 text-ink backdrop:bg-black/85 open:flex md:px-20 md:pb-16 md:pt-6"
    >
      {p && index !== null && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={p.src} src={p.src} alt={p.alt} draggable={false} className={`fade max-h-full max-w-full rounded-xl object-contain ${p.strip ? STRIP : ''}`} />
          <button aria-label="关闭大图" onClick={() => onChange(null)} className={`${ROUND} right-4 top-4`}><Icon d={ICONS.close} size={18} /></button>
          {index > 0 && <button aria-label="上一张" onClick={() => step(-1)} className={`${ARROW} left-4`}><Icon d={ICONS.previous} size={20} /></button>}
          {index < pictures.length - 1 && <button aria-label="下一张" onClick={() => step(1)} className={`${ARROW} right-4`}><Icon d={ICONS.next} size={20} /></button>}
          <p aria-live="polite" className="pointer-events-none absolute bottom-20 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-field px-3.5 py-1.5 text-center text-[13px] leading-relaxed text-soft md:bottom-4">
            <span className="mr-2.5 tabular-nums text-ink">{index + 1} / {pictures.length}</span>{p.alt}
          </p>
        </>
      )}
    </dialog>
  )
}
