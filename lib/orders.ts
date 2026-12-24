import { QUESTION_WORDS } from './time'

/** What the sentence tells a running or waiting task to do. `keep` = do not stop or cancel. */
export type Order = 'stop' | 'return' | 'quit' | 'cancel' | 'keep'

const QUESTION = /为什么|为何|怎么|如何|哪|多少|多久|够|原因|什么|了吗|了没/
const KEEP = /(?:不要|不用|不能|不想|不|别)\s*(?:停|暂停|返航|取消)/
const RETURN = /返航|飞回来|让它回来|叫它回来|回来(?:吧|[!！。]?$)/
const QUIT = /(?:不(?:想|用|要)?|别)(?:飞|去|巡检)了/
const STOP = /停下|停止|停一[下停]|降落|停住|停飞|停吧|悬停|暂停|中止|终止|(?:快|赶紧|立即|立刻|马上|现在)停|^\s*停[!！。]?\s*$/

export function readOrder(raw: string): Order | null {
  const text = raw.replace(QUESTION_WORDS, '')
  if (QUESTION.test(text)) return null
  if (KEEP.test(text)) return 'keep'
  // "Can I cancel?" asks how; only a plain "cancel" does it.
  if (/取消/.test(text)) return text !== raw || /[吗?？]\s*$/.test(text) ? null : 'cancel'
  if (RETURN.test(text)) return 'return'
  if (QUIT.test(text)) return 'quit'
  return STOP.test(text) ? 'stop' : null
}

/** "Where did it stop?", "Why did it stop?" */
export const asksWhereStopped = (text: string) => /停在哪|停哪|停到哪|(?:为什么|为何|怎么).{0,6}停|停了吗|停了没/.test(text)
