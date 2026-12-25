import { readFileSync, writeFileSync } from 'node:fs'
import { BOLD, HIGHLIGHTS, NOTES, NOTES_INTRO, altOf, isHeading, type NoteBlock } from '../content/design-notes'

// GitHub does not see ** as bold when a Chinese full stop comes before it and a word after it.
const bold = (text: string) => text.replace(BOLD, '<strong>$1</strong>')
const block = (b: NoteBlock): string => {
  if (b.kind === 'quote') return `> ${b.source}：${b.text}`
  if (b.kind === 'list') return b.items.map((i) => `- ${bold(i)}`).join('\n')
  if (b.kind === 'table') return [b.head, b.head.map(() => '---'), ...b.rows].map((r) => `| ${r.join(' | ')} |`).join('\n')
  if (b.kind === 'pictures') {
    const img = (i: (typeof b.items)[number]) => `![${altOf(b, i.label)}](public/notes/${i.file})`
    const caption = b.caption ? `**${b.caption}**\n\n` : ''
    if (b.stacked) return caption + [...b.items.map((i) => `${i.label}\n\n${img(i)}`), ...(b.note ? [b.note] : [])].join('\n\n')
    return `${caption}| ${b.items.map((i) => i.label).join(' | ')} |\n|${'---|'.repeat(b.items.length)}\n| ${b.items.map(img).join(' | ')} |`
  }
  return isHeading(b.text) ? `### ${b.text}` : b.text
}

// README.md shows the short version and folds the rest; the page shows the same notes in its own order.
const JUDGEMENTS = '三处没有照 AI 建议做的判断'
const join = (blocks: NoteBlock[]) => blocks.map(block).join('\n\n').replaceAll(HIGHLIGHTS.title, JUDGEMENTS)
const notes = (title: string) => {
  const found = NOTES.find((s) => s.title === title)
  if (!found) throw new Error(`No section "${title}" in the notes`)
  return found.blocks
}
const fold = (summary: string, content: string) => `<details>\n<summary>${summary}</summary>\n\n${content}\n\n</details>`

const [tips] = notes('怎么体验')
const user = notes('为谁设计，解决什么问题').filter((b) => b.kind === 'table')
const [opening, ...changes] = notes('个人修改与验证')
const facts = changes.filter((b) => b.kind === 'p' && /^(用时|自动测试)/.test(b.text))
const more = changes.filter((b) => b.kind === 'p' && b.text.startsWith('其他修改'))
if (tips.kind !== 'list' || user.length !== 1 || facts.length !== 2 || more.length !== 1) throw new Error('The notes changed: check how README.md is put together')

const readme = `<!-- Generated from content/design-notes.ts by "npm run readme". Edit that file or scripts/readme.ts instead. -->
# 港区设备态势

${NOTES_INTRO}

**在线体验：[patrol.wuqihang.com](https://patrol.wuqihang.com)**（建议优先用电脑打开；手机也做了适配，可以走完主要流程）

[迭代记录：每个问题是谁发现、怎么改的](docs/ITERATION_LOG.md)

![正常巡检中：左边是地图上的航线和设备，右边是对话和执行进度](docs/screenshots/readme-patrolling.webp)

## 3 步体验

1. 点第一条提示，选开始时间，点“确认下发”，看设备巡检。
2. 点“重新开始”，把演示场景切到“途中离线”，再走一遍，看设备失联后怎么处理。
3. 点地图上的设备，加入对话后提问。

${fold('更多玩法：在地图上定位、换设备看拦截、重连和重新安排', block({ ...tips, items: tips.items.slice(1) }))}

## 运行方式

需要 Node.js 18.17 或更高版本，不需要任何密钥。

\`\`\`bash
npm install
npm run dev
\`\`\`

打开 http://localhost:3020 。运行测试用 \`npm test\`。

## 为谁设计，解决什么问题

题目没有写用户的角色，我假设是港区的值班调度员：要一边看现场情况，一边尽快派出合适的设备，最怕派错，或者设备出了问题却不知道；这是根据题目做的推想，还没有找真实用户确认。

${join(user)}

## 我怎么进入这个陌生领域

我没做过无人机相关产品。先了解行业和题目，再看大疆司空 2 的做法，做通流程后自己试用，最后回看同类产品找问题。还没有访谈过一线操作员。

${fold('四步的具体做法，以及局限和下一步', join(notes('我怎么进入这个陌生领域')))}

## ${JUDGEMENTS}

${join(HIGHLIGHTS.blocks)}

## 设计判断

数据只有一份，高风险的一步由人确认，颜色各有固定用途。

${fold('五条设计判断的细节：假设、参考产品、数据、人工确认、颜色', join(notes('设计判断')))}

## AI 工具使用

${join(notes('AI 工具使用'))}

## 个人修改与验证

${block(opening)}

${join(facts)}

${fold('我试用时发现的三个问题，以及每个问题的修改前后对比图', join(changes.filter((b) => !facts.includes(b) && !more.includes(b))))}

${join(more)}

## 尚未完成

- 没有接入真实设备和大模型。
- 没有估算电量够不够飞完航线和返程。
- 起飞后不能暂停或取消。
- 一次只能安排一台设备。

${fold('每条的具体情况，以及底图、失联动作、设备变多、手机和 iPad 上的限制', join(notes('尚未完成')))}

## 代码结构

${fold('主要文件和各自的作用', `| 位置 | 内容 |
|---|---|
| [\`types/schema.ts\`](types/schema.ts) | 地图、对话和任务共用的数据格式 |
| [\`lib/rules.ts\`](lib/rules.ts) | 筛选、下发前检查、进度和文案 |
| [\`lib/store.tsx\`](lib/store.tsx) | 唯一的状态来源和模拟执行 |
| [\`lib/mock-ai.ts\`](lib/mock-ai.ts) | 模拟 AI 回复 |
| [\`lib/time.ts\`](lib/time.ts) | 从句子里读出开始时间 |
| [\`lib/orders.ts\`](lib/orders.ts) | 识别停下、返航和取消 |
| [\`lib/route.ts\`](lib/route.ts) | 生成航线 |
| [\`lib/placement.ts\`](lib/placement.ts) | 计算详情卡位置，避开航线、航点和 A区 |
| [\`lib/colors.ts\`](lib/colors.ts) | 全部颜色和对比度计算 |
| [\`content/design-notes.ts\`](content/design-notes.ts) | 页面说明和 README 共用的文字 |
| [\`components/\`](components) | 地图、对话和外框界面 |`)}
`

if (process.argv.includes('--check')) {
  if (readFileSync('README.md', 'utf8') !== readme) { console.error('README.md is out of date: run "npm run readme"'); process.exit(1) }
} else writeFileSync('README.md', readme)
