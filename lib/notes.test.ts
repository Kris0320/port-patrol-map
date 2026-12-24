import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { HIGHLIGHTS, NOTES, onGitHub } from '../content/design-notes'

test('every picture in the notes has a thumbnail and a large version', () => {
  const files = [HIGHLIGHTS, ...NOTES].flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'pictures' ? b.items.map((i) => i.file) : [])))
  assert.equal(new Set(files).size, files.length)
  for (const f of files) for (const dir of ['', 'large/']) assert.ok(existsSync(`public/notes/${dir}${f}`), dir + f)
})

test('every file README.md links to exists', () => {
  const paths = [...readFileSync('README.md', 'utf8').matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]).filter((p) => !p.startsWith('http'))
  assert.ok(paths.length > 12)
  for (const p of paths) assert.ok(existsSync(p), p)
})

test('links on the page go to the file, the folder or the repository', () => {
  const repo = 'https://github.com/Kris0320/port-patrol-map'
  assert.equal(onGitHub('lib/colors.ts'), `${repo}/blob/main/lib/colors.ts`)
  assert.equal(onGitHub('docs/screenshots'), `${repo}/tree/main/docs/screenshots`)
  assert.equal(onGitHub('.'), repo)
})
