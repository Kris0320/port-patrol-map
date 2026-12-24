import type { Segment } from '@/types/schema'
import { EntityChip } from './EntityChip'

/** Text in which every device and zone name can be clicked. */
export const Segments = ({ segments }: { segments: Segment[] }) => (
  <>{segments.map((s, i) => (typeof s === 'string' ? s : <EntityChip key={i} target={s} />))}</>
)
