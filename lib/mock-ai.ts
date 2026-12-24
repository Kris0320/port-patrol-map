import { AIReplySchema, type AIReply, type AppState, type EntityRef, type PatrolMode, type Segment, type StartTime } from '@/types/schema'
import { SAMPLE_REQUEST } from '@/data/seed'
import { NB, PHASE_LABEL, batteryLabel, checkDevice, deviceTaskLabel, formatDuration, isActive, progressInfo, startAt, startIn, zoneDistance } from './rules'

const ZONE_REF: EntityRef = { kind: 'zone', id: 'zoneA' }

export function parseTime(text: string, now: number): StartTime | null {
  if (/立即|马上|现在|立刻/.test(text)) return { type: 'now' }
  const rel = text.match(/(\d{1,3})\s*(分钟|小时)[之以]?后/)
  if (rel) return startIn(Number(rel[1]) * (rel[2] === '小时' ? 60 : 1), now)
  const abs = text.match(/(下午|晚上)?\s*(\d{1,2})\s*(?:[:：]\s*(\d{2})|点(?:\s*(半|\d{1,2}))?)/)
  if (!abs) return null
  let h = Number(abs[2])
  const m = abs[3] ? Number(abs[3]) : abs[4] === '半' ? 30 : Number(abs[4] ?? 0)
  if (abs[1] && h < 12) h += 12
  return h < 24 && m < 60 ? startAt(h, m, now) : null
}

function parseMode(text: string): PatrolMode | null {
  if (/环绕|绕一圈|沿边/.test(text)) return 'perimeter'
  if (/弓字|往返/.test(text)) return 'zigzag'
  return null
}

function mentioned(text: string, context: EntityRef[]): EntityRef[] {
  const refs: EntityRef[] = [...context]
  for (const id of ['A', 'B', 'C'] as const)
    if (new RegExp(`设备\\s*${id}`, 'i').test(text)) refs.push({ kind: 'device', id })
  if (/A\s*区/i.test(text)) refs.push(ZONE_REF)
  return refs.filter((r, i) => refs.findIndex((o) => o.kind === r.kind && o.id === r.id) === i)
}

/** For a bare "why?": the device that came up last, in the chat or by switching in the task card. */
function lastDiscussed(s: AppState): EntityRef[] {
  const switched = s.draft && s.switched
  for (const m of [...s.messages].reverse()) {
    if (switched && m.id < switched.seq) break
    const refs: EntityRef[] = m.role === 'user' ? mentioned(m.text, m.context) : m.reply.segments.filter((x): x is EntityRef => typeof x !== 'string')
    const devices = refs.filter((r, i) => r.kind === 'device' && refs.findIndex((o) => o.id === r.id) === i)
    if (devices.length) return devices
  }
  const id = switched ? switched.id : s.draft?.deviceId
  return id ? [{ kind: 'device', id }] : []
}

function listDevices(refs: EntityRef[]): Segment[] {
  return refs.flatMap((r, i) => (i ? ['、', r] : [r]))
}

/** Rule-based stand-in for a model. Pure, so each reply can be tested. */
export function respond(text: string, context: EntityRef[], s: AppState, now: number): AIReply {
  return AIReplySchema.parse(route(text, context, s, now))
}

function route(text: string, context: EntityRef[], s: AppState, now: number): AIReply {
  const refs = mentioned(text, context)
  const devices = refs.filter((r) => r.kind === 'device')
  const locked = isActive(s.execution)
  const finished = s.execution.phase === 'completed' || s.execution.phase === 'ended'
  const notEditable = s.execution.phase === 'scheduled' ? '任务已确认，不能直接修改。请先取消它，再重新安排。' : '任务正在执行，不能修改或取消。等它结束后可以重新安排。'
  const time = parseTime(text, now)
  const mode = parseMode(text)
  const threshold = text.match(/电量[^\d，。]{0,6}(\d{1,3})\s*%/)

  // 1. Screening request
  if (threshold && /安排|派|巡检|筛选|哪些|哪台/.test(text)) {
    if (locked) return { segments: [notEditable] }
    if (/低于|不足|小于|不到/.test(threshold[0]))
      return { segments: ['我目前只能按“电量超过某个值”筛选，请换个说法。'] }
    const minBattery = Math.min(100, Number(threshold[1]))
    const verdicts = s.devices.map((d) => checkDevice(d, minBattery))
    const eligible = s.devices.filter((d) => verdicts.find((v) => v.deviceId === d.id)!.eligible)
    const analysis = { minBattery, verdicts }
    if (!eligible.length)
      return { analysis, segments: ['3 台设备都不符合条件，暂时不能安排。可以调低电量要求再试。'], effects: { discardDraft: true } }
    const pick = eligible.reduce((a, b) => (b.battery > a.battery ? b : a))
    const pickRef: EntityRef = { kind: 'device', id: pick.id }
    const intro: Segment[] =
      eligible.length === 1
        ? [pickRef, ' 符合条件，可以去巡检 ', ZONE_REF, '。']
        : [...listDevices(eligible.map((d) => ({ kind: 'device', id: d.id }))), ' 都符合条件。一次安排一台，先选电量更高的 ', pickRef, '，可以在任务卡里换。']
    return {
      analysis,
      segments: time ? [...intro, '航线已画在地图上，请核对任务后确认。'] : [...intro, '你没有说开始时间，想什么时候开始？'],
      showTask: !!time,
      effects: { newDraft: { deviceId: pick.id, zoneId: 'zoneA', startTime: time, mode: mode ?? 'zigzag' } },
    }
  }

  if (s.execution.route && /进度|到哪|多久|还要/.test(text)) {
    const info = progressInfo(s.execution)!
    const base: Segment[] = [{ kind: 'device', id: s.draft!.deviceId }, ` ${PHASE_LABEL[s.execution.phase]}，航线已飞 ${info.percent}%`]
    return { segments: [...base, locked && s.execution.phase !== 'link_lost' ? `，预计还需 ${formatDuration(info.leftSec)}。` : '。'] }
  }

  // 2. Why can('t) this device go?
  const about = devices.length || refs.length ? devices : lastDiscussed(s)
  if (/为什么|为何|原因/.test(text) && about.length) {
    const minBattery = s.analysis?.minBattery
    if (minBattery === undefined) return describe(about, s, ['还没有筛选条件，所以没有排除任何设备。'])
    return {
      segments: about.flatMap((r, i) => {
        if (s.draft?.deviceId === r.id && s.execution.phase !== 'idle')
          return [i ? '\n' : '', r, ` 被选中，是因为筛选时在线，且电量超过你要求的 ${minBattery}%。`]
        const v = checkDevice(s.devices.find((d) => d.id === r.id)!, minBattery)
        return [i ? '\n' : '', r, v.eligible ? ` 可以派：${v.reason}。` : ` 不能派：${v.reason}。`]
      }),
      effects: { focus: about[0] },
    }
  }

  // 3. Text never dispatches a task; only the button does.
  if (/^(确认|执行|下发|开始吧|可以)/.test(text.trim()))
    return s.draft && s.execution.phase === 'idle'
      ? s.draft.startTime
        ? { segments: ['为避免误下发，请核对任务卡后点“确认下发”。'], showTask: true }
        : { segments: ['还没有开始时间，请先选一个，再确认任务。'] }
      : { segments: ['现在还没有待确认的任务。'], suggestion: SAMPLE_REQUEST }

  if (/取消|不巡检了/.test(text)) {
    if (!s.draft || finished) return { segments: ['现在没有任务可以取消。'] }
    if (locked) return { segments: [s.execution.phase === 'scheduled' ? '任务还没开始，请点对话顶部的“取消任务”。' : notEditable] }
    return { segments: ['已取消这次任务，没有下发任何指令。'], effects: { discardDraft: true } }
  }

  // Before edits: "现在是什么状态" is a question, not a start time.
  if (/状态/.test(text) && !mode)
    return describe(refs.length ? refs : s.devices.map((d) => ({ kind: 'device', id: d.id })), s)

  // 4. Edits to the current draft
  const swap = /换|改|派|安排/.test(text) && devices.length === 1 ? devices[0] : null
  if (s.draft && (time || mode || swap)) {
    if (finished) return { segments: ['上一个任务已经结束。要再次巡检，请重新说明条件。'], suggestion: SAMPLE_REQUEST }
    if (locked) return { segments: [notEditable] }
    const willHaveTime = !!(time ?? s.draft.startTime)
    const device = s.devices.find((d) => d.id === (swap?.id ?? s.draft!.deviceId))!
    const v = checkDevice(device, s.analysis!.minBattery)
    const body: Segment[] = v.eligible
      ? [willHaveTime ? (s.draft.startTime ? '已修改，地图和任务卡已同步，请核对后确认。' : '航线已画在地图上，请核对任务后确认。') : '已更新。还差开始时间，想什么时候开始？']
      : [{ kind: 'device', id: device.id }, ` ${v.reason}，不能下发。请在任务卡里换一台设备。`]
    return {
      segments: body,
      showTask: willHaveTime,
      effects: {
        patchDraft: {
          ...(time ? { startTime: time } : {}),
          ...(mode ? { mode } : {}),
          ...(swap?.kind === 'device' ? { deviceId: swap.id } : {}),
        },
      },
    }
  }

  // A new screening would replace the task that is waiting, so none is suggested below.
  if (s.draft && s.execution.phase === 'idle' && !refs.length)
    return { segments: ['我没听懂这句话，当前任务没有变化。你可以问设备的状态，或者为什么能派、不能派；也可以改开始时间、巡检方式或执行设备。'] }

  // 5. Assigning without a condition: ask instead of inventing one.
  if (/派|安排/.test(text))
    return { segments: ['你想按什么条件选设备？例如在线，并且电量超过 50%。'], suggestion: SAMPLE_REQUEST }

  // 6. Questions about entities
  if (/3\s*台|三台|所有设备|全部设备/.test(text) && !refs.length)
    return describe(s.devices.map((d) => ({ kind: 'device', id: d.id })), s)
  if (refs.length) return describe(refs, s)

  return {
    segments: ['这个演示只处理巡检安排：可以查设备状态、按电量筛选设备、修改开始时间和巡检方式。'],
    suggestion: SAMPLE_REQUEST,
  }
}

function describe(refs: EntityRef[], s: AppState, lead: Segment[] = []): AIReply {
  const lines = refs.map((r): Segment[] => {
    if (r.kind === 'zone') {
      const xs = s.zone.polygon.map((p) => p.x)
      const ys = s.zone.polygon.map((p) => p.y)
      return [r, ` 在集装箱堆场，约 ${Math.max(...xs) - Math.min(...xs)} × ${Math.max(...ys) - Math.min(...ys)}${NB}米，范围见地图蓝色虚线。`]
    }
    const d = s.devices.find((x) => x.id === r.id)!
    return [
      r,
      ` ${d.connection === 'online' ? '在线' : '离线'}，电量${d.batterySource === 'live' ? ' ' : ''}${batteryLabel(d)}，当前任务${d.connection === 'online' ? '：' : ''}${deviceTaskLabel(s, d)}，${zoneDistance(d, s) === null ? '位于 A区内' : `距 A区约 ${zoneDistance(d, s)}${NB}米`}。`,
    ]
  })
  return {
    segments: [...lead, ...lines.flatMap((l, i) => (i || lead.length ? ['\n', ...l] : l))],
    effects: refs.length === 1 ? { focus: refs[0] } : undefined,
  }
}
