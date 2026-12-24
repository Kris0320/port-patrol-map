'use client'

import { useEffect, useRef, useState } from 'react'
import { ICONS, Icon } from '@/components/ui'
import { NOTES, NOTES_INTRO, type NoteBlock } from '@/content/design-notes'
import { ImageViewer } from './ImageViewer'

const sides = (b: Extract<NoteBlock, { kind: 'compare' }>) =>
  [{ label: '修改前', file: b.before }, { label: '修改后', file: b.after }].map((s) => ({ ...s, src: `/notes/large/${s.file}`, alt: `${s.label}：${b.caption}` }))
/** Every picture in the notes, in reading order. */
const PICTURES = NOTES.flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'compare' ? sides(b) : [])))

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
  if (b.kind === 'compare')
    return (
      <figure>
        <figcaption className="mb-2 font-medium text-ink">{b.caption}</figcaption>
        <div className="grid grid-cols-2 gap-2 max-md:grid-cols-1">
          {sides(b).map(({ label, file, src, alt }) => (
            <button key={file} onClick={() => onZoom(PICTURES.findIndex((p) => p.src === src))} className="block cursor-zoom-in text-left text-[13px] text-muted hover:text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/notes/${file}`} alt={alt} width={1100} height={643} loading="lazy" className="mb-1 w-full rounded-md border border-line" />
              {label}（点开看大图）
            </button>
          ))}
        </div>
      </figure>
    )
  return /^\d\. /.test(b.text) ? <h4 className="pt-1 font-semibold text-ink">{b.text}</h4> : <p>{b.text}</p>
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
          {NOTES.map((s) => (
            <section key={s.title} className="space-y-3">
              <h3 className="text-base font-semibold text-ink">{s.title}</h3>
              {s.blocks.map((b, i) => <Block key={i} block={b} onZoom={setZoomed} />)}
            </section>
          ))}
        </div>
      </div>
    </dialog>
    <ImageViewer pictures={PICTURES} index={zoomed} onChange={setZoomed} />
    </>
  )
}
