// Capture every task state at a fixed size, so versions can be compared.
// Drives the installed Chrome over its debugging protocol; needs Node 22, no packages.
// PART: plan (01-09), recover (10-15), end (16-17) notes (18, 29), prompts (19-22, 27-28), reassign (23-26) or normal (30). Run them in parallel; each takes under a minute.
// Usage: [PART=plan] [SIZE=1440x900] node scripts/capture.mjs <output-dir> [url]
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [out, url = 'http://localhost:3020'] = process.argv.slice(2)
if (!out) throw new Error('Usage: node scripts/capture.mjs <output-dir> [url]')
await mkdir(out, { recursive: true })

const [width, height] = (process.env.SIZE ?? '1440x900').split('x').map(Number)

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = await mkdtemp(join(tmpdir(), 'port-capture-'))
const chrome = spawn(
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--remote-debugging-port=0', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' },
)
const limit = setTimeout(() => { console.error('Timed out'); chrome.kill(); process.exit(1) }, 75_000)

let port
while (!port) {
  await wait(150)
  port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n')[0]
}
const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))

let id = 0
const pending = new Map()
const errors = []
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data)
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description)
  if (m.id) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result) }
}
const cdp = (method, params = {}) =>
  new Promise((resolve, reject) => { pending.set(++id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })) })
const run = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description)
  return r.result.value
}

const click = async (selector, text, ms = 1400) => {
  await run(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((e) => e.textContent.trim().startsWith(${JSON.stringify(text)}) || e.ariaLabel === ${JSON.stringify(text)})
    if (!el) throw new Error(${JSON.stringify(`Not found: ${selector} "${text}"`)})
    el.click()
  })()`)
  await wait(ms)
}
const see = async (selector, text) => {
  while (!(await run(`[...document.querySelectorAll(${JSON.stringify(selector)})].some((e) => e.textContent.includes(${JSON.stringify(text)}))`))) await wait(100)
}
const PANEL = '[aria-label="任务执行状态"]'
const shot = async (name) => {
  // The newest message or button must be fully visible with some space below it.
  const measure = () => run(`(() => {
    const box = document.querySelector('[aria-live=polite]')
    return Math.round(box.getBoundingClientRect().bottom - box.firstElementChild.lastElementChild.getBoundingClientRect().bottom)
  })()`)
  let gap = await measure()
  for (let i = 0; i < 20 && gap < 12; i++) { await wait(100); gap = await measure() } // smooth scroll may still be running
  const spare = await run(`innerWidth - document.querySelector('header').lastElementChild.getBoundingClientRect().right`)
  const crowded = await run(`(() => { const [a, b, c] = [...document.querySelector('header').children].map((e) => e.getBoundingClientRect()); const last = document.querySelector('header nav').lastElementChild.getBoundingClientRect(); return Math.min(b.left - a.right, c.left - last.right) < 24 })()`)
  // Berth names must stay readable: no device marker or label may cover them.
  const covered = await run(`(() => {
    const names = [...document.querySelectorAll('svg text')].filter((t) => t.textContent.includes('泊位'))
    const labels = [...document.querySelectorAll('[data-device] > span:first-child, [data-label] > span')]
    return names.flatMap((t) => labels.filter((l) => { const a = t.getBoundingClientRect(), b = l.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom }).map((l) => t.textContent + ' / ' + l.textContent)).join(', ')
  })()`)
  if (covered) errors.push(`${name}: berth name covered (${covered})`)
  if (crowded) errors.push(`${name}: top bar groups are too close`)
  if (spare < 15) errors.push(`${name}: top bar overflows (${spare}px left)`)
  if (gap < 12 && (await run(`!!document.querySelector('[aria-live=polite]').offsetParent`))) errors.push(`${name}: chat end is cut off (gap ${gap}px)`)
  const { data } = await cdp('Page.captureScreenshot', { format: 'webp', quality: 82 })
  await writeFile(join(out, `${name}.webp`), Buffer.from(data, 'base64'))
  console.log(name, `gap ${gap}px`)
}

const parts = {
  async plan() {
    await shot('01-initial')
    await click('header button', '设备B')
    await click('button', '加入对话')
    await shot('02-device-detail-and-context')
    await click('button', '移除设备B', 200)
    await click('button', '关闭详情', 200)
    await click('button', '回到全局视图')
    await click('section button', '帮我查看', 2000)
    await shot('03-screened-waiting-for-time')
    await click('section button', '立即', 2400)
    await shot('04-preview-zigzag')
    await click('[role=radio]', '沿边环绕')
    await shot('05-preview-perimeter')
    await click('section li button', '设备B', 2600)
    await shot('06-viewing-B-while-task-uses-A')
    await click('button', '关闭详情', 200)
    await click('button', '回到全局视图')
    await click('[role=radio]', '设备B')
    await shot('07-blocked-battery')
    await click('[role=radio]', '设备C')
    await shot('08-blocked-offline')
    await click('[role=radio]', '设备A')
    await click('button', '确认下发', 2200)
    await shot('09-confirmed')
  },
  async recover() {
    await click('[role=radio]', '途中离线', 100)
    await click('section button', '帮我查看', 1500)
    await click('section button', '立即', 1800)
    await click('button', '确认下发', 0)
    await see(PANEL, '航线已飞 9%')
    await shot('10-flying-to-zone')
    await see(PANEL, '航线已飞 45%')
    await shot('11-patrolling')
    await see('button', '尝试重连')
    await wait(700)
    await shot('12-link-lost')
    await click('button', '尝试重连', 900)
    await shot('13-reconnecting')
    await see(PANEL, '航线已飞 70%')
    await shot('14-resumed-from-breakpoint')
    await see(PANEL, '航线已飞 100%')
    await wait(700)
    await shot('15-completed')
  },
  async end() {
    await click('[role=radio]', '途中离线', 100)
    await click('section button', '帮我查看', 1500)
    await click('section button', '10 分钟后', 1800)
    await click('button', '确认下发', 900)
    await shot('16-scheduled')
    await click('button', '演示：跳到开始时间', 0)
    await see('button', '结束任务并记录断点')
    await click('button', '结束任务并记录断点', 900)
    await shot('17-ended-with-breakpoint')
  },
}

parts.normal = async () => {
  await click('section button', '用电量超过30%', 1500)
  await click('button', '确认下发', 900)
  await click('button', '演示：跳到开始时间', 0)
  await see(PANEL, '航线已飞 100%')
  await wait(700)
  await shot('30-completed-normally')
}

parts.notes = async () => {
  await click("header button", "设计与迭代说明", 900)
  await shot("18-notes")
  await click('button', '关闭说明', 400)
  await click('button', '收起对话', 900)
  await shot('29-chat-collapsed')
  await click('button', '巡检助手', 300)
  if (!(await run(`document.querySelector('[aria-label=巡检助手]').getBoundingClientRect().width > 0`))) errors.push('chat did not reopen')
}

parts.prompts = async () => {
  const restart = () => click('button', '重新开始', 500)
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift' })
  await run(`[...document.querySelectorAll('section button')].find((e) => e.textContent.startsWith('帮我查看')).focus()`)
  const { x, y } = await run(`(() => { const r = [...document.querySelectorAll('section button')].find((e) => e.textContent.startsWith('3台')).getBoundingClientRect(); return { x: r.x + 60, y: r.y + 15 } })()`)
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  await wait(300)
  await shot('19-prompts-focus-and-hover')
  await click('section button', '3台设备', 1800)
  await shot('20-prompt-device-status')
  await restart()
  await click('section button', '用电量超过30%', 2200)
  await shot('21-prompt-30-percent-perimeter')
  await restart()
  await run(`(() => { const t = document.querySelector('textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, '你好'); t.dispatchEvent(new Event('input', { bubbles: true })) })()`)
  await wait(100)
  await click('button', '发送', 1800)
  await shot('22-suggestion-in-reply')
  await restart()
  await click('button', 'A区', 300)
  await click('button', '加入对话', 200)
  for (const d of ['C', 'B', 'A']) { await click('header button', `设备${d}`, 300); await click('button', '加入对话', 200) }
  await wait(800)
  await shot('27-several-objects')
  await click('form button', '填入', 200)
  await click('button', '发送', 1800)
  await shot('28-several-objects-answered')
}

parts.reassign = async () => {
  await click('[role=radio]', '途中离线', 100)
  await click('section button', '用电量超过30%', 1500)
  await click('button', '确认下发', 900)
  await click('button', '演示：跳到开始时间', 0)
  await see('button', '结束任务并记录断点')
  await wait(700)
  await shot('23-lost-with-replacement')
  await click('button', '结束任务并记录断点', 900)
  await shot('24-ended-with-reassign-option')
  await click('section button', '用在线且电量超过30%', 1800)
  await click('section button', '立即', 1800)
  await shot('25-reassigned-to-B')
  await click('button', '确认下发', 0)
  await see(PANEL, '航线已飞 100%')
  await wait(700)
  await shot('26-completed-by-B')
}

try {
  await cdp('Runtime.enable')
  await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false })
  await cdp('Page.navigate', { url })
  while (!(await run(`!!document.querySelector('[aria-label="港区示意地图"]')`))) await wait(200)
  await wait(800)

  await parts[process.env.PART ?? 'plan']()
  if (errors.length) throw new Error(`Page errors:\n${errors.join('\n')}`)
} finally {
  clearTimeout(limit)
  ws.close()
  const closed = new Promise((r) => chrome.once('exit', r))
  chrome.kill()
  await closed
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
