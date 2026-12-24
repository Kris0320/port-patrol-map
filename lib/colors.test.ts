import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { COLORS as C, LIFT, PORT, blend, contrast } from './colors'

type Pair = [name: string, a: string, b: string]
const check = (pairs: Pair[], min: number) => {
  for (const [name, a, b] of pairs) {
    const c = contrast(a, b)
    if (process.env.SHOW) console.log(c.toFixed(2).padStart(6), `>= ${min}`, name)
    assert.ok(c >= min, `${name}: ${c.toFixed(2)} is below ${min}`)
  }
}

test('contrast formula matches the WCAG reference value', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21)
  assert.equal(contrast('#767676', '#FFFFFF').toFixed(2), '4.54')
})

test('text is at least 4.5:1', () => {
  const surfaces = { panel: C.panel, raised: C.raised, field: C.field, label: C.label }
  const texts = { ink: C.ink, soft: C.soft, muted: C.muted, faint: C.faint, link: C.zone, online: C.ok, battery: C.warn, offline: C.off, lost: C.danger }
  check(Object.entries(surfaces).flatMap(([s, bg]) => Object.entries(texts).map(([t, fg]): Pair => [`${t} on ${s}`, fg, bg])), 4.5)
  check([
    ['primary button', '#FFFFFF', C.action],
    ['primary button hover', '#FFFFFF', C.actionHover],
    ['selected option', C.selectedInk, C.selected],
    ['user message', C.ink, C.bubble],
    ['user message context', C.soft, C.bubble],
    ['neutral tag', C.soft, C.field],
    ...[C.panel, C.raised, C.label, C.dangerPanel].flatMap((bg): Pair[] => [
      [`secondary button on ${bg}`, C.ink, blend(C.ink, bg, LIFT.rest)],
      [`secondary button hover on ${bg}`, C.ink, blend(C.ink, bg, LIFT.hover)],
      [`muted arrow in a prompt on ${bg}`, C.muted, blend(C.ink, bg, LIFT.rest)],
    ]),
    ['chosen demo option', C.ink, C.segment],
    ['other demo option', C.muted, C.field],
    ['ok tag', C.okInk, C.okTint],
    ['blocked tag and banner', C.warnInk, C.warnTint],
    ['danger tag', C.dangerInk, C.dangerTint],
    ['link on lost panel', C.zone, C.dangerPanel],
    ['lost text on lost panel', C.danger, C.dangerPanel],
    ['faint step on lost panel', C.faint, C.dangerPanel],
    ['last reported battery on lost panel', C.off, C.dangerPanel],
    ['place name on land', PORT.name, PORT.land],
    ['place name on water', PORT.name, PORT.water],
    ['dock name on water', PORT.waterName, PORT.water],
    ['takeoff label on land', C.muted, PORT.land],
    ['waypoint number, planned', C.label, C.ink],
    ['waypoint number, flown', C.label, C.ok],
    ['waypoint number, interrupted', C.label, PORT.plannedDim],
  ], 4.5)
})

test('selected state, input edges and device circles are at least 3:1', () => {
  check([
    ['selected outline on card', C.zone, C.raised],
    ['selected outline on panel', C.zone, C.panel],
    ['selected outline on its fill', C.zone, C.selected],
    ['input edge outside', C.edge, C.panel],
    ['input edge inside', C.edge, C.field],
    ['chosen demo option on its track', C.segment, C.field],
    ['task outline on land', C.zone, PORT.land],
    ['online circle, dimmed', blend(C.ok, C.label, 0.6), C.label],
    ['offline circle, dimmed', blend(C.off, C.label, 0.7), C.label],
  ], 3)
})

test('the frame of a floating panel is clearer than a divider and weaker than the input edge', () => {
  const [divider, frame, input] = [C.line, C.floatEdge, C.edge].map((c) => contrast(c, C.panel))
  assert.ok(divider < frame && frame < input)
})

test('components hold no colors of their own', () => {
  const files = readdirSync('components', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f))
  for (const f of files) assert.doesNotMatch(readFileSync(`components/${f}`, 'utf8'), /#[0-9a-fA-F]{6}\b/, f)
})
