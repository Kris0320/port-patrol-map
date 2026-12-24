import type { StartTime } from '@/types/schema'
import { startAt, startIn } from './rules'

/** "Can we start now?" is a request, not a refusal. */
export const QUESTION_WORDS = /能不能|可不可以|要不要|是不是|好不好|行不行|要不(?!要)|不如/g

/** What a sentence says about the start time. `problem` = a time was meant, but the task must not use it. */
export type TimeReading =
  | { start: StartTime }
  | { problem: 'passed'; ts: number }
  | { problem: 'not_now' | 'unclear' }

const NUM = '(?:\\d+(?:\\.\\d+)?|[零〇一二两三四五六七八九十百]+)'
const NOW = '(?:立即|马上|现在|立刻)'
const DAY = '(?:大后天|后天|明[天日早晚]|今[天日早晚])'
const PERIOD = '(?:凌晨|清晨|早上|早晨|上午|中午|下午|傍晚|晚上|夜里|半夜|[今明]早|[今明]晚)'
const HOURS = `(?:(${NUM})\\s*个?(半)?\\s*(?:小时|钟头)|(半)\\s*个?(?:小时|钟头))`
const DURATION = `(?:${HOURS}(?:\\s*(${NUM})\\s*分钟?)?|(${NUM})\\s*(分钟|刻钟))`
const LATER = `(?:${DURATION}\\s*[之以]?后)`
const CLOCK = `(${PERIOD})?\\s*(${NUM})\\s*(?::\\s*(\\d{2})|点(?!建议|要求|问题|原因|意见|都|也|儿)钟?(?:\\s*(半|[一三]刻|${NUM}))?)`

const NOT = '(?:不(?:要|用|想|能|必|需要|是|急着|打算)?|别)(?:在|是|急着|就|再|设成|改成|改到|安排在|安排)?\\s*'
const NOT_NOW = new RegExp(`${NOT}${NOW}|${NOW}(?:就|先|还)?(?:不|别)|(?:不|别)(?:要|想|急着)?(?:开始|出发|起飞)`)
const NOT_TIME = new RegExp(`${NOT}(?:${LATER}|(?:${DAY}的?\\s*)?${CLOCK}|${DAY})`, 'g')

/** Dates this demo does not know. They must not quietly become today or tomorrow. */
const OTHER_DATE = new RegExp(`(?:周|星期|礼拜)[一二三四五六日天1-7]|${NUM}\\s*(?:号(?!泊位)|日)|${NUM}\\s*天[之以]?后|昨天|前天`)

const DIGIT = '零一二三四五六七八九'
function toNumber(s: string): number {
  if (/^\d/.test(s)) return Number(s)
  let total = 0
  let digit = 0
  for (const c of s.replace(/两/g, '二').replace(/〇/g, '零')) {
    if (c === '百') { total += (digit || 1) * 100; digit = 0 }
    else if (c === '十') { total += (digit || 1) * 10; digit = 0 }
    else digit = DIGIT.indexOf(c)
  }
  return total + digit
}

const dayOffset = (word: string) => (word === '大后天' ? 3 : word === '后天' ? 2 : word[0] === '明' ? 1 : 0)

/** Hour on a 24-hour clock. 24 and more = after midnight of the named evening. */
function hour24(h: number, period = ''): number {
  if (/晚$|晚上|夜里|半夜/.test(period)) return h === 12 || h < 5 ? (h % 12) + 24 : h < 12 ? h + 12 : h
  if (/下午|傍晚/.test(period)) return h < 12 ? h + 12 : h
  if (period === '中午') return h < 3 ? h + 12 : h
  return period === '凌晨' && h === 12 ? 0 : h
}

function onDay(offset: number, h: number, m: number, now: number): TimeReading {
  const d = new Date(now)
  d.setDate(d.getDate() + offset)
  d.setHours(h, m, 0, 0)
  return d.getTime() <= now ? { problem: 'passed', ts: d.getTime() } : { start: { type: 'at', ts: d.getTime() } }
}

/** `current` is the start time being edited: a new hour keeps its day, a new day keeps its hour. */
export function readTime(raw: string, now: number, current: StartTime | null = null): TimeReading | null {
  const said = raw.replace(/：/g, ':').replace(QUESTION_WORDS, '')
  const refused = NOT_NOW.test(said)
  const text = said.replace(new RegExp(NOT_NOW, 'g'), ' ').replace(NOT_TIME, ' ')

  const later = text.match(LATER)
  if (later) {
    const [, h, plusHalf, half, min, only, unit] = later
    const minutes = only
      ? toNumber(only) * (unit === '刻钟' ? 15 : 1)
      : (half ? 0.5 : toNumber(h) + (plusHalf ? 0.5 : 0)) * 60 + (min ? toNumber(min) : 0)
    return { start: startIn(minutes, now) }
  }

  const days = [...text.matchAll(new RegExp(DAY, 'g'))]
  // "晚一点" is not one o'clock.
  const clock = [...text.matchAll(new RegExp(CLOCK, 'g'))]
    .find((c) => c[1] || c[2] !== '一' || !/[快早晚慢多少有差低高近远大小]$/.test(text.slice(0, c.index)))
  if (clock) {
    if (OTHER_DATE.test(text)) return { problem: 'unclear' }
    const day = days.filter((d) => d.index! <= clock.index!).pop() ?? days[0]
    const h = toNumber(clock[2])
    const part = clock[4]
    const m = clock[3] ? Number(clock[3]) : !part ? 0 : part === '半' ? 30 : part === '一刻' ? 15 : part === '三刻' ? 45 : toNumber(part)
    if (!Number.isInteger(h) || h > 23 || m > 59) return { problem: 'unclear' }
    const hour = hour24(h, clock[1] ?? text.match(PERIOD)?.[0])
    return day ? onDay(dayOffset(day[0]), hour, m, now) : { start: startAt(hour, m, now, current) }
  }

  if (days.length && current?.type === 'at' && /改|换|推|挪|延|提前/.test(text)) {
    const t = new Date(current.ts)
    return onDay(dayOffset(days[days.length - 1][0]), t.getHours(), t.getMinutes(), now)
  }

  const question = /[吗呢么?？]|多少|几|怎/.test(text) && !/开始|出发|起飞|执行|下发/.test(text)
  if (new RegExp(NOW).test(text) && !question)
    return days.some((d) => dayOffset(d[0]) > 0) ? { problem: 'unclear' } : { start: { type: 'now' } }
  return refused ? { problem: 'not_now' } : null
}

export const TIME_EXAMPLE = '可以说：明天上午10点，或 30 分钟后。'
