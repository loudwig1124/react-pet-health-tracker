// t32 supplementary evidence: the t31 repair claims (Pets cards, 44 px touch
// floors, 44 px calendar targets, desktop pinned sizes) and the F4 decision.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4661'
const out = { task: 't32-extra-probe', capturedAt: new Date().toISOString(), mobile: {}, desktop: {}, decision: {} }

const NOW = new Date(); NOW.setHours(9, 0, 0, 0)
const localDateISO = (offset = 0) => { const d = new Date(NOW); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
const BELLA = { id: 'audit-pet-bella', name: 'Bella', species: 'Dog', weightKg: 12.4 }
const MISO = { id: 'audit-pet-miso', name: 'Miso', species: 'Cat', weightKg: 4.2 }
const DATA = {
  pets: [BELLA, MISO],
  vaccinations: [
    { id: 'audit-dose-overdue', petId: BELLA.id, vaccineName: 'Rabies', vaccineTypeId: 'vaccine-rabies', vaccinationDate: localDateISO(-400), nextDueDate: localDateISO(-35) },
    { id: 'audit-dose-soon', petId: MISO.id, vaccineName: 'FeLV', vaccineTypeId: 'vaccine-felv', vaccinationDate: localDateISO(-355), nextDueDate: localDateISO(10) },
  ],
  appointments: [0,1,2,3,4,5].map((i) => ({ id: `audit-visit-${i}`, petId: i % 2 === 0 ? BELLA.id : MISO.id, scheduledAt: new Date(NOW.getTime() + (i+1)*864e5).toISOString(), clinicName: 'Paws & Claws', purpose: `Visit ${i+1}` })),
  journal: [0,1,2].map((i) => ({ id: `audit-journal-${i}`, petId: BELLA.id, kind: 'walk', occurredAt: new Date(NOW.getTime() - i*36e5).toISOString(), note: `Entry ${i}` })),
  records: [0,1].map((i) => ({ id: `audit-record-${i}`, petId: BELLA.id, recordedOn: localDateISO(-5 - i*10), condition: `Condition ${i+1}`, diagnosis: `Diagnosis ${i+1}`, treatment: null, medication: null, vetName: 'Dr. Chen' })),
}
async function writeStore(page, store, rows) {
  await page.evaluate(async ({ store, rows }) => {
    const request = indexedDB.open('pet-health')
    const connection = await new Promise((resolve, reject) => { request.onerror = () => reject(request.error); request.onsuccess = () => resolve(request.result) })
    try { await new Promise((resolve, reject) => { const tx = connection.transaction(store, 'readwrite'); tx.onerror = () => reject(tx.error); tx.oncomplete = () => resolve(); for (const row of rows) tx.objectStore(store).put(row) }) }
    finally { connection.close() }
  }, { store, rows })
}
async function seed(page) {
  const now = new Date().toISOString()
  await page.goto(`${BASE}/profile`)
  await page.locator('[data-testid="app-shell"], [data-testid="first-run"]').first().waitFor()
  await writeStore(page, 'owner', [{ id: 'owner', name: 'Alex Rivera', email: '', phone: '', address: '', createdAt: now, updatedAt: now }])
  await writeStore(page, 'pet', DATA.pets.map((p) => ({ id: p.id, ownerId: 'owner', name: p.name, species: p.species, breed: null, sex: 'unknown', dateOfBirth: '2022-04-12', weightKg: p.weightKg, microchip: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'vaccination', DATA.vaccinations.map((d) => ({ id: d.id, petId: d.petId, vaccineTypeId: d.vaccineTypeId, vaccineName: d.vaccineName, vaccinationDate: d.vaccinationDate, nextDueDate: d.nextDueDate, vetName: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'appointment', DATA.appointments.map((v) => ({ id: v.id, petId: v.petId, clinicName: v.clinicName, purpose: v.purpose, scheduledAt: v.scheduledAt, status: 'scheduled', completedAt: null, cancelReason: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'journal_entry', DATA.journal.map((e) => ({ id: e.id, petId: e.petId, kind: e.kind, occurredAt: e.occurredAt, note: e.note, durationMinutes: null, createdAt: now, updatedAt: now })))
  await writeStore(page, 'health_record', DATA.records.map((r) => ({ id: r.id, petId: r.petId, recordedOn: r.recordedOn, condition: r.condition, diagnosis: r.diagnosis, treatment: r.treatment, prescribedMedication: r.medication, vetName: r.vetName, createdAt: now })))
  await page.reload()
  await page.getByTestId('app-shell').waitFor()
}
const controlsIn = (page, selector) => page.evaluate((selector) => {
  const root = document.querySelector(selector)
  if (!root) return []
  return [...root.querySelectorAll('a,button,input,select,textarea,[role="button"],[role="tab"]')]
    .filter((el) => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
    .map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName.toLowerCase(), testid: el.getAttribute('data-testid') ?? null, label: (el.getAttribute('aria-label') ?? el.textContent ?? '').replaceAll(/\s+/gu,' ').trim().slice(0,36), width: Math.round(r.width*10)/10, height: Math.round(r.height*10)/10, left: Math.round(r.left*10)/10, right: Math.round(r.right*10)/10 } })
}, selector)

const browser = await chromium.launch()
for (const size of [{ name: '390', width: 390, height: 844 }, { name: '360', width: 360, height: 800 }]) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  await page.clock.setFixedTime(NOW)
  await seed(page)
  const mobile = {}
  // Pets cards
  await page.goto(`${BASE}/pets`)
  await page.getByTestId('pets-cards').waitFor()
  await page.waitForTimeout(500)
  mobile.pets = await page.evaluate((viewportWidth) => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left*10)/10, top: Math.round(r.top*10)/10, right: Math.round(r.right*10)/10, bottom: Math.round(r.bottom*10)/10, width: Math.round(r.width*10)/10, height: Math.round(r.height*10)/10 } }
    const cards = [...document.querySelectorAll('[data-testid^="pet-card-"]:not([data-testid^="pet-card-open-"])')]
    return {
      tables: document.querySelectorAll('table').length,
      cards: cards.length,
      cardBoxes: cards.map((card) => box(card)),
      edit: [...document.querySelectorAll('[data-testid^="pet-edit-"]')].map((el) => box(el)),
      del: [...document.querySelectorAll('[data-testid^="pet-delete-"]')].map((el) => box(el)),
      dueBadges: [...document.querySelectorAll('[data-testid^="pet-card-"]:not([data-testid^="pet-card-open-"])')].map((card) => card.textContent?.replaceAll(/\s+/gu, ' ').trim().slice(0, 60)),
      viewportWidth,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      paneOverflow: (() => { const pane = document.querySelector('[data-testid="app-scroll"]'); return pane ? pane.scrollWidth - pane.clientWidth : 0 })(),
      sort: (() => { const s = document.querySelector('[data-testid="pets-cards-sort"]'); const d = document.querySelector('[data-testid="pets-cards-sort-dir"]'); return { sort: box(s), dir: box(d) } })(),
    }
  }, size.width)
  // tap card → overview
  await page.getByTestId(`pet-card-open-${BELLA.id}`).click()
  await page.waitForTimeout(400)
  mobile.pets.openPath = new URL(page.url()).pathname
  await page.goto(`${BASE}/pets`)
  await page.getByTestId('pets-cards').waitFor()
  await page.getByTestId(`pet-edit-${MISO.id}`).click()
  await page.getByTestId('pet-form').waitFor()
  mobile.pets.editPrefill = await page.locator('#pet-name').inputValue()
  await page.keyboard.press('Escape')
  await page.getByTestId(`pet-delete-${MISO.id}`).click()
  await page.getByTestId('delete-pet-dialog').waitFor()
  mobile.pets.deleteDialog = true
  await page.keyboard.press('Escape')

  // Calendar target sizes (both surfaces)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.getByTestId('home-calendar').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  mobile.homeCalendar = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
    const day = [...(cal?.querySelectorAll('button') ?? [])].find((b) => /, 20\d\d/.test(b.getAttribute('aria-label') ?? ''))
    const next = [...(cal?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Go to the Next Month')
    const grid = cal?.querySelector('table')
      return { day: day ? r(day) : null, arrow: next ? r(next) : null, gridOverflow: grid ? grid.scrollWidth - grid.clientWidth : null, card: r(document.querySelector('[data-testid="home-calendar"]')) }
  })
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(400)
  mobile.appointmentsCalendar = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="appointments-calendar"]')
    const day = [...(cal?.querySelectorAll('button') ?? [])].find((b) => /, 20\d\d/.test(b.getAttribute('aria-label') ?? ''))
    const next = [...(cal?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Go to the Next Month')
    const grid = cal?.querySelector('table')
      return { day: day ? r(day) : null, arrow: next ? r(next) : null, gridOverflow: grid ? grid.scrollWidth - grid.clientWidth : null, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })

  // Sheets: every control ≥44 and full width
  mobile.sheets = {}
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-cards').waitFor()
  await page.waitForTimeout(300)
  await page.locator('[data-testid^="vaccination-card-"]').first().click()
  await page.getByTestId('vaccination-actions-dialog').waitFor()
  mobile.sheets.vaccinationActions = await controlsIn(page, '[data-testid="vaccination-actions-dialog"]')
  mobile.sheets.vaccinationActionsWidth = await page.evaluate(() => Math.round(document.querySelector('[data-testid="vaccination-actions-dialog"]').getBoundingClientRect().width * 10) / 10)
  await page.locator('[data-testid^="vaccination-manage-edit-"]').first().click()
  await page.getByTestId('vaccination-form').waitFor()
  mobile.sheets.vaccinationForm = await controlsIn(page, '[data-testid="vaccination-form"]')
  await page.keyboard.press('Escape')
  await page.goto(`${BASE}/records`)
  await page.getByTestId('records-cards').waitFor()
  await page.getByTestId('record-add').click()
  await page.getByTestId('record-form').waitFor()
  mobile.sheets.recordForm = await controlsIn(page, '[data-testid="record-form"]')
  await page.keyboard.press('Escape')
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-cards').waitFor()
  await page.getByTestId('appointment-book').click()
  await page.getByTestId('booking-form').waitFor()
  mobile.sheets.bookingForm = await controlsIn(page, '[data-testid="booking-form"]')
  await page.keyboard.press('Escape')

  // The documented Switch exception (t31 mobile-touch.spec.ts): measure the
  // track, its pseudo-element hit relief, the toggling label and the row.
  await page.goto(`${BASE}/profile`)
  await page.getByTestId('profile-page').waitFor()
  await page.waitForTimeout(400)
  mobile.profileSwitch = await page.evaluate(() => {
    const sw = document.querySelector('[data-testid="settings-sample-toggle"]')
    if (!sw) return null
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left*10)/10, top: Math.round(r.top*10)/10, right: Math.round(r.right*10)/10, bottom: Math.round(r.bottom*10)/10, width: Math.round(r.width*10)/10, height: Math.round(r.height*10)/10 } }
    const label = document.querySelector('label[for="sample-data"]')
    const row = sw.closest('div.flex.flex-wrap') ?? sw.parentElement
    const pseudo = getComputedStyle(sw, '::after')
    return {
      switch: rect(sw),
      role: sw.getAttribute('role'),
      label: rect(label),
      row: rect(row),
      pseudo: { width: pseudo.width, height: pseudo.height, top: pseudo.top, right: pseudo.right, bottom: pseudo.bottom, left: pseudo.left, position: pseudo.position },
    }
  })
  out.mobile[size.name] = mobile
  await context.close()
}

// Desktop pins: the mobile arms must never match at 1440.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  await page.clock.setFixedTime(NOW)
  await seed(page)
  await page.goto(`${BASE}/`)
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(500)
  out.desktop.homeCalendar = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
    const day = [...(cal?.querySelectorAll('button') ?? [])].find((b) => /, 20\d\d/.test(b.getAttribute('aria-label') ?? ''))
    const next = [...(cal?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Go to the Next Month')
    const rr = (el) => { const b = el.getBoundingClientRect(); return { width: Math.round(b.width*10)/10, height: Math.round(b.height*10)/10 } }
    return { day: day ? rr(day) : null, arrow: next ? rr(next) : null, card: rr(document.querySelector('[data-testid="home-calendar"]')), padding: getComputedStyle(cal).padding }
  })
  await page.goto(`${BASE}/appointments?view=calendar`)
  await page.getByTestId('appointments-calendar').waitFor()
  await page.waitForTimeout(400)
  out.desktop.appointmentsCalendar = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="appointments-calendar"]')
    const day = [...(cal?.querySelectorAll('button') ?? [])].find((b) => /, 20\d\d/.test(b.getAttribute('aria-label') ?? ''))
    const next = [...(cal?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Go to the Next Month')
    const rr = (el) => { const b = el.getBoundingClientRect(); return { width: Math.round(b.width*10)/10, height: Math.round(b.height*10)/10 } }
    return { day: day ? rr(day) : null, arrow: next ? rr(next) : null, padding: getComputedStyle(cal).padding }
  })
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  out.desktop.vaccinations = await page.evaluate(() => {
    const select = document.querySelector('[data-testid="vaccinations-filter-status"]')
    const r = select.getBoundingClientRect()
    return { filterHeight: Math.round(r.height * 10) / 10, filterWidth: Math.round(r.width * 10) / 10 }
  })
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  out.desktop.appointments = await page.evaluate(() => {
    const seg = document.querySelector('[data-testid="appointments-status-upcoming"]')
    const r = seg.getBoundingClientRect()
    return { segmentHeight: Math.round(r.height * 10) / 10 }
  })
  await page.goto(`${BASE}/pets`)
  await page.getByTestId('pets-table').waitFor()
  out.desktop.pets = await page.evaluate(() => {
    const edit = document.querySelector('[data-testid^="pet-edit-"]')
    const rr = (el) => { const b = el.getBoundingClientRect(); return { width: Math.round(b.width*10)/10, height: Math.round(b.height*10)/10 } }
    return { edit: edit ? rr(edit) : null, tables: document.querySelectorAll('table').length, cards: document.querySelectorAll('[data-testid^="pet-card-"]').length }
  })
  // Desktop sheet controls are the same 44 px sheet? Sheets are mobile-only; desktop dialogs keep 32 px buttons.
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  await page.waitForTimeout(300)
  await page.locator('[data-testid^="vaccination-row-"]').first().click().catch(() => {})
  out.desktop.vaccinationDialog = await controlsIn(page, '[data-testid="vaccination-actions-dialog"]').catch(() => [])
  await context.close()
}

// F4: the captain's decision must be on record in e2e/shell.spec.ts.
const shellSpec = fs.readFileSync('e2e/shell.spec.ts', 'utf8')
out.decision = {
  decisionOnRecord: shellSpec.includes('DECISION ON RECORD') && shellSpec.includes('supersession is accepted'),
  mobileCoverageMentioned: /mobile\*?\.spec|mobile\.spec|mobile\*/.test(shellSpec),
  snippet: shellSpec.split('\n').slice(430, 441).join('\n'),
}
fs.writeFileSync('docs/build/evidence/t32-extra-probe.json', JSON.stringify(out, null, 2) + '\n')
console.log(JSON.stringify(out, null, 2))
await browser.close()
