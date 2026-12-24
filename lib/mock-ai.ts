import { AIReplySchema, type AIReply, type AppState, type EntityRef, type PatrolMode, type Segment } from '@/types/schema'
import { SAMPLE_REQUEST } from '@/data/seed'
import { MODE_LABEL, NB, PHASE_LABEL, batteryLabel, checkDevice, clock, deviceTaskLabel, formatDuration, formatStart, isActive, progressInfo, zoneDistance } from './rules'
import { asksWhereStopped, readOrder, type Order } from './orders'
import { QUESTION_WORDS, TIME_EXAMPLE, readTime, type TimeReading } from './time'

const ZONE_REF: EntityRef = { kind: 'zone', id: 'zoneA' }

const PATTERN: Record<PatrolMode, string> = { perimeter: '(?:沿边环绕|环绕|沿边|绕一圈|绕圈)', zigzag: '(?:弓字形|弓字|往返)' }
const OTHER: Record<PatrolMode, PatrolMode> = { perimeter: 'zigzag', zigzag: 'perimeter' }
const refusal = (m: PatrolMode) =>
  new RegExp(`(?:不(?:要|用|想|能|必|需要|是)?|别|取消)(?:再)?(?:用|走|选|飞|按|做|换成|改成|改用|设成)?\\s*${PATTERN[m]}|${PATTERN[m]}(?:就)?(?:不要|不用|不行|算了)`, 'g')

/** The pattern the sentence asks for. Refusing one means the other; `note` says what became of it. */
function readMode(raw: string, current: PatrolMode | null): { mode: PatrolMode | null; note: string } {
  const text = raw.replace(QUESTION_WORDS, '')
  const refused = (['perimeter', 'zigzag'] as const).filter((m) => refusal(m).test(text))
  const rest = refused.reduce((t, m) => t.replace(refusal(m), ' '), text)
  const wanted = (['perimeter', 'zigzag'] as const).find((m) => new RegExp(PATTERN[m]).test(rest)) ?? null
  if (!refused.length || wanted) return { mode: wanted, note: '' }
  if (refused.length === 2) return { mode: null, note: `目前只有弓字形和沿边环绕两种，巡检方式${current ? '仍是' : '先用'}${MODE_LABEL[current ?? 'zigzag']}。` }
  const mode = OTHER[refused[0]]
  return { mode, note: `不用${MODE_LABEL[refused[0]]}，${!current ? '改用' : current === mode ? '仍是' : '已改为'}${MODE_LABEL[mode]}。` }
}

function mentioned(text: string, context: EntityRef[]): EntityRef[] {
  const refs: EntityRef[] = [...context]
  for (const id of ['A', 'B', 'C'] as const)
    if (new RegExp(`(?<![a-z0-9])${id}(?![a-z0-9]|\\s*区)`, 'i').test(text)) refs.push({ kind: 'device', id })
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

/** "Change to B", also without "设备". "Don't change to B" is left out. */
const DEVICE = '(?:设备)?\\s*([ABC])(?![A-Za-z0-9]|\\s*区)'
const SWAP = `(?:换成|换到|换|改成|改用|改派|改|派|安排|用|选)\\s*${DEVICE}`
const NOT_SWAP = new RegExp(`(?:不(?:要|用|想|能|需要)?|别)(?:再)?\\s*(?:${SWAP}|${DEVICE})`, 'gi')
function swapTarget(text: string, context: EntityRef[]) {
  const wanted = text.replace(NOT_SWAP, ' ')
  const id = wanted.match(new RegExp(SWAP, 'i'))?.[1].toUpperCase()
  const devices = mentioned(wanted, context).filter((r) => r.kind === 'device')
  return devices.find((r) => r.id === id) ?? (/换|改|派|安排/.test(wanted) && devices.length === 1 ? devices[0] : null)
}

/** Will the battery last? The demo does not work that out, so it must say so. */
const asksRange = (text: string) =>
  !/多久|进度|飞完了/.test(text) &&
  (/飞[得不]?完|飞得回|回得来/.test(text) ||
    (/返程|回程|飞回/.test(text) && /电|够|能|续航/.test(text)) ||
    (/返航/.test(text) && /电|够|续航/.test(text)) ||
    /(?:电|续航).*(?:够不够|够用|(?<!不)够吗|撑)/.test(text))

/** Why the start time in the sentence was not used, and the question again. */
function askTime(read: TimeReading | null, s: AppState | null, now: number): string {
  const kept = s?.draft?.startTime
  const still = kept?.type === 'at' ? `开始时间仍是${formatStart(kept, now)}。` : ''
  const ask = `想什么时候开始？${TIME_EXAMPLE}`
  if (read && 'problem' in read) {
    if (read.problem === 'passed') return `${formatStart({ type: 'at', ts: read.ts }, now)} 已经过了。${still}${ask}`
    if (read.problem === 'not_now') return `好，先不立即开始。${still}${ask}`
    return `我没听懂开始时间，目前只认得今天、明天和后天的几点，或多久以后。${kept ? '开始时间没有改。' : ''}${TIME_EXAMPLE}`
  }
  return '你没有说开始时间，想什么时候开始？'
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
  const read = readTime(text, now, s.draft?.startTime)
  const time = read && 'start' in read ? read.start : null
  const { mode, note } = readMode(text, s.draft?.mode ?? null)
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
        : [...listDevices(eligible.map((d) => ({ kind: 'device', id: d.id }))), ' 都符合条件。目前一次只能安排一台，先选了电量更高的 ', pickRef, '，可以在任务卡里换成 ', ...listDevices(eligible.filter((d) => d !== pick).map((d) => ({ kind: 'device', id: d.id }))), '。']
    const screened = readMode(text, null).note
    return {
      analysis,
      segments: time ? [...intro, screened, '航线已画在地图上，请核对任务后确认。'] : [...intro, screened, askTime(read, null, now)],
      showTask: !!time,
      effects: { newDraft: { deviceId: pick.id, zoneId: 'zoneA', startTime: time, mode: mode ?? 'zigzag' } },
    }
  }

  if (asksRange(text))
    return { segments: ['这个我现在判断不了。目前只按你提的电量条件筛选设备，没有估算飞完航线和返程要用多少电，够不够要由你判断。'] }

  if (s.execution.route && asksWhereStopped(text)) return whereStopped(s)

  const order = readOrder(text)
  const changes = !!time || !!mode || !!note || !!swapTarget(text, context)
  // "Never mind, make it 10 tomorrow" changes the task; "cancel the 10 o'clock task" cancels it.
  const cancels = (order === 'cancel' && !(changes && /改|换/.test(text)) && !note) || (order === 'quit' && !changes)
  if (cancels && (s.execution.phase === 'idle' || s.execution.phase === 'scheduled')) {
    if (!s.draft) return { segments: ['现在没有任务可以取消。'] }
    return s.execution.phase === 'scheduled'
      ? { segments: ['任务已取消。'], effects: { cancelTask: true } }
      : { segments: ['已取消这次任务，没有下发任何指令。'], effects: { discardDraft: true } }
  }
  if (order === 'cancel' && !changes) return { segments: [s.draft && !finished ? notEditable : '现在没有任务可以取消。'] }
  if (order && order !== 'cancel' && !(order === 'quit' && changes)) return answerOrder(order, s, now)
  if (/取消/.test(text) && !changes && s.execution.phase === 'scheduled')
    return { segments: ['任务还没开始，可以取消。说“取消任务”，或点对话顶部的“取消任务”。'] }
  if (/取消/.test(text) && !changes && s.draft && s.execution.phase === 'idle')
    return { segments: ['任务还没下发，可以取消。说“取消任务”，或点任务卡上的“取消任务”。'] }

  if (s.execution.route && /进度|到哪|多久|还要/.test(text)) {
    const info = progressInfo(s.execution)!
    const base: Segment[] = [{ kind: 'device', id: s.draft!.deviceId }, ` ${PHASE_LABEL[s.execution.phase]}，航线已飞 ${info.percent}%`]
    return { segments: [...base, locked && s.execution.phase !== 'link_lost' ? `，预计还需 ${formatDuration(info.leftSec)}。` : '。'] }
  }

  // 2. Why can('t) this device go?
  const about = devices.length || refs.length ? devices : lastDiscussed(s)
  const canIt = !read && devices.length > 0 && s.analysis &&
    ((/呢[?？]?\s*$/.test(text) && !/状态|电量|位置|在哪/.test(text)) || /(?:能|可以|(?<!执)行)[^，。]{0,6}吗|能不能|可不可以|行不行/.test(text))
  if ((/为什么|为何|原因/.test(text) || canIt) && about.length) {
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
  if (!read && /^(确认|执行|下发|开始吧|可以)/.test(text.trim()))
    return s.draft && s.execution.phase === 'idle'
      ? s.draft.startTime
        ? { segments: ['为避免误下发，请核对任务卡后点“确认下发”。'], showTask: true }
        : { segments: ['还没有开始时间，请先选一个，再确认任务。'] }
      : { segments: ['现在还没有待确认的任务。'], suggestion: SAMPLE_REQUEST }

  // Before edits: "现在是什么状态" is a question, not a start time.
  if (/状态/.test(text) && !mode && !note)
    return describe(refs.length ? refs : s.devices.map((d) => ({ kind: 'device', id: d.id })), s)

  // 4. Edits to the current draft
  const swap = swapTarget(text, context)
  if (s.draft && (read || mode || note || swap)) {
    if (finished) return { segments: ['上一个任务已经结束。要再次巡检，请重新说明条件。'], suggestion: SAMPLE_REQUEST }
    if (locked) return { segments: [notEditable] }
    if (read && !time) {
      const undo = 'problem' in read && read.problem === 'not_now' && s.draft.startTime?.type === 'now'
      const patch = { ...(undo ? { startTime: null } : {}), ...(mode ? { mode } : {}), ...(swap?.kind === 'device' ? { deviceId: swap.id } : {}) }
      return { segments: [note + askTime(read, undo ? null : s, now)], effects: { patchDraft: patch } }
    }
    const willHaveTime = !!(time ?? s.draft.startTime)
    const device = s.devices.find((d) => d.id === (swap?.id ?? s.draft!.deviceId))!
    const v = checkDevice(device, s.analysis!.minBattery)
    const other = s.devices.find((d) => checkDevice(d, s.analysis!.minBattery).eligible)
    const body: Segment[] = v.eligible
      ? [note + (willHaveTime ? (note ? '请核对任务后确认。' : s.draft.startTime ? '已修改，地图和任务卡已同步，请核对后确认。' : '航线已画在地图上，请核对任务后确认。') : `${note ? '' : '已更新。'}还差开始时间，想什么时候开始？`)]
      : [note, { kind: 'device', id: device.id }, ` ${v.reason}，不能下发。${willHaveTime || !other ? '请在任务卡里换一台设备。' : `可以说：换成${other.name}。`}`]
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

  if (s.draft && s.execution.phase === 'idle' && /不|别/.test(text) && /换|派|用|选/.test(text) && devices.length)
    return { segments: [{ kind: 'device', id: s.draft.deviceId }, ' 仍是执行设备，没有更换。'] }

  // A new screening would replace the task that is waiting, so none is suggested below.
  if (s.draft && s.execution.phase === 'idle' && !refs.length)
    return { segments: [!s.draft.startTime ? `我没听懂这句话，任务还差开始时间。${TIME_EXAMPLE}` : '我没听懂这句话，当前任务没有变化。你可以问设备的状态，或者为什么能派、不能派；也可以改开始时间、巡检方式或执行设备。'] }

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

/** Orders this demo cannot carry out. The reply says that nothing was sent, and what the device does now. */
function answerOrder(order: Order, s: AppState, now: number): AIReply {
  const { phase } = s.execution
  if (!s.draft) return { segments: [order === 'keep' ? '现在没有任务。' : '现在没有设备在执行任务。'] }
  const device: EntityRef = { kind: 'device', id: s.draft.deviceId }
  if (order === 'keep' && (phase === 'idle' || phase === 'scheduled')) {
    const t = s.draft.startTime
    return { segments: [`好，任务没有取消。${t?.type === 'at' ? `开始时间仍是${formatStart(t, now)}。` : ''}`] }
  }
  if (phase === 'idle') return { segments: ['任务还没下发，没有设备在飞。'] }
  if (phase === 'scheduled') return { segments: [device, ' 还没起飞。如果不想执行，可以说“取消任务”。'] }
  if (phase === 'completed')
    return order === 'return'
      ? { segments: ['这个演示不支持返航，指令没有发出。', device, ' 仍停在最后一个位置。'] }
      : { segments: ['巡检已经完成，', device, ' 停在最后一个位置。'] }
  if (phase === 'link_lost') return { segments: [device, ' 已离线，指令发不出去。可以尝试重连，或结束任务并记录断点。'] }
  if (phase === 'ended') return { segments: [device, ' 已离线，指令发不出去。任务已结束，断点已记录。'] }
  if (phase === 'reconnecting') return { segments: [device, ' 正在重连，指令没有发出。'] }
  return order === 'keep'
    ? { segments: [device, ' 会继续飞完当前航线。'] }
    : { segments: ['这个演示不支持飞行中暂停、返航或取消，指令没有发出。', device, ' 会继续飞完当前航线。'] }
}

function whereStopped(s: AppState): AIReply {
  const { phase, breakpoint } = s.execution
  const device: EntityRef = { kind: 'device', id: s.draft!.deviceId }
  if (phase === 'link_lost' || phase === 'reconnecting' || phase === 'ended')
    return { segments: [device, ` 在 ${clock(breakpoint!.at)} 离线，巡检中断。最后位置在${breakpoint!.between}，不是实时位置。`] }
  if (phase === 'completed') return { segments: [device, ' 已飞完航线，停在最后一个位置。'] }
  if (phase === 'transit' || phase === 'inspecting')
    return { segments: [device, ` 没有停，${PHASE_LABEL[phase]}，航线已飞 ${progressInfo(s.execution)!.percent}%。`] }
  return { segments: [device, ' 还没起飞，停在原来的位置。'] }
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
