import { readFileSync, writeFileSync } from 'node:fs'
import { HIGHLIGHTS, NOTES, NOTES_INTRO, altOf, isHeading, type NoteBlock, type NoteSection } from '../content/design-notes'

const block = (b: NoteBlock): string => {
  if (b.kind === 'list') return b.items.map((i) => `- ${i}`).join('\n')
  if (b.kind === 'table') return [b.head, b.head.map(() => '---'), ...b.rows].map((r) => `| ${r.join(' | ')} |`).join('\n')
  if (b.kind === 'pictures') {
    const img = (i: (typeof b.items)[number]) => `![${altOf(b, i.label)}](public/notes/${i.file})`
    const caption = b.caption ? `**${b.caption}**\n\n` : ''
    // Strips and single pictures get the full width; pairs sit side by side.
    if (b.strip || b.items.length === 1) return caption + b.items.map((i) => `${i.label}\n\n${img(i)}`).join('\n\n')
    return `${caption}| ${b.items.map((i) => i.label).join(' | ')} |\n|${'---|'.repeat(b.items.length)}\n| ${b.items.map(img).join(' | ')} |`
  }
  return isHeading(b.text) ? `### ${b.text}` : b.text
}

const section = (s: NoteSection) => `## ${s.title}\n\n${s.blocks.map(block).join('\n\n')}`

const readme = `<!-- Generated from content/design-notes.ts by "npm run readme". Edit that file instead. -->
# 港区设备态势

**在线体验：[patrol.wuqihang.com](https://patrol.wuqihang.com)**（建议优先用电脑打开；手机也做了适配，可以走完主要流程）

${NOTES_INTRO}

${section(HIGHLIGHTS)}

## 运行方式

需要 Node.js 18.17 或更高版本，不需要任何密钥。

\`\`\`bash
npm install
npm run dev
\`\`\`

打开 http://localhost:3020 。运行测试用 \`npm test\`。

${NOTES.map(section).join('\n\n')}

## 代码结构

| 位置 | 内容 |
|---|---|
| \`types/schema.ts\` | 地图、对话和任务共用的数据格式 |
| \`lib/rules.ts\` | 筛选、下发前检查、进度和文案 |
| \`lib/store.tsx\` | 唯一的状态来源和模拟执行 |
| \`lib/mock-ai.ts\` | 模拟 AI 回复 |
| \`lib/time.ts\` | 从句子里读出开始时间 |
| \`lib/orders.ts\` | 识别停下、返航和取消 |
| \`lib/route.ts\` | 生成航线 |
| \`lib/placement.ts\` | 计算详情卡位置，避开航线、航点和 A区 |
| \`lib/colors.ts\` | 全部颜色和对比度计算 |
| \`content/design-notes.ts\` | 页面说明和 README 共用的文字 |
| \`components/\` | 地图、对话和外框界面 |
`

if (process.argv.includes('--check')) {
  if (readFileSync('README.md', 'utf8') !== readme) { console.error('README.md is out of date: run "npm run readme"'); process.exit(1) }
} else writeFileSync('README.md', readme)
