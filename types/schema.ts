import { z } from 'zod'

/** Single data contract shared by the map, the chat and the task card. */

export const PointSchema = z.object({ x: z.number(), y: z.number() })
export type Point = z.infer<typeof PointSchema>

export const DeviceIdSchema = z.enum(['A', 'B', 'C'])
export type DeviceId = z.infer<typeof DeviceIdSchema>

/** Anything that can be selected on the map or referenced in chat. */
export const EntityRefSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('device'), id: DeviceIdSchema }),
  z.object({ kind: z.literal('zone'), id: z.literal('zoneA') }),
])
export type EntityRef = z.infer<typeof EntityRefSchema>

export const DeviceSchema = z.object({
  id: DeviceIdSchema,
  name: z.string(),
  connection: z.enum(['online', 'offline']),
  battery: z.number().min(0).max(100),
  /** An offline device cannot report live values; the UI must say so. */
  batterySource: z.enum(['live', 'last_reported']),
  position: PointSchema,
})
export type Device = z.infer<typeof DeviceSchema>

export const ZoneSchema = z.object({
  id: z.literal('zoneA'),
  name: z.string(),
  polygon: z.array(PointSchema).min(3),
})
export type Zone = z.infer<typeof ZoneSchema>

export const VerdictSchema = z.object({
  deviceId: DeviceIdSchema,
  eligible: z.boolean(),
  code: z.enum(['ok', 'battery_below_request', 'offline']),
  reason: z.string(),
})
export type Verdict = z.infer<typeof VerdictSchema>

export const AnalysisSchema = z.object({
  /** Taken from the user's sentence. It is a request, not a safety standard. */
  minBattery: z.number().min(0).max(100),
  verdicts: z.array(VerdictSchema),
})
export type Analysis = z.infer<typeof AnalysisSchema>

export const StartTimeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('now') }),
  z.object({ type: z.literal('at'), ts: z.number() }),
])
export type StartTime = z.infer<typeof StartTimeSchema>

export const PatrolModeSchema = z.enum(['zigzag', 'perimeter'])
export type PatrolMode = z.infer<typeof PatrolModeSchema>

export const TaskDraftSchema = z.object({
  id: z.string(),
  deviceId: DeviceIdSchema,
  zoneId: z.literal('zoneA'),
  /** null means "not clarified yet": no route is shown and dispatch is blocked. */
  startTime: StartTimeSchema.nullable(),
  mode: PatrolModeSchema,
})
export type TaskDraft = z.infer<typeof TaskDraftSchema>

/** Derived from device + zone + mode. Never stored in the draft; frozen on confirm. */
export const RouteSchema = z.object({
  waypoints: z.array(PointSchema),
  path: z.array(PointSchema),
  transitM: z.number(),
  lengthM: z.number(),
  etaSec: z.number(),
})
export type Route = z.infer<typeof RouteSchema>

export const PreflightIssueSchema = z.object({
  code: z.enum(['offline', 'battery_below_request', 'time_missing', 'time_passed']),
  message: z.string(),
})
export type PreflightIssue = z.infer<typeof PreflightIssueSchema>

/** The only place that records execution. Device task labels are derived from it. */
export const ExecutionSchema = z.object({
  phase: z.enum(['idle', 'scheduled', 'dispatching', 'transit', 'inspecting', 'link_lost', 'reconnecting', 'completed', 'ended']),
  /** Share of the whole route already flown. Position, battery and labels all follow from it. */
  progress: z.number().min(0).max(1),
  route: RouteSchema.nullable(),
  startBattery: z.number(),
  /** Set when the link drops: last known point, never presented as the live position. */
  breakpoint: z.object({ between: z.string(), at: z.number() }).nullable(),
})
export type Execution = z.infer<typeof ExecutionSchema>

export const SegmentSchema = z.union([z.string(), EntityRefSchema])
export type Segment = z.infer<typeof SegmentSchema>

/** What the (simulated) model returns. Parsed before it can touch app state. */
export const AIReplySchema = z.object({
  segments: z.array(SegmentSchema),
  analysis: AnalysisSchema.optional(),
  showTask: z.boolean().optional(),
  suggestion: z.string().optional(),
  effects: z
    .object({
      newDraft: TaskDraftSchema.omit({ id: true }).optional(),
      patchDraft: TaskDraftSchema.pick({ deviceId: true, startTime: true, mode: true }).partial().optional(),
      discardDraft: z.boolean().optional(),
      /** Same as the cancel button of a confirmed task that has not started. */
      cancelTask: z.boolean().optional(),
      focus: EntityRefSchema.optional(),
    })
    .optional(),
})
export type AIReply = z.infer<typeof AIReplySchema>

/** Something the task did. Written by the app, not by the model, so a reply cannot claim that a step happened. */
export type ExecEvent = {
  kind: 'confirmed' | 'delivered' | 'arrived' | 'lost' | 'reconnected' | 'completed' | 'ended' | 'cancelled'
  title: string
}

type AIMessage = { id: number; role: 'ai'; reply: AIReply; taskId: string | null; event?: ExecEvent }
export type EventMessage = AIMessage & { event: ExecEvent }
export type ChatMessage = { id: number; role: 'user'; text: string; context: EntityRef[] } | AIMessage

export type AppState = {
  devices: Device[]
  zone: Zone
  selected: EntityRef | null
  context: EntityRef[]
  analysis: Analysis | null
  draft: TaskDraft | null
  /** Last device switch in the task card. `seq` tells whether it came after a given message. */
  switched: { id: Device['id']; seq: number } | null
  execution: Execution
  /** Demo switch: whether device drops offline halfway through the patrol. */
  scenario: 'normal' | 'offline'
  /** Device that dropped offline in this demo. Set once; only a restart clears it, so the next task can finish. */
  dropped: Device['id'] | null
  /** Milliseconds the demo clock runs ahead of the computer's, after skipping to the start time. */
  ahead: number
  messages: ChatMessage[]
  pending: boolean
  /** One-shot camera command. The nonce lets the same target be focused twice. `tap` = the user pointed at it, not a reply. */
  focus: { target: EntityRef; nonce: number; tap: boolean } | null
  seq: number
}
