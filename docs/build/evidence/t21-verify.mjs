// t21 · independent verification of the Home calendar (t20, plan 12):
//   row 1 Next appointments + the shared Calendar (280 px pair); the calendar
//   marks exactly the visible month's scheduled-visit days, navigates months and
//   deep-links a day into the Appointments page's `?day=` state; the logging
//   habit survives as one caption line that agrees with the journal data; no
//   chart lives on Home; below 1200 the calendar hides with the secondary column.
//
// Runs against a FRESH production build served by `vite preview`; read-only.
//
//   pnpm preview --port 4581 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t21-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4581'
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
const dayKeyOfInstant = (iso) => {
  const date = new Date(iso)
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const pad = (value) => String(value).padStart(2, '0')
const monthStart = (dateKey) => `${dateKey.slice(0, 7)}-01`
const monthKeyFrom = (dateKey, offset) => {
  const date = new Date(`${dateKey}T12:00:00`)
  const next = new Date(date.getFullYear(), date.getMonth() + offset, 1)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`
}

const BELLA = { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const HOME_DATA = {
  pets: [BELLA, MISO],
  vaccinations: [
    {
      id: 't21-dose-overdue',
      petId: BELLA.id,
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    {
      id: 't21-dose-soon',
      petId: MISO.id,
      vaccineName: 'FeLV',
      vaccineTypeId: 'vaccine-felv',
      vaccinationDate: localDateISO(-355),
      nextDueDate: localDateISO(10),
    },
  ],
  appointments: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t21-visit-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    scheduledAt: minutesAfter(NOW, (index + 1) * 24 * 60).toISOString(),
    clinicName: 'Paws & Claws',
    purpose: `Home visit ${index + 1}`,
  })),
  journal: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t21-journal-${index}`,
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

async function readStore(page, storeName) {
  return page.evaluate(async (name) => {
    const request = indexedDB.open('pet-health')
    const connection = await new Promise((resolve, reject) => {
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
    try {
      return await new Promise((resolve, reject) => {
        const transaction = connection.transaction(name, 'readonly')
        const rows = transaction.objectStore(name).getAll()
        rows.onsuccess = () => resolve(rows.result)
        rows.onerror = () => reject(rows.error)
      })
    } finally {
      connection.close()
    }
  }, storeName)
}

async function seedHome(page, data) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [
    { id: 'owner', name: 'Alex Rivera', email: '', phone: '', address: '', createdAt: now, updatedAt: now },
  ])
  await writeStore(
    page,
    'pet',
    data.pets.map((pet) => ({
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
    (data.vaccinations ?? []).map((dose) => ({
      id: dose.id,
      petId: dose.petId,
      vaccineTypeId: dose.vaccineTypeId ?? null,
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
    (data.appointments ?? []).map((visit) => ({
      id: visit.id,
      petId: visit.petId,
      clinicName: visit.clinicName,
      purpose: visit.purpose,
      scheduledAt: visit.scheduledAt,
      status: visit.status ?? 'scheduled',
      completedAt: visit.status === 'completed' ? now : null,
      cancelReason: null,
      createdAt: now,
      updatedAt: now,
    })),
  )
  await writeStore(
    page,
    'journal_entry',
    (data.journal ?? []).map((entry) => ({
      id: entry.id,
      petId: entry.petId,
      kind: entry.kind,
      occurredAt: entry.occurredAt,
      note: entry.note ?? null,
      durationMinutes: entry.durationMinutes ?? null,
      createdAt: now,
      updatedAt: now,
    })),
  )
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

const measureHome = (page) =>
  page.evaluate(() => {
    const round = (value) => Math.round(value * 10) / 10
    const q = (selector) => document.querySelector(selector)
    const box = (selector) => {
      const element = q(selector)
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { top: round(rect.top), bottom: round(rect.bottom), left: round(rect.left), right: round(rect.right), width: round(rect.width), height: round(rect.height) }
    }
    const card = q('[data-testid="home-calendar"]')
    const calendar = card?.querySelector('[data-testid="appointments-calendar"]') ?? null
    const dots = [...(card?.querySelectorAll('[class*="after:bg-primary"]') ?? [])].map((dot) => ({
      day: dot.textContent?.trim() ?? '',
      tag: dot.tagName.toLowerCase(),
    }))
    const caption = card?.querySelector('[data-testid="home-calendar-caption"]')?.textContent?.trim() ?? null
    const footerElement = [...(calendar?.querySelectorAll('*') ?? [])].find(
      (element) => element.children.length === 0 && (element.textContent ?? '').includes('Click a day to filter'),
    )
    const footerVisible =
      footerElement !== undefined &&
      footerElement.getBoundingClientRect().width > 0 &&
      getComputedStyle(footerElement).display !== 'none'
    const countChip = card?.querySelector('[data-testid="dashboard-calendar-count"]')?.textContent?.trim() ?? null
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      row1: box('[data-testid="dashboard-appointments-row"]'),
      row2: box('[data-testid="dashboard-cards"]'),
      appointments: box('[data-testid="next-appointments"]'),
      calendarCard: box('[data-testid="home-calendar"]'),
      attention: box('[data-testid="attention-rail"]'),
      journal: box('[data-testid="recent-journal"]'),
      calendar: {
        present: calendar !== null,
        count: document.querySelectorAll('[data-testid="appointments-calendar"]').length,
        month: calendar?.getAttribute('data-month') ?? null,
        selectedDay: calendar?.getAttribute('data-selected-day') ?? null,
        text: calendar?.textContent?.replaceAll(/\s+/gu, ' ').trim().slice(0, 120) ?? null,
      },
      dots,
      countChip,
      caption,
      footerVisible,
      charts: document.querySelectorAll('[data-testid="dashboard-overview"] svg[role="img"]').length,
      loggingCards: document.querySelectorAll('[data-testid="logging-rhythm"]').length,
      forecast: document.querySelectorAll('[data-testid="due-forecast"]').length,
      nextVisit: document.querySelectorAll('[data-testid="next-visit"]').length,
      greeting: box('[data-testid="dashboard-greeting-row"]'),
      counters: box('[data-testid="dashboard-counters"]'),
      quickLog: box('[data-testid="quick-log"]'),
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}
const shot = (page, file) => page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })

/** Local-date marks computed from the seeded rows, mirroring the app's rules. */
function expectedMarks(appointments, now, monthKey) {
  return [
    ...new Set(
      appointments
        .filter((row) => row.status === 'scheduled' && new Date(row.scheduledAt) > now)
        .map((row) => dayKeyOfInstant(row.scheduledAt))
        .filter((day) => day.startsWith(monthKey)),
    ),
  ].sort()
}
function expectedRhythm(journal, now) {
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const mondayOffset = (today.getDay() + 6) % 7
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - mondayOffset)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  let total90 = 0
  let thisWeek = 0
  for (const entry of journal) {
    const day = new Date(entry.occurredAt)
    day.setHours(0, 0, 0, 0)
    const age = Math.round((today - day) / 86_400_000)
    if (age >= 0 && age < 90) total90 += 1
    if (day >= weekStart && day <= weekEnd) thisWeek += 1
  }
  return { total90, thisWeek }
}

const browser = await chromium.launch()
const frames = {}

// ------------------------------------------------- fixture composition/calendar
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seedHome(page, HOME_DATA)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)

  const wide = await measureHome(page)
  frames.fixture1440 = wide
  await shot(page, 't21-home-1440-light.png')
  await page.getByTestId('home-calendar').screenshot({ path: path.join(SHOTS, 't21-home-calendar-1440.png'), animations: 'disabled' })
  console.log('1440 row1', JSON.stringify(wide.row1), 'calendarCard', JSON.stringify(wide.calendarCard), 'dots', wide.dots.length, 'caption', JSON.stringify(wide.caption))

  // Composition.
  check('1440: Next appointments height 280', wide.appointments?.height === 280, wide.appointments?.height)
  check('1440: Calendar height 280', wide.calendarCard?.height === 280, wide.calendarCard?.height)
  check('1440: row 1 height 280', wide.row1?.height === 280, wide.row1?.height)
  check('1440: row 1 tops equal', wide.appointments?.top === wide.calendarCard?.top, { a: wide.appointments?.top, c: wide.calendarCard?.top })
  check('1440: row 1 bottoms equal (Δ≤1)', Math.abs((wide.appointments?.bottom ?? 0) - (wide.calendarCard?.bottom ?? 0)) <= 1, { a: wide.appointments?.bottom, c: wide.calendarCard?.bottom })
  check('1440: row 2 still attention + journal', (wide.attention?.height ?? 0) > 0 && (wide.journal?.height ?? 0) > 0 && Math.abs((wide.journal?.height ?? 0) - (wide.row2?.height ?? 0)) <= 1, { attention: wide.attention?.height, journal: wide.journal?.height, row2: wide.row2?.height })
  check('Home: no Logging chart anywhere', wide.charts === 0 && wide.loggingCards === 0, { charts: wide.charts, logging: wide.loggingCards })
  check('Home: forecast and Next visit still gone', wide.forecast === 0 && wide.nextVisit === 0, { forecast: wide.forecast, nextVisit: wide.nextVisit })
  check('Home: no document overflow', wide.documentOverflow <= 1, wide.documentOverflow)

  // Calendar marks exactly the scheduled-visit days of the visible month.
  const appointments = await readStore(page, 'appointment')
  const journal = await readStore(page, 'journal_entry')
  const monthKey = localDateISO(0).slice(0, 7)
  const expected = expectedMarks(appointments, new Date(), monthKey)
  const dotDates = wide.dots.map((dot) => `${monthKey}-${pad(Number(dot.day))}`).sort()
  const rhythm = expectedRhythm(journal, new Date())
  frames.fixtureData = { monthKey, expectedMarkedDays: expected, dotDates, expectedRhythm: rhythm, caption: wide.caption }
  check('Calendar: current month', wide.calendar.month === monthStart(localDateISO(0)), { month: wide.calendar.month, expected: monthStart(localDateISO(0)) })
  check('Calendar: shared component present exactly once (data-testid)', wide.calendar.count === 1, wide.calendar.count)
  check('Calendar: marked days = scheduled-visit days', JSON.stringify(dotDates) === JSON.stringify(expected), { dots: dotDates, expected })
  check('Calendar: count chip = marked days', wide.countChip === String(expected.length), { chip: wide.countChip, expected: expected.length })
  check('Calendar: caption = journal 90-day total/this week', wide.caption === `${rhythm.total90} ${rhythm.total90 === 1 ? 'entry' : 'entries'} · ${rhythm.thisWeek} this week`, { caption: wide.caption, rhythm })
  check('Calendar: compact footer is hidden (not visible)', wide.footerVisible === false, { footerVisible: wide.footerVisible, text: wide.calendar.text })

  // Month navigation (t29 fixed the pointer hit test): real mouse clicks and
  // keyboard both work; the caption and data-month change together.
  const nextButton = page.locator(
    '[data-testid="home-calendar"] button[aria-label="Go to the Next Month"]',
  )
  const prevButton = page.locator(
    '[data-testid="home-calendar"] button[aria-label="Go to the Previous Month"]',
  )
  const monthArrowPoint = async (label) =>
    page.evaluate(
      ({ selector, label }) => {
        const root = document.querySelector(selector)
        const button = [...(root?.querySelectorAll('button') ?? [])].find(
          (candidate) => candidate.getAttribute('aria-label') === label,
        )
        const box = button?.getBoundingClientRect()
        return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 }
      },
      { selector: '[data-testid="home-calendar"] [data-testid="appointments-calendar"]', label },
    )
  const mouseArrow = async (which) => {
    const point = await monthArrowPoint(
      which === 'next' ? 'Go to the Next Month' : 'Go to the Previous Month',
    )
    await page.mouse.click(point.x, point.y)
    await page.waitForTimeout(300)
  }
  const captionAt = (key) => {
    const date = new Date(`${key}T12:00:00`)
    return date.toLocaleString('en-GB', { month: 'long', year: 'numeric' })
  }
  const startKey = wide.calendar.month
  const nextKey = monthKeyFrom(startKey, 1)
  const previousKey = monthKeyFrom(startKey, -1)
  const navHits = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
    return [...(cal?.querySelectorAll('button') ?? [])]
      .filter((button) => /Go to the/.test(button.getAttribute('aria-label') ?? ''))
      .map((button) => {
        const rect = button.getBoundingClientRect()
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        return {
          label: button.getAttribute('aria-label'),
          box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
          hitTag: hit?.tagName ?? null,
          hitButton: hit?.closest('button')?.getAttribute('aria-label') ?? null,
        }
      })
  })
  const monthSteps = []
  await mouseArrow('next')
  monthSteps.push(await measureHome(page))
  await mouseArrow('prev')
  monthSteps.push(await measureHome(page))
  await mouseArrow('prev')
  monthSteps.push(await measureHome(page))
  await mouseArrow('next')
  monthSteps.push(await measureHome(page))
  const afterPointer = { steps: monthSteps.map((step) => ({ month: step.calendar.month, caption: step.calendar.text })) }
  frames.monthNavigation = { navHits, afterPointer }
  check(
    'Month navigation: elementFromPoint returns the arrow buttons',
    navHits.length === 2 && navHits.every((hit) => hit.hitTag === 'BUTTON' && hit.hitButton === hit.label),
    navHits,
  )
  check(
    'Month navigation: pointer next advances the month and caption',
    monthSteps[0].calendar.month === nextKey && monthSteps[0].calendar.text?.includes(captionAt(nextKey)),
    { month: monthSteps[0].calendar.month, text: monthSteps[0].calendar.text },
  )
  check(
    'Month navigation: pointer prev returns',
    monthSteps[1].calendar.month === startKey && monthSteps[1].calendar.text?.includes(captionAt(startKey)),
    monthSteps[1].calendar.month,
  )
  check(
    'Month navigation: pointer prev reaches the earlier month',
    monthSteps[2].calendar.month === previousKey && monthSteps[2].calendar.text?.includes(captionAt(previousKey)),
    monthSteps[2].calendar.month,
  )
  check('Month navigation: pointer next returns to the current month', monthSteps[3].calendar.month === startKey, monthSteps[3].calendar.month)
  await nextButton.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  const afterKeyboardNext = await measureHome(page)
  await prevButton.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  const afterKeyboardBack = await measureHome(page)
  frames.monthKeyboard = { next: afterKeyboardNext.calendar, back: afterKeyboardBack.calendar }
  check('Month navigation: keyboard Enter still advances', afterKeyboardNext.calendar.month === nextKey, afterKeyboardNext.calendar.month)
  check('Month navigation: keyboard Enter returns', afterKeyboardBack.calendar.month === startKey, afterKeyboardBack.calendar.month)

  // Dark frame of the same composition.
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'dark'))
  await page.reload()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const dark = await measureHome(page)
  frames.fixture1440Dark = dark
  await shot(page, 't21-home-1440-dark.png')
  check('dark: row 1 pair still 280 with equal bottoms', dark.appointments?.height === 280 && dark.calendarCard?.height === 280 && Math.abs((dark.appointments?.bottom ?? 0) - (dark.calendarCard?.bottom ?? 0)) <= 1, { a: dark.appointments, c: dark.calendarCard })
  check('dark: no chart on Home', dark.charts === 0 && dark.loggingCards === 0, { charts: dark.charts, logging: dark.loggingCards })
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))

  // Deep link from a marked day into the Appointments page's own `?day=` state.
  await page.reload()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(400)
  const firstMarked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
  const markedDayNumber = (await firstMarked.textContent())?.trim() ?? ''
  const markedDay = `${monthKey}-${pad(Number(markedDayNumber))}`
  const homeBefore = await measureHome(page)
  await firstMarked.locator('button').click()
  await page.waitForURL(new RegExp(`/appointments\\?day=${markedDay}$`))
  await page.getByTestId('appointments-table').waitFor()
  await page.waitForTimeout(400)
  const filtered = await page.evaluate((day) => {
    const rows = [...document.querySelectorAll('[data-testid^="appointment-row-"]')]
    const chip = document.querySelector('[data-testid="appointments-day-chip"]')?.textContent?.trim() ?? null
    return {
      day,
      title: document.querySelector('[data-testid="page-title"]')?.textContent?.trim() ?? null,
      chip,
      rows: rows.length,
      rowTexts: rows.map((row) => row.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? ''),
      meta: document.querySelector('[data-testid="page-meta"]')?.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? null,
    }
  }, markedDay)
  frames.deepLink = { markedDay, filtered }
  await shot(page, 't21-appointments-day-1440.png')
  const expectedVisits = appointments.filter(
    (row) => row.status === 'scheduled' && dayKeyOfInstant(row.scheduledAt) === markedDay,
  ).length
  check('Deep link: URL carries the clicked day', page.url().endsWith(`/appointments?day=${markedDay}`), page.url())
  check('Deep link: Appointments title', filtered.title === 'Appointments', filtered.title)
  check('Deep link: day chip shows the day', filtered.chip !== null && filtered.chip.includes(markedDayNumber), filtered.chip)
  check('Deep link: list matches the clicked day', filtered.rows === expectedVisits && filtered.rowTexts.every((text) => text.includes(markedDay.slice(8))), { rows: filtered.rows, expectedVisits, texts: filtered.rowTexts })

  await page.goBack()
  await page.waitForURL(/\/$/)
  await page.getByTestId('home-calendar').waitFor()
  await page.waitForTimeout(500)
  const backHome = await measureHome(page)
  frames.backHome = backHome
  check('Back: Home restored (month, marks, caption)', backHome.calendar.month === homeBefore.calendar.month && backHome.dots.length === homeBefore.dots.length && backHome.caption === homeBefore.caption, { month: backHome.calendar.month, dots: backHome.dots.length, caption: backHome.caption })
  check('Back: row 1 pair unchanged', backHome.appointments?.height === 280 && backHome.calendarCard?.height === 280, { a: backHome.appointments?.height, c: backHome.calendarCard?.height })

  // 1280: same pinned pair.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForTimeout(400)
  const at1280 = await measureHome(page)
  frames.fixture1280 = at1280
  await shot(page, 't21-home-1280-light.png')
  check('1280: pair 280 each with equal tops/bottoms', at1280.appointments?.height === 280 && at1280.calendarCard?.height === 280 && Math.abs((at1280.appointments?.top ?? 0) - (at1280.calendarCard?.top ?? 0)) <= 1 && Math.abs((at1280.appointments?.bottom ?? 0) - (at1280.calendarCard?.bottom ?? 0)) <= 1, { a: at1280.appointments, c: at1280.calendarCard })

  // 1024: calendar hides with the secondary column; Next appointments + Needs
  // attention stay; no overflow.
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.waitForTimeout(400)
  const at1024 = await measureHome(page)
  frames.fixture1024 = at1024
  await shot(page, 't21-home-1024-light.png')
  check('1024: calendar hidden (0×0)', (at1024.calendarCard?.width ?? 0) === 0 && (at1024.calendarCard?.height ?? 0) === 0, at1024.calendarCard)
  check('1024: Next appointments visible', (at1024.appointments?.height ?? 0) > 0, at1024.appointments)
  check('1024: Needs attention visible', (at1024.attention?.height ?? 0) > 0, at1024.attention)
  check('1024: Recent journal hidden (0×0)', (at1024.journal?.width ?? 0) === 0 && (at1024.journal?.height ?? 0) === 0, at1024.journal)
  check('1024: no document overflow', at1024.documentOverflow <= 1, at1024.documentOverflow)
  await context.close()
}

// ----------------------------------------------------------- demo household ---
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedDemo(page)
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(500)
  const demo = await measureHome(page)
  const appointments = await readStore(page, 'appointment')
  const journal = await readStore(page, 'journal_entry')
  const monthKey = localDateISO(0).slice(0, 7)
  const expected = expectedMarks(appointments, new Date(), monthKey)
  const dotDates = demo.dots.map((dot) => `${monthKey}-${pad(Number(dot.day))}`).sort()
  const rhythm = expectedRhythm(journal, new Date())
  frames.demo = { measured: demo, expectedMarkedDays: expected, dotDates, rhythm }
  await shot(page, 't21-home-demo-1440-light.png')
  console.log('demo marked', dotDates, 'chip', demo.countChip, 'caption', demo.caption, 'expected rhythm', rhythm)
  check('Demo: Calendar current month', demo.calendar.month === monthStart(localDateISO(0)), demo.calendar.month)
  check('Demo: marked days = scheduled-visit days in the month', JSON.stringify(dotDates) === JSON.stringify(expected), { dots: dotDates, expected })
  check('Demo: count chip = marked days', demo.countChip === String(expected.length), { chip: demo.countChip, expected: expected.length })
  check('Demo: caption matches the journal data', demo.caption === `${rhythm.total90} entries · ${rhythm.thisWeek} this week`, { caption: demo.caption, rhythm })
  check('Demo: row 1 pair 280 with equal bottoms', demo.appointments?.height === 280 && demo.calendarCard?.height === 280 && Math.abs((demo.appointments?.bottom ?? 0) - (demo.calendarCard?.bottom ?? 0)) <= 1, { a: demo.appointments, c: demo.calendarCard })

  // The caption's window agrees with the Journal page's own count.
  await page.goto(`${BASE}/journal`)
  await page.getByTestId('journal-page').waitFor()
  await page.waitForTimeout(400)
  const journalPage = await page.evaluate(() => ({
    count: document.querySelector('[data-testid="journal-count"]')?.textContent?.trim() ?? null,
    meta: document.querySelector('[data-testid="page-meta"]')?.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? null,
  }))
  frames.journalPage = journalPage
  check('Caption total agrees with the Journal page count', (journalPage.count ?? '').startsWith(String(rhythm.total90)), { caption: demo.caption, journal: journalPage })

  // Deep link from the demo calendar's first marked day and back.
  await page.goto(`${BASE}/`)
  await page.getByTestId('home-calendar').waitFor()
  await page.getByTestId('home-calendar').getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(400)
  const firstMarked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
  const markedDayNumber = (await firstMarked.textContent())?.trim() ?? ''
  const markedDay = `${monthKey}-${pad(Number(markedDayNumber))}`
  await firstMarked.locator('button').click()
  await page.waitForURL(new RegExp(`/appointments\\?day=${markedDay}$`))
  await page.getByTestId('appointments-table').waitFor()
  await page.waitForTimeout(400)
  const demoFiltered = await page.evaluate(() => ({
    chip: document.querySelector('[data-testid="appointments-day-chip"]')?.textContent?.trim() ?? null,
    rows: document.querySelectorAll('[data-testid^="appointment-row-"]').length,
  }))
  frames.demoDeepLink = { markedDay, ...demoFiltered }
  check('Demo deep link: URL + day chip + rows', page.url().endsWith(`/appointments?day=${markedDay}`) && demoFiltered.chip?.includes(markedDayNumber) && demoFiltered.rows >= 1, { markedDay, filtered: demoFiltered })
  await page.goBack()
  await page.waitForURL(/\/$/)
  await page.getByTestId('home-calendar').waitFor()
  await page.waitForTimeout(400)
  const demoBack = await measureHome(page)
  frames.demoBack = demoBack
  check('Demo back: Home restored', demoBack.calendar.month === monthStart(localDateISO(0)) && demoBack.dots.length === expected.length, { month: demoBack.calendar.month, dots: demoBack.dots.length })
  await context.close()
}

await browser.close()
const summary = { total: checks.length, passed: checks.filter((entry) => entry.pass).length, failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name) }
write('t21-home-calendar.json', {
  task: 't21-verify-home-calendar',
  capturedAt: new Date().toISOString(),
  base: BASE,
  fixture: 't20 home fixture: 2 pets, 6 upcoming visits (+1…+6 days), 2 doses, 6 journal entries; frozen clock today 09:00 + demo household',
  frames,
  checks,
  summary,
})
console.log(`t21 checks ${summary.passed}/${summary.total} pass; failures ${JSON.stringify(summary.failed)}`)
console.log('t21 harness done')
