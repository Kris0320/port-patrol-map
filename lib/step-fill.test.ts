import assert from 'node:assert/strict'
import test from 'node:test'
import type { Execution } from '@/types/schema'
import { stepFill } from './rules'

const route = { waypoints: [], path: [], transitM: 200, lengthM: 1000, etaSec: 100 }
const at = (phase: Execution['phase'], progress: number) => stepFill({ phase, progress, route } as unknown as Execution)

test('flying steps fill by distance, each from empty to full', () => {
  assert.equal(at('transit', 0), 0)
  assert.equal(at('transit', 0.1), 0.5)
  assert.equal(at('transit', 0.2), 1)
  assert.equal(at('inspecting', 0.2), 0)
  assert.equal(at('inspecting', 0.6), 0.5)
  assert.equal(at('inspecting', 1), 1)
})

test('a lost link keeps the step where it stopped, through reconnecting or ending', () => {
  for (const phase of ['link_lost', 'reconnecting', 'ended'] as const) assert.equal(at(phase, 0.6), 0.5)
})

test('waiting and sending show no made-up progress', () => {
  assert.equal(at('scheduled', 0), 0)
  assert.equal(at('dispatching', 0), 0)
})
