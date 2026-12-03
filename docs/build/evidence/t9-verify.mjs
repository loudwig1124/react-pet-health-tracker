// t9 · independent verification of the t8 Home chart-row height fix.
//
// Runs against a FRESH production build (`pnpm build`) served by `vite preview`
// on an isolated port. Read-only against the app: it seeds the same
// deterministic chart-row fixture as e2e/dashboard.spec.ts, measures the
// rendered page at 1920/1600/1440/1280 and 1024/900, and compares the untouched
// regions against the archived pre-fix capture.
//
//   pnpm preview --port 4481 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t9-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4481'
const EVIDENCE = 'docs/build/evidence'
const SHOTS = 'docs/build/shots'
fs.mkdirSync(EVIDENCE, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })

const write = (file, payload) =>
  fs.writeFileSync(path.join(EVIDENCE, file), `${JSON.stringify(payload, null, 2)}\n`)

// ------------------------------------------------------------ fixture (t8) --
const NOW = new Date()
NOW.setHours(9, 0, 0, 0)

const localDateISO = (offsetDays = 0, from = new Date()) => {
  const date = new Date(from)
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const minutesAfter = (base, offsetMinutes) => new Date(base.getTime() + offsetMinutes * 60_000)

function dateInNextMonth(day) {
  const base = new Date(NOW)
  base.setDate(1)
  base.setMonth(base.getMonth() + 1)
  base.setDate(day)
  return localDateISO(0, base)
}

const BELLA = { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const COCO = { id: 'e2e-pet-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

const CHART_ROW_DATA = {
  pets: [BELLA, MISO, COCO],
  vaccinations: [
    {
      id: 't8-dose-overdue',
      petId: BELLA.id,
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    ...[1, 2, 3, 4, 5, 6].map((day, index) => ({
      id: `t8-dose-forward-${index}`,
      petId: BELLA.id,
      vaccineName: `Forward vaccine ${index + 1}`,
      vaccineTypeId: null,
      vaccinationDate: localDateISO(-355),
      nextDueDate: dateInNextMonth(day),
    })),
  ],
  appointments: [
    {
      id: 't8-visit-upcoming',
      petId: BELLA.id,
      scheduledAt: minutesAfter(NOW, 3 * 24 * 60).toISOString(),
      clinicName: 'Paws & Claws',
      purpose: 'Annual wellness check',
    },
  ],
  journal: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => ({
    id: `t8-journal-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    kind: 'walk',
    occurredAt: minutesAfter(NOW, -index * 60).toISOString(),
    note: `Chart row journal ${index}`,
  })),
}

async function writeStore(page, storeName, rows) {
  await page.evaluate(
    async ({ storeName, rows }) => {
      const request = indexedDB.open('pet-health')
      const connection = await new Promise((resolve, reject) => {
        request.onerror = () => reject(request.error)
        request.onsuccess = () => resolve(request.result)
      })
      try {
        await new Promise((resolve, reject) => {
          const transaction = connection.transaction(storeName, 'readwrite')
          transaction.onerror = () => reject(transaction.error)
          transaction.oncomplete = () => resolve()
          const store = transaction.objectStore(storeName)
          for (const row of rows) {
            store.put(row)
          }
        })
      } finally {
        connection.close()
      }
    },
    { storeName, rows },
  )
}

async function seedChartRow(page) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [
    {
      id: 'owner',
      name: 'Alex Rivera',
      email: '',
      phone: '',
      address: '',
      createdAt: now,
      updatedAt: now,
    },
  ])
  await writeStore(
    page,
    'pet',
    CHART_ROW_DATA.pets.map((pet) => ({
      id: pet.id,
      ownerId: 'owner',
      name: pet.name,
      species: pet.species ?? 'Dog',
      breed: null,
      sex: 'unknown',
      dateOfBirth: '2022-04-12',
      weightKg: pet.weightKg ?? 12.4,
      microchip: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'vaccination',
    CHART_ROW_DATA.vaccinations.map((dose) => ({
      id: dose.id,
      petId: dose.petId,
      vaccineTypeId: dose.vaccineTypeId,
      vaccineName: dose.vaccineName,
      vaccinationDate: dose.vaccinationDate,
      nextDueDate: dose.nextDueDate,
      vetName: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'appointment',
    CHART_ROW_DATA.appointments.map((visit) => ({
      id: visit.id,
      petId: visit.petId,
      clinicName: visit.clinicName,
      purpose: visit.purpose,
      scheduledAt: visit.scheduledAt,
      status: 'scheduled',
      completedAt: null,
      cancelReason: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'journal_entry',
    CHART_ROW_DATA.journal.map((entry) => ({
      id: entry.id,
      petId: entry.petId,
      kind: entry.kind,
      occurredAt: entry.occurredAt,
      note: entry.note,
      durationMinutes: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}

async function setTheme(page, theme) {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.waitForTimeout(350)
}

// ------------------------------------------------------------- measure (t8) --
function record(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) return null
      const box = element.getBoundingClientRect()
      const round = (value) => Math.round(value * 10) / 10
      return {
        top: round(box.top),
        bottom: round(box.bottom),
        left: round(box.left),
        right: round(box.right),
        width: round(box.width),
        height: round(box.height),
      }
    }
    const inside = (child, parent) => {
      const box = child.getBoundingClientRect()
      return (
        box.top >= parent.top - 1 &&
        box.bottom <= parent.bottom + 1 &&
        box.left >= parent.left - 1 &&
        box.right <= parent.right + 1
      )
    }
    const forecast = document.querySelector('[data-testid="due-forecast"]')
    const logging = document.querySelector('[data-testid="logging-rhythm"]')
    const chartSvg = forecast?.querySelector('svg[role="img"]') ?? null
    const loggingSvg = logging?.querySelector('svg[role="img"]') ?? null
    const chartBox = chartSvg?.getBoundingClientRect() ?? null
    const loggingBox = loggingSvg?.getBoundingClientRect() ?? null
    const bars = [...(forecast?.querySelectorAll('[data-testid^="forecast-bar-"]') ?? [])]
    const valueLabels = bars.map((bar) => bar.querySelectorAll('text')[0]?.textContent ?? null)
    const axisLabels = bars.map((bar) => bar.querySelectorAll('text')[1]?.textContent ?? null)
    const tickLabels = [
      ...(chartSvg?.querySelectorAll('g > text[text-anchor="end"]') ?? []),
    ].map((tick) => tick.textContent ?? null)
    const chartTexts = [...(chartSvg?.querySelectorAll('text') ?? [])]
    const chartPaths = [...(chartSvg?.querySelectorAll('path') ?? [])]
    const loggingPoints = [...(loggingSvg?.querySelectorAll('circle[r="2.4"]') ?? [])]
    const loggingTexts = [...(loggingSvg?.querySelectorAll('text') ?? [])]
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      greeting: rect('[data-testid="dashboard-greeting-row"]'),
      counters: rect('[data-testid="dashboard-counters"]'),
      quickLog: rect('[data-testid="quick-log"]'),
      charts: rect('[data-testid="dashboard-charts"]'),
      forecast: rect('[data-testid="due-forecast"]'),
      logging: rect('[data-testid="logging-rhythm"]'),
      loggingDisplay: logging === null ? null : getComputedStyle(logging).display,
      chartSvg: rect('[data-testid="due-forecast"] svg[role="img"]'),
      loggingSvg: rect('[data-testid="logging-rhythm"] svg[role="img"]'),
      bars: bars.length,
      valueLabels,
      axisLabels,
      tickLabels,
      gridlines: chartSvg?.querySelectorAll('line').length ?? 0,
      gridlineLabels: tickLabels,
      loggingPoints: loggingPoints.length,
      loggingAxisLabels: loggingTexts.map((label) => label.textContent ?? null),
      legend: forecast?.textContent ?? '',
      preserveAspectRatio: chartSvg?.getAttribute('preserveAspectRatio') ?? null,
      chartContentInside:
        chartBox === null ||
        (chartTexts.every((text) => inside(text, chartBox)) &&
          chartPaths.every((plot) => inside(plot, chartBox))),
      loggingContentInside:
        loggingBox === null ||
        (loggingPoints.every((point) => inside(point, loggingBox)) &&
          loggingTexts.every((text) => inside(text, loggingBox))),
      chartSvgInsideCard:
        chartBox === null || forecast === null
          ? null
          : inside(chartSvg, forecast.getBoundingClientRect()),
      loggingSvgInsideCard:
        loggingBox === null || logging === null
          ? null
          : inside(loggingSvg, logging.getBoundingClientRect()),
      forecastOverflow: forecast === null ? null : forecast.scrollHeight - forecast.clientHeight,
      loggingOverflow: logging === null ? null : logging.scrollHeight - logging.clientHeight,
      attention: rect('[data-testid="attention-rail"]'),
      nextVisit: rect('[data-testid="next-visit"]'),
      recentJournal: rect('[data-testid="recent-journal"]'),
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      mainOverflow: (() => {
        const main = document.querySelector('[data-testid="app-scroll"]')
        return main === null ? null : main.scrollWidth - main.clientWidth
      })(),
    }
  })
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
const page = await context.newPage()
page.setDefaultTimeout(30_000)
await page.clock.setFixedTime(NOW)
await seedChartRow(page)
console.log(`t9 harness against ${BASE}, frozen clock ${NOW.toISOString()}`)

const results = { wide: [], narrow: [], dark: [] }

const sleep = (ms) => page.waitForTimeout(ms)

// ------------------------------------------------- wide + narrow, light ------
for (const [width, height] of [
  [1920, 1080],
  [1600, 1000],
  [1440, 900],
  [1280, 800],
]) {
  await page.setViewportSize({ width, height })
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-counters').waitFor()
  await page.getByTestId('due-forecast').waitFor()
  await page.getByTestId('logging-rhythm').waitFor()
  await page.getByTestId('quick-log').waitFor()
  await sleep(350)
  const facts = await record(page)
  await page.screenshot({
    path: path.join(SHOTS, `t9-home-${width}-light.png`),
    animations: 'disabled',
  })
  results.wide.push({ width, height, facts })
  console.log(
    `wide ${width}: greeting=${facts.greeting?.top} counters=${facts.counters?.top} quickLog=${facts.quickLog?.top} ` +
      `charts=${facts.charts?.top}->${facts.charts?.bottom} forecast=${facts.forecast?.bottom} logging=${facts.logging?.bottom} ` +
      `Δbottom=${Math.round(((facts.forecast?.bottom ?? 0) - (facts.logging?.bottom ?? 0)) * 10) / 10} ` +
      `bars=${facts.bars} points=${facts.loggingPoints} inside=${facts.chartContentInside}/${facts.loggingContentInside}`,
  )
}

for (const [width, height] of [
  [1024, 768],
  [900, 800],
]) {
  await page.setViewportSize({ width, height })
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-counters').waitFor()
  await page.getByTestId('due-forecast').waitFor()
  await page.getByTestId('quick-log').waitFor()
  await sleep(350)
  const facts = await record(page)
  await page.screenshot({
    path: path.join(SHOTS, `t9-home-${width}-light.png`),
    animations: 'disabled',
  })
  results.narrow.push({ width, height, facts })
  console.log(
    `narrow ${width}: greeting=${facts.greeting?.top} counters=${facts.counters?.top} quickLog=${facts.quickLog?.top} ` +
      `charts=${facts.charts?.bottom} forecastH=${facts.forecast?.height} loggingDisplay=${facts.loggingDisplay} ` +
      `loggingRect=${JSON.stringify(facts.logging)} docOverflow=${facts.documentOverflow}`,
  )
}

// ------------------------------------------------------------- dark frames ---
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
]) {
  await page.setViewportSize({ width, height })
  await setTheme(page, 'dark')
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-counters').waitFor()
  await page.getByTestId('due-forecast').waitFor()
  await page.getByTestId('logging-rhythm').waitFor()
  await sleep(350)
  const facts = await record(page)
  await page.screenshot({
    path: path.join(SHOTS, `t9-home-${width}-dark.png`),
    animations: 'disabled',
  })
  results.dark.push({ width, height, facts })
  console.log(
    `dark ${width}: theme=${facts.theme} charts=${facts.charts?.top}->${facts.charts?.bottom} ` +
      `forecast=${facts.forecast?.bottom} logging=${facts.logging?.bottom}`,
  )
}

// --------------------------------------------------- compare vs pre-fix ------
const before = JSON.parse(fs.readFileSync(path.join(SHOTS, 't8-home-charts-before.json'), 'utf8'))
const afterT8 = JSON.parse(fs.readFileSync(path.join(SHOTS, 't8-home-charts-measure.json'), 'utf8'))
const round1 = (value) => Math.round(value * 10) / 10
const pick = (facts) => ({
  greetingTop: facts.greeting?.top ?? null,
  greetingBottom: facts.greeting?.bottom ?? null,
  countersTop: facts.counters?.top ?? null,
  countersBottom: facts.counters?.bottom ?? null,
  quickLogTop: facts.quickLog?.top ?? null,
  quickLogBottom: facts.quickLog?.bottom ?? null,
  chartsTop: facts.charts?.top ?? null,
  chartsBottom: facts.charts?.bottom ?? null,
  forecastBottom: facts.forecast?.bottom ?? null,
  loggingBottom: facts.logging?.bottom ?? null,
  forecastHeight: facts.forecast?.height ?? null,
  chartSvgTop: facts.chartSvg?.top ?? null,
  documentOverflow: facts.documentOverflow ?? null,
})
const compare = (current, reference) => {
  const currentPick = pick(current)
  const referencePick = pick(reference)
  const delta = {}
  for (const key of Object.keys(referencePick)) {
    const beforeValue = referencePick[key]
    const afterValue = currentPick[key]
    delta[key] =
      typeof beforeValue === 'number' && typeof afterValue === 'number'
        ? round1(afterValue - beforeValue)
        : { before: beforeValue, after: afterValue }
  }
  return delta
}

const comparison = {
  preFix: {
    source: 'docs/build/shots/t8-home-charts-before.json (captured from the shipped pre-fix build at 19:24-19:25)',
    wide: results.wide.map(({ width, height, facts }) => {
      const reference = before.frames.find((frame) => frame.width === width)
      return { width, height, delta: reference === undefined ? null : compare(facts, reference.facts) }
    }),
    narrow: results.narrow.map(({ width, height, facts }) => {
      const reference = before.narrow.find((frame) => frame.width === width)
      return { width, height, delta: reference === undefined ? null : compare(facts, reference.facts) }
    }),
  },
  implementerAfter: {
    source: 'docs/build/shots/t8-home-charts-measure.json (the implementer’s own post-fix capture)',
    wide: results.wide.map(({ width, height, facts }) => {
      const reference = afterT8.frames.find((frame) => frame.width === width)
      return { width, height, delta: reference === undefined ? null : compare(facts, reference.facts) }
    }),
    narrow: results.narrow.map(({ width, height, facts }) => {
      const reference = afterT8.narrow.find((frame) => frame.width === width)
      return { width, height, delta: reference === undefined ? null : compare(facts, reference.facts) }
    }),
  },
}

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${detail}`)
}
// Acceptance 1: equal bottoms + no gap under either card, all four wide widths.
for (const { width, facts } of results.wide) {
  const forecastBottom = facts.forecast?.bottom ?? null
  const loggingBottom = facts.logging?.bottom ?? null
  const chartsBottom = facts.charts?.bottom ?? null
  check(
    `${width}: forecast/logging bottoms equal (<=1px)`,
    forecastBottom !== null && Math.abs(forecastBottom - loggingBottom) <= 1,
    `${forecastBottom} vs ${loggingBottom}`,
  )
  check(
    `${width}: no gap under forecast`,
    forecastBottom !== null && Math.abs(forecastBottom - chartsBottom) <= 1,
    `card ${forecastBottom} vs row ${chartsBottom}`,
  )
  check(
    `${width}: no gap under logging`,
    loggingBottom !== null && Math.abs(loggingBottom - chartsBottom) <= 1,
    `card ${loggingBottom} vs row ${chartsBottom}`,
  )
  check(
    `${width}: charts row top pinned at 324`,
    facts.charts?.top === 324,
    `top ${facts.charts?.top}`,
  )
}
// Acceptance 2: content counts + no clipping, all widths (wide and narrow).
for (const entry of [...results.wide, ...results.narrow]) {
  const { width, facts } = entry
  check(`${width}: 7 forecast bars`, facts.bars === 7, `${facts.bars}`)
  check(
    `${width}: 7 value labels [1,0,6,0,0,0,0]`,
    JSON.stringify(facts.valueLabels) === JSON.stringify(['1', '0', '6', '0', '0', '0', '0']),
    JSON.stringify(facts.valueLabels),
  )
  check(
    `${width}: 7 axis labels`,
    facts.axisLabels.length === 7,
    JSON.stringify(facts.axisLabels),
  )
  check(
    `${width}: tick labels 0/2/4/6`,
    JSON.stringify(facts.tickLabels) === JSON.stringify(['0', '2', '4', '6']),
    JSON.stringify(facts.tickLabels),
  )
  check(
    `${width}: 4 gridlines + baseline (5 <line>)`,
    facts.gridlines === 5,
    `${facts.gridlines}`,
  )
  check(
    `${width}: 10 logging points`,
    facts.loggingPoints === 10,
    `${facts.loggingPoints}`,
  )
  check(
    `${width}: 3 logging axis labels`,
    facts.loggingAxisLabels.length === 3,
    JSON.stringify(facts.loggingAxisLabels),
  )
  check(
    `${width}: chart text/paths inside the SVG`,
    facts.chartContentInside === true,
    `${facts.chartContentInside}`,
  )
  check(
    `${width}: logging points/text inside the SVG`,
    facts.loggingContentInside === true,
    `${facts.loggingContentInside}`,
  )
  check(
    `${width}: SVG inside its card`,
    facts.chartSvgInsideCard === true && (width <= 1024 || facts.loggingSvgInsideCard === true),
    `${facts.chartSvgInsideCard}/${facts.loggingSvgInsideCard}`,
  )
  check(
    `${width}: no forecast/logging scroll overflow`,
    (facts.forecastOverflow ?? 0) === 0 &&
      (width <= 1024 ? true : (facts.loggingOverflow ?? 0) === 0),
    `${facts.forecastOverflow}/${facts.loggingOverflow}`,
  )
  check(
    `${width}: legend + insight present`,
    facts.legend.includes('1 dose overdue') &&
      facts.legend.includes('January is the heavy month — 6 doses.') &&
      facts.legend.includes('next 6 months') &&
      facts.legend.includes('overdue dose') &&
      facts.legend.includes('due soon') &&
      facts.legend.includes('months ahead'),
    facts.legend.slice(0, 80),
  )
  check(
    `${width}: preserveAspectRatio default (uniform)`,
    facts.preserveAspectRatio === null,
    String(facts.preserveAspectRatio),
  )
  check(
    `${width}: no document/main horizontal overflow`,
    facts.documentOverflow <= 1 && (facts.mainOverflow ?? 0) <= 1,
    `${facts.documentOverflow}/${facts.mainOverflow}`,
  )
}
// Acceptance 3: KPI strip / greeting / quick log did not move vs pre-fix.
for (const { width, delta } of comparison.preFix.wide) {
  for (const key of ['greetingTop', 'greetingBottom', 'countersTop', 'countersBottom', 'quickLogTop', 'quickLogBottom', 'chartsTop']) {
    check(
      `${width}: ${key} unchanged vs pre-fix`,
      delta === null || delta[key] === 0,
      JSON.stringify(delta === null ? null : delta[key]),
    )
  }
}
// Acceptance 4: 1024/900 unchanged: secondary hidden, same heights, no overflow.
for (const { width, delta, facts } of results.narrow.map((entry, index) => ({
  ...entry,
  delta: comparison.preFix.narrow[index]?.delta ?? null,
}))) {
  check(`${width}: logging card hidden`, facts.loggingDisplay === 'none' || (facts.logging?.width === 0 && facts.logging?.height === 0), `${facts.loggingDisplay} ${JSON.stringify(facts.logging)}`)
  for (const key of ['greetingTop', 'countersTop', 'quickLogTop', 'chartsTop', 'chartsBottom', 'forecastHeight', 'chartSvgTop']) {
    check(`${width}: ${key} unchanged vs pre-fix`, delta === null || delta[key] === 0, JSON.stringify(delta === null ? null : delta[key]))
  }
  check(
    `${width}: no new overflow`,
    facts.documentOverflow === 0 && facts.forecastOverflow === 0,
    `${facts.documentOverflow}/${facts.forecastOverflow}`,
  )
}
// Implementer capture cross-check (same values expected at 0.1 px).
for (const { width, delta } of comparison.implementerAfter.wide) {
  check(
    `${width}: matches the implementer's post-fix capture`,
    delta === null || delta.forecastBottom === 0 && delta.loggingBottom === 0 && delta.chartsBottom === 0,
    JSON.stringify(delta),
  )
}
// Narrow frames must also match the implementer's post-fix capture.
for (const { width, delta } of comparison.implementerAfter.narrow) {
  check(
    `${width}: narrow frame matches the implementer's post-fix capture`,
    delta === null || delta.forecastHeight === 0 && delta.chartsBottom === 0,
    JSON.stringify(delta),
  )
}

const payload = {
  task: 't9-verify-home-chart-row',
  capturedAt: new Date().toISOString(),
  base: BASE,
  frozenClock: NOW.toISOString(),
  fixture: 'e2e/dashboard.spec.ts CHART_ROW_DATA (1 overdue + 6 forward doses, 10 journal entries, 1 visit; 3 pets)',
  frames: results.wide,
  narrow: results.narrow,
  dark: results.dark,
  comparison,
  checks,
  summary: {
    total: checks.length,
    passed: checks.filter((entry) => entry.pass).length,
    failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name),
  },
}
write('t9-home-charts.json', payload)
console.log(`checks ${payload.summary.passed}/${payload.summary.total} pass; failures: ${JSON.stringify(payload.summary.failed)}`)
await browser.close()
console.log('t9 harness done')
