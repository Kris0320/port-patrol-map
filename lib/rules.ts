import type { AppState, Device, EntityRef, PreflightIssue, Route, Segment, StartTime, TaskDraft, Verdict } from '@/types/schema'
import { generateRoute } from './route'

/** One rule for both the AI's screening and the task card's check, so they cannot disagree. */
export function checkDevice(d: Device, minBattery: number): Verdict {
  if (d.connection === 'offline')
    return { deviceId: d.id, eligible: false, code: 'offline', reason: '离线，无法下发任务' }
  if (d.battery <= minBattery)
    return {
      deviceId: d.id,
      eligible: false,
      code: 'battery_below_request',
      reason: `电量 ${d.battery}%，${d.battery === minBattery ? '未超过' : '低于'}你要求的 ${minBattery}%`,
    }
  return { deviceId: d.id, eligible: true, code: 'ok', reason: `在线，电量 ${d.battery}%，当前空闲` }
}

export function preflight(s: Pick<AppState, 'devices' | 'analysis' | 'draft'>, now: number): PreflightIssue[] {
  if (!s.draft || !s.analysis) return []
  const issues: PreflightIssue[] = []
  const device = s.devices.find((d) => d.id === s.draft!.deviceId)!
  const v = checkDevice(device, s.analysis.minBattery)
  if (v.code !== 'ok') issues.push({ code: v.code, message: `${device.name} ${v.reason}` })
  const t = s.draft.startTime
  if (!t) issues.push({ code: 'time_missing', message: '还没有选择开始时间' })
  else if (t.type === 'at' && t.ts < now) issues.push({ code: 'time_passed', message: '开始时间已过，请重新选择' })
  return issues
}

/** Route shown on the map and measured in the card. Null until the task could actually run. */
export function currentRoute(s: AppState): Route | null {
  if (s.execution.route) return s.execution.route
  if (!s.draft?.startTime || !s.analysis) return null
  const device = s.devices.find((d) => d.id === s.draft!.deviceId)!
  if (!checkDevice(device, s.analysis.minBattery).eligible) return null
  return generateRoute(s.zone, s.draft.mode, device.position)
}

export function deviceTaskLabel(s: AppState, d: Device): string {
  if (d.connection === 'offline') return '无法获取'
  if (s.draft?.deviceId === d.id && s.execution.phase === 'scheduled') return '巡检A区，待执行'
  return '空闲'
}

export function batteryLabel(d: Device) {
  return d.batterySource === 'live' ? `${d.battery}%` : `最后上报 ${d.battery}%`
}

/** Devices and zones the map should emphasise; everything else is dimmed. Empty = no emphasis. */
export function emphasised(s: AppState): EntityRef[] {
  if (!s.analysis) return []
  const ids = s.draft
    ? [s.draft.deviceId]
    : s.analysis.verdicts.filter((v) => v.eligible).map((v) => v.deviceId)
  return [...ids.map((id) => ({ kind: 'device' as const, id })), { kind: 'zone', id: 'zoneA' }]
}

/** Short result for the map label. `task` marks the device the current task would use. */
export function mapTag(s: AppState, d: Device): { text: string; tone: 'ok' | 'warn' | 'muted' } | null {
  if (!s.analysis) return null
  const { minBattery } = s.analysis
  const v = checkDevice(d, minBattery)
  const why = v.code === 'offline' ? '离线' : `${d.battery === minBattery ? '未超过' : '低于'} ${minBattery}%`
  if (s.draft?.deviceId === d.id)
    return v.eligible ? { text: '本次任务 · 符合条件', tone: 'ok' } : { text: `本次任务 · 不能执行：${why}`, tone: 'warn' }
  if (v.eligible) return { text: '符合条件', tone: 'ok' }
  return v.code === 'offline' ? null : { text: why, tone: 'muted' } // "offline" is already on the label
}

/** Detail card note: which device the task uses, and why this one can or cannot be used. */
export function taskNote(s: AppState, d: Device): string | null {
  if (!s.analysis || !s.draft) return null
  const v = checkDevice(d, s.analysis.minBattery)
  if (s.draft.deviceId === d.id) return v.eligible ? '本次任务使用这台设备。' : `本次任务选了这台设备，但不能执行：${v.reason}。`
  return `本次任务使用设备${s.draft.deviceId}。${v.eligible ? '这台也符合条件，可在任务卡里换。' : `这台不符合条件：${v.reason}。`}`
}

export const sameRef = (a: EntityRef | null, b: EntityRef | null) => !!a && !!b && a.kind === b.kind && a.id === b.id

export const refName = (r: EntityRef) => (r.kind === 'zone' ? 'A区' : `设备${r.id}`)

export const MODE_LABEL = { zigzag: '弓字形', perimeter: '沿边环绕' } as const

const pad = (n: number) => String(n).padStart(2, '0')
export const clock = (ts: number) => `${pad(new Date(ts).getHours())}:${pad(new Date(ts).getMinutes())}`

export function formatStart(t: StartTime | null, now: number): string {
  if (!t) return '待定'
  if (t.type === 'now') return '立即开始'
  return `${new Date(t.ts).getDate() === new Date(now).getDate() ? '今天' : '明天'} ${clock(t.ts)}`
}

/** The final task in words. Built from the draft itself, so it cannot repeat an outdated choice. */
export function confirmation(t: TaskDraft, route: Route, now: number): Segment[] {
  return [
    '任务已确认：',
    { kind: 'device', id: t.deviceId },
    ' 巡检 ',
    { kind: 'zone', id: t.zoneId },
    `，${t.startTime?.type === 'now' ? '立即开始' : `${formatStart(t.startTime, now)} 开始`}，${MODE_LABEL[t.mode]}巡检。航线 ${formatMeters(route.lengthM)}，预计 ${formatDuration(route.etaSec)}，不含返程。`,
  ]
}

/** A clock time that already passed today means tomorrow; the label says so explicitly. */
export function startAt(h: number, m: number, now: number): StartTime {
  const d = new Date(now)
  d.setHours(h, m, 0, 0)
  if (d.getTime() <= now) d.setDate(d.getDate() + 1)
  return { type: 'at', ts: d.getTime() }
}

export const startIn = (minutes: number, now: number): StartTime => ({ type: 'at', ts: now + minutes * 60_000 })

export function formatDuration(sec: number) {
  const s = Math.round(sec)
  return `${Math.floor(s / 60)} 分 ${pad(s % 60)} 秒`
}

export const formatMeters = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`)
