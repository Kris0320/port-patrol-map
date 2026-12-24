import { ICONS, Icon } from '@/components/ui'
import type { Analysis } from '@/types/schema'
import { EntityChip } from './EntityChip'

export function AnalysisCard({ analysis }: { analysis: Analysis }) {
  return (
    <div className="rounded-xl border border-line bg-raised">
      <p className="border-b border-line px-3.5 py-2 text-xs text-muted">筛选条件：在线，且电量超过 {analysis.minBattery}%</p>
      <ul>
        {analysis.verdicts.map((v) => (
          <li key={v.deviceId} className="flex items-start gap-2.5 px-3.5 py-2 text-[13px] [&:not(:last-child)]:border-b [&:not(:last-child)]:border-line/60">
            <EntityChip target={{ kind: 'device', id: v.deviceId }} />
            <span className={`flex-1 pt-px ${v.eligible ? '' : 'text-muted'}`}>{v.reason}</span>
            <span className={`flex items-center gap-1 whitespace-nowrap pt-px ${v.eligible ? 'font-medium text-ok' : 'text-muted'}`}>
              <Icon d={v.eligible ? ICONS.check : ICONS.close} size={13} />
              {v.eligible ? '符合' : '不符合'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
