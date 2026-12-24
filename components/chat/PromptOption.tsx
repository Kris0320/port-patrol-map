import { STYLE } from '@/components/styles'
import { ICONS, Icon } from '@/components/ui'

/** A ready-made request. Clicking sends it. Same look at the start and inside AI replies. */
export function PromptOption({ text, onSend }: { text: string; onSend: (text: string) => void }) {
  return (
    <button
      onClick={() => onSend(text)}
      className={`group flex w-full items-start gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm leading-6 transition-colors hover:!border-zone hover:bg-raised focus-visible:border-zone focus-visible:bg-raised ${STYLE.secondary}`}
    >
      <span className="min-w-0 flex-1">{text}</span>
      {/* As tall as one text line, so the arrow stays level with the first line. */}
      <span className="flex h-6 shrink-0 items-center text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-zone group-focus-visible:translate-x-0.5 group-focus-visible:text-zone">
        <Icon d={ICONS.arrow} size={15} />
      </span>
    </button>
  )
}
