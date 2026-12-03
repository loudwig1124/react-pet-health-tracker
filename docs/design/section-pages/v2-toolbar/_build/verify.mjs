// Verify the V2 deliverable: exact screenshot sizes, the measurement contract,
// and the self-containment/no-network rule in index.html.
// Read-only. Run from the repository root:
//   node docs/design/section-pages/v2-toolbar/_build/verify.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const failures = []
const checks = []

function check(name, ok, evidence) {
  checks.push({ name, ok, evidence })
  if (!ok) failures.push(`${name}: ${evidence}`)
}

function pngSize(file) {
  const buffer = fs.readFileSync(file)
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const FRAMES = [
  ['vaccinations-1440-light.png', 1440, 900],
  ['vaccinations-1440-dark.png', 1440, 900],
  ['vaccinations-1024-light.png', 1024, 768],
  ['vaccinations-1024-wrap.png', 1024, 260],
  ['appointments-1440-light.png', 1440, 900],
  ['appointments-1440-dark.png', 1440, 900],
  ['appointments-1024-light.png', 1024, 768],
]
for (const [name, width, height] of FRAMES) {
  const file = path.join(root, 'screenshots', name)
  if (!fs.existsSync(file)) {
    check(`screenshot ${name}`, false, 'missing')
    continue
  }
  const size = pngSize(file)
  check(
    `screenshot ${name}`,
    size.width === width && size.height === height,
    `${size.width}x${size.height}, expected ${width}x${height}`,
  )
}

const measure = JSON.parse(fs.readFileSync(path.join(root, 'measure.json'), 'utf8'))
const REQUIRED_STATES = [
  'vaccinations-1440-light',
  'vaccinations-1440-dark',
  'vaccinations-1024-light',
  'appointments-1440-light',
  'appointments-1440-dark',
  'appointments-1024-light',
]
for (const id of REQUIRED_STATES) {
  const state = measure.states[id]
  check(`state ${id}`, Boolean(state), 'missing from measure.json')
  if (!state) continue
  check(`state ${id} band bottom`, state.band.bottom === 76, `band bottom ${state.band?.bottom}`)
  check(
    `state ${id} toolbar rect`,
    state.toolbar?.rect?.width > 0 && state.toolbar?.rect?.height > 0,
    JSON.stringify(state.toolbar?.rect),
  )
  check(
    `state ${id} action rect`,
    state.action?.rect?.width > 0,
    JSON.stringify(state.action?.rect),
  )
  check(`state ${id} count rect`, state.count?.rect?.width > 0, JSON.stringify(state.count?.rect))
  check(
    `state ${id} controls`,
    state.controls?.items?.length > 0,
    `${state.controls?.items?.length} controls`,
  )
  check(
    `state ${id} table top`,
    Number.isFinite(state.table?.top),
    String(state.table?.top),
  )
  check(`state ${id} no overlap`, state.overlaps?.length === 0, JSON.stringify(state.overlaps))
  check(
    `state ${id} no horizontal overflow`,
    state.horizontalOverflowPx === 0,
    String(state.horizontalOverflowPx),
  )
  check(
    `state ${id} table fits`,
    state.table?.scroll?.overflowPx === 0,
    String(state.table?.scroll?.overflowPx),
  )
}

const summary = measure.summary
check('summary band bottom', summary.bandBottomY === 76, String(summary.bandBottomY))
check('summary 1440 toolbar', summary.toolbarHeightPx['1440'] === 48, String(summary.toolbarHeightPx['1440']))
check('summary 1024 toolbar', summary.toolbarHeightPx['1024'] === 72, String(summary.toolbarHeightPx['1024']))
check(
  'summary appointments 1440 toolbar',
  summary.toolbarHeightAppointmentsPx['1440'] === 48,
  String(summary.toolbarHeightAppointmentsPx['1440']),
)
check(
  'summary appointments 1024 toolbar',
  summary.toolbarHeightAppointmentsPx['1024'] === 48,
  String(summary.toolbarHeightAppointmentsPx['1024']),
)
check(
  'summary table tops',
  summary.tableTopY['1440'].vaccinations === 172 &&
    summary.tableTopY['1024'].vaccinations === 196 &&
    summary.tableTopY['1440'].appointments === 172 &&
    summary.tableTopY['1024'].appointments === 172,
  JSON.stringify(summary.tableTopY),
)
check('summary wrap', summary.wrappedAt1024 === true, String(summary.wrappedAt1024))
check(
  'summary appointments no wrap',
  summary.wrappedAppointmentsAt1024 === false,
  String(summary.wrappedAppointmentsAt1024),
)

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
check('html is self-contained (no src=)', !/<script[^>]+src=|<link[^>]+href=/i.test(html), 'found an external script/link')
check('html has no remote URL', !/https?:\/\//.test(html.replace('http://www.w3.org/2000/svg', '')), 'found a remote URL')
check('html has no @import', !/@import/.test(html), 'found @import')
check('html inlines the mark', html.includes('data:image/png;base64,'), 'mark data URI missing')
check('html inlines the sprite', (html.match(/<symbol /g) ?? []).length >= 18, 'sprite symbols missing')
check('html has the toolbar', html.includes('data-role="toolbar"'), 'toolbar missing')

console.log(`${checks.filter((c) => c.ok).length}/${checks.length} checks passed`)
for (const check of checks) {
  if (!check.ok) console.log(`  FAIL ${check.name}: ${check.evidence}`)
}
if (failures.length) {
  process.exitCode = 1
} else {
  console.log('PASS — screenshots exact, measurement contract complete, mockup self-contained.')
}
