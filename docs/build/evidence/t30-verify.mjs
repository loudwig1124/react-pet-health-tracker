// t30 · re-verify the calendar month arrows after the t29 pointer fix.
//
// Checks on the rendered page, in both themes, on both surfaces (Home's compact
// calendar and /appointments?view=calendar): elementFromPoint at each arrow
// centre resolves to the arrow button, real mouse clicks change the month and
// the caption text, keyboard Enter still works, and the geometry is unchanged.
// Also captures pre-fix-comparable frames (same fixtures as t21/t15/t29).
//
//   pnpm preview --port 4601 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t30-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4601'
const EVIDENCE = 'docs/build/evidence'
const SHOTS = 'docs/build/shots'
fs.mkdirSync(EVIDENCE, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })
const write = (file, payload) =>
  fs.writeFileSync(path.join(EVIDENCE, file), `${JSON.stringify(payload, null, 2)}\n`)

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
const monthKey = (offset = 0) => {
  const date = new Date()
  const start = new Date(date.getFullYear(), date.getMonth() + offset, 1)
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`
}
const captionFor = (key) => {
  const date = new Date(`${key}T12:00:00`)
  return date.toLocaleString('en-GB', { month: 'long', year: 'numeric' })
}

const BELLA = { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const HOME_DATA = {
  pets: [BELLA, MISO],
  vaccinations: [
    { id: 't30-dose-overdue', petId: BELLA.id, vaccineName: 'Rabies', vaccineTypeId: 'vaccine-rabies', vaccinationDate: localDateISO(-400), nextDueDate: localDateISO(-35) },
    { id: 't30-dose-soon', petId: MISO.id, vaccineName: 'FeLV', vaccineTypeId: 'vaccine-felv', vaccinationDate: localDateISO(-355), nextDueDate: localDateISO(10) },
  ],
  appointments: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t30-visit-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    scheduledAt: minutesAfter(NOW, (index + 1) * 24 * 60).toISOString(),
    clinicName: 'Paws & Claws',
    purpose: `Home visit ${index + 1}`,
  })),
  journal: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t30-journal-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    kind: 'walk',
    occurredAt: minutesAfter(NOW, -index * 60).toISOString(),
    note: `Home journal ${index}`,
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
          for (const row of rows) store.put(row)
        })
      } finally {
        connection.close()
      }
    },
    { storeName, rows },
  )
}

async function seedHome(page, data) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [{ id: 'owner', name: 'Alex Rivera', email: '', phone: '', address: '', createdAt: now, updatedAt: now }])
  await writeStore(page, 'pet', data.pets.map((pet) => ({ id: pet.id, ownerId: 'owner', name: pet.name, species: pet.species ?? 'Dog', breed: null, sex: 'unknown', dateOfBirth: '2022-04-12', weightKg: pet.weightKg ?? 12.4, microchip: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'vaccination', (data.vaccinations ?? []).map((dose) => ({ id: dose.id, petId: dose.petId, vaccineTypeId: dose.vaccineTypeId, vaccineName: dose.vaccineName, vaccinationDate: dose.vaccinationDate, nextDueDate: dose.nextDueDate, vetName: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'appointment', (data.appointments ?? []).map((visit) => ({ id: visit.id, petId: visit.petId, clinicName: visit.clinicName, purpose: visit.purpose, scheduledAt: visit.scheduledAt, status: 'scheduled', completedAt: null, cancelReason: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'journal_entry', (data.journal ?? []).map((entry) => ({ id: entry.id, petId: entry.petId, kind: entry.kind, occurredAt: entry.occurredAt, note: entry.note, durationMinutes: null, createdAt: now, updatedAt: now })))
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}

async function seedDemo(page) {
  await page.goto(`${BASE}/`)
  await page.getByTestId('first-run').waitFor()
  await page.getByTestId('first-run-sample').click()
  await page.getByTestId('app-shell').waitFor()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(500)
}

const HOME_ROOT = '[data-testid="home-calendar"] [data-testid="appointments-calendar"]'
const APPTS_ROOT = '[data-testid="appointments-calendar"]'

const readCalendar = (page, rootSelector) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector)
    if (root === null) throw new Error(`calendar root not found: ${selector}`)
    const round = (value) => Math.round(value * 10) / 10
    const box = (element) => {
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { x: round(rect.x), y: round(rect.y), width: round(rect.width), height: round(rect.height) }
    }
    const buttons = [...root.querySelectorAll('button')]
    const next = buttons.find((button) => button.getAttribute('aria-label') === 'Go to the Next Month')
    const prev = buttons.find((button) => button.getAttribute('aria-label') === 'Go to the Previous Month')
    const hitOf = (button) => {
      if (!button) return null
      const rect = button.getBoundingClientRect()
      const target = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      return {
        tag: target?.tagName ?? null,
        closestButton: target?.closest('button')?.getAttribute('aria-label') ?? null,
        isButton: target === button,
      }
    }
    const caption = [...root.querySelectorAll('div')].find(
      (element) =>
        element.className.includes('items-center') &&
        element.className.includes('justify-center') &&
        element.className.includes('font-semibold'),
    )
    const captionBox = caption?.getBoundingClientRect()
    const calendarBox = root.getBoundingClientRect()
    const grid = root.querySelector('table')
    const weekdays = grid?.querySelector('thead') ?? null
    return {
      month: root.getAttribute('data-month'),
      captionText: caption?.textContent?.trim() ?? null,
      next: { rect: box(next), hit: hitOf(next) },
      prev: { rect: box(prev), hit: hitOf(prev) },
      nav: box(next?.parentElement ?? null),
      caption: box(caption),
      captionCentreOffset: captionBox === undefined ? null : round(captionBox.x + captionBox.width / 2 - (calendarBox.x + calendarBox.width / 2)),
      calendarCard: box(root.closest('section') ?? root),
      calendarBox: box(root),
      grid: box(grid),
      weekdays: box(weekdays),
    }
  }, rootSelector)

async function clickArrow(page, rootSelector, arrow) {
  const label = arrow === 'next' ? 'Go to the Next Month' : 'Go to the Previous Month'
  const point = await page.evaluate(
    ({ selector, label }) => {
      const root = document.querySelector(selector)
      const button = [...(root?.querySelectorAll('button') ?? [])].find(
        (candidate) => candidate.getAttribute('aria-label') === label,
      )
      const box = button?.getBoundingClientRect()
      return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 }
    },
    { selector: rootSelector, label },
  )
  await page.mouse.click(point.x, point.y)
  await page.waitForTimeout(250)
}

async function setTheme(page, theme) {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
}

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}
const shot = (page, file) => page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })

/** Clear keyboard focus and hover so stills are comparable with neutral frames. */
async function neutralize(page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.mouse.move(5, 5)
  await page.waitForTimeout(150)
}

const browser = await chromium.launch()

/** Both-theme pointer + keyboard audit for one surface. */
async function auditSurface(page, { surface, root, theme, before }) {
  const facts = [await readCalendar(page, root)]
  const startKey = facts[0].month
  const nextKey = monthKey(1)
  const previousKey = monthKey(-1)
  const captionStart = captionFor(startKey)
  const captionNext = captionFor(nextKey)
  const captionPrevious = captionFor(previousKey)

  check(`${surface}/${theme}: elementFromPoint(next) is the button`, facts[0].next.hit?.closestButton === 'Go to the Next Month' && facts[0].next.hit?.isButton === true, facts[0].next.hit)
  check(`${surface}/${theme}: elementFromPoint(prev) is the button`, facts[0].prev.hit?.closestButton === 'Go to the Previous Month' && facts[0].prev.hit?.isButton === true, facts[0].prev.hit)
  check(`${surface}/${theme}: caption starts at the current month`, facts[0].captionText === captionStart, { caption: facts[0].captionText, expected: captionStart })

  // Pointer next → caption/month change; prev → back; prev → earlier; next → back.
  await clickArrow(page, root, 'next')
  facts.push(await readCalendar(page, root))
  check(`${surface}/${theme}: pointer next advances the month`, facts.at(-1).month === nextKey, facts.at(-1).month)
  check(`${surface}/${theme}: pointer next changes the caption`, facts.at(-1).captionText === captionNext, { caption: facts.at(-1).captionText, expected: captionNext })
  await clickArrow(page, root, 'prev')
  facts.push(await readCalendar(page, root))
  check(`${surface}/${theme}: pointer prev returns`, facts.at(-1).month === startKey, facts.at(-1).month)
  await clickArrow(page, root, 'prev')
  facts.push(await readCalendar(page, root))
  check(`${surface}/${theme}: pointer prev reaches the earlier month`, facts.at(-1).month === previousKey && facts.at(-1).captionText === captionPrevious, { month: facts.at(-1).month, caption: facts.at(-1).captionText })
  await clickArrow(page, root, 'next')
  facts.push(await readCalendar(page, root))
  check(`${surface}/${theme}: pointer next returns to the current month`, facts.at(-1).month === startKey, facts.at(-1).month)

  // Keyboard: focus + Enter still works.
  await page.locator(root).getByRole('button', { name: 'Go to the Next Month' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  const afterKeyboard = await readCalendar(page, root)
  check(`${surface}/${theme}: keyboard Enter advances the month`, afterKeyboard.month === nextKey, afterKeyboard.month)
  await page.locator(root).getByRole('button', { name: 'Go to the Previous Month' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  const backKeyboard = await readCalendar(page, root)
  check(`${surface}/${theme}: keyboard Enter returns`, backKeyboard.month === startKey, backKeyboard.month)

  // Geometry pins (t29 pre-fix measurements; unchanged within 1 px).
  const expected = before.geometry
  const rectClose = (actual, wanted) =>
    actual !== null &&
    wanted !== undefined &&
    Object.keys(wanted).every((key) => Math.abs(actual[key] - wanted[key]) <= 1)
  if (expected.next !== undefined) {
    check(`${surface}/${theme}: next arrow rect unchanged (≤1 px)`, rectClose(facts[0].next.rect, expected.next), { now: facts[0].next.rect, before: expected.next })
  }
  if (expected.prev !== undefined) {
    check(`${surface}/${theme}: prev arrow rect unchanged (≤1 px)`, rectClose(facts[0].prev.rect, expected.prev), { now: facts[0].prev.rect, before: expected.prev })
  }
  check(`${surface}/${theme}: nav height unchanged`, facts[0].nav?.height === expected.navHeight, { now: facts[0].nav?.height, before: expected.navHeight })
  check(`${surface}/${theme}: caption visually centred`, Math.abs(facts[0].captionCentreOffset ?? 99) <= 0.5, facts[0].captionCentreOffset)
  check(`${surface}/${theme}: grid rect recorded`, facts[0].grid !== null, facts[0].grid)
  if (surface === 'home') {
    check(`${surface}/${theme}: compact calendar card keeps its 280 px height`, facts[0].calendarCard?.height === 280, facts[0].calendarCard?.height)
  }
  return { start: facts[0], steps: facts.slice(1), afterKeyboard }
}

// Reference geometry recorded by t29 on the pre-fix build (no layout change).
const REFERENCE = {
  home: {
    next: { x: 1371, y: 367, width: 28, height: 28 },
    prev: { x: 1048.4, y: 367, width: 28, height: 28 },
    navHeight: 28,
  },
  appointments: {
    next: { x: 559, y: 251, width: 32, height: 32 },
    prev: { x: 317, y: 251, width: 32, height: 32 },
    navHeight: 36,
  },
}

const frames = {}

// ------------------------------- exact t29 fixture geometry (no count chip) --
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedHome(page, { pets: [BELLA] })
  await page.goto(`${BASE}/`)
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const home = await readCalendar(page, HOME_ROOT)
  frames.t29FixtureHome = home
  const rectClose = (actual, wanted) =>
    actual !== null && Object.keys(wanted).every((key) => Math.abs(actual[key] - wanted[key]) <= 1)
  check('t29 fixture Home: next arrow at the pre-fix rect (367)', rectClose(home.next.rect, REFERENCE.home.next), { now: home.next.rect, ref: REFERENCE.home.next })
  check('t29 fixture Home: prev arrow at the pre-fix rect (367)', rectClose(home.prev.rect, REFERENCE.home.prev), { now: home.prev.rect, ref: REFERENCE.home.prev })
  check('t29 fixture Home: nav 28 px, caption centred', home.nav?.height === 28 && Math.abs(home.captionCentreOffset ?? 99) <= 0.5, { nav: home.nav, offset: home.captionCentreOffset })
  check('t29 fixture Home: compact card 280 px', home.calendarCard?.height === 280, home.calendarCard?.height)
  await neutralize(page)
  await shot(page, 't30-home-t29fixture-1440.png')

  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const appointments = await readCalendar(page, APPTS_ROOT)
  frames.t29FixtureAppointments = appointments
  check('t29 fixture Appointments: next arrow at the pre-fix rect (251)', rectClose(appointments.next.rect, REFERENCE.appointments.next), { now: appointments.next.rect, ref: REFERENCE.appointments.next })
  check('t29 fixture Appointments: prev arrow at the pre-fix rect (251)', rectClose(appointments.prev.rect, REFERENCE.appointments.prev), { now: appointments.prev.rect, ref: REFERENCE.appointments.prev })
  check('t29 fixture Appointments: nav 36 px, caption centred', appointments.nav?.height === 36 && Math.abs(appointments.captionCentreOffset ?? 99) <= 0.5, { nav: appointments.nav, offset: appointments.captionCentreOffset })
  await neutralize(page)
  await shot(page, 't30-appointments-t29fixture-1440.png')
  await context.close()
}

// ---------------------------- fixture Home closeup (pre-fix screenshot parity)
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seedHome(page, HOME_DATA)
  await page.goto(`${BASE}/`)
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  await page.getByTestId('home-calendar').screenshot({
    path: path.join(SHOTS, 't30-home-calendar-fixture-1440.png'),
    animations: 'disabled',
  })
  const homeFixture = await readCalendar(page, HOME_ROOT)
  frames.homeFixture = homeFixture
  check('fixture Home: compact arrow size 28', homeFixture.next.rect?.width === 28 && homeFixture.prev.rect?.width === 28, { next: homeFixture.next.rect, prev: homeFixture.prev.rect })
  check('fixture Home: caption centred', Math.abs(homeFixture.captionCentreOffset ?? 99) <= 0.5, homeFixture.captionCentreOffset)
  await context.close()
}

// ------------------------------------------------------------- demo household
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedDemo(page)
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)

  // Light: Home compact calendar.
  const demoHomeRef = { next: { x: 1371, width: 28, height: 28 }, prev: { x: 1048.4, width: 28, height: 28 }, navHeight: 28 }
  const homeLight = await auditSurface(page, { surface: 'home', root: HOME_ROOT, theme: 'light', before: { geometry: demoHomeRef } })
  frames.homeLight = homeLight
  await neutralize(page)
  await page.getByTestId('home-calendar').screenshot({ path: path.join(SHOTS, 't30-home-calendar-1440-light.png'), animations: 'disabled' })
  await shot(page, 't30-home-1440-light.png')

  // Dark: Home compact calendar.
  await setTheme(page, 'dark')
  await page.reload()
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const homeDark = await auditSurface(page, { surface: 'home', root: HOME_ROOT, theme: 'dark', before: { geometry: demoHomeRef } })
  frames.homeDark = homeDark
  await neutralize(page)
  await page.getByTestId('home-calendar').screenshot({ path: path.join(SHOTS, 't30-home-calendar-1440-dark.png'), animations: 'disabled' })
  await setTheme(page, 'light')

  // Light: Appointments calendar (default density).
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const demoApptsRef = { next: { x: 559, width: 32, height: 32 }, prev: { x: 317, width: 32, height: 32 }, navHeight: 36 }
  const appointmentsLight = await auditSurface(page, { surface: 'appointments', root: APPTS_ROOT, theme: 'light', before: { geometry: demoApptsRef } })
  frames.appointmentsLight = appointmentsLight
  await neutralize(page)
  await shot(page, 't30-appointments-calendar-1440-light.png')

  // Dark: Appointments calendar.
  await setTheme(page, 'dark')
  await page.reload()
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const appointmentsDark = await auditSurface(page, { surface: 'appointments', root: APPTS_ROOT, theme: 'dark', before: { geometry: demoApptsRef } })
  frames.appointmentsDark = appointmentsDark
  await neutralize(page)
  await shot(page, 't30-appointments-calendar-1440-dark.png')
  await setTheme(page, 'light')

  // 1024: pointer + centring for the default calendar.
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(400)
  await auditSurface(page, { surface: 'appointments-1024', root: APPTS_ROOT, theme: 'light', before: { geometry: { navHeight: 36 } } })
  frames.appointments1024 = await readCalendar(page, APPTS_ROOT)
  await neutralize(page)
  await shot(page, 't30-appointments-calendar-1024-light.png')
  await context.close()
}

await browser.close()
const summary = { total: checks.length, passed: checks.filter((entry) => entry.pass).length, failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name) }
write('t30-calendar-nav.json', {
  task: 't30-verify-calendar-nav',
  capturedAt: new Date().toISOString(),
  base: BASE,
  reference: REFERENCE,
  frames,
  checks,
  summary,
})
console.log(`t30 checks ${summary.passed}/${summary.total} pass; failures ${JSON.stringify(summary.failed)}`)
console.log('t30 harness done')
