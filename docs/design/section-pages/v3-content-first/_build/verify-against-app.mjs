// Ground-truth check against the REAL app (build-time only, read-only).
//
// The shipped t24 frames were captured at 09:11 and show the sidebar status
// line larger than the current tokens (text-caption 12/16). This script boots
// the current production build (`vite preview` on 4399), seeds the same demo
// household through raw IndexedDB (the e2e fixture path), and measures the real
// shell/page so V3 can be checked against the app itself instead of a stale
// frame. It writes JSON to ./real-app.json and PNGs to /tmp only.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const BASE = 'http://127.0.0.1:4399'
const today = '2026-12-03'

const pad = (value) => String(value).padStart(2, '0')
const iso = (day, hour = 9, minute = 0) =>
  new Date(`${day}T${pad(hour)}:${pad(minute)}:00`).toISOString()

const owner = {
  id: 'owner',
  name: 'Daniel Ludwig',
  email: '',
  phone: '',
  address: '',
  createdAt: iso(today),
  updatedAt: iso(today),
}

const pets = [
  ['bella', 'Bella', 'Dog', 'Golden Retriever mix', 'female', 62, 12.4, '900215004123456'],
  ['miso', 'Miso', 'Cat', 'Domestic shorthair', 'male', 40, 4.2, null],
  ['coco', 'Coco', 'Dog', 'Border Collie', 'male', 18, 8.1, '900215004123470'],
  ['nala', 'Nala', 'Cat', 'Maine Coon', 'female', 75, 6.3, '900215004123488'],
  ['pepper', 'Pepper', 'Rabbit', 'Holland Lop', 'female', 30, 1.9, null],
  ['juniper', 'Juniper', 'Rabbit', 'Mini Rex', 'male', 24, 2.05, null],
].map(([key, name, species, breed, sex, ageMonths, weightKg, microchip]) => ({
  id: `e2e-pet-${key}`,
  ownerId: 'owner',
  name,
  species,
  breed,
  sex,
  dateOfBirth: '2025-06-01',
  weightKg,
  microchip,
  createdAt: iso(today),
  updatedAt: iso(today),
}))

const doses = [
  ['deworm-a', 'bella', 'Deworming', '2026-10-19', '2027-01-17', 'Dr. Ana Cruz'],
  ['deworm-b', 'bella', 'Deworming', '2026-06-06', '2026-09-04', 'Dr. Ana Cruz'],
  ['bord', 'bella', 'Bordetella', '2026-05-17', '2027-05-17', 'Dr. Marcus Bell'],
  ['lepto', 'bella', 'Leptospirosis', '2026-05-17', '2027-05-17', 'Dr. Marcus Bell'],
  ['dhpp-a', 'bella', 'DHPP', '2026-05-07', '2027-05-07', 'Dr. Marcus Bell'],
  ['rabies-a', 'bella', 'Rabies', '2025-11-28', '2026-11-28', 'Dr. Marcus Bell'],
  ['dhpp-b', 'bella', 'DHPP', '2024-12-03', '2025-11-28', 'Dr. Ana Cruz'],
  ['rabies-b', 'bella', 'Rabies', '2024-11-03', '2025-10-29', 'Dr. Ana Cruz'],
  ['coco-due', 'coco', 'DHPP', '2026-05-20', '2026-12-13', 'Dr. Marcus Bell'],
  ['miso-due', 'miso', 'FeLV', '2026-05-20', '2026-12-13', 'Dr. Marcus Bell'],
  ['pepper-due', 'pepper', 'RHDV2', '2026-05-20', '2026-12-13', 'Dr. Priya Raman'],
  ['juniper-ok', 'juniper', 'RHDV2', '2026-05-20', '2027-06-20', 'Dr. Priya Raman'],
  ['nala-over', 'nala', 'Rabies', '2025-10-01', '2026-11-28', 'Dr. Priya Raman'],
].map(([key, pet, name, given, next, vet]) => ({
  id: `e2e-dose-${key}`,
  petId: `e2e-pet-${pet}`,
  vaccineTypeId: null,
  vaccineName: name,
  vaccinationDate: given,
  nextDueDate: next,
  vetName: vet,
  createdAt: iso(today),
}))

const appointments = [
  {
    id: 'e2e-visit-upcoming',
    petId: 'e2e-pet-bella',
    clinicName: 'Paws & Claws Veterinary Clinic',
    purpose: 'Annual wellness check',
    scheduledAt: iso('2026-12-05', 9, 30),
    status: 'scheduled',
    completedAt: null,
    cancelReason: null,
    createdAt: iso(today),
    updatedAt: iso(today),
  },
]

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })

async function writeStore(storeName, rows) {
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

await page.goto(`${BASE}/profile`)
await page.waitForSelector('[data-testid="app-shell"], [data-testid="first-run"]', { timeout: 30000 })
await writeStore('owner', [owner])
await writeStore('pet', pets)
await writeStore('vaccination', doses)
await writeStore('appointment', appointments)
await page.reload()
await page.waitForSelector('[data-testid="app-shell"]', { timeout: 30000 })
await page.waitForTimeout(400)

const report = { measuredAt: new Date().toISOString(), base: BASE, today, frames: {} }

async function measure(url, width, height, shot) {
  await page.setViewportSize({ width, height })
  await page.goto(`${BASE}${url}`)
  await page.waitForSelector('[data-testid="app-shell"]', { timeout: 30000 })
  await page.waitForTimeout(400)
  const data = await page.evaluate(() => {
    const rect = (el) => {
      if (!el) return null
      const b = el.getBoundingClientRect()
      return {
        left: Math.round(b.left * 10) / 10,
        top: Math.round(b.top * 10) / 10,
        right: Math.round(b.right * 10) / 10,
        bottom: Math.round(b.bottom * 10) / 10,
        width: Math.round(b.width * 10) / 10,
        height: Math.round(b.height * 10) / 10,
      }
    }
    const style = (el, props) => {
      if (!el) return null
      const c = getComputedStyle(el)
      const out = {}
      for (const p of props) out[p] = c.getPropertyValue(p)
      return out
    }
    const toolbar = document.querySelector('[data-testid="page-toolbar"]')
    const actions = document.querySelector('[data-testid="page-actions"]')
    const action = actions ? actions.querySelector('button') : null
    const statusRow = document.querySelector('[data-testid="sidebar-pet-e2e-pet-bella"]')
    const statusText = statusRow
      ? [...statusRow.querySelectorAll('span')].find((s) => /overdue|due soon|Up to date/.test(s.textContent))
      : null
    const statusSpans = statusRow
      ? [...statusRow.querySelectorAll('span')].map((s) => ({
          text: s.textContent.trim(),
          className: s.className,
          rect: rect(s),
          style: style(s, ['font-size', 'line-height', 'font-weight', 'font-variant-numeric', 'color']),
        }))
      : null
    const navItems = [...document.querySelectorAll('[data-testid^="topnav-"]')].map((el) => ({
      label: el.textContent.replace(/\s+/g, ' ').trim(),
      rect: rect(el),
      style: style(el, ['font-size', 'line-height', 'font-weight', 'padding-left', 'padding-right', 'color']),
    }))
    const select = document.querySelector('[data-testid="vaccinations-filter-status"]') || document.querySelector('select')
    const filters = document.querySelector('[data-testid="vaccinations-filter-status"]')?.closest('div.flex')
    const card = document.querySelector(
      '[data-testid="vaccinations-table"], [data-testid="appointments-table"]',
    )?.closest('div.overflow-hidden') ||
      document.querySelector('[data-testid="vaccinations-table"], [data-testid="appointments-table"]')?.closest('.rounded-xl')
    const table = document.querySelector('table')
    const container = table ? table.closest('div.overflow-x-auto') : null
    const thead = table ? table.querySelector('thead') : null
    const firstRow = table ? table.querySelector('tbody tr') : null
    const count = document.querySelector('[data-testid="vaccinations-count"], [data-testid="appointments-count"]')
    const scroll = document.querySelector('[data-testid="app-scroll"]')
    const content = document.querySelector('[data-testid="app-content"]')
    const pageTitle = document.querySelector('[data-testid="page-title"]')
    const h1box = pageTitle ? pageTitle.getBoundingClientRect() : null
    return {
      sidebar: {
        rect: rect(document.querySelector('[data-testid="app-sidebar"]')),
        status: statusText
          ? {
              text: statusText.textContent,
              rect: rect(statusText),
              style: style(statusText, ['font-size', 'line-height', 'font-weight', 'font-variant-numeric', 'color']),
            }
          : null,
        statusSpans,
        rows: [...document.querySelectorAll('[data-testid^="sidebar-pet-"]')].map((el) => ({
          rect: rect(el),
          name: el.querySelector('span')?.textContent,
        })),
      },
      band: {
        rect: rect(document.querySelector('[data-testid="app-header"]')),
        inner: rect(document.querySelector('[data-testid="band-row"]')),
        overline: rect(document.querySelector('[data-testid="page-section"]')),
        nav: navItems,
        actions: rect(document.querySelector('[data-testid="band-actions"]')),
      },
      content: {
        rect: rect(content),
        scroll: rect(scroll),
        padding: content ? style(content, ['padding-top', 'padding-left', 'padding-right']) : null,
      },
      h1: pageTitle
        ? { rect: { width: Math.round(h1box.width), height: Math.round(h1box.height) }, text: pageTitle.textContent, style: style(pageTitle, ['position', 'clip']) }
        : null,
      toolbar: rect(toolbar),
      action: action
        ? { rect: rect(action), text: action.textContent.trim(), style: style(action, ['height', 'font-size', 'font-weight', 'background-color', 'border-radius']) }
        : null,
      filters: {
        rect: rect(filters),
        select: select ? { rect: rect(select), style: style(select, ['height', 'font-size', 'padding-left', 'padding-right', 'border-color']) } : null,
        count: count ? { rect: rect(count), text: count.textContent.replace(/\s+/g, ' ').trim(), style: style(count, ['font-size', 'line-height', 'color']) } : null,
      },
      table: {
        card: rect(card),
        head: rect(thead),
        headHeight: thead ? thead.getBoundingClientRect().height : null,
        firstRow: rect(firstRow),
        rowHeight: firstRow ? firstRow.getBoundingClientRect().height : null,
        container: rect(container),
        scrollWidth: container ? container.scrollWidth : null,
        clientWidth: container ? container.clientWidth : null,
        overflow: container ? container.scrollWidth - container.clientWidth : null,
        columns: table
          ? [...table.querySelectorAll('thead th')].map((th) => ({
              text: th.textContent.replace(/\s+/g, ' ').trim(),
              rect: rect(th),
            }))
          : null,
      },
      document: {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      },
    }
  })
  await page.screenshot({ path: `/tmp/${shot}.png`, animations: 'disabled' })
  return data
}

report.frames['vaccinations-1440'] = await measure(
  '/pets/e2e-pet-bella/vaccinations',
  1440,
  900,
  'real-vaccinations-1440',
)
report.frames['vaccinations-1024'] = await measure(
  '/pets/e2e-pet-bella/vaccinations',
  1024,
  768,
  'real-vaccinations-1024',
)
report.frames['appointments-1440'] = await measure(
  '/pets/e2e-pet-bella/appointments',
  1440,
  900,
  'real-appointments-1440',
)
report.frames['appointments-1024'] = await measure(
  '/pets/e2e-pet-bella/appointments',
  1024,
  768,
  'real-appointments-1024',
)

await browser.close()
fs.writeFileSync(path.join(here, 'real-app.json'), `${JSON.stringify(report, null, 2)}\n`)
console.log('wrote real-app.json')
for (const [name, frame] of Object.entries(report.frames)) {
  console.log(
    name,
    'card',
    frame.table.card?.top,
    'row',
    frame.table.firstRow?.top,
    'rowH',
    frame.table.rowHeight,
    'headH',
    frame.table.headHeight,
    'sidebarStatus',
    frame.sidebar.status?.style?.['font-size'],
    frame.sidebar.status?.style?.['line-height'],
    frame.sidebar.status?.rect?.width,
    'action',
    frame.action?.rect?.width,
    frame.action?.rect?.top,
    'filters',
    frame.filters.rect?.top,
    frame.filters.rect?.height,
    'tableOverflow',
    frame.table.overflow,
    'docOverflow',
    frame.document.scrollWidth - frame.document.innerWidth,
  )
}
