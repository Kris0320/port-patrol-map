import { ICONS, Icon } from '@/components/ui'

/** A ready-made request. Clicking sends it. Same look at the start and inside AI replies. */
export function PromptOption({ text, recommended, onSend }: { text: string; recommended?: boolean; onSend: (text: string) => void }) {
  return (
    <button
      onClick={() => onSend(text)}
      className="group flex w-full items-center gap-3 rounded-lg border border-line bg-raised px-3.5 py-3 text-left text-sm leading-relaxed transition-colors hover:border-zone hover:bg-[#1B3654] focus-visible:border-zone focus-visible:bg-[#1B3654] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zone"
    >
      <span className="flex-1">
        {recommended && <span className="mr-1.5 rounded bg-[#1B3654] px-1.5 py-0.5 text-xs text-[#BBD9FF] group-hover:bg-[#26496F] group-focus-visible:bg-[#26496F]">推荐</span>}
        {text}
      </span>
      <span className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink group-focus-visible:translate-x-0.5 group-focus-visible:text-ink">
        <Icon d={ICONS.arrow} size={15} />
      </span>
    </button>
  )
}
