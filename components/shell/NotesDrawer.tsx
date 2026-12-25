'use client'

import { useEffect, useRef, useState } from 'react'
import { ICONS, Icon } from '@/components/ui'
import { STYLE } from '@/components/styles'
import { BOLD, HIGHLIGHTS, HIGHLIGHT_LINKS, LINK, NOTES, NOTES_INTRO, altOf, isHeading, onGitHub, type NoteBlock, type Pictures } from '@/content/design-notes'
import { ImageViewer, type Picture } from './ImageViewer'

const zoomable = (b: Pictures) => b.items.map((i) => ({ ...i, src: `/notes/large/${i.file}`, alt: altOf(b, i.label) }))
type Zoom = { pictures: Picture[]; index: number }
const NONE: Picture[] = []

/** Text with **words** in bold and [words](path) turned into links to the file on GitHub. Splitting by LINK gives text, words, path, text, and so on. */
const Text = ({ children }: { children: string }) => (
  <>
    {children.split(LINK).map((part, i, all) =>
      i % 3 === 0 ? part.split(BOLD).map((t, j) => (j % 2 ? <strong key={`${i}-${j}`} className="font-semibold text-ink">{t}</strong> : t)) : i % 3 === 1 ? (
        <a key={i} href={onGitHub(all[i + 1])} target="_blank" rel="noreferrer" title="在 GitHub 打开（新标签页）" className={`underline underline-offset-2 ${STYLE.link}`}>{part}</a>
      ) : null,
    )}
  </>
)

function Block({ block: b, onZoom }: { block: NoteBlock; onZoom: (zoom: Zoom) => void }) {
  if (b.kind === 'list')
    return <ul className="list-disc space-y-1.5 pl-5 marker:text-faint">{b.items.map((i) => <li key={i}><Text>{i}</Text></li>)}</ul>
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
  if (b.kind === 'quote')
    return (
      <blockquote className="border-l-2 border-line pl-4">
        <p className="text-[13px] text-muted">{b.source}：</p>
        <p>{b.text}</p>
      </blockquote>
    )
  if (b.kind === 'pictures') {
    const pictures = zoomable(b)
    return (
      <figure>
        {b.caption && <figcaption className="mb-2 font-medium text-ink">{b.caption}</figcaption>}
        <div className={`grid gap-2 max-md:grid-cols-1 ${b.stacked ? '' : 'grid-cols-2'}`}>
          {pictures.map(({ label, file, alt }, index) => (
            <button key={file} onClick={() => onZoom({ pictures, index })} className="block cursor-zoom-in text-left text-[13px] text-muted hover:text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/notes/${file}`} alt={alt} width={1100} height={688} loading="lazy" className="mb-1 w-full rounded-md border border-line" />
              {label}（点开看大图）
            </button>
          ))}
        </div>
        {b.note && <p className="mt-2">{b.note}</p>}
      </figure>
    )
  }
  if (!isHeading(b.text)) return <p><Text>{b.text}</Text></p>
  const Heading = /^\d/.test(b.text) ? 'h5' : 'h4'
  return <Heading className="pt-1 font-semibold text-ink">{b.text}</Heading>
}

/** A title near the bottom opens out of sight: bring it to the top. Otherwise nothing moves. */
function reveal(d: HTMLDetailsElement) {
  const box = d.closest('.thin-scroll')
  if (!d.open || !box) return
  const view = box.getBoundingClientRect()
  const title = d.querySelector('summary')!.getBoundingClientRect()
  const content = d.getBoundingClientRect().bottom - title.bottom
  if (view.bottom - title.bottom >= Math.min(content, view.height / 2)) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  box.scrollTo({ top: box.scrollTop + title.top - view.top - 12, behavior: still ? 'auto' : 'smooth' })
}

/** Native dialog: focus stays inside and Esc closes it. */
export function NotesDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [zoomed, setZoomed] = useState<Zoom | null>(null)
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
            <p><Text>{HIGHLIGHT_LINKS}</Text></p>
          </section>
          <section>
            <h3 className="mb-3 text-base font-semibold text-ink">详细说明</h3>
            <div className="border-t border-line">
              {NOTES.map((s) => (
                <details key={s.title} onToggle={(e) => reveal(e.currentTarget)} className="group border-b border-line">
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
    <ImageViewer pictures={zoomed?.pictures ?? NONE} index={zoomed?.index ?? null} onChange={(index) => setZoomed((z) => (z && index !== null ? { ...z, index } : null))} />
    </>
  )
}
