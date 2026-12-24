import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { HIGHLIGHTS, NOTES } from '../content/design-notes'

test('every picture in the notes has a thumbnail and a large version', () => {
  const files = [HIGHLIGHTS, ...NOTES].flatMap((s) => s.blocks.flatMap((b) => (b.kind === 'pictures' ? b.items.map((i) => i.file) : [])))
  assert.equal(new Set(files).size, files.length)
  for (const f of files) for (const dir of ['', 'large/']) assert.ok(existsSync(`public/notes/${dir}${f}`), dir + f)
})
