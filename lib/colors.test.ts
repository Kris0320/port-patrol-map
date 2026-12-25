import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { COLORS as C, FAINT, LIFT, PORT, ZONE_FILL, blend, contrast } from './colors'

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
    ['progress tag', C.okInk, C.okTint],
    ['eligible tag', C.ok, C.field],
    ['this task tag', C.zone, C.field],
    ['eligible in the screening result', C.ok, C.raised],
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

test('text and lines on the map stay readable on every material', () => {
  const ground: Record<string, string> = { land: PORT.land, road: PORT.road, building: PORT.building, red: PORT.blocks[0], blue: PORT.blocks[1], sand: PORT.blocks[2] }
  const sea = { water: PORT.water, wave: PORT.wave }
  check(Object.entries({ ...ground, ...sea }).flatMap(([n, bg]): Pair[] => [[`map note and scale on ${n}`, C.muted, bg], [`place name on ${n}`, PORT.name, bg]]), 4.5)
  check(Object.entries(sea).map(([n, bg]): Pair => [`dock name on ${n}`, PORT.waterName, bg]), 4.5)
  check(Object.entries(ground).flatMap(([n, bg]): Pair[] => {
    const inside = blend(C.zone, bg, ZONE_FILL.task) // the zone is a blue layer over the ground
    return [[`zone outline on ${n}`, C.zone, bg], [`flown route on ${n}`, C.ok, bg], [`flown route on ${n} in the zone`, C.ok, inside], [`lost device on ${n}`, C.danger, bg], [`waypoint after a lost link on ${n}`, PORT.plannedDim, inside]]
  }), 3)
})

test('a screening result changes the zone at a glance, and the planned route on it stays readable', () => {
  const at = (bg: string, a: number) => blend(C.zone, bg, a)
  assert.ok(contrast(at(PORT.land, ZONE_FILL.screened), at(PORT.land, ZONE_FILL.rest)) >= 1.5)
  check([PORT.land, PORT.road, ...PORT.blocks].map((bg): Pair => [`planned route on ${bg}`, C.ink, at(bg, ZONE_FILL.screened)]), 4.5)
})

test('the classes of a device that does not fit use the strengths checked here', () => {
  const source = readFileSync('components/device.tsx', 'utf8')
  assert.ok(source.includes(`border-soft/${FAINT.online * 100} text-soft/${FAINT.online * 100}`) && source.includes(`text-off/[${String(FAINT.offline).slice(1)}]`))
})

test('the map is clearly lighter than the panels', () => {
  assert.ok(contrast(PORT.land, C.panel) > 1.4)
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
    ['online circle', C.soft, C.label],
    ['online circle, dimmed', blend(C.soft, C.label, 0.6), C.label],
    ['online circle and icon, not eligible', blend(C.soft, C.label, FAINT.online), C.label],
    ['offline circle and icon, not eligible', blend(C.off, C.label, FAINT.offline), C.label],
    ['lost circle', C.danger, C.label],
    ['icon of the device being looked at', C.label, C.ink],
    ['device being looked at, on land', C.ink, PORT.land],
    ['device being looked at, on water', C.ink, PORT.water],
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
