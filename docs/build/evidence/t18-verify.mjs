// t18 · independent verification of the plan-11 Home composition (t17):
//   row 1 Next appointments + Logging (280 px, one chart); row 2 Needs attention
//   + Recent journal; Next visit and the due forecast are gone; KPI strip,
//   greeting, quick log, band and sidebar are unchanged versus the pre-change
//   build; the Next appointments card follows plan 11 (4 rows, When·Pet·Status,
//   count chip, All appointments, empty state).
//
// Runs against a FRESH production build served by `vite preview`; read-only.
//
//   pnpm preview --port 4561 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t18-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4561'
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

const BELLA = { id: 'e2e-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'e2e-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }

const HOME_DATA = {
  pets: [BELLA, MISO],
  vaccinations: [
    {
      id: 't17-dose-overdue',
      petId: BELLA.id,
      vaccineName: 'Rabies',
      vaccineTypeId: 'vaccine-rabies',
      vaccinationDate: localDateISO(-400),
      nextDueDate: localDateISO(-35),
    },
    {
      id: 't17-dose-soon',
      petId: MISO.id,
      vaccineName: 'FeLV',
      vaccineTypeId: 'vaccine-felv',
      vaccinationDate: localDateISO(-355),
      nextDueDate: localDateISO(10),
    },
  ],
  appointments: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t17-visit-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    scheduledAt: minutesAfter(NOW, (index + 1) * 24 * 60).toISOString(),
    clinicName: 'Paws & Claws',
    purpose: `Home visit ${index + 1}`,
  })),
  journal: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `t17-journal-${index}`,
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

async function seedHome(page, data) {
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
    const card = q('[data-testid="next-appointments"]')
    const rows = [...(card?.querySelectorAll('[data-testid^="next-appointment-"]') ?? [])]
    const chip = card?.querySelector('[data-testid="dashboard-next-appointments-count"]') ?? null
    const link = card?.querySelector('a[href="/appointments"]') ?? null
    const logging = q('[data-testid="logging-rhythm"]')
    const loggingSvg = logging?.querySelector('svg[role="img"]') ?? null
    const overview = q('[data-testid="dashboard-overview"]')
    const nav = q('[data-testid="topnav"]')
    const links = [...(nav?.querySelectorAll('a') ?? [])].map((anchor) => {
      const rect = anchor.getBoundingClientRect()
      return {
        testId: anchor.getAttribute('data-testid'),
        label: (anchor.querySelector('span.truncate')?.textContent ?? '').trim(),
        current: anchor.getAttribute('aria-current'),
        left: round(rect.left),
        right: round(rect.right),
      }
    })
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      greeting: box('[data-testid="dashboard-greeting-row"]'),
      counters: box('[data-testid="dashboard-counters"]'),
      quickLog: box('[data-testid="quick-log"]'),
      row1: box('[data-testid="dashboard-appointments-row"]'),
      row2: box('[data-testid="dashboard-cards"]'),
      appointments: box('[data-testid="next-appointments"]'),
      logging: box('[data-testid="logging-rhythm"]'),
      attention: box('[data-testid="attention-rail"]'),
      journal: box('[data-testid="recent-journal"]'),
      rowCount: rows.length,
      rowTexts: rows.map((row) => row.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? ''),
      rowHeights: rows.map((row) => round(row.getBoundingClientRect().height)),
      rowSpans: rows.map((row) => row.querySelectorAll(':scope > span').length),
      countChip: chip?.textContent?.trim() ?? null,
      allAppointmentsHref: link?.getAttribute('href') ?? null,
      statusChips: [...(card?.querySelectorAll('[data-testid^="appointment-status-"]') ?? [])].map((element) => ({
        testid: element.getAttribute('data-testid'),
        text: element.textContent?.trim() ?? '',
      })),
      cardText: card?.textContent ?? '',
      loggingPoints: loggingSvg?.querySelectorAll('circle[r="2.4"]').length ?? 0,
      loggingAxisLabels: [...(loggingSvg?.querySelectorAll('text') ?? [])].map((text) => text.textContent ?? ''),
      loggingText: logging?.textContent ?? '',
      charts: overview?.querySelectorAll('svg[role="img"]').length ?? 0,
      dueForecast: document.querySelectorAll('[data-testid="due-forecast"]').length,
      nextVisit: document.querySelectorAll('[data-testid="next-visit"]').length,
      forecastText: (document.body.textContent ?? '').includes('Due forecast'),
      band: {
        header: box('[data-testid="app-header"]'),
        nav: { box: box('[data-testid="topnav"]'), clientWidth: nav?.clientWidth ?? null, scrollWidth: nav?.scrollWidth ?? null },
        links,
        firstLinkLeft: links[0]?.left ?? null,
        lastLinkRight: links[links.length - 1]?.right ?? null,
        badgeBoxes: [...document.querySelectorAll('[data-testid^="nav-badge-"]')].map((badge) => {
          const rect = badge.getBoundingClientRect()
          return { id: badge.getAttribute('data-testid'), count: badge.getAttribute('data-count'), width: round(rect.width) }
        }),
        actionsLeft: box('[data-testid="band-actions"]')?.left ?? null,
        themeLeft: box('[data-testid="header-theme-toggle"]')?.left ?? null,
        avatarLeft: box('[data-testid="header-profile"]')?.left ?? null,
        overline: (q('[data-testid="page-section"]')?.textContent ?? '').replaceAll(/\s+/gu, ''),
      },
      sidebar: {
        box: box('[data-testid="app-sidebar"]'),
        petRows: document.querySelectorAll('[data-testid^="sidebar-pet-"]').length,
        addPet: document.querySelector('[data-testid="sidebar-add-pet"]') !== null,
        brand: document.querySelector('[data-testid="sidebar-brand"]') !== null,
      },
      badges: [...document.querySelectorAll('[data-testid^="nav-badge-"]')].map((badge) => ({
        id: badge.getAttribute('data-testid'),
        count: badge.getAttribute('data-count'),
      })),
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}
const shot = (page, file) => page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })

const browser = await chromium.launch()
const frames = {}

// -------------------------------------------------------- populated Home ----
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seedHome(page, HOME_DATA)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('next-appointments').waitFor()
  await page.waitForTimeout(450)

  const wide = await measureHome(page)
  frames.at1440 = wide
  await shot(page, 't18-home-1440-light.png')
  console.log('1440 row1', JSON.stringify(wide.row1), 'appointments', JSON.stringify(wide.appointments), 'logging', JSON.stringify(wide.logging), 'row2', JSON.stringify(wide.row2))

  // Row 1: both cards exactly 280, equal tops/bottoms, one chart.
  check('1440: Next appointments height 280', wide.appointments?.height === 280, wide.appointments?.height)
  check('1440: Logging height 280', wide.logging?.height === 280, wide.logging?.height)
  check('1440: row 1 height 280', wide.row1?.height === 280, wide.row1?.height)
  check('1440: row 1 tops equal', wide.appointments?.top === wide.logging?.top, { a: wide.appointments?.top, l: wide.logging?.top })
  check('1440: row 1 bottoms equal', Math.abs((wide.appointments?.bottom ?? 0) - (wide.logging?.bottom ?? 0)) <= 1, { a: wide.appointments?.bottom, l: wide.logging?.bottom })
  check('1440: row 2 sits below row 1', (wide.row2?.top ?? 0) > (wide.row1?.bottom ?? 0), { row1Bottom: wide.row1?.bottom, row2Top: wide.row2?.top })
  check('1440: row 2 has attention + journal on equal tops', wide.attention?.top === wide.journal?.top, { a: wide.attention?.top, j: wide.journal?.top })
  check('1440: journal stretches to row 2 height', Math.abs((wide.journal?.height ?? 0) - (wide.row2?.height ?? 0)) <= 1, { journal: wide.journal?.height, row2: wide.row2?.height })
  check('1440: exactly one chart on Home', wide.charts === 1, wide.charts)
  check('1440: due forecast gone', wide.dueForecast === 0 && wide.forecastText === false, { forecast: wide.dueForecast, text: wide.forecastText })
  check('1440: Next visit card gone', wide.nextVisit === 0, wide.nextVisit)

  // Next appointments content.
  check('Next appointments: 4 rows max from 6 upcoming', wide.rowCount === 4, wide.rowCount)
  check('Next appointments: count chip 6', wide.countChip === '6', wide.countChip)
  check('Next appointments: All appointments link', wide.allAppointmentsHref === '/appointments', wide.allAppointmentsHref)
  check('Next appointments: 3 spans per row (When · Pet · Status)', wide.rowSpans.every((count) => count === 3), wide.rowSpans)
  check('Next appointments: 4 status badges', wide.statusChips.length === 4, wide.statusChips)
  check('Next appointments: status vocabulary is the app chip', wide.statusChips.every((chip) => chip.testid?.startsWith('appointment-status-') && chip.text === 'Scheduled'), wide.statusChips)
  check('Next appointments: no clinic/purpose duplication', !wide.cardText.includes('Paws & Claws') && !wide.cardText.includes('Home visit'), wide.cardText.slice(0, 120))
  check('Next appointments: soonest first (visit 1 then visit 2)', wide.rowTexts[0]?.includes('Bella') && wide.rowTexts[1]?.includes('Miso'), wide.rowTexts)
  const expectedFirstDay = new Date(NOW.getTime() + 24 * 60 * 60 * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
  check('Next appointments: first row is the soonest visit (tomorrow)', wide.rowTexts[0]?.includes(expectedFirstDay), { first: wide.rowTexts[0], expectedFirstDay })

  // Logging chart + stats still derived.
  check('Logging: ten points', wide.loggingPoints === 10, wide.loggingPoints)
  check('Logging: three axis labels', wide.loggingAxisLabels.length === 3, wide.loggingAxisLabels)
  check('Logging: stats present', /this week/i.test(wide.loggingText) && /last week/i.test(wide.loggingText) && /\/ week/i.test(wide.loggingText), wide.loggingText.replaceAll(/\s+/gu, ' ').slice(0, 160))

  // Pre-change geometry (t9 before-state): greeting 100/174, KPI 198/300, quick log 120/174.
  check('greeting unchanged (100/174)', wide.greeting?.top === 100 && wide.greeting?.bottom === 174, wide.greeting)
  check('KPI strip unchanged (198/300)', wide.counters?.top === 198 && wide.counters?.bottom === 300, wide.counters)
  check('quick log unchanged (120/174)', wide.quickLog?.top === 120 && wide.quickLog?.bottom === 174, wide.quickLog)

  // Band and sidebar versus the pre-change reference (t24 home: header 76,
  // nav client 707, actions 1243.875, sidebar 280; the appointments badge adds
  // its 16 px to the last link).
  const appointmentsBadge = wide.badges.find((badge) => badge.id === 'nav-badge-appointments') ?? null
  const vaccinationsBadge = wide.badges.find((badge) => badge.id === 'nav-badge-vaccinations') ?? null
  check('band: header 76', wide.band.header?.height === 76, wide.band.header?.height)
  check('band: right cluster still starts at 1243.875', Math.abs((wide.band.actionsLeft ?? 0) - 1243.875) <= 0.5, wide.band.actionsLeft)
  check('band: theme/avatar unchanged (1338/1380)', wide.band.themeLeft === 1338 && wide.band.avatarLeft === 1380, { theme: wide.band.themeLeft, avatar: wide.band.avatarLeft })
  check('band: breadcrumb is the household scope line', wide.band.overline === 'Household·2pets', wide.band.overline)
  check('band: five links, Home current', wide.band.links.length === 5 && wide.band.links[0]?.current === 'page', wide.band.links)
  check('band: nav fits with two badges', (wide.band.nav.scrollWidth ?? 0) <= (wide.band.nav.clientWidth ?? 0) + 1, wide.band.nav)
  check('band: both badges present in household scope', appointmentsBadge?.count === '6' && vaccinationsBadge?.count === '2', wide.badges)
  // Pre-change home reference (t24 home): nav 707, last link right 1013.15625
  // with one badge; the appointments badge adds its own width.
  const appointmentsBadgeBox = wide.band.badgeBoxes?.find((badge) => badge.id === 'nav-badge-appointments') ?? null
  check(
    'band: nav container 708 ±1 vs the t24 home reference 707',
    Math.abs((wide.band.nav.clientWidth ?? 0) - 707) <= 1,
    wide.band.nav.clientWidth,
  )
  check(
    'band: last link right = t24 home 1013.15625 + the appointments badge width',
    Math.abs((wide.band.lastLinkRight ?? 0) - (1013.15625 + (appointmentsBadgeBox?.width ?? 0))) <= 0.5,
    { lastLinkRight: wide.band.lastLinkRight, badgeWidth: appointmentsBadgeBox?.width, expected: 1013.15625 + (appointmentsBadgeBox?.width ?? 0) },
  )
  check('sidebar: 280 px with 2 pet rows + add + brand', wide.sidebar.box?.width === 280 && wide.sidebar.petRows === 2 && wide.sidebar.addPet && wide.sidebar.brand, wide.sidebar)
  check('home: no document overflow', wide.documentOverflow <= 1, wide.documentOverflow)

  // Dark theme: same composition.
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'dark'))
  await page.reload()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('next-appointments').waitFor()
  await page.waitForTimeout(450)
  const dark = await measureHome(page)
  frames.at1440Dark = dark
  await shot(page, 't18-home-1440-dark.png')
  check('dark: row 1 cards 280 with equal bottoms', dark.appointments?.height === 280 && dark.logging?.height === 280 && Math.abs((dark.appointments?.bottom ?? 0) - (dark.logging?.bottom ?? 0)) <= 1, { a: dark.appointments, l: dark.logging })
  check('dark: one chart, no forecast/next visit', dark.charts === 1 && dark.dueForecast === 0 && dark.nextVisit === 0, { charts: dark.charts, forecast: dark.dueForecast, nextVisit: dark.nextVisit })
  check('dark: theme applied', dark.theme === 'dark', dark.theme)
  await page.evaluate(() => window.localStorage.setItem('pet-health.theme.v1', 'light'))

  // 1280 (row 1 still pinned).
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.reload()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('next-appointments').waitFor()
  await page.waitForTimeout(450)
  const at1280 = await measureHome(page)
  frames.at1280 = at1280
  await shot(page, 't18-home-1280-light.png')
  check('1280: row 1 cards 280 with equal bottoms', at1280.appointments?.height === 280 && at1280.logging?.height === 280 && Math.abs((at1280.appointments?.bottom ?? 0) - (at1280.logging?.bottom ?? 0)) <= 1, { a: at1280.appointments, l: at1280.logging })
  check('1280: greeting/KPI/quick log unchanged', at1280.greeting?.top === 100 && at1280.counters?.top === 198 && at1280.quickLog?.top === 120, { greeting: at1280.greeting?.top, counters: at1280.counters?.top, quickLog: at1280.quickLog?.top })
  check('1280: one chart', at1280.charts === 1, at1280.charts)

  // 1024: secondary cards hidden; Next appointments + attention stay.
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.reload()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('next-appointments').waitFor()
  await page.waitForTimeout(450)
  const at1024 = await measureHome(page)
  frames.at1024 = at1024
  await shot(page, 't18-home-1024-light.png')
  check('1024: Next appointments visible', (at1024.appointments?.height ?? 0) > 0, at1024.appointments)
  check('1024: Logging hidden (0×0)', (at1024.logging?.width ?? 0) === 0 && (at1024.logging?.height ?? 0) === 0, at1024.logging)
  check('1024: Recent journal hidden (0×0)', (at1024.journal?.width ?? 0) === 0 && (at1024.journal?.height ?? 0) === 0, at1024.journal)
  check('1024: Needs attention stays', (at1024.attention?.height ?? 0) > 0, at1024.attention)
  check('1024: greeting/KPI/quick log match pre-change', at1024.greeting?.top === 100 && at1024.counters?.top === 264 && at1024.quickLog?.top === 186, { greeting: at1024.greeting?.top, counters: at1024.counters?.top, quickLog: at1024.quickLog?.top })
  check('1024: sidebar 248', at1024.sidebar.box?.width === 248, at1024.sidebar.box?.width)
  check('1024: no document overflow', at1024.documentOverflow <= 1, at1024.documentOverflow)
  await context.close()
}

// ------------------------------------------------------------ empty state ---
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seedHome(page, { pets: [BELLA] })
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('next-appointments').waitFor()
  await page.waitForTimeout(450)
  const empty = await page.evaluate(() => {
    const card = document.querySelector('[data-testid="next-appointments"]')
    return {
      emptyText: document.querySelector('[data-testid="next-appointments-empty"]')?.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? null,
      bookHref: document.querySelector('[data-testid="next-appointments-book"]')?.getAttribute('href') ?? null,
      countChip: document.querySelector('[data-testid="dashboard-next-appointments-count"]') === null ? null : document.querySelector('[data-testid="dashboard-next-appointments-count"]')?.textContent,
      rows: document.querySelectorAll('[data-testid^="next-appointment-"]').length,
      dueForecast: document.querySelectorAll('[data-testid="due-forecast"]').length,
      nextVisit: document.querySelectorAll('[data-testid="next-visit"]').length,
      cardText: card?.textContent ?? '',
    }
  })
  frames.empty = empty
  await shot(page, 't18-home-empty-1440.png')
  check('empty: No upcoming visits copy', empty.emptyText?.includes('No upcoming visits') === true, empty.emptyText)
  check('empty: Book visit action', empty.bookHref === '/appointments?new=1', empty.bookHref)
  check('empty: count chip hidden and no rows', empty.countChip === null && empty.rows === 0, { chip: empty.countChip, rows: empty.rows })
  check('empty: no forecast/next visit', empty.dueForecast === 0 && empty.nextVisit === 0, { forecast: empty.dueForecast, nextVisit: empty.nextVisit })
  await context.close()
}

await browser.close()
const summary = { total: checks.length, passed: checks.filter((entry) => entry.pass).length, failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name) }
write('t18-home.json', {
  task: 't18-verify-home-composition',
  capturedAt: new Date().toISOString(),
  base: BASE,
  fixture: 'plan-11 home fixture: 2 pets, 6 upcoming visits (+1…+6 days), 2 attention doses, 6 journal entries; frozen clock today 09:00',
  frames,
  checks,
  summary,
})
console.log(`t18 checks ${summary.passed}/${summary.total} pass; failures ${JSON.stringify(summary.failed)}`)
console.log('t18 harness done')
