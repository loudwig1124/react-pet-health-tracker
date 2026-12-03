// t14 · independent verification of the three owner-reported fixes:
//   1. theme toggle — one click always changes the appearance (t12);
//   2. scope-adaptive band badges (t13 + plan 10);
//   3. Appointments calendar view without the "All visits in this segment" heading (t15).
// Plus the band's collateral: nav positions allowing for the badge width, the
// breadcrumb and right cluster otherwise unmoved.
//
// Runs against a FRESH production build served by `vite preview`. Read-only.
//
//   pnpm preview --port 4521 --strictPort
//   PLAYWRIGHT_BROWSERS_PATH=0 node docs/build/evidence/t14-verify.mjs
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4521'
const EVIDENCE = 'docs/build/evidence'
const SHOTS = 'docs/build/shots'
fs.mkdirSync(EVIDENCE, { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })
const write = (file, payload) =>
  fs.writeFileSync(path.join(EVIDENCE, file), `${JSON.stringify(payload, null, 2)}\n`)

const THEME_KEY = 'pet-health.theme.v1'
const DARK_BG = 'rgb(20, 23, 26)' // --paper dark (#14171a)
const LIGHT_BG = 'rgb(250, 248, 245)' // --paper light (#faf8f5)

const localDateISO = (offsetDays = 0, from = new Date()) => {
  const date = new Date(from)
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const minutesFromNow = (offset) => {
  const date = new Date()
  date.setSeconds(0, 0)
  date.setMinutes(date.getMinutes() + offset)
  return date
}

const BELLA = { id: 'e2e-badge-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'e2e-badge-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const COCO = { id: 'e2e-badge-coco', name: 'Coco', species: 'Dog', weightKg: 8.1 }

const BADGE_VISITS = [
  {
    id: 'badge-bella-soon',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(120).toISOString(),
    purpose: 'Bella annual wellness',
  },
  {
    id: 'badge-miso-later',
    petId: MISO.id,
    scheduledAt: minutesFromNow(60 * 24).toISOString(),
    purpose: 'Miso check-up',
  },
  {
    id: 'badge-bella-past-scheduled',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(-60 * 24).toISOString(),
    purpose: 'Bella past scheduled',
  },
  {
    id: 'badge-bella-completed',
    petId: BELLA.id,
    scheduledAt: minutesFromNow(-60 * 48).toISOString(),
    status: 'completed',
    purpose: 'Bella completed',
  },
  {
    id: 'badge-miso-cancelled',
    petId: MISO.id,
    scheduledAt: minutesFromNow(60 * 48).toISOString(),
    status: 'cancelled',
    purpose: 'Miso cancelled',
  },
]
const BADGE_DOSES = [
  {
    id: 'badge-dose-rabies',
    petId: BELLA.id,
    vaccineName: 'Rabies',
    vaccineTypeId: 'vaccine-rabies',
    vaccinationDate: localDateISO(-400),
    nextDueDate: localDateISO(-35),
  },
  {
    id: 'badge-dose-felv',
    petId: MISO.id,
    vaccineName: 'FeLV',
    vaccineTypeId: 'vaccine-felv',
    vaccinationDate: localDateISO(-355),
    nextDueDate: localDateISO(10),
  },
]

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

async function seedHousehold(page, { pets, appointments = [], vaccinations = [] }) {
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
    pets.map((pet) => ({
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
  if (appointments.length > 0) {
    await writeStore(
      page,
      'appointment',
      appointments.map((visit) => ({
        id: visit.id,
        petId: visit.petId,
        clinicName: 'Paws & Claws Veterinary Clinic',
        purpose: visit.purpose,
        scheduledAt: visit.scheduledAt,
        status: visit.status ?? 'scheduled',
        completedAt: visit.status === 'completed' ? now : null,
        cancelReason: visit.status === 'cancelled' ? 'Cancelled in fixture' : null,
        createdAt: now,
        updatedAt: now,
      })),
    )
  }
  if (vaccinations.length > 0) {
    await writeStore(
      page,
      'vaccination',
      vaccinations.map((dose) => ({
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
  }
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

// One init script for the whole theme phase: records View-Transition calls and
// captures the document state at the first animation frame (the first paint
// opportunity), so a light flash on reload would be visible in the log.
const THEME_INIT = () => {
  window.__vtCalls = 0
  const original = document.startViewTransition?.bind(document)
  if (original) {
    document.startViewTransition = (update) => {
      window.__vtCalls += 1
      return original(update)
    }
  }
  window.__paintLog = []
  const record = (label) => {
    const root = document.documentElement
    window.__paintLog.push({
      label,
      className: root.className,
      dataTheme: root.getAttribute('data-theme'),
      preference: root.getAttribute('data-theme-preference'),
      bodyBg: getComputedStyle(document.body).backgroundColor,
    })
  }
  requestAnimationFrame(() => record('first-rAF'))
  document.addEventListener('DOMContentLoaded', () => record('DOMContentLoaded'), { once: true })
}

async function themeState(page) {
  return page.evaluate((key) => {
    const root = document.documentElement
    const toggle = document.querySelector('[data-testid="header-theme-toggle"]')
    const style = getComputedStyle(document.body)
    return {
      darkClass: root.classList.contains('dark'),
      dataTheme: root.getAttribute('data-theme'),
      preference: root.getAttribute('data-theme-preference'),
      colorScheme: getComputedStyle(root).colorScheme,
      bodyBackground: style.backgroundColor,
      bodyColor: style.color,
      stored: window.localStorage.getItem(key),
      toggle: {
        ariaLabel: toggle?.getAttribute('aria-label'),
        title: toggle?.getAttribute('title'),
        ariaDescription: toggle?.getAttribute('aria-description'),
      },
      vtCalls: window.__vtCalls,
      paintLog: window.__paintLog,
      inlinePrePaintScript: (() => {
        const scripts = [...document.head.querySelectorAll('script:not([src])')]
        return scripts.some((script) => (script.textContent ?? '').includes('pet-health.theme.v1'))
      })(),
    }
  }, THEME_KEY)
}

async function openWith(page, colorScheme, preference) {
  await page.emulateMedia({ colorScheme })
  await page.evaluate(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: THEME_KEY, value: preference },
  )
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.getByTestId('header-theme-toggle').waitFor()
  await page.waitForTimeout(250)
}

async function settle(page, ms = 650) {
  await page.waitForTimeout(ms)
}

const checks = []
const check = (name, pass, detail) => {
  checks.push({ name, pass, detail })
  if (!pass) console.log(`FAIL ${name}: ${JSON.stringify(detail)}`)
}
const shot = (page, file) =>
  page.screenshot({ path: path.join(SHOTS, file), animations: 'disabled' })

const browser = await chromium.launch()

// ------------------------------------------------------ 1 · theme toggle ----
const themeFrames = {}
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  const consoleErrors = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => consoleErrors.push(String(error)))
  await page.addInitScript(THEME_INIT)
  await seedHousehold(page, { pets: [BELLA] })
  await page.goto(`${BASE}/profile`)
  await page.getByTestId('page-toolbar').waitFor()

  // (a) dark → light in ONE click.
  await openWith(page, 'dark', 'dark')
  const darkInitial = await themeState(page)
  check('dark start: dark class + dark canvas', darkInitial.darkClass && darkInitial.bodyBackground === DARK_BG, darkInitial)
  check('dark start: explicit dark preference stored', darkInitial.preference === 'dark' && darkInitial.stored === 'dark', darkInitial)
  check('dark start: accessible name states the next action', darkInitial.toggle.ariaLabel === 'Switch to light theme' && darkInitial.toggle.title === 'Switch to light theme' && /^Switch to light theme/.test(darkInitial.toggle.ariaDescription ?? ''), darkInitial.toggle)
  check('pre-paint inline script present in the served HTML', darkInitial.inlinePrePaintScript === true, darkInitial.inlinePrePaintScript)
  await shot(page, 't14-theme-dark-before.png')

  await page.getByTestId('header-theme-toggle').click()
  await settle(page)
  const afterDarkClick = await themeState(page)
  check('dark → light in one click (class)', afterDarkClick.darkClass === false && afterDarkClick.dataTheme === 'light', afterDarkClick)
  check('dark → light: canvas repainted light', afterDarkClick.bodyBackground === LIGHT_BG, afterDarkClick.bodyBackground)
  check('dark → light: exactly one view transition call', afterDarkClick.vtCalls === 1, afterDarkClick.vtCalls)
  check('dark → light: explicit light preference stored', afterDarkClick.preference === 'light' && afterDarkClick.stored === 'light', afterDarkClick)
  check('light state: accessible name states the next action', afterDarkClick.toggle.ariaLabel === 'Switch to dark theme' && afterDarkClick.toggle.title === 'Switch to dark theme', afterDarkClick.toggle)
  await shot(page, 't14-theme-light-after.png')
  themeFrames.darkToLight = { before: darkInitial, after: afterDarkClick }

  // (b) second click from that light state → dark again.
  await page.getByTestId('header-theme-toggle').click()
  await settle(page)
  const afterLightClick = await themeState(page)
  check('light → dark in one click (class)', afterLightClick.darkClass === true && afterLightClick.dataTheme === 'dark', afterLightClick)
  check('light → dark: canvas repainted dark', afterLightClick.bodyBackground === DARK_BG, afterLightClick.bodyBackground)
  check('light → dark: two total view transition calls', afterLightClick.vtCalls === 2, afterLightClick.vtCalls)
  check('light → dark: explicit dark preference stored', afterLightClick.preference === 'dark' && afterLightClick.stored === 'dark', afterLightClick)
  await shot(page, 't14-theme-dark-after-two-clicks.png')

  // (c) reload with an explicit preference: first frame must already be dark.
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.waitForTimeout(350)
  const afterReload = await themeState(page)
  const firstFrame = afterReload.paintLog.find((entry) => entry.label === 'first-rAF') ?? null
  check('reload: theme correct after load', afterReload.darkClass && afterReload.bodyBackground === DARK_BG, afterReload)
  check('reload: first animation frame is already dark (no light flash)', firstFrame !== null && /(^| )dark( |$)/.test(firstFrame.className) && firstFrame.bodyBg === DARK_BG, firstFrame)
  check('reload: explicit preference persisted', afterReload.preference === 'dark' && afterReload.stored === 'dark', afterReload)
  themeFrames.reload = afterReload

  // (d) light → dark from a light start.
  await openWith(page, 'light', 'light')
  const lightInitial = await themeState(page)
  check('light start: light canvas + next-action name', !lightInitial.darkClass && lightInitial.bodyBackground === LIGHT_BG && lightInitial.toggle.ariaLabel === 'Switch to dark theme', lightInitial)
  await shot(page, 't14-theme-light-before.png')
  await page.getByTestId('header-theme-toggle').click()
  await settle(page)
  const lightToDark = await themeState(page)
  check('light → dark: canvas repainted dark', lightToDark.darkClass && lightToDark.bodyBackground === DARK_BG && lightToDark.stored === 'dark', lightToDark)
  await shot(page, 't14-theme-dark-after.png')
  themeFrames.lightToDark = { before: lightInitial, after: lightToDark }

  // (e) stored explicit preference persists over a reload.
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.waitForTimeout(350)
  const persisted = await themeState(page)
  check('stored explicit preference persists after reload', persisted.darkClass && persisted.preference === 'dark', persisted)

  // (f) reduced motion: one click, no View Transition.
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.evaluate(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: THEME_KEY, value: 'dark' },
  )
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
  await page.waitForTimeout(250)
  await page.getByTestId('header-theme-toggle').click()
  await settle(page, 300)
  const reduced = await themeState(page)
  check('reduced motion: one click flips dark → light', !reduced.darkClass && reduced.bodyBackground === LIGHT_BG, reduced)
  check('reduced motion: no View Transition call', reduced.vtCalls === 0, reduced.vtCalls)
  themeFrames.reducedMotion = reduced

  // (g) no startViewTransition fallback.
  const noVtPage = await context.newPage()
  noVtPage.setDefaultTimeout(30_000)
  const noVtErrors = []
  noVtPage.on('console', (message) => {
    if (message.type() === 'error') noVtErrors.push(message.text())
  })
  noVtPage.on('pageerror', (error) => noVtErrors.push(String(error)))
  await noVtPage.addInitScript(() => {
    Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true })
  })
  await noVtPage.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
  await noVtPage.goto(`${BASE}/profile`)
  await noVtPage.getByTestId('app-shell').waitFor()
  await noVtPage.evaluate(
    ({ key, value }) => window.localStorage.setItem(key, value),
    { key: THEME_KEY, value: 'dark' },
  )
  await noVtPage.reload()
  await noVtPage.getByTestId('app-shell').waitFor()
  await noVtPage.waitForTimeout(250)
  const noVtBefore = await noVtPage.evaluate(
    () => typeof document.startViewTransition,
  )
  await noVtPage.getByTestId('header-theme-toggle').click()
  await noVtPage.waitForTimeout(300)
  const noVtAfter = await noVtPage.evaluate(() => ({
    darkClass: document.documentElement.classList.contains('dark'),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    preference: document.documentElement.getAttribute('data-theme-preference'),
  }))
  check('no startViewTransition: fallback flips dark → light', noVtBefore === 'undefined' && !noVtAfter.darkClass && noVtAfter.bodyBg === LIGHT_BG, { noVtBefore, noVtAfter })
  check('no startViewTransition: no console/page errors', noVtErrors.length === 0, noVtErrors)
  themeFrames.noViewTransition = { before: { startViewTransition: noVtBefore }, after: noVtAfter }
  await noVtPage.close()

  check('theme flow: no console/page errors', consoleErrors.length === 0, consoleErrors)
  await context.close()
}
write('t14-theme.json', { task: 't14-verify-theme', capturedAt: new Date().toISOString(), frames: themeFrames, checks })

// ------------------------------------------------------------ 2 · badges ----
const badgeFrames = {}
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedHousehold(page, { pets: [BELLA, MISO, COCO], appointments: BADGE_VISITS, vaccinations: BADGE_DOSES })

  const readBadges = () =>
    page.evaluate(() => {
      const read = (id) => {
        const element = document.querySelector(`[data-testid="${id}"]`)
        if (element === null) return null
        const rect = element.getBoundingClientRect()
        return {
          count: element.getAttribute('data-count'),
          title: element.getAttribute('title'),
          ariaLabel: element.getAttribute('aria-label'),
          text: element.textContent,
          box: { left: Math.round(rect.left * 10) / 10, top: Math.round(rect.top * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 },
        }
      }
      return {
        appointments: read('nav-badge-appointments'),
        vaccinations: read('nav-badge-vaccinations'),
        appointmentRows: document.querySelectorAll('[data-testid^="appointment-row-"]').length,
        vaccinationAttentionRows: [...document.querySelectorAll('[data-testid^="vaccination-row-"]')].filter((row) => /Overdue|Due soon/.test(row.textContent ?? '')).length,
        pathname: window.location.pathname,
        pageMeta: document.querySelector('[data-testid="page-meta"]')?.textContent?.trim() ?? null,
      }
    })

  const walk = []
  // Household: both badges count every pet and match the pages below.
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  await page.waitForTimeout(500)
  const householdAppointments = await readBadges()
  walk.push({ scope: 'household', page: '/appointments', ...householdAppointments })
  check('household /appointments: badge = Upcoming list length', householdAppointments.appointments?.count === '2' && householdAppointments.appointmentRows === 2, householdAppointments)
  check('household /appointments: tooltip names the scope', householdAppointments.appointments?.title === 'Household · 2 scheduled visits', householdAppointments.appointments)
  await page.getByTestId('app-header').screenshot({ path: path.join(SHOTS, 't14-band-1440-both-badges.png'), animations: 'disabled' })

  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  await page.waitForTimeout(500)
  const householdVacc = await readBadges()
  walk.push({ scope: 'household', page: '/vaccinations', ...householdVacc })
  check('household /vaccinations: badge = overdue + due-soon rows', householdVacc.vaccinations?.count === '2' && householdVacc.vaccinationAttentionRows === 2, householdVacc)
  check('household /vaccinations: tooltip split names the scope', householdVacc.vaccinations?.title === 'Household · 1 overdue · 1 due soon', householdVacc.vaccinations)

  // Pet scope: only that pet's numbers, matching the scoped page.
  await page.goto(`${BASE}/pets/${BELLA.id}/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  await page.waitForTimeout(500)
  const bellaAppointments = await readBadges()
  walk.push({ scope: 'pet', pet: 'Bella', page: `/pets/${BELLA.id}/appointments`, ...bellaAppointments })
  check('Bella /appointments: badge = scoped Upcoming rows', bellaAppointments.appointments?.count === '1' && bellaAppointments.appointmentRows === 1, bellaAppointments)
  check('Bella /appointments: appointments tooltip names the pet', bellaAppointments.appointments?.title === 'Bella · 1 scheduled visit', bellaAppointments.appointments)
  check('Bella /appointments: vaccinations badge is scoped', bellaAppointments.vaccinations?.count === '1' && bellaAppointments.vaccinations?.title === 'Bella · 1 overdue · 0 due soon', bellaAppointments.vaccinations)
  await page.getByTestId('app-header').screenshot({ path: path.join(SHOTS, 't14-band-1440-both-badges-pet.png'), animations: 'disabled' })

  await page.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  await page.waitForTimeout(500)
  const bellaVacc = await readBadges()
  walk.push({ scope: 'pet', pet: 'Bella', page: `/pets/${BELLA.id}/vaccinations`, ...bellaVacc })
  check('Bella /vaccinations: badge = scoped attention rows', bellaVacc.vaccinations?.count === '1' && bellaVacc.vaccinationAttentionRows === 1, bellaVacc)

  await page.goto(`${BASE}/pets/${MISO.id}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  await page.waitForTimeout(500)
  const miso = await readBadges()
  walk.push({ scope: 'pet', pet: 'Miso', page: `/pets/${MISO.id}/vaccinations`, ...miso })
  check('Miso: scoped badges + copy', miso.appointments?.count === '1' && miso.vaccinations?.count === '1' && miso.vaccinations?.title === 'Miso · 0 overdue · 1 due soon', miso)

  await page.goto(`${BASE}/pets/${COCO.id}`)
  await page.getByTestId('pet-detail').waitFor()
  await page.waitForTimeout(500)
  const coco = await readBadges()
  walk.push({ scope: 'pet', pet: 'Coco', page: `/pets/${COCO.id}`, ...coco })
  check('Coco: zero hides both badges', coco.appointments === null && coco.vaccinations === null, coco)

  // Back to the household: the numbers widen again (scope walk closes).
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(500)
  const householdBack = await readBadges()
  walk.push({ scope: 'household', page: '/', ...householdBack })
  check('household → pet → household restores both counts', householdBack.appointments?.count === '2' && householdBack.vaccinations?.count === '2', householdBack)

  // Zero hides + a booking lights the badge without a reload.
  const zeroContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const zeroPage = await zeroContext.newPage()
  zeroPage.setDefaultTimeout(30_000)
  await seedHousehold(zeroPage, { pets: [BELLA] })
  await zeroPage.goto(`${BASE}/appointments`)
  await zeroPage.getByTestId('appointments-table').waitFor()
  await zeroPage.waitForTimeout(500)
  const beforeBooking = await zeroPage.evaluate(() => ({
    badge: document.querySelector('[data-testid="nav-badge-appointments"]') === null ? null : document.querySelector('[data-testid="nav-badge-appointments"]').getAttribute('data-count'),
    pathname: window.location.pathname,
  }))
  check('zero upcoming visits hides the appointments badge', beforeBooking.badge === null, beforeBooking)
  await zeroPage.evaluate(() => {
    window.__noReload = 'kept'
  })
  await zeroPage.getByTestId('appointment-book').click()
  await zeroPage.getByTestId('booking-form').waitFor()
  await zeroPage.getByTestId('booking-pet').selectOption(BELLA.id)
  await zeroPage.getByTestId('booking-clinic').fill('Paws & Claws')
  await zeroPage.getByTestId('booking-purpose').fill('Badge booking')
  await zeroPage.getByTestId('booking-date').fill(localDateISO(3))
  await zeroPage.getByTestId('booking-time').fill('10:30')
  await zeroPage.getByTestId('booking-submit').click()
  await zeroPage.getByTestId('booking-form').waitFor({ state: 'detached' })
  await zeroPage.waitForTimeout(400)
  const afterBooking = await zeroPage.evaluate(() => ({
    count: document.querySelector('[data-testid="nav-badge-appointments"]')?.getAttribute('data-count') ?? null,
    title: document.querySelector('[data-testid="nav-badge-appointments"]')?.getAttribute('title') ?? null,
    pathname: window.location.pathname,
    noReloadMarker: window.__noReload ?? null,
  }))
  check('booking increments the badge without a reload', afterBooking.count === '1' && afterBooking.title === 'Household · 1 scheduled visit' && afterBooking.pathname === '/appointments' && afterBooking.noReloadMarker === 'kept', afterBooking)
  await zeroContext.close()

  badgeFrames.walk = walk
  badgeFrames.booking = { beforeBooking, afterBooking }
  await context.close()
}
write('t14-badges.json', { task: 't14-verify-badges', capturedAt: new Date().toISOString(), frames: badgeFrames, checks })

// ---------------------------------------- 3 · Appointments calendar view ----
const calendarFrames = {}
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedDemo(page)

  const measureCalendar = () =>
    page.evaluate(() => {
      const box = (selector) => {
        const element = document.querySelector(selector)
        if (element === null) return null
        const rect = element.getBoundingClientRect()
        return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, right: Math.round(rect.right * 10) / 10, height: Math.round(rect.height * 10) / 10 }
      }
      const table = document.querySelector('[data-testid="appointments-table"]')
      const tableCard = table?.closest('div.rounded-xl') ?? table
      const calendar = document.querySelector('[data-testid="appointments-calendar"]')
      const calendarBox = calendar?.getBoundingClientRect() ?? null
      const tableBox = tableCard?.getBoundingClientRect() ?? null
      return {
        calendar: box('[data-testid="appointments-calendar"]'),
        tableCard: tableCard === null ? null : (() => {
          const rect = tableCard.getBoundingClientRect()
          return { top: Math.round(rect.top * 10) / 10, bottom: Math.round(rect.bottom * 10) / 10, left: Math.round(rect.left * 10) / 10, right: Math.round(rect.right * 10) / 10, height: Math.round(rect.height * 10) / 10 }
        })(),
        topDelta: calendarBox === null || tableBox === null ? null : Math.round((tableBox.top - calendarBox.top) * 10) / 10,
        stackedGap: calendarBox === null || tableBox === null ? null : Math.round((tableBox.top - calendarBox.bottom) * 10) / 10,
        headingPresent: (document.body.textContent ?? '').includes('All visits in this segment'),
        tableAriaLabel: table?.getAttribute('aria-label') ?? null,
        tabsTop: box('[data-testid="appointments-status-upcoming"]')?.top ?? null,
        pageMeta: document.querySelector('[data-testid="page-meta"]')?.textContent?.trim() ?? null,
        dayChip: box('[data-testid="appointments-day-chip"]'),
        filteredRows: document.querySelectorAll('[data-testid^="appointment-row-"]').length,
        calendarText: document.querySelector('[data-testid="appointments-calendar"]')?.textContent?.includes('Showing') ?? false,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })

  // Default table view: no segment heading, tabs unchanged.
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  await page.waitForTimeout(350)
  const tableDefault = await measureCalendar()
  check('default table view: no segment heading', tableDefault.headingPresent === false, tableDefault)
  check('default table view: tabs still at 180', tableDefault.tabsTop === 180, tableDefault.tabsTop)

  // 1440: calendar and table cards share a top edge.
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(350)
  const wide = await measureCalendar()
  calendarFrames.at1440 = wide
  check('1440 calendar: no segment heading', wide.headingPresent === false, wide)
  check('1440 calendar: table top = calendar top (≤1 px)', Math.abs(wide.topDelta ?? 99) <= 1, wide.topDelta)
  check('1440 calendar: table keeps aria-label "Vet appointments"', wide.tableAriaLabel === 'Vet appointments', wide.tableAriaLabel)
  check('1440 calendar: tabs unchanged at 180', wide.tabsTop === 180, wide.tabsTop)
  check('1440 calendar: page meta still the demo counts', (wide.pageMeta ?? '').includes('24 visits · 6 upcoming'), wide.pageMeta)
  check('1440 calendar: no document overflow', wide.documentOverflow <= 1, wide.documentOverflow)
  await page.screenshot({ path: path.join(SHOTS, 't14-calendar-1440.png'), animations: 'disabled' })

  // 1280: still side-by-side.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForTimeout(350)
  const at1280 = await measureCalendar()
  calendarFrames.at1280 = at1280
  check('1280 calendar: table top = calendar top (≤1 px)', Math.abs(at1280.topDelta ?? 99) <= 1, at1280.topDelta)
  check('1280 calendar: no segment heading', at1280.headingPresent === false, at1280)
  await page.screenshot({ path: path.join(SHOTS, 't14-calendar-1280.png'), animations: 'disabled' })

  // 1024: stacked; the heading block is gone, so the gap is the 16 px grid gap.
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.waitForTimeout(350)
  const at1024 = await measureCalendar()
  calendarFrames.at1024 = at1024
  check('1024 calendar: stacked gap = 16 px', Math.abs((at1024.stackedGap ?? -99) - 16) <= 1, at1024.stackedGap)
  check('1024 calendar: no segment heading', at1024.headingPresent === false, at1024)
  check('1024 calendar: calendar on the 272 gutter', at1024.calendar?.left === 272, at1024.calendar?.left)
  check('1024 calendar: no document overflow', at1024.documentOverflow <= 1, at1024.documentOverflow)
  await page.screenshot({ path: path.join(SHOTS, 't14-calendar-1024.png'), animations: 'disabled' })

  // Day selection: the context survives in the chip and footer; alignment holds.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  const target = localDateISO(2)
  if (target.slice(0, 7) !== localDateISO(0).slice(0, 7)) {
    await page.getByRole('button', { name: 'Go to the Next Month' }).click()
  }
  const targetDay = Number(target.slice(8, 10))
  await page
    .locator('[data-testid="appointments-calendar"] button')
    .filter({ hasText: new RegExp(`^${targetDay}$`, 'u') })
    .first()
    .click()
  await page.waitForURL(new RegExp(`day=${target}`))
  await page.waitForTimeout(300)
  const daySelected = await measureCalendar()
  calendarFrames.daySelected = daySelected
  check('day selected: day chip visible', daySelected.dayChip !== null, daySelected.dayChip)
  check('day selected: calendar footer names the day', daySelected.calendarText === true, daySelected.calendarText)
  check('day selected: filtered table has one row', daySelected.filteredRows === 1, daySelected.filteredRows)
  check('day selected: table still aligned with the calendar', Math.abs(daySelected.topDelta ?? 99) <= 1, daySelected.topDelta)
  check('day selected: table aria-label kept', daySelected.tableAriaLabel === 'Vet appointments', daySelected.tableAriaLabel)
  await page.screenshot({ path: path.join(SHOTS, 't14-calendar-day-1440.png'), animations: 'disabled' })
  await page.getByTestId('appointments-day-chip').click()
  await page.waitForTimeout(300)
  await context.close()
}
write('t14-calendar.json', { task: 't14-verify-calendar', capturedAt: new Date().toISOString(), frames: calendarFrames, checks })

// ----------------------------------------------- 4 · band collateral ------
const bandFrames = {}
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  await seedHousehold(page, { pets: [BELLA, MISO], appointments: BADGE_VISITS, vaccinations: BADGE_DOSES })
  await page.goto(`${BASE}/pets/${BELLA.id}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  await page.waitForTimeout(350)
  const band = await page.evaluate(() => {
    const box = (element) => {
      if (element === null) return null
      const rect = element.getBoundingClientRect()
      return { left: Math.round(rect.left * 100) / 100, top: Math.round(rect.top * 100) / 100, right: Math.round(rect.right * 100) / 100, bottom: Math.round(rect.bottom * 100) / 100, width: Math.round(rect.width * 100) / 100, height: Math.round(rect.height * 100) / 100 }
    }
    const q = (selector) => document.querySelector(selector)
    const nav = q('[data-testid="topnav"]')
    const links = [...(nav?.querySelectorAll('a') ?? [])].map((link) => ({
      testId: link.getAttribute('data-testid'),
      label: (link.querySelector('span.truncate')?.textContent ?? '').trim(),
      href: link.getAttribute('href'),
      current: link.getAttribute('aria-current'),
      box: box(link),
    }))
    const overline = q('[data-testid="page-section"]')
    const household = overline?.querySelector('a') ?? null
    const appointmentsLink = nav?.querySelector('[data-testid="topnav-appointments"]') ?? null
    const badgeWrapper = appointmentsLink?.querySelector('[data-testid="nav-badge-appointments"]')?.parentElement ?? null
    const linkStyle = appointmentsLink === null ? null : getComputedStyle(appointmentsLink)
    const wrapperStyle = badgeWrapper === null ? null : getComputedStyle(badgeWrapper)
    return {
      header: box(q('[data-testid="app-header"]')),
      nav: { box: box(nav), clientWidth: nav?.clientWidth ?? null, scrollWidth: nav?.scrollWidth ?? null },
      links,
      firstLinkLeft: links[0]?.box.left ?? null,
      lastLinkRight: links[links.length - 1]?.box.right ?? null,
      actionsLeft: box(q('[data-testid="band-actions"]'))?.left ?? null,
      theme: box(q('[data-testid="header-theme-toggle"]')),
      avatar: box(q('[data-testid="header-profile"]')),
      overline: {
        text: (overline?.textContent ?? '').replaceAll(/\s+/gu, ''),
        householdHref: household?.getAttribute('href') ?? null,
        householdFontSize: household === null ? null : getComputedStyle(household).fontSize,
      },
      badges: [...document.querySelectorAll('[data-testid^="nav-badge-"]')].map((badge) => ({
        id: badge.getAttribute('data-testid'),
        count: badge.getAttribute('data-count'),
        box: box(badge),
      })),
      clipped: links.filter((link) => (link.box?.right ?? 0) > (nav?.getBoundingClientRect().right ?? 0) + 0.5).map((link) => link.testId),
      appointmentsBadgeGrowth: {
        wrapperWidth: badgeWrapper?.getBoundingClientRect().width ?? null,
        linkColumnGap: linkStyle?.columnGap ?? null,
        wrapperMarginLeft: wrapperStyle?.marginLeft ?? null,
        expectedGrowth:
          badgeWrapper === null
            ? null
            : (badgeWrapper.getBoundingClientRect().width ?? 0) +
              Number.parseFloat(linkStyle?.columnGap ?? '0') +
              Number.parseFloat(wrapperStyle?.marginLeft ?? '0'),
      },
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  bandFrames.petBella = band
  // t24 reference (pre-badge band, same pet-scope breadcrumb, one badge):
  // header 76, first link left 519.67, last link right 1042.6875, actions 1243.875.
  const reference = { headerHeight: 76, firstLinkLeft: 519.67, lastLinkRight: 1042.6875, actionsLeft: 1243.875 }
  const appointmentsBadge = band.badges.find((badge) => badge.id === 'nav-badge-appointments') ?? null
  const expectedLastLinkRight = reference.lastLinkRight + (appointmentsBadge?.box.width ?? 0)
  bandFrames.comparison = {
    reference,
    measured: {
      headerHeight: band.header?.height ?? null,
      firstLinkLeft: band.firstLinkLeft,
      lastLinkRight: band.lastLinkRight,
      actionsLeft: band.actionsLeft,
      appointmentsBadgeWidth: appointmentsBadge?.box.width ?? null,
      appointmentsBadgeGrowth: band.appointmentsBadgeGrowth,
      expectedLastLinkRight,
    },
    deltas: {
      headerHeight: (band.header?.height ?? 0) - reference.headerHeight,
      firstLinkLeft: (band.firstLinkLeft ?? 0) - reference.firstLinkLeft,
      lastLinkRight: (band.lastLinkRight ?? 0) - reference.lastLinkRight,
      lastLinkRightMinusBadge: (band.lastLinkRight ?? 0) - expectedLastLinkRight,
      actionsLeft: (band.actionsLeft ?? 0) - reference.actionsLeft,
    },
  }
  check('band: header stays 76 px', band.header?.height === 76, band.header?.height)
  check('band: first nav link unmoved (519.67)', Math.abs((band.firstLinkLeft ?? 0) - reference.firstLinkLeft) <= 0.5, band.firstLinkLeft)
  check('band: nav growth equals the added appointments badge width (wrapper/gap pre-existed)', Math.abs((band.lastLinkRight ?? 0) - expectedLastLinkRight) <= 0.5, { lastLinkRight: band.lastLinkRight, expectedLastLinkRight, badgeWidth: appointmentsBadge?.box.width })
  check('band: right cluster unmoved (1243.875)', Math.abs((band.actionsLeft ?? 0) - reference.actionsLeft) <= 0.5, band.actionsLeft)
  check('band: breadcrumb unchanged', band.overline.text === 'Household›Bella' && band.overline.householdHref === '/', band.overline)
  check('band: no clipped nav item', band.clipped.length === 0, band.clipped)
  check('band: no document overflow', band.documentOverflow <= 1, band.documentOverflow)
  await page.screenshot({ path: path.join(SHOTS, 't14-band-collateral-1440.png'), animations: 'disabled' })
  await context.close()
}
write('t14-band.json', { task: 't14-verify-band', capturedAt: new Date().toISOString(), frames: bandFrames, checks })

await browser.close()
const summary = {
  total: checks.length,
  passed: checks.filter((entry) => entry.pass).length,
  failed: checks.filter((entry) => !entry.pass).map((entry) => entry.name),
}
write('t14-summary.json', { task: 't14-verify', capturedAt: new Date().toISOString(), summary, checks })
console.log(`t14 checks ${summary.passed}/${summary.total} pass; failures ${JSON.stringify(summary.failed)}`)
console.log('t14 harness done')
