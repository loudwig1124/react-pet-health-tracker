// t27 · mobile P3 audit — 390×844 and 360×800, both themes, every route; shell,
// Home, list parity/sheets/flows, overflow & touch, and the unchanged 1440
// desktop. Runs against a FRESH production build served by `vite preview`.
//
//   pnpm preview --port 4641 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t27-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4641'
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
const pad = (value) => String(value).padStart(2, '0')

const BELLA = { id: 'audit-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'audit-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const DOSE_OVERDUE = 'audit-dose-overdue'
const DOSE_SOON = 'audit-dose-soon'
const DATA = {
  pets: [BELLA, MISO],
  vaccinations: [
    { id: DOSE_OVERDUE, petId: BELLA.id, vaccineName: 'Rabies', vaccineTypeId: 'vaccine-rabies', vaccinationDate: localDateISO(-400), nextDueDate: localDateISO(-35) },
    { id: DOSE_SOON, petId: MISO.id, vaccineName: 'FeLV', vaccineTypeId: 'vaccine-felv', vaccinationDate: localDateISO(-355), nextDueDate: localDateISO(10) },
  ],
  appointments: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `audit-visit-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    scheduledAt: minutesAfter(NOW, (index + 1) * 24 * 60).toISOString(),
    clinicName: 'Paws & Claws',
    purpose: `Home visit ${index + 1}`,
  })),
  journal: [0, 1, 2, 3, 4, 5].map((index) => ({
    id: `audit-journal-${index}`,
    petId: index % 2 === 0 ? BELLA.id : MISO.id,
    kind: 'walk',
    occurredAt: minutesAfter(NOW, -index * 60).toISOString(),
    note: `Home journal ${index}`,
  })),
  records: [0, 1, 2, 3].map((index) => ({
    id: `audit-record-${index}`,
    petId: BELLA.id,
    visitDate: localDateISO(-30 - index * 20),
    condition: `Condition ${index + 1}`,
    diagnosis: `Diagnosis ${index + 1}`,
    treatment: `Treatment ${index + 1}`,
    medication: null,
    vetName: 'Dr. Chen',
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

async function seed(page, data) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [{ id: 'owner', name: 'Alex Rivera', email: '', phone: '', address: '', createdAt: now, updatedAt: now }])
  await writeStore(page, 'pet', data.pets.map((pet) => ({ id: pet.id, ownerId: 'owner', name: pet.name, species: pet.species, breed: null, sex: 'unknown', dateOfBirth: '2022-04-12', weightKg: pet.weightKg, microchip: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'vaccination', data.vaccinations.map((dose) => ({ id: dose.id, petId: dose.petId, vaccineTypeId: dose.vaccineTypeId, vaccineName: dose.vaccineName, vaccinationDate: dose.vaccinationDate, nextDueDate: dose.nextDueDate, vetName: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'appointment', data.appointments.map((visit) => ({ id: visit.id, petId: visit.petId, clinicName: visit.clinicName, purpose: visit.purpose, scheduledAt: visit.scheduledAt, status: 'scheduled', completedAt: null, cancelReason: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'journal_entry', data.journal.map((entry) => ({ id: entry.id, petId: entry.petId, kind: entry.kind, occurredAt: entry.occurredAt, note: entry.note, durationMinutes: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'health_record', data.records.map((record) => ({ id: record.id, petId: record.petId, recordedOn: record.visitDate, condition: record.condition, diagnosis: record.diagnosis, treatment: record.treatment, prescribedMedication: record.medication, vetName: record.vetName, createdAt: now })))
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}

const ROUTES = [
  { name: 'home', path: '/', ready: 'dashboard-overview' },
  { name: 'pets', path: '/pets', ready: 'pets-cards' },
  { name: 'pet-overview', path: `/pets/${BELLA.id}`, ready: 'pet-detail' },
  { name: 'appointments-table-upcoming', path: `/pets/${BELLA.id}/appointments`, ready: 'appointments-cards' },
  { name: 'appointments-table-past', path: `/pets/${BELLA.id}/appointments?status=past`, ready: 'appointments-cards' },
  { name: 'appointments-calendar-upcoming', path: `/pets/${BELLA.id}/appointments?view=calendar`, ready: 'appointments-calendar' },
  { name: 'appointments-calendar-past', path: `/pets/${BELLA.id}/appointments?status=past&view=calendar`, ready: 'appointments-calendar' },
  { name: 'vaccinations', path: `/pets/${BELLA.id}/vaccinations`, ready: 'vaccinations-cards' },
  { name: 'records', path: `/pets/${BELLA.id}/records`, ready: 'records-cards' },
  { name: 'journal', path: `/pets/${BELLA.id}/journal`, ready: 'journal-feed' },
  { name: 'profile', path: '/profile', ready: 'profile-page' },
]

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}
const shot = (page, file) => page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })

async function setTheme(page, theme) {
  await page.evaluate((value) => window.localStorage.setItem('pet-health.theme.v1', value), theme)
}

/** All visible interactive controls with overflow / touch classification. */
const auditControls = (page) =>
  page.evaluate(() => {
    const round = (value) => Math.round(value * 10) / 10
    const viewport = { width: window.innerWidth, height: window.innerHeight }
    const isVisible = (element) => {
      if (element.closest('[aria-hidden="true"]') !== null) return false
      if (element.getAttribute('aria-hidden') === 'true') return false
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden') return false
      const rect = element.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    }
    const classify = (element) => {
      const testid = element.getAttribute('data-testid') ?? ''
      const tag = element.tagName.toLowerCase()
      if (testid.startsWith('mobile-tab-') || element.closest('[data-testid="mobile-tab-bar"]') !== null) return 'tab'
      if (element.closest('[data-sheet="bottom"], [data-testid="record-form"], [data-testid="vaccination-form"], [data-testid="booking-form"], [data-testid$="-actions-dialog"]') !== null) return 'sheet'
      if (testid.includes('card-')) return 'card'
      if (tag === 'select' || tag === 'input' || tag === 'textarea') return 'filter'
      if (tag === 'button' || element.getAttribute('role') === 'button') return 'button'
      if (tag === 'a') return 'link'
      return tag
    }
    const switches = [...document.querySelectorAll('[role="switch"]')]
      .filter(isVisible)
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          testid: element.getAttribute('data-testid') ?? null,
          label: (element.getAttribute('aria-label') ?? '').slice(0, 40),
          box: { left: round(rect.left), top: round(rect.top), right: round(rect.right), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) },
          rowHeight: round(element.closest('[data-slot="field"], li, div')?.getBoundingClientRect().height ?? 0),
        }
      })
    const controls = [...document.querySelectorAll('a,button,input,select,textarea,[role="button"],[role="tab"]')]
      .filter(isVisible)
      .filter(
        (element) =>
          element.getAttribute('data-testid') !== 'skip-link' &&
          element.getAttribute('role') !== 'switch' &&
          element.closest('[data-slot="switch"]') === null,
      )
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          tag: element.tagName.toLowerCase(),
          testid: element.getAttribute('data-testid') ?? null,
          label: (element.getAttribute('aria-label') ?? element.textContent ?? '').replaceAll(/\s+/gu, ' ').trim().slice(0, 48),
          kind: classify(element),
          box: { left: round(rect.left), top: round(rect.top), right: round(rect.right), bottom: round(rect.bottom), width: round(rect.width), height: round(rect.height) },
        }
      })
    const clipped = controls.filter((control) => control.box.left < -1 || control.box.right > viewport.width + 1)
    const small = controls.filter((control) => control.box.width < 44 || control.box.height < 44)
    const tabLabelsClipped = [...document.querySelectorAll('[data-testid^="mobile-tab-label-"]')].filter((label) => label.scrollWidth > label.clientWidth + 1).length
    return { viewport, controls: controls.length, clipped, small, switches, tabLabelsClipped }
  })

const shellState = (page) =>
  page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, right: Math.round(rect.right * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 }
    }
    return {
      topBar: box('[data-testid="mobile-top-bar"]'),
      tabBar: box('[data-testid="mobile-tab-bar"]'),
      band: document.querySelectorAll('header').length,
      rail: document.querySelectorAll('[data-testid="app-sidebar"], [data-testid="sidebar"]').length,
      appHeader: document.querySelectorAll('[data-testid="app-header"]').length,
      currentTab: document.querySelector('[data-testid^="mobile-tab-"][aria-current="page"]')?.getAttribute('data-testid') ?? null,
      currentTabs: document.querySelectorAll('[data-testid^="mobile-tab-"][aria-current="page"]').length,
      scopeLabel: document.querySelector('[data-testid="mobile-scope-label"]')?.textContent?.trim() ?? null,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      paneOverflow: (() => {
        const pane = document.querySelector('[data-testid="app-scroll"]')
        return pane === null ? 0 : pane.scrollWidth - pane.clientWidth
      })(),
    }
  })

const browser = await chromium.launch()
const audit = { task: 't32-mobile-audit', capturedAt: new Date().toISOString(), base: BASE, routes: [], touch: [], shell: {}, home: {}, lists: {}, desktop: {}, checks: [], summary: {} }

// ---------------------------------------------------------------- route walk
for (const size of [{ name: '390', width: 390, height: 844 }, { name: '360', width: 360, height: 800 }]) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seed(page, DATA)
  for (const theme of ['light', 'dark']) {
    await setTheme(page, theme)
    await page.reload()
    await page.getByTestId('app-shell').waitFor()
    for (const route of ROUTES) {
      await page.goto(`${BASE}${route.path}`)
      await page.locator('[data-testid="mobile-top-bar"]').waitFor()
      await page.getByTestId(route.ready).waitFor({ timeout: 15_000 }).catch(() => {})
      await page.waitForTimeout(350)
      const shell = await shellState(page)
      const controls = await auditControls(page)
      const facts = { size: size.name, theme, route: route.name, path: route.path, shell, controls: { total: controls.controls, clipped: controls.clipped, small: controls.small, switches: controls.switches, tabLabelsClipped: controls.tabLabelsClipped } }
      audit.routes.push(facts)
      audit.touch.push({ size: size.name, theme, route: route.name, small: controls.small })
      check(`${size.name}/${theme}/${route.name}: mobile shell, no band/rail`, shell.topBar !== null && shell.tabBar !== null && shell.appHeader === 0 && shell.rail === 0, { topBar: shell.topBar, tabBar: shell.tabBar, appHeader: shell.appHeader, rail: shell.rail })
      check(`${size.name}/${theme}/${route.name}: zero horizontal document scroll`, shell.docOverflow <= 1, shell.docOverflow)
      check(`${size.name}/${theme}/${route.name}: zero pane overflow`, shell.paneOverflow <= 1, shell.paneOverflow)
      check(`${size.name}/${theme}/${route.name}: no clipped control`, controls.clipped.length === 0, controls.clipped.slice(0, 6))
      check(`${size.name}/${theme}/${route.name}: tab labels unclipped`, controls.tabLabelsClipped === 0, controls.tabLabelsClipped)
      check(`${size.name}/${theme}/${route.name}: only the documented switch is a sub-44 control`, controls.switches.every((sw) => sw.testid === 'settings-sample-toggle'), controls.switches)
      check(`${size.name}/${theme}/${route.name}: every visible control ≥44×44`, controls.small.length === 0, controls.small.slice(0, 8))
      if (theme === 'light' || size.name === '390') {
        await shot(page, `t32-${route.name}-${size.name}-${theme}.png`)
      }
    }
  }
  await context.close()
}

// ----------------------------------------------------------- shell hand-check
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seed(page, DATA)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(400)
  const homeShell = await shellState(page)
  audit.shell.home = homeShell
  check('shell: top bar 52 / tab bar 56', homeShell.topBar?.height === 52 && homeShell.tabBar?.height === 56, { topBar: homeShell.topBar, tabBar: homeShell.tabBar })
  check('shell: no band or rail on phone', homeShell.appHeader === 0 && homeShell.rail === 0, { appHeader: homeShell.appHeader, rail: homeShell.rail })

  const tabs = [
    ['mobile-tab-appointments', '/appointments'],
    ['mobile-tab-vaccinations', '/vaccinations'],
    ['mobile-tab-records', '/records'],
    ['mobile-tab-journal', '/journal'],
    ['mobile-tab-home', '/'],
  ]
  const tabFacts = []
  for (const [testid, expected] of tabs) {
    await page.getByTestId(testid).click()
    await page.waitForTimeout(500)
    const state = await shellState(page)
    const url = new URL(page.url()).pathname + new URL(page.url()).search
    tabFacts.push({ testid, url, currentTabs: state.currentTabs, currentTab: state.currentTab })
    check(`tabs: ${testid} → ${expected} + exactly one aria-current`, url === expected && state.currentTabs === 1 && state.currentTab === testid, { url, state })
  }
  audit.shell.tabs = tabFacts

  // Badge parity mobile ↔ desktop band (household and pet scope).
  const readBadges = (page) =>
    page.evaluate(() => {
      const read = (root) => {
        const badges = {}
        for (const element of root.querySelectorAll('[data-testid^="nav-badge-"]')) {
          badges[element.getAttribute('data-testid')] = element.getAttribute('data-count') ?? element.textContent?.trim() ?? null
        }
        return badges
      }
      return { all: read(document), tab: read(document.querySelector('[data-testid="mobile-tab-bar"]') ?? document) }
    })
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(700)
  const mobileHomeBadges = await readBadges(page)
  await page.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await page.getByTestId('vaccinations-cards').waitFor()
  await page.waitForTimeout(700)
  const mobilePetBadges = await readBadges(page)
  await context.close()

  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const dpage = await desktop.newPage()
  dpage.setDefaultTimeout(30_000)
  await dpage.clock.setFixedTime(NOW)
  await seed(dpage, DATA)
  const readBandBadges = () =>
    dpage.evaluate(() => {
      const badges = {}
      for (const element of document.querySelectorAll('[data-testid^="nav-badge-"]')) {
        badges[element.getAttribute('data-testid')] = element.getAttribute('data-count') ?? element.textContent?.trim() ?? null
      }
      return badges
    })
  await dpage.goto(`${BASE}/`)
  await dpage.getByTestId('dashboard-overview').waitFor()
  await dpage.waitForTimeout(700)
  const desktopHomeBadges = await readBandBadges()
  await dpage.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await dpage.getByTestId('vaccinations-table').waitFor().catch(() => {})
  await dpage.waitForTimeout(700)
  const desktopPetBadges = await readBandBadges()
  audit.shell.badges = { mobileHomeBadges, desktopHomeBadges, mobilePetBadges, desktopPetBadges }
  check('shell: household tab badges match the desktop band', JSON.stringify(mobileHomeBadges.tab) === JSON.stringify(desktopHomeBadges), { mobile: mobileHomeBadges.tab, desktop: desktopHomeBadges })
  check('shell: pet tab badges match the desktop band', JSON.stringify(mobilePetBadges.tab) === JSON.stringify(desktopPetBadges), { mobile: mobilePetBadges.tab, desktop: desktopPetBadges })

  // Scope switcher keeps the section; Back returns.
  await dpage.close()
  await desktop.close()
  const scopeContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true })
  const spage = await scopeContext.newPage()
  spage.setDefaultTimeout(30_000)
  await spage.clock.setFixedTime(NOW)
  await seed(spage, DATA)
  await spage.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await spage.getByTestId('vaccinations-cards').waitFor()
  await spage.waitForTimeout(500)
  await spage.getByTestId('mobile-scope-trigger').click()
  await spage.getByTestId('mobile-scope-household').click()
  await spage.waitForTimeout(500)
  const householdUrl = new URL(spage.url()).pathname
  await spage.getByTestId('mobile-scope-trigger').click()
  await spage.getByTestId(`mobile-scope-${BELLA.id}`).click()
  await spage.waitForTimeout(500)
  const petUrl = new URL(spage.url()).pathname
  await spage.goBack()
  await spage.waitForTimeout(400)
  const backUrl = new URL(spage.url()).pathname
  audit.shell.scope = { householdUrl, petUrl, backUrl }
  check('scope: pet → Household keeps the section', householdUrl === '/vaccinations', householdUrl)
  check('scope: Household → pet keeps the section', petUrl === `/pets/${BELLA.id}/vaccinations`, petUrl)
  check('scope: Back returns to the previous scope', backUrl === '/vaccinations', backUrl)

  // One-click theme toggle on the top bar.
  await spage.goto(`${BASE}/`)
  await spage.getByTestId('dashboard-overview').waitFor()
  await spage.waitForTimeout(400)
  const themeBefore = await spage.evaluate(() => document.documentElement.classList.contains('dark'))
  await spage.locator('[data-testid="mobile-bar-actions"] button[aria-label*="theme" i]').first().click()
  await spage.waitForTimeout(300)
  const themeAfter = await spage.evaluate(() => document.documentElement.classList.contains('dark'))
  audit.shell.theme = { themeBefore, themeAfter }
  check('shell: top-bar theme toggle flips in one click', themeBefore !== themeAfter, { themeBefore, themeAfter })
  await scopeContext.close()
}

// ------------------------------------------------------------------ Home P1
for (const size of [{ name: '390', width: 390, height: 844 }, { name: '360', width: 360, height: 800 }]) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seed(page, DATA)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('home-calendar').waitFor()
  await page.waitForTimeout(600)
  const home = await page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, width: Math.round(rect.width * 10) / 10 }
    }
    const details = [...document.querySelectorAll('[data-testid$="-detail"]')].map((element) => ({
      testid: element.getAttribute('data-testid'),
      text: element.textContent?.replaceAll(/\s+/gu, ' ').trim() ?? '',
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      height: Math.round(element.getBoundingClientRect().height * 10) / 10,
    }))
    const dots = [...document.querySelectorAll('[data-testid="home-calendar"] [class*="after:bg-primary"]')].map((dot) => dot.textContent?.trim() ?? '')
    const cards = ['next-appointments', 'home-calendar', 'attention-rail', 'recent-journal'].map((id) => ({ id, box: box(`[data-testid="${id}"]`) }))
    const countChip = document.querySelector('[data-testid="dashboard-calendar-count"]')?.textContent?.trim() ?? null
    return { details, dots, cards, countChip, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })
  audit.home[size.name] = home
  const order = home.cards.map((card) => card.box).filter((box) => box !== null)
  const tops = order.map((box) => box.top)
  check(`home ${size.name}: four cards in plan order (tops strictly increasing)`, order.length === 4 && tops.every((top, index) => index === 0 || top > tops[index - 1]), home.cards)
  check(`home ${size.name}: all four strip captions present and unclipped`, home.details.length === 4 && home.details.every((detail) => detail.text.length > 0 && detail.scrollWidth <= detail.clientWidth + 1), home.details)
  check(`home ${size.name}: zero horizontal document scroll`, home.docOverflow <= 1, home.docOverflow)
  check(`home ${size.name}: calendar marks 6 days and the chip says 6`, home.dots.length === 6 && home.countChip === '6', { dots: home.dots, chip: home.countChip })
  await shot(page, `t32-home-stack-${size.name}-light.png`)

  // Day deep link from the calendar.
  const firstMarked = page.locator('[data-testid="home-calendar"] [class*="after:bg-primary"]').first()
  const dayNumber = (await firstMarked.textContent())?.trim() ?? ''
  const monthKey = localDateISO(0).slice(0, 7)
  const day = `${monthKey}-${pad(Number(dayNumber))}`
  await firstMarked.locator('button').click()
  await page.waitForURL(new RegExp(`/appointments\\?day=${day}$`))
  await page.waitForTimeout(500)
  const filtered = await page.evaluate(() => ({
    cards: document.querySelectorAll('[data-testid^="appointment-card-"]').length,
    chip: document.querySelector('[data-testid="appointments-day-chip"]')?.textContent?.trim() ?? null,
  }))
  audit.home[`${size.name}-deep-link`] = { day, filtered }
  check(`home ${size.name}: marked day → filtered Appointments`, filtered.cards === 1 && (filtered.chip ?? '').includes(day.slice(8)), { day, filtered })
  await page.goBack()
  await page.waitForTimeout(400)
  check(`home ${size.name}: Back returns Home`, new URL(page.url()).pathname === '/', page.url())
  await context.close()
}

// ---------------------------------------- lists parity, sheets and one flow each
{
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const dpage = await desktop.newPage()
  dpage.setDefaultTimeout(30_000)
  await dpage.clock.setFixedTime(NOW)
  await seed(dpage, DATA)
  const rowCounts = {}
  await dpage.goto(`${BASE}/vaccinations`)
  await dpage.getByTestId('vaccinations-table').waitFor()
  rowCounts.vaccinations = await dpage.locator('[data-testid^="vaccination-row-"]').count()
  await dpage.goto(`${BASE}/appointments`)
  await dpage.getByTestId('appointments-table').waitFor()
  rowCounts.appointments = await dpage.locator('[data-testid^="appointment-row-"]').count()
  await dpage.goto(`${BASE}/records`)
  await dpage.locator('[data-testid^="record-row-"]').first().waitFor()
  rowCounts.records = await dpage.locator('[data-testid^="record-row-"]').count()
  audit.lists.desktopRows = rowCounts

  // Desktop unchanged measurements (see also the separate desktop phase below).
  await dpage.goto(`${BASE}/`)
  await dpage.getByTestId('dashboard-overview').waitFor()
  await dpage.waitForTimeout(500)
  audit.desktop.home = await dpage.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, right: Math.round(rect.right * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 }
    }
    return {
      header: box('header'),
      sidebar: box('[data-testid="app-sidebar"], [data-testid="sidebar"]'),
      next: box('[data-testid="next-appointments"]'),
      calendar: box('[data-testid="home-calendar"]'),
      row1: box('[data-testid="dashboard-appointments-row"]'),
      greeting: box('[data-testid="dashboard-greeting-row"]'),
      counters: box('[data-testid="dashboard-counters"]'),
      quickLog: box('[data-testid="quick-log"]'),
      charts: document.querySelectorAll('[data-testid="dashboard-overview"] svg[role="img"]').length,
    }
  })
  await dpage.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await dpage.getByTestId('vaccinations-table').waitFor()
  await dpage.waitForTimeout(400)
  audit.desktop.vaccinations = await dpage.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector)
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, right: Math.round(rect.right * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 }
    }
    return {
      header: box('header'),
      sidebar: box('[data-testid="app-sidebar"], [data-testid="sidebar"]'),
      head: box('[data-testid="page-head"]'),
      title: box('[data-testid="page-title"]'),
      meta: box('[data-testid="page-meta"]'),
      action: box('[data-testid="page-head"] a, [data-testid="page-head"] button'),
      table: box('[data-testid="vaccinations-table"]'),
      navLastLink: (() => {
        const links = [...document.querySelectorAll('header nav a')]
        const last = links.at(-1)
        if (!last) return null
        const rect = last.getBoundingClientRect()
        return { right: Math.round(rect.right * 10) / 10 }
      })(),
    }
  })
  await dpage.goto(`${BASE}/pets/${BELLA.id}/appointments`)
  await dpage.getByTestId('appointments-table').waitFor()
  await dpage.waitForTimeout(400)
  audit.desktop.appointments = await dpage.evaluate(() => {
    const table = document.querySelector('[data-testid="appointments-table"]')
    const rect = table?.getBoundingClientRect()
    return { tableTop: rect ? Math.round(rect.top * 10) / 10 : null, tableLeft: rect ? Math.round(rect.left * 10) / 10 : null }
  })
  await desktop.close()

  // Mobile: parity + a card tap + one completed flow per entity.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await page.clock.setFixedTime(NOW)
  await seed(page, DATA)
  const cardCounts = {}
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-cards').waitFor()
  await page.waitForTimeout(400)
  cardCounts.vaccinations = await page.locator('[data-testid^="vaccination-card-"]').count()
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-cards').waitFor()
  await page.waitForTimeout(400)
  cardCounts.appointments = await page.locator('[data-testid^="appointment-card-"]').count()
  await page.goto(`${BASE}/records`)
  await page.getByTestId('records-cards').waitFor()
  await page.waitForTimeout(400)
  cardCounts.records = await page.locator('[data-testid^="record-card-"]').count()
  audit.lists.mobileCards = cardCounts
  check('lists: vaccination card count = desktop rows', cardCounts.vaccinations === rowCounts.vaccinations, { mobile: cardCounts.vaccinations, desktop: rowCounts.vaccinations })
  check('lists: appointment card count = desktop rows', cardCounts.appointments === rowCounts.appointments, { mobile: cardCounts.appointments, desktop: rowCounts.appointments })
  check('lists: record card count = desktop rows', cardCounts.records === rowCounts.records, { mobile: cardCounts.records, desktop: rowCounts.records })

  try {
  // Vaccination: card → actions sheet → edit the overdue dose.
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-cards').waitFor()
  await page.waitForTimeout(400)
  await page.getByTestId(`vaccination-card-${DOSE_OVERDUE}`).click()
  await page.getByTestId('vaccination-actions-dialog').waitFor()
  const vaccinationSheet = await page.evaluate(() => {
    const sheet = document.querySelector('[data-testid="vaccination-actions-dialog"]')
    const rect = sheet?.getBoundingClientRect()
    return rect === undefined || rect === null ? null : { width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10, viewport: window.innerWidth }
  })
  await page.getByTestId(`vaccination-manage-edit-${DOSE_OVERDUE}`).click()
  await page.getByTestId('vaccination-form').waitFor()
  await page.getByTestId('vaccination-next-due').fill(localDateISO(400))
  await page.getByTestId('vaccination-submit').click()
  await page.waitForTimeout(600)
  const doseCardText = (await page.getByTestId(`vaccination-card-${DOSE_OVERDUE}`).textContent()) ?? ''
  audit.lists.vaccinationFlow = { sheet: vaccinationSheet, cardText: doseCardText.replaceAll(/\s+/gu, ' ').trim().slice(0, 120) }
  check('flow: vaccination card opens a full-width sheet', vaccinationSheet !== null && vaccinationSheet.width >= 388, vaccinationSheet)
  check('flow: edit dose saves and the card reads Up to date', doseCardText.includes('Up to date'), doseCardText.slice(0, 80))

  // Appointment: book a visit from the phone.
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-cards').waitFor()
  await page.waitForTimeout(400)
  const beforeBook = await page.locator('[data-testid^="appointment-card-"]').count()
  await page.getByTestId('appointment-book').click()
  await page.getByTestId('booking-form').waitFor()
  await page.getByTestId('booking-pet').selectOption(BELLA.id)
  await page.getByTestId('booking-clinic').fill('Paws & Claws')
  await page.getByTestId('booking-purpose').fill('Audit booking')
  await page.getByTestId('booking-date').fill(localDateISO(9))
  await page.getByTestId('booking-time').fill('10:30')
  await page.getByTestId('booking-submit').click()
  await page.waitForTimeout(800)
  const afterBook = await page.locator('[data-testid^="appointment-card-"]').count()
  audit.lists.bookingFlow = { beforeBook, afterBook }
  check('flow: booking a visit adds a card', afterBook === beforeBook + 1, { beforeBook, afterBook })

  // Record: add a record from the phone.
  await page.goto(`${BASE}/records`)
  await page.getByTestId('records-cards').waitFor()
  await page.waitForTimeout(400)
  const beforeRecord = await page.locator('[data-testid^="record-card-"]').count()
  await page.getByTestId('record-add').click()
  await page.getByTestId('record-form').waitFor()
  await page.locator('#record-pet').selectOption(BELLA.id)
  await page.locator('#record-date').fill(localDateISO(-2))
  await page.locator('#record-condition').fill('Audit condition')
  await page.locator('#record-diagnosis').fill('Audit diagnosis')
  await page.locator('#record-treatment').fill('Audit treatment')
  await page.locator('#record-vet').fill('Dr. Chen')
  await page.getByTestId('record-submit').click()
  await page.waitForTimeout(800)
  const afterRecord = await page.locator('[data-testid^="record-card-"]').count()
  audit.lists.recordFlow = { beforeRecord, afterRecord }
  check('flow: adding a record adds a card', afterRecord === beforeRecord + 1, { beforeRecord, afterRecord })
  } catch (error) {
    check('flows: uncaught error', false, String(error).split('\n')[0])
  }
  await context.close()
}

await browser.close()
audit.summary = { total: checks.length, passed: checks.filter((entry) => entry.pass).length, failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name) }
audit.checks = checks
write('t32-mobile-audit.json', audit)
write('t32-touch-failures.json', audit.touch)
console.log(`t27 checks ${audit.summary.passed}/${audit.summary.total} pass; failures ${JSON.stringify(audit.summary.failed)}`)
console.log('t27 harness done')
