'use client'

import { useEffect, useRef, useState } from 'react'
import { ICONS, Icon } from '@/components/ui'
import { HIGHLIGHTS, NOTES, NOTES_INTRO, altOf, isHeading, type NoteBlock, type Pictures } from '@/content/design-notes'
import { ImageViewer, STRIP } from './ImageViewer'

const zoomable = (b: Pictures) => b.items.map((i) => ({ ...i, src: `/notes/large/${i.file}`, alt: altOf(b, i.label), strip: b.strip }))
/** Every picture in the notes, in reading order. */
const PICTURES = [HIGHLIGHTS, ...NOTES].flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'pictures' ? zoomable(b) : [])))

function Block({ block: b, onZoom }: { block: NoteBlock; onZoom: (picture: number) => void }) {
  if (b.kind === 'list')
    return <ul className="list-disc space-y-1.5 pl-5 marker:text-faint">{b.items.map((i) => <li key={i}>{i}</li>)}</ul>
  if (b.kind === 'table')
    return (
      <table className="w-full border-collapse text-left text-[13px] leading-relaxed">
        <thead>
          <tr className="border-b border-line text-muted">{b.head.map((h) => <th key={h} scope="col" className="whitespace-nowrap py-2 pr-4 font-medium last:pr-0">{h}</th>)}</tr>
        </thead>
        <tbody>
          {b.rows.map(([first, ...rest]) => (
            <tr key={first} className="border-b border-line align-top">
              <th scope="row" className="whitespace-nowrap py-2 pr-4 font-medium text-ink">{first}</th>
              {rest.map((c) => <td key={c} className="py-2 pr-4 last:pr-0">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    )
  if (b.kind === 'pictures')
    return (
      <figure>
        {b.caption && <figcaption className="mb-2 font-medium text-ink">{b.caption}</figcaption>}
        <div className={`grid gap-2 max-md:grid-cols-1 ${b.strip || b.items.length === 1 ? '' : 'grid-cols-2'}`}>
          {zoomable(b).map(({ label, file, src, alt, strip }) => (
            <button key={file} onClick={() => onZoom(PICTURES.findIndex((p) => p.src === src))} className="block cursor-zoom-in text-left text-[13px] text-muted hover:text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/notes/${file}`} alt={alt} width={strip ? 1190 : 1100} height={strip ? 124 : 688} loading="lazy" className={`mb-1 w-full rounded-md ${strip ? `outline outline-1 -outline-offset-1 outline-line ${STRIP}` : 'border border-line'}`} />
              {label}（点开看大图）
            </button>
          ))}
        </div>
      </figure>
    )
  if (!isHeading(b.text)) return <p>{b.text}</p>
  const Heading = /^\d/.test(b.text) ? 'h5' : 'h4'
  return <Heading className="pt-1 font-semibold text-ink">{b.text}</Heading>
}

/** Native dialog: focus stays inside and Esc closes it. */
export function NotesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [zoomed, setZoomed] = useState<number | null>(null)
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <>
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label="设计与迭代说明"
      className="drawer m-0 ml-auto h-dvh max-h-none w-[640px] max-w-[92vw] border-l border-line bg-panel p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex h-full flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-line px-6">
          <h2 className="text-[15px] font-semibold">设计与迭代说明</h2>
          <button aria-label="关闭说明" onClick={onClose} className="-mr-2 rounded-lg p-2 text-muted hover:bg-raised hover:text-ink max-md:-mr-3.5 max-md:p-3.5">
            <Icon d={ICONS.close} />
          </button>
        </header>
        <div className="thin-scroll flex-1 space-y-8 overflow-y-auto px-6 py-6 text-sm leading-[1.8] text-soft">
          <p className="text-[15px] text-ink">{NOTES_INTRO}</p>
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-ink">{HIGHLIGHTS.title}</h3>
            {HIGHLIGHTS.blocks.map((b, i) => <Block key={i} block={b} onZoom={setZoomed} />)}
          </section>
          <section>
            <h3 className="mb-3 text-base font-semibold text-ink">详细说明</h3>
            <div className="border-t border-line">
              {NOTES.map((s) => (
                <details key={s.title} className="group border-b border-line">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-ink hover:text-soft [&::-webkit-details-marker]:hidden">
                    <h4 className="font-medium">{s.title}</h4>
                    <span className="text-muted transition-transform group-open:rotate-90"><Icon d={ICONS.next} /></span>
                  </summary>
                  <div className="space-y-3 pb-5 pt-1">{s.blocks.map((b, i) => <Block key={i} block={b} onZoom={setZoomed} />)}</div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </dialog>
    <ImageViewer pictures={PICTURES} index={zoomed} onChange={setZoomed} />
    </>
  )
}
