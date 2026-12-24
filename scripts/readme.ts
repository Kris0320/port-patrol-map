import { readFileSync, writeFileSync } from 'node:fs'
import { NOTES, NOTES_INTRO, type NoteBlock } from '../content/design-notes'

const block = (b: NoteBlock): string => {
  if (b.kind === 'list') return b.items.map((i) => `- ${i}`).join('\n')
  if (b.kind === 'table') return [b.head, b.head.map(() => '---'), ...b.rows].map((r) => `| ${r.join(' | ')} |`).join('\n')
  if (b.kind === 'compare')
    return `**${b.caption}**\n\n| 修改前 | 修改后 |\n|---|---|\n| ![修改前](public/notes/${b.before}) | ![修改后](public/notes/${b.after}) |`
  return /^\d\. /.test(b.text) ? `### ${b.text}` : b.text
}

const readme = `<!-- Generated from content/design-notes.ts by "npm run readme". Edit that file instead. -->
# 港区设备态势

**在线体验：[patrol.wuqihang.com](https://patrol.wuqihang.com)**（建议用电脑打开）

${NOTES_INTRO}

## 运行方式

需要 Node.js 18.17 或更高版本，不需要任何密钥。

\`\`\`bash
npm install
npm run dev
\`\`\`

打开 http://localhost:3020 。运行测试用 \`npm test\`。

${NOTES.map((s) => `## ${s.title}\n\n${s.blocks.map(block).join('\n\n')}`).join('\n\n')}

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
