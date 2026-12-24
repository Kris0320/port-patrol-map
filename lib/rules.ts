import type { AppState, Device, EntityRef, Execution, PreflightIssue, Route, Segment, StartTime, TaskDraft, Verdict } from '@/types/schema'
import { insidePolygon, distToPolygon, pointAlong } from './geo'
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

/** Yellow battery means exactly this. No fixed "low" level: the limit is whatever the user asked for. */
export const batteryLow = (d: Device, minBattery?: number) =>
  minBattery !== undefined && d.batterySource === 'live' && d.battery <= minBattery

/** `lost` = went offline while running the task, as opposed to being offline all along. */
export function connectionOf(s: Pick<AppState, 'dropped'>, d: Device): 'online' | 'offline' | 'lost' {
  if (d.connection === 'online') return 'online'
  return s.dropped === d.id ? 'lost' : 'offline'
}

/** Counted from the devices as they are now, so it follows a lost link and a reconnection. */
export function fleetSummary(devices: Device[]): string {
  const online = devices.filter((d) => d.connection === 'online').length
  return `${online}${NB}台在线 · ${devices.length - online}${NB}台离线`
}

const belowLabel = (d: Device, min: number) => `${d.battery === min ? '未超过' : '低于'} ${min}%`

/** What the task device is doing. The top bar and the map both read this. Null = nothing beyond "offline". */
function taskStatus(e: Execution): string | null {
  if (e.phase === 'inspecting') return `巡检中 ${progressInfo(e)!.percent}%`
  if (e.phase === 'completed') return '巡检完成'
  return e.phase === 'link_lost' ? null : PHASE_LABEL[e.phase]
}

/** Top bar: task status for the device that runs it, otherwise whether it can be sent. */
export function deviceBadge(s: AppState, d: Device): string | null {
  if (!s.analysis) return null
  if (s.draft?.deviceId === d.id && s.execution.phase !== 'idle') return taskStatus(s.execution)
  if (d.connection === 'offline') return null
  return checkDevice(d, s.analysis.minBattery).eligible ? '符合条件' : belowLabel(d, s.analysis.minBattery)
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
  return s.draft?.deviceId === d.id && isActive(s.execution) ? `巡检A区，${PHASE_LABEL[s.execution.phase]}` : '空闲'
}

export const PHASE_LABEL: Record<Execution['phase'], string> = {
  idle: '待确认',
  scheduled: '等待开始',
  dispatching: '下发中',
  transit: '飞往A区',
  inspecting: '巡检中',
  link_lost: '设备离线',
  reconnecting: '正在重连',
  completed: '已完成',
  ended: '已结束',
}

/** Confirmed and not finished: the task cannot be edited or replaced. */
export const isActive = (e: Execution) => !['idle', 'completed', 'ended'].includes(e.phase)

/** The demo device dropped offline and its task is not over: switching the demo now would leave it half done. */
export const demoLocked = (s: Pick<AppState, 'dropped' | 'execution'>) => !!s.dropped && isActive(s.execution)

/** Everything the panel, map and chat say about progress comes from here. */
export function progressInfo(e: Execution) {
  const { route, progress } = e
  if (!route) return null
  const { leg, heading } = pointAlong(route.path, progress * route.lengthM)
  const n = route.waypoints.length
  const name = (i: number) => (i === 0 ? '起点' : `航点 ${((i - 1) % n) + 1}`)
  return {
    heading,
    percent: Math.floor(progress * 100),
    reached: progress >= 1 ? n : Math.min(n, leg),
    between: `${name(leg)} 和${name(leg + 1)} 之间`,
    flownM: progress * route.lengthM,
    leftSec: (1 - progress) * route.etaSec,
  }
}

/** How much of the current step is done, 0 to 1. Only flying can be measured; sending a task is either received or not. */
export function stepFill({ route, progress, phase }: Execution) {
  if (!route || phase === 'idle' || phase === 'scheduled' || phase === 'dispatching') return 0
  const flown = progress * route.lengthM
  const part = phase === 'transit' ? flown / route.transitM : (flown - route.transitM) / (route.lengthM - route.transitM)
  return Math.min(1, Math.max(0, part))
}

export function zoneDistance(d: Device, s: Pick<AppState, 'zone'>) {
  return insidePolygon(d.position, s.zone.polygon) ? null : Math.round(distToPolygon(d.position, s.zone.polygon))
}

/** Devices that could take over. Uses the same check as the first screening. */
export const replacements = (s: AppState) =>
  s.devices.filter((d) => d.id !== s.draft!.deviceId && checkDevice(d, s.analysis!.minBattery).eligible)

/** The original request in words, without a time: the old start time has passed, so the user picks a new one. */
export const rearrangeRequest = (s: AppState) =>
  `用在线且电量超过${s.analysis!.minBattery}%的设备，${MODE_LABEL[s.draft!.mode]}巡检A区`

export function replacementNote(s: AppState): string {
  const min = s.analysis!.minBattery
  const able = replacements(s)
  const others = s.devices.filter((d) => d.id !== s.draft!.deviceId).map((d) => ({ d, v: checkDevice(d, min) }))
  if (able.length) return `${able.map((d) => d.name).join('、')} 符合条件，可以先结束本次任务，再重新安排`
  return `${others.map(({ d, v }) => `${d.name} ${v.code === 'offline' ? '离线' : `电量 ${d.battery}%，低于你要求的 ${min}%`}`).join('，')}，都不能接替`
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
export function mapTag(s: AppState, d: Device): { text: string; tone: 'ok' | 'warn' | 'danger' | 'muted' } | null {
  if (!s.analysis) return null
  if (s.draft?.deviceId === d.id && s.execution.phase !== 'idle') {
    const e = s.execution
    if (e.phase === 'link_lost') return { text: '最后已知位置', tone: 'danger' }
    if (e.phase === 'ended') return { text: `${taskStatus(e)} · 最后已知位置`, tone: 'danger' }
    if (e.phase === 'reconnecting') return { text: taskStatus(e)!, tone: 'muted' }
    if (e.phase === 'inspecting' || e.phase === 'completed') return { text: taskStatus(e)!, tone: 'ok' }
    return { text: `本次任务 · ${taskStatus(e)}`, tone: 'ok' }
  }
  const { minBattery } = s.analysis
  const v = checkDevice(d, minBattery)
  const why = v.code === 'offline' ? '离线' : belowLabel(d, minBattery)
  if (s.draft?.deviceId === d.id)
    return v.eligible ? { text: '本次任务 · 符合条件', tone: 'muted' } : { text: `本次任务 · 不能执行：${why}`, tone: 'warn' }
  if (v.eligible) return { text: '符合条件', tone: 'muted' }
  return v.code === 'offline' ? null : { text: why, tone: 'muted' } // "offline" is already on the label
}

/** Detail card note: which device the task uses, and why this one can or cannot be used. */
export function taskNote(s: AppState, d: Device): string | null {
  if (!s.analysis || !s.draft) return null
  const { phase } = s.execution
  if (s.draft.deviceId === d.id && phase !== 'idle')
    return d.connection === 'offline'
      ? '离线前正在执行本次任务。地图显示的是最后已知位置，不是实时位置。'
      : phase === 'completed' ? '这台设备刚完成本次任务。' : '这台设备正在执行本次任务。'
  if (phase === 'completed' || phase === 'ended') return null
  const v = checkDevice(d, s.analysis.minBattery)
  if (s.draft.deviceId === d.id) return v.eligible ? '本次任务使用这台设备。' : `本次任务选了这台设备，但不能执行：${v.reason}。`
  return `本次任务使用设备${s.draft.deviceId}。${v.eligible ? phase === 'idle' ? '这台也符合条件，可在任务卡里换。' : '这台也符合条件。' : `这台不符合条件：${v.reason}。`}`
}

export const sameRef = (a: EntityRef | null, b: EntityRef | null) => !!a && !!b && a.kind === b.kind && a.id === b.id

export const refName = (r: EntityRef) => (r.kind === 'zone' ? 'A区' : `设备${r.id}`)

export const MODE_LABEL = { zigzag: '弓字形', perimeter: '沿边环绕' } as const

const pad = (n: number) => String(n).padStart(2, '0')
export const clock = (ts: number) => `${pad(new Date(ts).getHours())}:${pad(new Date(ts).getMinutes())}`

export function formatStart(t: StartTime | null, now: number): string {
  if (!t) return '待定'
  if (t.type === 'now') return '立即开始'
  return `${['今天', '明天', '后天'][daysAhead(t.ts, now)] ?? monthDay(t.ts)} ${clock(t.ts)}`
}

const monthDay = (ts: number) => `${new Date(ts).getMonth() + 1}月${new Date(ts).getDate()}日`
const midnight = (ts: number) => new Date(ts).setHours(0, 0, 0, 0)
const daysAhead = (ts: number, now: number) => Math.round((midnight(ts) - midnight(now)) / 86_400_000)

/** Task card: the date as well, so "tomorrow" cannot be misread. */
export function formatStartDate(t: { ts: number }, now: number): string {
  const word = ['今天', '明天', '后天'][daysAhead(t.ts, now)]
  return word ? `${word}（${monthDay(t.ts)}）${clock(t.ts)}` : `${monthDay(t.ts)} ${clock(t.ts)}`
}

/** The final task in words. Built from the draft itself, so it cannot repeat an outdated choice. */
export function confirmation(t: TaskDraft, route: Route, now: number): Segment[] {
  return [
    { kind: 'device', id: t.deviceId },
    ' 巡检 ',
    { kind: 'zone', id: t.zoneId },
    `，${t.startTime?.type === 'now' ? '立即开始' : `${formatStart(t.startTime, now)} 开始`}，${MODE_LABEL[t.mode]}，${formatMeters(route.lengthM)}，约 ${formatDuration(route.etaSec)}，不含返程`,
  ]
}

/** The next such clock time; the label says which day. `keep`: a start time whose later day should stay. */
export function startAt(h: number, m: number, now: number, keep: StartTime | null = null): StartTime {
  const d = new Date(keep?.type === 'at' && daysAhead(keep.ts, now) > 0 ? keep.ts : now)
  d.setHours(h, m, 0, 0)
  if (d.getTime() <= now) d.setDate(d.getDate() + 1)
  return { type: 'at', ts: d.getTime() }
}

export const startIn = (minutes: number, now: number): StartTime => ({ type: 'at', ts: now + minutes * 60_000 })

/** Keeps a number and its unit on one line. */
export const NB = '\u00a0'

export function formatDuration(sec: number) {
  const s = Math.round(sec)
  return `${Math.floor(s / 60)}${NB}分${NB}${pad(s % 60)}${NB}秒`
}

export const formatMeters = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(2)}${NB}km` : `${Math.round(m)}${NB}m`)
